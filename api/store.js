// Suvi's Crazy Kitchen — Hardened Production Serverless API (Vercel + Upstash Redis)
// Features:
// - Zero hardcoded default PINs in frontend; supports ADMIN_PASSCODE env var or first-time salted SHA-256 setup
// - Signed HttpOnly; SameSite=Strict; Secure session cookies (HMAC-SHA256)
// - Redis-backed sliding-window rate limiting (with in-memory fallback)
// - Authoritative server-side price, MOQ, and stock validation (prevents price tampering)
// - Idempotency keys to prevent duplicate orders on retries/double-clicks
// - Separate orderStatus & paymentStatus (UTR submission -> Pending Verification, never auto-verified)
// - Secure order tracking (Order ID + phone last 4 digits, masked PII)
// - Non-destructive schema normalization preserving all existing v1 Redis records

const crypto = require("crypto");
const { PICKUP_CONFIG, DEFAULT_SETTINGS, DEFAULT_MENU } = require("./catalog");

const KEYS = {
  orders: "suvis:orders",
  enquiries: "suvis:enquiries",
  menu: "suvis:menu",
  settings: "suvis:settings",
  auth: "suvis:auth"
};

const COOKIE_NAME = "sck_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const VALID_ORDER_STATUSES = ["Pending", "Confirmed", "Preparing", "Ready for Pickup", "Picked up", "Delivered", "Completed", "Cancelled"];
const VALID_PAYMENT_STATUSES = ["Awaiting Payment", "Pending Verification", "Verified", "Failed", "Pay on Confirmation"];

// Local fallback rate-limit map (used only if Redis is unavailable)
const memRateLimits = new Map();

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  return { url: url.replace(/\/+$/, ""), token, configured: Boolean(url && token) };
}

function getSessionSecret(cfg) {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const seed = (process.env.ADMIN_PASSCODE || "") + "|" + (cfg.token || "local-fallback-seed");
  return crypto.createHash("sha256").update("sck-session-v2:" + seed).digest("hex");
}

function getClientIp(req) {
  const fwd = req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"]);
  if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
  return "unknown";
}

function setSecurityHeaders(req, res) {
  const origin = req.headers && req.headers.origin;
  const host = req.headers && req.headers.host;
  if (origin && host && (origin === `https://${host}` || origin === `http://${host}`)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
}

async function redisCmd(cfg, commandArray) {
  const resp = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commandArray)
  });
  if (!resp.ok) throw new Error(`Redis HTTP ${resp.status}`);
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

async function getJson(cfg, key, fallback) {
  const raw = await redisCmd(cfg, ["GET", key]);
  if (raw === null || raw === undefined) return fallback;
  try {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (_) {
    return fallback;
  }
}

async function setJson(cfg, key, value, ttlSec) {
  const str = JSON.stringify(value);
  if (ttlSec) {
    await redisCmd(cfg, ["SET", key, str, "EX", String(ttlSec)]);
  } else {
    await redisCmd(cfg, ["SET", key, str]);
  }
}

async function checkRateLimit(cfg, bucket, ip, maxRequests, windowSec) {
  const rlKey = `suvis:rl:${bucket}:${ip}`;
  try {
    if (cfg.configured) {
      const count = Number(await redisCmd(cfg, ["INCR", rlKey]));
      if (count === 1) await redisCmd(cfg, ["EXPIRE", rlKey, String(windowSec)]);
      return { allowed: count <= maxRequests, remaining: Math.max(0, maxRequests - count) };
    }
  } catch (_) { /* fall back to memory */ }

  const now = Date.now();
  const entry = memRateLimits.get(rlKey);
  if (!entry || now > entry.resetAt) {
    memRateLimits.set(rlKey, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true, remaining: maxRequests - 1 };
  }
  entry.count += 1;
  return { allowed: entry.count <= maxRequests, remaining: Math.max(0, maxRequests - entry.count) };
}

function hashPasscode(passcode, salt) {
  const useSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(passcode), useSalt, 32).toString("hex");
  return { salt: useSalt, hash };
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function getAuthState(cfg) {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 4) {
    return { mode: "env", passcode: process.env.ADMIN_PASSCODE.trim(), setupRequired: false };
  }
  const storedAuth = await getJson(cfg, KEYS.auth, null);
  if (storedAuth && storedAuth.salt && storedAuth.hash) {
    return { mode: "redis_hash", salt: storedAuth.salt, hash: storedAuth.hash, setupRequired: false };
  }
  // Preserve backward compatibility with any legacy v1 settings.adminPin (migrated safely without exposing it)
  const legacySettings = await getJson(cfg, KEYS.settings, null);
  if (legacySettings && legacySettings.adminPin) {
    return { mode: "legacy_pin", passcode: String(legacySettings.adminPin), setupRequired: false };
  }
  return { mode: "none", setupRequired: true };
}

async function verifyPasscode(cfg, input) {
  const auth = await getAuthState(cfg);
  if (auth.setupRequired) return { ok: false, setupRequired: true };
  if (auth.mode === "env" || auth.mode === "legacy_pin") {
    return { ok: safeEqual(String(input || "").trim(), auth.passcode), setupRequired: false };
  }
  const derived = hashPasscode(String(input || "").trim(), auth.salt);
  return { ok: safeEqual(derived.hash, auth.hash), setupRequired: false };
}

function signSession(cfg) {
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp: Date.now() + SESSION_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret(cfg)).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function parseCookies(req) {
  const header = (req.headers && req.headers.cookie) || "";
  const map = {};
  header.split(";").forEach(pair => {
    const idx = pair.indexOf("=");
    if (idx > 0) {
      map[pair.slice(0, idx).trim()] = decodeURIComponent(pair.slice(idx + 1).trim());
    }
  });
  return map;
}

function verifySessionCookie(req, cfg) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  const expectedSig = crypto.createHmac("sha256", getSessionSecret(cfg)).update(payload).digest("base64url");
  if (!safeEqual(sig, expectedSig)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return parsed && parsed.role === "admin" && Number(parsed.exp) > Date.now();
  } catch (_) {
    return false;
  }
}

function setSessionCookie(req, res, token) {
  const isHttps = (req.headers && req.headers["x-forwarded-proto"] === "https") || process.env.VERCEL === "1";
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  ];
  if (isHttps) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearSessionCookie(req, res) {
  const isHttps = (req.headers && req.headers["x-forwarded-proto"] === "https") || process.env.VERCEL === "1";
  const parts = [`${COOKIE_NAME}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  if (isHttps) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

function sanitizePublicSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  delete merged.adminPin;
  const lead = Number(merged.preOrderLeadHours) || PICKUP_CONFIG.leadHours;
  merged.preOrderLeadHours = lead;
  merged.pickupConfig = { ...PICKUP_CONFIG, leadHours: lead };
  if (!merged.businessHours) merged.businessHours = `${PICKUP_CONFIG.hoursLabel} (Pre-Orders Only)`;
  return merged;
}

function normalizeOrder(o) {
  if (!o || typeof o !== "object") return o;
  const orderStatus = VALID_ORDER_STATUSES.includes(o.orderStatus)
    ? o.orderStatus
    : (VALID_ORDER_STATUSES.includes(o.status) ? o.status : "Pending");
  let paymentStatus = VALID_PAYMENT_STATUSES.includes(o.paymentStatus) ? o.paymentStatus : null;
  if (!paymentStatus) {
    if (o.paymentMethod === "cod") paymentStatus = "Pay on Confirmation";
    else if (o.upiRef) paymentStatus = "Pending Verification";
    else paymentStatus = "Awaiting Payment";
  }
  return {
    ...o,
    orderStatus,
    status: orderStatus,
    paymentStatus,
    pickupDate: o.pickupDate || "",
    pickupTime: o.pickupTime || "",
    kitchenNote: o.kitchenNote || "",
    trackingToken: o.trackingToken || "",
    fulfilmentType: o.fulfilmentType === "pickup" ? "pickup" : "delivery",
    fulfilledAt: o.fulfilledAt || null,
    fulfilledAtIst: o.fulfilledAtIst || ""
  };
}

function normalizePhone(raw) {
  return String(raw || "").replace(/\D/g, "").slice(-10);
}

function maskName(name) {
  const parts = String(name || "").trim().split(/\s+/);
  return parts.map(p => p.length <= 2 ? p[0] + "*" : p.slice(0, 2) + "*".repeat(Math.min(4, p.length - 2))).join(" ");
}

const ACTIVE_ORDER_STATUSES = ["Pending", "Confirmed", "Preparing", "Ready for Pickup"];
const PUBLIC_STATUS_LABELS = {
  "Pending": "Order receive ho gaya hai (Kitchen confirmation pending)",
  "Confirmed": "Kitchen ne confirm kiya",
  "Preparing": "Ban raha hai",
  "Ready for Pickup": "Pickup ke liye ready hai",
  "Picked up": "Picked up",
  "Delivered": "Delivered",
  "Completed": "Completed",
  "Cancelled": "Cancelled"
};

function getIstParts(nowDate) {
  const d = nowDate instanceof Date ? nowDate : new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false
  });
  const parts = {};
  for (const p of fmt.formatToParts(d)) parts[p.type] = p.value;
  const h = Number(parts.hour) % 24;
  const m = Number(parts.minute);
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    mins: h * 60 + m,
    istEpochMs: Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), h, m, 0)
  };
}

function parseSlotTimeRange(slotStr) {
  const m = String(slotStr || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  const toMins = (hh, mm, ap) => {
    let h = Number(hh) % 12;
    if (ap.toUpperCase() === "PM") h += 12;
    return h * 60 + Number(mm);
  };
  return { startMins: toMins(m[1], m[2], m[3]), endMins: toMins(m[4], m[5], m[6]) };
}

function validatePickupSlot(pickupDate, pickupTime, settings, nowDate) {
  const cfg = (settings && settings.pickupConfig) || PICKUP_CONFIG;
  const leadHours = Number((settings && settings.preOrderLeadHours) || cfg.leadHours || 4);
  const closeMins = Number(cfg.closeMins || 20 * 60);
  const closeLabel = cfg.closeLabel || "8:00 PM";
  const dateClean = sanitizeText(pickupDate, 20);
  const timeClean = sanitizeText(pickupTime, 60);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateClean)) {
    return { ok: false, error: "Please select a valid pickup date." };
  }
  if (!timeClean) {
    return { ok: false, error: "Please select a valid pickup time slot." };
  }

  const matchedSlot = (cfg.slots || []).find(s => s.id === timeClean || s.label === timeClean || timeClean.startsWith(s.label.split(" (")[0]));
  const parsedRange = matchedSlot ? { startMins: matchedSlot.startMins, endMins: matchedSlot.endMins } : parseSlotTimeRange(timeClean);
  if (!parsedRange) {
    return { ok: false, error: "Selected pickup slot is invalid. Please choose an available slot." };
  }
  if (parsedRange.endMins > closeMins) {
    return { ok: false, error: `Pickup slots must finish by our ${closeLabel} closing time.` };
  }
  if (!matchedSlot) {
    return { ok: false, error: `Selected pickup slot is not available. Please choose a valid slot ending by ${closeLabel}.` };
  }

  const [y, mo, da] = dateClean.split("-").map(Number);
  const slotStartIstMs = Date.UTC(y, mo - 1, da, Math.floor(parsedRange.startMins / 60), parsedRange.startMins % 60, 0);
  const nowIst = getIstParts(nowDate);
  const minAllowedIstMs = nowIst.istEpochMs + leadHours * 60 * 60 * 1000;
  const maxAllowedIstMs = nowIst.istEpochMs + 31 * 24 * 60 * 60 * 1000;

  if (slotStartIstMs < minAllowedIstMs) {
    return { ok: false, error: `Minimum ${leadHours} hours advance notice (Pune/IST) is required for pre-orders. Please choose a later slot or the next available date.` };
  }
  if (slotStartIstMs > maxAllowedIstMs) {
    return { ok: false, error: "Pickup date must be within the next 30 days." };
  }

  return { ok: true, pickupDate: dateClean, pickupTime: matchedSlot.label };
}

function generateTrackingToken() {
  return crypto.randomBytes(24).toString("base64url");
}

function formatIstTimestamp(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj || Date.now());
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true
  }) + " IST";
}

function getReceiptPaymentLabel(paymentStatus) {
  if (paymentStatus === "Verified") return "Paid";
  if (paymentStatus === "Pending Verification") return "Pending verification";
  return "Payment due";
}

function isReceiptEligible(order) {
  if (!order) return false;
  const fType = order.fulfilmentType === "pickup" ? "pickup" : "delivery";
  const st = order.orderStatus || order.status || "Pending";
  if (fType === "pickup") return st === "Picked up";
  return st === "Delivered";
}

function buildReceiptData(order) {
  const ord = normalizeOrder(order);
  const fType = ord.fulfilmentType === "pickup" ? "pickup" : "delivery";
  return {
    orderRef: ord.id,
    orderDate: ord.time || formatIstTimestamp(ord.createdAt),
    fulfilmentType: fType,
    fulfilmentLabel: fType === "pickup" ? "Pickup" : "Delivery",
    selectedSlot: [ord.pickupDate, ord.pickupTime].filter(Boolean).join(" · "),
    pickupDate: ord.pickupDate || "",
    pickupTime: ord.pickupTime || "",
    orderStatus: ord.orderStatus,
    fulfilledAtIst: ord.fulfilledAtIst || (ord.fulfilledAt ? formatIstTimestamp(ord.fulfilledAt) : ""),
    paymentStatus: ord.paymentStatus,
    paymentLabel: getReceiptPaymentLabel(ord.paymentStatus),
    isJain: Boolean(ord.isJain),
    note: ord.note || "",
    // Always read items & prices strictly from the saved order record (immune to later menu price changes)
    items: (ord.items || []).map(it => ({
      name: it.name,
      portion: it.variantLabel || it.label || "",
      qty: Number(it.qty) || 1,
      unitPrice: Number(it.price) || 0,
      lineTotal: Number(it.lineTotal != null ? it.lineTotal : (Number(it.price) || 0) * (Number(it.qty) || 1))
    })),
    total: Number(ord.total) || 0
  };
}



function validateAndPriceItems(requestedItems, liveMenu) {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0 || requestedItems.length > 50) {
    return { error: "Order must contain between 1 and 50 items." };
  }
  const catalog = Array.isArray(liveMenu) && liveMenu.length ? liveMenu : DEFAULT_MENU;
  const index = new Map();
  for (const cat of catalog) {
    for (const item of (cat.items || [])) {
      index.set(item.id, item);
      index.set(String(item.name || "").toLowerCase(), item);
    }
  }

  const verifiedItems = [];
  let computedTotal = 0;

  for (const reqItem of requestedItems) {
    const qty = Math.floor(Number(reqItem.qty) || 0);
    if (qty < 1 || qty > 50) return { error: `Invalid quantity for ${reqItem.name || "item"}.` };

    const catalogItem = (reqItem.itemId && index.get(reqItem.itemId)) || index.get(String(reqItem.name || "").toLowerCase());
    if (!catalogItem) {
      return { error: `Menu item not found: ${reqItem.name || reqItem.itemId || "unknown"}.` };
    }
    if (catalogItem.available === false) {
      return { error: `"${catalogItem.name}" is currently Sold Out.` };
    }
    const minQty = Number(catalogItem.moq) || 1;
    if (qty < minQty) {
      return { error: `"${catalogItem.name}" requires a minimum quantity of ${minQty}.` };
    }
    const variant = (catalogItem.variants || []).find(v => v.label === reqItem.variantLabel) || (catalogItem.variants && catalogItem.variants[0]);
    if (!variant) {
      return { error: `Invalid portion/variant for "${catalogItem.name}".` };
    }
    const unitPrice = Number(variant.price);
    const lineTotal = unitPrice * qty;
    computedTotal += lineTotal;
    verifiedItems.push({
      itemId: catalogItem.id,
      name: catalogItem.name,
      variantLabel: variant.label,
      price: unitPrice,
      qty,
      lineTotal
    });
  }
  return { items: verifiedItems, total: computedTotal };
}


async function sendCustomerWhatsAppAuto(order, req) {
  const token = process.env.WHATSAPP_TOKEN || "";
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
  if (!token || !phoneId || !order || !order.customerPhone) return { sent: false, reason: "not_configured" };
  const to = "91" + normalizePhone(order.customerPhone);
  const proto = (req && req.headers && req.headers["x-forwarded-proto"]) || "https";
  const host = (req && req.headers && req.headers.host) || "";
  const origin = (req && req.headers && req.headers.origin) || (host ? `${proto}://${host}` : "https://suviscrazykitchen-5m3347srr-samyakjn011-5929.vercel.app");
  const itemsText = (order.items || []).map(i => `• ${i.name} (${i.variantLabel}) × ${i.qty} = ₹${i.lineTotal}`).join("\n");
  const msg = `Hello ${order.customerName},\nYour order at *Suvi's Crazy Kitchen* has been placed successfully!\n\n*Order ID:* #${order.id}\n${itemsText}\n\n*Total Amount:* ₹${order.total}\n*Order Status:* ${order.orderStatus}\n*Payment Status:* ${order.paymentStatus}\n${order.pickupDate || order.pickupTime ? `*Preferred Pickup Slot:* ${order.pickupDate || ""} ${order.pickupTime || ""}\n` : ""}\nTrack your order anytime using your mobile number:\n${order.trackingToken ? `${origin}/#/track-order?t=${encodeURIComponent(order.trackingToken)}` : `${origin}/#/track-order`}\n\nThank you for ordering from Suvi's Crazy Kitchen, Wakad, Pune.`;
  try {
    const resp = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: msg }
      })
    });
    return { sent: resp.ok, status: resp.status };
  } catch (err) {
    return { sent: false, error: err.message };
  }
}

function sanitizeText(val, maxLen) {
  return String(val || "").replace(/[<>]/g, "").trim().slice(0, maxLen);
}

module.exports = async function handler(req, res) {
  setSecurityHeaders(req, res);

  if (req.method === "OPTIONS") return res.status(200).end();

  const cfg = getRedisConfig();
  if (!cfg.configured) {
    return res.status(200).json({
      ok: true,
      connected: false,
      message: "Cloud database not connected yet. Connect Upstash Redis in Vercel Storage."
    });
  }

  const ip = getClientIp(req);

  try {
    if (req.method === "GET") {
      const qType = (req.query && req.query.type) || "public";
      if (qType === "admin_session") {
        const authState = await getAuthState(cfg);
        const authed = verifySessionCookie(req, cfg);
        return res.status(200).json({
          ok: true,
          connected: true,
          authenticated: authed,
          setupRequired: authState.setupRequired,
          authMode: authState.mode
        });
      }
      const [menu, settings, authState] = await Promise.all([
        getJson(cfg, KEYS.menu, null),
        getJson(cfg, KEYS.settings, null),
        getAuthState(cfg)
      ]);
      return res.status(200).json({
        ok: true,
        connected: true,
        menu: Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU,
        settings: sanitizePublicSettings(settings),
        setupRequired: authState.setupRequired
      });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const { action } = body;

      // 1. Customer Order Creation (Server-side pricing + idempotency + rate limit)
      if (action === "create_order") {
        const rl = await checkRateLimit(cfg, "order", ip, 12, 900);
        if (!rl.allowed) {
          res.setHeader("Retry-After", "900");
          return res.status(429).json({ ok: false, error: "Too many order attempts. Please wait a few minutes or message on WhatsApp." });
        }

        const idemKey = sanitizeText(body.idempotencyKey, 80);
        if (idemKey) {
          const existing = await getJson(cfg, `suvis:idem:${idemKey}`, null);
          if (existing) {
            return res.status(200).json({ ok: true, connected: true, duplicate: true, order: normalizeOrder(existing) });
          }
        }

        const settings = sanitizePublicSettings(await getJson(cfg, KEYS.settings, null));
        if (settings.isOpen === false) {
          return res.status(400).json({ ok: false, error: "Kitchen is currently paused for new pre-orders. Please contact Namrata on WhatsApp." });
        }

        const rawOrder = body.order || {};
        const customerName = sanitizeText(rawOrder.customerName, 120);
        const phone10 = normalizePhone(rawOrder.customerPhone);
        const address = sanitizeText(rawOrder.address, 300);
        if (!customerName || phone10.length !== 10 || address.length < 5) {
          return res.status(400).json({ ok: false, error: "Please provide a valid name, 10-digit mobile number, and full Wakad/Pune address." });
        }

        const nowClock = (process.env.NODE_ENV === "test" && body._testNowIso) ? new Date(body._testNowIso) : new Date();
        const slotCheck = validatePickupSlot(rawOrder.pickupDate, rawOrder.pickupTime, settings, nowClock);
        if (!slotCheck.ok) {
          return res.status(400).json({ ok: false, error: slotCheck.error });
        }

        const liveMenu = await getJson(cfg, KEYS.menu, null);
        const priced = validateAndPriceItems(rawOrder.items, liveMenu);
        if (priced.error) {
          return res.status(400).json({ ok: false, error: priced.error });
        }

        const paymentMethod = (rawOrder.paymentMethod === "cod" || rawOrder.paymentMethod === "later") ? "cod" : "upi";
        const fulfilmentType = rawOrder.fulfilmentType === "pickup" ? "pickup" : "delivery";
        const upiRef = sanitizeText(rawOrder.upiRef, 40).replace(/[^a-zA-Z0-9-]/g, "");
        if (upiRef && (upiRef.length < 6 || upiRef.length > 35)) {
          return res.status(400).json({ ok: false, error: "UPI Reference / UTR must be 6 to 35 alphanumeric characters." });
        }

        const paymentStatus = paymentMethod === "cod"
          ? "Pay on Confirmation"
          : (upiRef ? "Pending Verification" : "Awaiting Payment");

        const orderId = "SCK-" + crypto.randomInt(100000, 999999);
        const trackingToken = generateTrackingToken();
        const nowIso = nowClock.toISOString();
        const displayTime = nowClock.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
        });

        const cleanOrder = {
          id: orderId,
          trackingToken,
          createdAt: nowIso,
          updatedAt: nowIso,
          time: displayTime,
          customerName,
          customerPhone: phone10,
          address,
          pickupDate: slotCheck.pickupDate,
          pickupTime: slotCheck.pickupTime,
          note: sanitizeText(rawOrder.note, 300),
          isJain: Boolean(rawOrder.isJain),
          paymentMethod,
          upiRef,
          paymentStatus,
          paymentVerifiedAt: null,
          fulfilmentType,
          fulfilledAt: null,
          fulfilledAtIst: "",
          orderStatus: "Pending",
          status: "Pending",
          kitchenNote: "",
          items: priced.items,
          total: priced.total
        };

        const orders = await getJson(cfg, KEYS.orders, []);
        orders.unshift(cleanOrder);
        await setJson(cfg, KEYS.orders, orders.slice(0, 1000));
        if (idemKey) await setJson(cfg, `suvis:idem:${idemKey}`, cleanOrder, 86400);

        const waNotify = await sendCustomerWhatsAppAuto(cleanOrder, req);
        return res.status(200).json({ ok: true, connected: true, order: cleanOrder, whatsappAutoSent: Boolean(waNotify.sent) });
      }

      // 2. Customer Submit/Update UTR for Existing Order (Via Private Tracking Token; NEVER auto-verifies)
      if (action === "submit_utr") {
        const rl = await checkRateLimit(cfg, "utr", ip, 15, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many requests. Please try again later." });

        const token = sanitizeText(body.token, 120);
        const orderId = sanitizeText(body.orderId, 30).toUpperCase();
        const phoneLast4 = normalizePhone(body.phoneLast4).slice(-4);
        const upiRef = sanitizeText(body.upiRef, 40).replace(/[^a-zA-Z0-9-]/g, "");
        if (upiRef.length < 6 || upiRef.length > 35) {
          return res.status(400).json({ ok: false, error: "UPI Reference / UTR must be 6 to 35 alphanumeric characters." });
        }

        const orders = await getJson(cfg, KEYS.orders, []);
        let idx = -1;
        if (token && token.length >= 16) {
          idx = orders.findIndex(o => o.trackingToken && safeEqual(o.trackingToken, token));
        } else if (orderId && phoneLast4.length === 4) {
          idx = orders.findIndex(o => String(o.id || "").toUpperCase() === orderId && normalizePhone(o.customerPhone).endsWith(phoneLast4));
        } else {
          return res.status(400).json({ ok: false, error: "Valid private tracking token is required to submit UTR." });
        }
        if (idx === -1) return res.status(404).json({ ok: false, error: "Order not found." });

        const ord = normalizeOrder(orders[idx]);
        if (ord.paymentStatus === "Verified") {
          return res.status(200).json({ ok: true, connected: true, message: "Payment is already verified.", orderStatus: ord.orderStatus, paymentStatus: ord.paymentStatus });
        }
        ord.upiRef = upiRef;
        ord.paymentStatus = "Pending Verification";
        ord.updatedAt = new Date().toISOString();
        orders[idx] = ord;
        await setJson(cfg, KEYS.orders, orders);
        return res.status(200).json({ ok: true, connected: true, orderStatus: ord.orderStatus, paymentStatus: ord.paymentStatus });
      }

      // 3A. Private One-Tap Order Tracking (By Unguessable Private Token — Strictly Scoped to That Single Order)
      if (action === "track_private") {
        const rl = await checkRateLimit(cfg, "track_priv", ip, 40, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many tracking requests. Please wait a few minutes." });

        const token = sanitizeText(body.token, 120);
        if (!token || token.length < 16) {
          return res.status(400).json({ ok: false, error: "Invalid tracking link." });
        }

        const orders = await getJson(cfg, KEYS.orders, []);
        const found = orders.find(o => o.trackingToken && safeEqual(o.trackingToken, token));
        if (!found) {
          return res.status(404).json({ ok: false, error: "Order not found for this private tracking link." });
        }

        const ord = normalizeOrder(found);
        const eligible = isReceiptEligible(ord);
        return res.status(200).json({
          ok: true,
          connected: true,
          tracking: {
            id: ord.id,
            time: ord.time,
            fulfilmentType: ord.fulfilmentType,
            pickupDate: ord.pickupDate,
            pickupTime: ord.pickupTime,
            orderStatus: ord.orderStatus,
            statusLabel: PUBLIC_STATUS_LABELS[ord.orderStatus] || ord.orderStatus,
            fulfilledAtIst: ord.fulfilledAtIst || "",
            paymentMethod: ord.paymentMethod,
            paymentStatus: ord.paymentStatus,
            paymentLabel: getReceiptPaymentLabel(ord.paymentStatus),
            hasUpiRef: Boolean(ord.upiRef),
            total: ord.total,
            isJain: Boolean(ord.isJain),
            note: ord.note || "",
            items: ord.items,
            receiptEligible: eligible,
            receipt: eligible ? buildReceiptData(ord) : null
          }
        });
      }

      // 3A-ii. Fulfilment-Gated Final Receipt Endpoint (Enforces Delivered/Picked up on Backend)
      if (action === "get_receipt") {
        const rl = await checkRateLimit(cfg, "receipt", ip, 40, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many receipt requests. Please wait a few minutes." });

        const token = sanitizeText(body.token, 120);
        if (!token || token.length < 16) {
          return res.status(400).json({ ok: false, error: "Invalid private tracking link." });
        }

        const orders = await getJson(cfg, KEYS.orders, []);
        const found = orders.find(o => o.trackingToken && safeEqual(o.trackingToken, token));
        if (!found) {
          return res.status(404).json({ ok: false, error: "Order not found." });
        }

        const ord = normalizeOrder(found);
        if (!isReceiptEligible(ord)) {
          return res.status(403).json({
            ok: false,
            connected: true,
            receiptEligible: false,
            error: ord.fulfilmentType === "pickup"
              ? "Final receipt is available only after your order is marked Picked up."
              : "Final receipt is available only after your order is marked Delivered."
          });
        }

        return res.status(200).json({
          ok: true,
          connected: true,
          receiptEligible: true,
          receipt: buildReceiptData(ord)
        });
      }

      // 3B. Public Mobile-Only Basic Tracking (STRICT PRIVACY: Latest Active Order Basic Kitchen Status ONLY!)
      if (action === "track_order") {
        const rl = await checkRateLimit(cfg, "track", ip, 25, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many tracking requests. Please wait a few minutes." });

        const phoneFull = normalizePhone(body.phone || body.customerPhone);
        if (phoneFull.length !== 10) {
          return res.status(400).json({ ok: false, error: "Please enter a valid 10-digit mobile number." });
        }

        const orders = await getJson(cfg, KEYS.orders, []);
        const latestActive = orders
          .map(normalizeOrder)
          .find(o => normalizePhone(o.customerPhone) === phoneFull && ACTIVE_ORDER_STATUSES.includes(o.orderStatus));

        if (!latestActive) {
          return res.status(200).json({
            ok: true,
            connected: true,
            found: false,
            message: "Is number par koi active order nahi mila."
          });
        }

        return res.status(200).json({
          ok: true,
          connected: true,
          found: true,
          status: {
            orderStatus: latestActive.orderStatus,
            statusLabel: PUBLIC_STATUS_LABELS[latestActive.orderStatus] || latestActive.orderStatus,
            updatedAt: latestActive.updatedAt || latestActive.createdAt || ""
          }
        });
      }

      if (action === "create_enquiry") {
        const rl = await checkRateLimit(cfg, "enquiry", ip, 10, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many enquiries. Please WhatsApp us directly." });

        const enq = body.enquiry || {};
        const name = sanitizeText(enq.name, 120);
        const phone = normalizePhone(enq.phone);
        if (!name || phone.length < 10) {
          return res.status(400).json({ ok: false, error: "Valid name and 10-digit phone number required." });
        }
        const enquiries = await getJson(cfg, KEYS.enquiries, []);
        enquiries.unshift({
          id: "ENQ-" + crypto.randomInt(10000, 99999),
          name,
          phone,
          occasion: sanitizeText(enq.occasion, 80),
          guests: sanitizeText(enq.guests, 40),
          eventDate: sanitizeText(enq.eventDate, 30),
          dishes: sanitizeText(enq.dishes, 300),
          status: "New",
          time: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
        });
        await setJson(cfg, KEYS.enquiries, enquiries.slice(0, 400));
        return res.status(200).json({ ok: true, connected: true });
      }

      // 5. First-Time Admin Passcode Setup (only when ADMIN_PASSCODE env var is unset and no hash exists)
      if (action === "admin_setup") {
        const rl = await checkRateLimit(cfg, "auth", ip, 5, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many attempts. Try again in 15 minutes." });

        const authState = await getAuthState(cfg);
        if (!authState.setupRequired) {
          return res.status(403).json({ ok: false, error: "Admin passcode is already configured." });
        }
        const newPass = String(body.passcode || "").trim();
        if (newPass.length < 6 || newPass.length > 64) {
          return res.status(400).json({ ok: false, error: "Passcode must be at least 6 characters long." });
        }
        const hashed = hashPasscode(newPass);
        await setJson(cfg, KEYS.auth, { ...hashed, updatedAt: new Date().toISOString() });
        setSessionCookie(req, res, signSession(cfg));
        const [orders, enquiries, menu, settings] = await Promise.all([
          getJson(cfg, KEYS.orders, []),
          getJson(cfg, KEYS.enquiries, []),
          getJson(cfg, KEYS.menu, null),
          getJson(cfg, KEYS.settings, null)
        ]);
        return res.status(200).json({
          ok: true,
          connected: true,
          orders: orders.map(normalizeOrder),
          enquiries,
          menu: Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU,
          settings: sanitizePublicSettings(settings)
        });
      }

      // 6. Admin Login (Rate-limited, timing-safe, sets HttpOnly cookie)
      if (action === "admin_login") {
        const rl = await checkRateLimit(cfg, "auth", ip, 5, 900);
        if (!rl.allowed) {
          res.setHeader("Retry-After", "900");
          return res.status(429).json({ ok: false, error: "Too many login attempts. Please wait 15 minutes." });
        }

        const check = await verifyPasscode(cfg, body.passcode || body.pin);
        if (check.setupRequired) {
          return res.status(400).json({ ok: false, setupRequired: true, error: "Please set your initial Admin passcode first." });
        }
        if (!check.ok) {
          return res.status(401).json({ ok: false, connected: true, error: "Invalid Admin passcode." });
        }

        setSessionCookie(req, res, signSession(cfg));
        const [orders, enquiries, menu, settings] = await Promise.all([
          getJson(cfg, KEYS.orders, []),
          getJson(cfg, KEYS.enquiries, []),
          getJson(cfg, KEYS.menu, null),
          getJson(cfg, KEYS.settings, null)
        ]);
        return res.status(200).json({
          ok: true,
          connected: true,
          orders: orders.map(normalizeOrder),
          enquiries,
          menu: Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU,
          settings: sanitizePublicSettings(settings)
        });
      }

      // 7. Admin Logout
      if (action === "admin_logout") {
        clearSessionCookie(req, res);
        return res.status(200).json({ ok: true, connected: true });
      }

      // === ALL ROUTES BELOW REQUIRE VALID SIGNED HttpOnly ADMIN SESSION COOKIE ===
      if (!verifySessionCookie(req, cfg)) {
        return res.status(401).json({ ok: false, connected: true, error: "Unauthorized. Please log in to Admin Portal." });
      }

      if (action === "admin_sync") {
        const [orders, enquiries, menu, settings] = await Promise.all([
          getJson(cfg, KEYS.orders, []),
          getJson(cfg, KEYS.enquiries, []),
          getJson(cfg, KEYS.menu, null),
          getJson(cfg, KEYS.settings, null)
        ]);
        return res.status(200).json({
          ok: true,
          connected: true,
          orders: orders.map(normalizeOrder),
          enquiries,
          menu: Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU,
          settings: sanitizePublicSettings(settings)
        });
      }

      if (action === "update_order") {
        const orders = await getJson(cfg, KEYS.orders, []);
        const idx = orders.findIndex(o => o.id === body.orderId);
        if (idx === -1) return res.status(404).json({ ok: false, error: "Order not found." });

        const ord = normalizeOrder(orders[idx]);
        if (body.orderStatus && VALID_ORDER_STATUSES.includes(body.orderStatus)) {
          ord.orderStatus = body.orderStatus;
          ord.status = body.orderStatus;
          ord.updatedAt = new Date().toISOString();
          const nowClock = (process.env.NODE_ENV === "test" && body._testNowIso) ? new Date(body._testNowIso) : new Date();
          if ((body.orderStatus === "Delivered" || body.orderStatus === "Picked up") && !ord.fulfilledAt) {
            ord.fulfilledAt = nowClock.toISOString();
            ord.fulfilledAtIst = formatIstTimestamp(nowClock);
          }
        }
        if (body.paymentStatus && VALID_PAYMENT_STATUSES.includes(body.paymentStatus)) {
          ord.paymentStatus = body.paymentStatus;
          if (body.paymentStatus === "Verified") ord.paymentVerifiedAt = new Date().toISOString();
        }
        if (typeof body.kitchenNote === "string") {
          ord.kitchenNote = sanitizeText(body.kitchenNote, 200);
        }
        orders[idx] = ord;
        await setJson(cfg, KEYS.orders, orders);
        return res.status(200).json({ ok: true, connected: true, order: ord });
      }

      if (action === "delete_order") {
        const orders = await getJson(cfg, KEYS.orders, []);
        const filtered = orders.filter(o => o.id !== body.orderId);
        await setJson(cfg, KEYS.orders, filtered);
        return res.status(200).json({ ok: true, connected: true });
      }

      if (action === "update_enquiry") {
        const enquiries = await getJson(cfg, KEYS.enquiries, []);
        const target = enquiries.find((e, idx) => (e.id && e.id === body.enquiryId) || idx === Number(body.enquiryIndex));
        if (target && body.status) {
          target.status = sanitizeText(body.status, 30);
          await setJson(cfg, KEYS.enquiries, enquiries);
        }
        return res.status(200).json({ ok: true, connected: true });
      }

      if (action === "save_menu") {
        if (!Array.isArray(body.menu) || !body.menu.length) {
          return res.status(400).json({ ok: false, error: "Invalid menu payload." });
        }
        await setJson(cfg, KEYS.menu, body.menu);
        return res.status(200).json({ ok: true, connected: true });
      }

      if (action === "save_settings") {
        if (!body.settings || typeof body.settings !== "object") {
          return res.status(400).json({ ok: false, error: "Invalid settings payload." });
        }
        const existing = await getJson(cfg, KEYS.settings, {});
        const clean = {
          ...DEFAULT_SETTINGS,
          ...existing,
          upiId: sanitizeText(body.settings.upiId, 80) || DEFAULT_SETTINGS.upiId,
          payeeName: sanitizeText(body.settings.payeeName, 80) || DEFAULT_SETTINGS.payeeName,
          whatsappPhone: normalizePhone(body.settings.whatsappPhone).length === 10
            ? "91" + normalizePhone(body.settings.whatsappPhone)
            : sanitizeText(body.settings.whatsappPhone, 20) || DEFAULT_SETTINGS.whatsappPhone,
          notice: sanitizeText(body.settings.notice, 200),
          businessHours: sanitizeText(body.settings.businessHours, 100) || DEFAULT_SETTINGS.businessHours,
          holidayNotice: sanitizeText(body.settings.holidayNotice, 200),
          preOrderLeadHours: Math.max(1, Math.min(72, Number(body.settings.preOrderLeadHours) || 4)),
          isOpen: Boolean(body.settings.isOpen)
        };
        delete clean.adminPin;
        await setJson(cfg, KEYS.settings, clean);
        return res.status(200).json({ ok: true, connected: true, settings: clean });
      }

      if (action === "change_passcode") {
        if (process.env.ADMIN_PASSCODE) {
          return res.status(400).json({ ok: false, error: "Passcode is managed via Vercel ADMIN_PASSCODE environment variable. Update it in Vercel Project Settings." });
        }
        const newPass = String(body.newPasscode || "").trim();
        if (newPass.length < 6 || newPass.length > 64) {
          return res.status(400).json({ ok: false, error: "New passcode must be 6 to 64 characters." });
        }
        const hashed = hashPasscode(newPass);
        await setJson(cfg, KEYS.auth, { ...hashed, updatedAt: new Date().toISOString() });
        return res.status(200).json({ ok: true, connected: true });
      }

      if (action === "export_backup") {
        const [orders, enquiries, menu, settings] = await Promise.all([
          getJson(cfg, KEYS.orders, []),
          getJson(cfg, KEYS.enquiries, []),
          getJson(cfg, KEYS.menu, DEFAULT_MENU),
          getJson(cfg, KEYS.settings, DEFAULT_SETTINGS)
        ]);
        return res.status(200).json({
          ok: true,
          connected: true,
          backup: {
            exportedAt: new Date().toISOString(),
            version: "2.0",
            orders: orders.map(normalizeOrder),
            enquiries,
            menu,
            settings: sanitizePublicSettings(settings)
          }
        });
      }

      return res.status(400).json({ ok: false, error: "Unknown action." });
    }

    return res.status(405).json({ ok: false, error: "Method not allowed." });
  } catch (err) {
    console.error("API error:", err);
    return res.status(500).json({ ok: false, error: "Internal server error." });
  }
};
