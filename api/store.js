// Suvi's Crazy Kitchen — Hardened Production Serverless API (Vercel + Upstash Redis)
// Zero external npm dependencies; Node 18+
// - Zero WhatsApp Business API dependency (manual click-to-chat only)
// - Atomic per-record Redis storage via Lua EVAL (zero lost writes, zero array caps)
// - Payload-bound idempotency keys & unique order ID collision regeneration
// - Strict auth: 32+ char SESSION_SECRET, 10+ char passcode, owner-authorised setup,
//   failed-only atomic login rate limiter (fail-closed), server-side session revocation & session versioning
// - Strict menu schema validation, exact variant pricing, malformed JSON -> HTTP 400
// - Fulfilment-aware address validation (Pickup allowed without customer address; Delivery requires address)
// - Fulfilment-gated branded receipt enforcement & privacy-hardened public mobile lookup

const crypto = require("crypto");
const { PICKUP_CONFIG, DEFAULT_SETTINGS, DEFAULT_MENU } = require("./catalog");
const { NEW_KEYS, readStrictJson, runLegacyMigration } = require("./migrate");

const DEFAULT_SITE_URL = "https://suviscrazykitchen.vercel.app";
const KITCHEN_PICKUP_ADDRESS = "Pristine Prolife Phase 1, Wakad, Pune";

const KEYS = {
  menu: "suvis:menu",
  settings: "suvis:settings",
  auth: "suvis:auth",
  sessionSecret: "suvis:auth:session_secret",
  sessionVersion: "suvis:auth:sv",
  revokedPrefix: "suvis:revoked:sid:",
  idemPrefix: "suvis:idem:",
  orderPrefix: NEW_KEYS.orderPrefix,
  ordersIdx: NEW_KEYS.ordersIdx,
  orderTokPrefix: NEW_KEYS.orderTokPrefix,
  phonePrefix: NEW_KEYS.phonePrefix,
  deletedOrders: NEW_KEYS.deletedOrders,
  enquiryPrefix: NEW_KEYS.enquiryPrefix,
  enquiriesIdx: NEW_KEYS.enquiriesIdx
};

const COOKIE_NAME = "sck_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MIN_PASSCODE_LEN = 10;
const MIN_SESSION_SECRET_LEN = 32;

const VALID_ORDER_STATUSES = [
  "Pending", "Confirmed", "Preparing", "Ready for Pickup",
  "Picked up", "Delivered", "Completed", "Cancelled"
];
const ACTIVE_ORDER_STATUSES = ["Pending", "Confirmed", "Preparing", "Ready for Pickup"];
const VALID_PAYMENT_STATUSES = [
  "Awaiting Payment", "Pending Verification", "Verified", "Failed", "Pay on Confirmation"
];
const PUBLIC_STATUS_LABELS = {
  "Pending": "Order received (awaiting kitchen confirmation)",
  "Confirmed": "Confirmed by kitchen",
  "Preparing": "Being prepared",
  "Ready for Pickup": "Ready for pickup",
  "Picked up": "Picked up",
  "Delivered": "Delivered",
  "Completed": "Completed",
  "Cancelled": "Cancelled"
};

// ==================== ATOMIC REDIS LUA SCRIPTS ====================

// Atomic rate-limit increment with expiry on first hit
const LUA_RL_INCR = `
local c = redis.call('INCR', KEYS[1])
if c == 1 then
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
end
return c
`;

// Atomic order creation:
// KEYS: [1]=idemKey, [2]=orderKey, [3]=ordersIdx, [4]=tokKey, [5]=phoneIdx, [6]=deletedOrdersSet
// ARGV: [1]=payloadHash, [2]=orderId, [3]=orderJson, [4]=scoreMs, [5]=idemTtlSec
const LUA_CREATE_ORDER = `
if KEYS[1] ~= '' then
  local existingIdem = redis.call('GET', KEYS[1])
  if existingIdem then
    local ok, parsed = pcall(cjson.decode, existingIdem)
    if ok and parsed and parsed.payloadHash == ARGV[1] then
      local existingOrd = redis.call('GET', 'suvis:order:' .. tostring(parsed.orderId))
      if existingOrd then
        return {'duplicate', existingOrd}
      end
    end
    return {'idem_conflict', ''}
  end
end

if redis.call('EXISTS', KEYS[2]) == 1 or redis.call('SISMEMBER', KEYS[6], ARGV[2]) == 1 then
  return {'id_collision', ''}
end

redis.call('SET', KEYS[2], ARGV[3])
redis.call('ZADD', KEYS[3], tonumber(ARGV[4]), ARGV[2])
redis.call('SET', KEYS[4], ARGV[2])
redis.call('ZADD', KEYS[5], tonumber(ARGV[4]), ARGV[2])

if KEYS[1] ~= '' then
  local idemRecord = cjson.encode({ payloadHash = ARGV[1], orderId = ARGV[2] })
  redis.call('SET', KEYS[1], idemRecord, 'EX', tonumber(ARGV[5]))
end

return {'created', ARGV[3]}
`;

// Atomic customer UTR update (never overwrites concurrent admin fields; never marks Verified)
// KEYS: [1]=orderKey
// ARGV: [1]=upiRef, [2]=updatedAtIso
const LUA_PATCH_ORDER_UTR = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'not_found', ''} end
local ok, ord = pcall(cjson.decode, raw)
if not ok or type(ord) ~= 'table' then return {'corrupt', ''} end
if ord.paymentStatus == 'Verified' then
  return {'already_verified', raw}
end
ord.upiRef = ARGV[1]
ord.paymentStatus = 'Pending Verification'
ord.updatedAt = ARGV[2]
local updated = cjson.encode(ord)
redis.call('SET', KEYS[1], updated)
return {'ok', updated}
`;

// Atomic admin order update (merges only admin-supplied fields; preserves concurrent customer upiRef!)
// KEYS: [1]=orderKey
// ARGV: [1]=patchJson
const LUA_PATCH_ORDER_ADMIN = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'not_found', ''} end
local ok, ord = pcall(cjson.decode, raw)
if not ok or type(ord) ~= 'table' then return {'corrupt', ''} end
local ok2, patch = pcall(cjson.decode, ARGV[1])
if not ok2 or type(patch) ~= 'table' then return {'bad_patch', ''} end

if patch.orderStatus ~= nil then
  ord.orderStatus = patch.orderStatus
  ord.status = patch.orderStatus
  if (patch.orderStatus == 'Delivered' or patch.orderStatus == 'Picked up') and (not ord.fulfilledAt or ord.fulfilledAt == cjson.null or ord.fulfilledAt == '') then
    ord.fulfilledAt = patch.nowIso
    ord.fulfilledAtIst = patch.nowIst
  end
end
if patch.paymentStatus ~= nil then
  ord.paymentStatus = patch.paymentStatus
  if patch.paymentStatus == 'Verified' and (not ord.paymentVerifiedAt or ord.paymentVerifiedAt == cjson.null or ord.paymentVerifiedAt == '') then
    ord.paymentVerifiedAt = patch.nowIso
  end
end
if patch.kitchenNote ~= nil then
  ord.kitchenNote = patch.kitchenNote
end
ord.updatedAt = patch.nowIso
local updated = cjson.encode(ord)
redis.call('SET', KEYS[1], updated)
return {'ok', updated}
`;

// Atomic order deletion + deleted-set tombstone (so migration never re-imports deleted orders)
// KEYS: [1]=orderKey, [2]=ordersIdx, [3]=deletedSet
// ARGV: [1]=orderId
const LUA_DELETE_ORDER = `
local raw = redis.call('GET', KEYS[1])
if raw then
  local ok, ord = pcall(cjson.decode, raw)
  if ok and type(ord) == 'table' then
    if ord.trackingToken and ord.trackingToken ~= '' then
      redis.call('DEL', 'suvis:order:tok:' .. tostring(ord.trackingToken))
    end
    if ord.customerPhone and ord.customerPhone ~= '' then
      redis.call('ZREM', 'suvis:phone:' .. tostring(ord.customerPhone) .. ':orders', ARGV[1])
    end
  end
end
redis.call('DEL', KEYS[1])
redis.call('ZREM', KEYS[2], ARGV[1])
redis.call('SADD', KEYS[3], ARGV[1])
return 1
`;

// Atomic enquiry creation
// KEYS: [1]=enquiryKey, [2]=enquiriesIdx
// ARGV: [1]=enqId, [2]=enqJson, [3]=scoreMs
const LUA_CREATE_ENQUIRY = `
if redis.call('EXISTS', KEYS[1]) == 1 then return {'id_collision', ''} end
redis.call('SET', KEYS[1], ARGV[2])
redis.call('ZADD', KEYS[2], tonumber(ARGV[3]), ARGV[1])
return {'created', ARGV[2]}
`;

// Atomic enquiry status update
// KEYS: [1]=enquiryKey
// ARGV: [1]=status, [2]=updatedAtIso
const LUA_PATCH_ENQUIRY = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'not_found', ''} end
local ok, enq = pcall(cjson.decode, raw)
if not ok or type(enq) ~= 'table' then return {'corrupt', ''} end
enq.status = ARGV[1]
enq.updatedAt = ARGV[2]
local updated = cjson.encode(enq)
redis.call('SET', KEYS[1], updated)
return {'ok', updated}
`;

// ==================== CORE HELPERS ====================

function getValidatedSiteUrl() {
  const raw = String(process.env.SITE_URL || DEFAULT_SITE_URL).trim();
  try {
    const u = new URL(raw);
    const isHttps = u.protocol === "https:";
    const isLocalHttp = u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1");
    if (!isHttps && !isLocalHttp) return DEFAULT_SITE_URL;
    return u.origin;
  } catch (_) {
    return DEFAULT_SITE_URL;
  }
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  return { url: url.replace(/\/+$/, ""), token, configured: Boolean(url && token) };
}

let _cachedRedisSessionSecret = null;
async function getOrInitSessionSecret(cfg) {
  const envSecret = String(process.env.SESSION_SECRET || "").trim();
  if (envSecret.length >= 16) return envSecret;
  if (_cachedRedisSessionSecret) return _cachedRedisSessionSecret;
  if (!cfg) return null;
  const existing = await redisCmd(cfg, ["GET", KEYS.sessionSecret]);
  if (existing && String(existing).length >= 32) {
    _cachedRedisSessionSecret = String(existing);
    return _cachedRedisSessionSecret;
  }
  const generated = crypto.randomBytes(32).toString("hex");
  await redisCmd(cfg, ["SET", KEYS.sessionSecret, generated, "NX"]);
  const finalVal = await redisCmd(cfg, ["GET", KEYS.sessionSecret]);
  _cachedRedisSessionSecret = String(finalVal || generated);
  return _cachedRedisSessionSecret;
}

function getClientIp(req) {
  const fwd = req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"]);
  if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
  return "unknown";
}

function setSecurityHeaders(req, res) {
  const siteOrigin = getValidatedSiteUrl();
  const origin = req.headers && req.headers.origin;
  if (origin && origin === siteOrigin) {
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

async function redisEval(cfg, script, keys, args) {
  return redisCmd(cfg, ["EVAL", script, String(keys.length), ...keys, ...args.map(String)]);
}

async function getJsonSafe(cfg, key, fallback) {
  const res = await readStrictJson(redisCmd, cfg, key);
  return res.exists ? res.value : fallback;
}

async function setJson(cfg, key, value, ttlSec) {
  const str = JSON.stringify(value);
  if (ttlSec) {
    await redisCmd(cfg, ["SET", key, str, "EX", String(ttlSec)]);
  } else {
    await redisCmd(cfg, ["SET", key, str]);
  }
}

async function checkGeneralRateLimit(cfg, bucket, ip, maxRequests, windowSec) {
  const rlKey = `suvis:rl:${bucket}:${ip}`;
  const count = Number(await redisEval(cfg, LUA_RL_INCR, [rlKey], [windowSec]));
  return { allowed: count <= maxRequests, remaining: Math.max(0, maxRequests - count) };
}

// Failed-only atomic login rate limiter (per-IP + bounded global; fail-closed on Redis error!)
const LOGIN_IP_MAX_FAILURES = 5;
const LOGIN_GLOBAL_MAX_FAILURES = 40;
const LOGIN_WINDOW_SEC = 900;

async function checkLoginLockout(cfg, ip) {
  const ipKey = `suvis:rl:login_fail_ip:${ip}`;
  const globalKey = `suvis:rl:login_fail_global`;
  const [ipRaw, globalRaw] = await Promise.all([
    redisCmd(cfg, ["GET", ipKey]),
    redisCmd(cfg, ["GET", globalKey])
  ]);
  const ipCount = Number(ipRaw || 0);
  const globalCount = Number(globalRaw || 0);
  if (ipCount >= LOGIN_IP_MAX_FAILURES || globalCount >= LOGIN_GLOBAL_MAX_FAILURES) {
    return { locked: true, retryAfter: LOGIN_WINDOW_SEC };
  }
  return { locked: false };
}

async function recordLoginFailure(cfg, ip) {
  const ipKey = `suvis:rl:login_fail_ip:${ip}`;
  const globalKey = `suvis:rl:login_fail_global`;
  await Promise.all([
    redisEval(cfg, LUA_RL_INCR, [ipKey], [LOGIN_WINDOW_SEC]),
    redisEval(cfg, LUA_RL_INCR, [globalKey], [LOGIN_WINDOW_SEC])
  ]);
}

async function resetLoginFailure(cfg, ip) {
  const ipKey = `suvis:rl:login_fail_ip:${ip}`;
  await redisCmd(cfg, ["DEL", ipKey]);
}

// ==================== AUTH & SESSION REVOCATION ====================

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

async function getSessionVersion(cfg) {
  const raw = await redisCmd(cfg, ["GET", KEYS.sessionVersion]);
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

async function bumpSessionVersion(cfg) {
  const next = Number(await redisCmd(cfg, ["INCR", KEYS.sessionVersion]));
  if (next === 1) {
    return Number(await redisCmd(cfg, ["INCR", KEYS.sessionVersion]));
  }
  return next;
}

async function getAuthState(cfg) {
  const envPass = String(process.env.ADMIN_PASSCODE || "").trim();
  if (envPass) {
    return { mode: "env", passcode: envPass, setupRequired: false };
  }
  const storedAuth = await getJsonSafe(cfg, KEYS.auth, null);
  if (storedAuth && storedAuth.salt && storedAuth.hash) {
    return { mode: "redis_hash", salt: storedAuth.salt, hash: storedAuth.hash, setupRequired: false };
  }
  const rawSettings = await getJsonSafe(cfg, KEYS.settings, null);
  if (rawSettings && rawSettings.adminPin && String(rawSettings.adminPin).trim()) {
    return { mode: "legacy_pin", pin: String(rawSettings.adminPin).trim(), setupRequired: false };
  }
  return { mode: "none", setupRequired: true };
}

async function verifyPasscode(cfg, input) {
  const auth = await getAuthState(cfg);
  if (auth.mode === "misconfigured") return { ok: false, error: auth.error, setupRequired: false };
  if (auth.setupRequired) return { ok: false, setupRequired: true };
  const candidate = String(input || "").trim();
  if (auth.mode === "env") {
    return { ok: safeEqual(candidate, auth.passcode), setupRequired: false, mode: "env" };
  }
  if (auth.mode === "legacy_pin") {
    const matched = safeEqual(candidate, auth.pin);
    if (matched) {
      // Auto-upgrade legacy PIN into salted scrypt hash in suvis:auth so user keeps their exact password securely
      const hashed = hashPasscode(candidate);
      await setJson(cfg, KEYS.auth, { salt: hashed.salt, hash: hashed.hash, updatedAt: new Date().toISOString() });
    }
    return { ok: matched, setupRequired: false, mode: "redis_hash" };
  }
  const derived = hashPasscode(candidate, auth.salt);
  return { ok: safeEqual(derived.hash, auth.hash), setupRequired: false, mode: "redis_hash" };
}

async function signSession(cfg) {
  const secret = await getOrInitSessionSecret(cfg);
  if (!secret) throw new Error("Unable to initialize session secret.");
  const sv = await getSessionVersion(cfg);
  const sid = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(JSON.stringify({
    role: "admin",
    sid,
    sv,
    exp: Date.now() + SESSION_TTL_MS
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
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

async function decodeSessionCookie(req, cfg) {
  const secret = await getOrInitSessionSecret(cfg);
  if (!secret) return { ok: false, misconfigured: true };
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes(".")) return { ok: false };
  const [payload, sig] = token.split(".");
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqual(sig, expectedSig)) return { ok: false };
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || parsed.role !== "admin" || !parsed.sid || Number(parsed.exp) <= Date.now()) {
      return { ok: false };
    }
    return { ok: true, session: parsed };
  } catch (_) {
    return { ok: false };
  }
}

async function verifySessionCookie(req, cfg) {
  const decoded = await decodeSessionCookie(req, cfg);
  if (!decoded.ok) return decoded;
  const { sid, sv } = decoded.session;
  const [revoked, currentSv] = await Promise.all([
    redisCmd(cfg, ["GET", KEYS.revokedPrefix + sid]),
    getSessionVersion(cfg)
  ]);
  if (revoked !== null && revoked !== undefined) return { ok: false, revoked: true };
  if (Number(sv) !== currentSv) return { ok: false, revoked: true };
  return { ok: true, session: decoded.session };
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

// ==================== SANITIZATION, PICKUP & RECEIPT HELPERS ====================

function sanitizeText(val, maxLen) {
  return String(val || "").replace(/[<>]/g, "").trim().slice(0, maxLen);
}

function normalizePhone(raw) {
  return String(raw || "").replace(/\D/g, "").slice(-10);
}

function sanitizePublicSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  delete merged.adminPin;
  const lead = Number(merged.preOrderLeadHours) || PICKUP_CONFIG.leadHours;
  merged.preOrderLeadHours = lead;
  merged.pickupConfig = { ...PICKUP_CONFIG, leadHours: lead };
  if (!merged.businessHours) merged.businessHours = `${PICKUP_CONFIG.hoursLabel} (Pre-Orders Only)`;
  merged.siteUrl = getValidatedSiteUrl();
  merged.pickupAddress = KITCHEN_PICKUP_ADDRESS;
  return merged;
}

function normalizeOrder(o) {
  if (!o || typeof o !== "object") return o;
  const orderStatus = VALID_ORDER_STATUSES.includes(o.orderStatus)
    ? o.orderStatus
    : (VALID_ORDER_STATUSES.includes(o.status) ? o.status : "Pending");
  let paymentStatus = VALID_PAYMENT_STATUSES.includes(o.paymentStatus) ? o.paymentStatus : null;
  if (!paymentStatus) {
    if (o.paymentMethod === "cod" || o.paymentMethod === "later") paymentStatus = "Pay on Confirmation";
    else if (o.upiRef) paymentStatus = "Pending Verification";
    else paymentStatus = "Awaiting Payment";
  }
  return {
    ...o,
    orderStatus,
    status: orderStatus,
    paymentStatus,
    fulfilmentType: o.fulfilmentType === "pickup" ? "pickup" : "delivery",
    fulfilledAt: o.fulfilledAt || null,
    fulfilledAtIst: o.fulfilledAtIst || "",
    pickupDate: o.pickupDate || "",
    pickupTime: o.pickupTime || "",
    kitchenNote: o.kitchenNote || "",
    trackingToken: o.trackingToken || ""
  };
}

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

function formatIstTimestamp(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj || Date.now());
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true
  }) + " IST";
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

// ==================== STRICT MENU SCHEMA & ITEM VALIDATION ====================

function validateMenuSchema(menu) {
  if (!Array.isArray(menu) || menu.length === 0 || menu.length > 25) {
    return { ok: false, error: "Menu must contain between 1 and 25 categories." };
  }
  const serialized = JSON.stringify(menu);
  if (serialized.length > 200000) {
    return { ok: false, error: "Menu payload exceeds maximum allowed size (200 KB)." };
  }

  const seenCatIds = new Set();
  const seenItemIds = new Set();
  let totalItems = 0;
  const cleanMenu = [];

  for (const cat of menu) {
    if (!cat || typeof cat !== "object") return { ok: false, error: "Each menu category must be an object." };
    const catId = sanitizeText(cat.id, 60);
    const catName = sanitizeText(cat.name, 100);
    if (!catId || !/^[a-z0-9-]+$/i.test(catId)) return { ok: false, error: `Invalid category ID: "${catId}".` };
    if (seenCatIds.has(catId)) return { ok: false, error: `Duplicate category ID: "${catId}".` };
    seenCatIds.add(catId);
    if (!catName) return { ok: false, error: `Category "${catId}" requires a non-empty name.` };
    if (!Array.isArray(cat.items) || cat.items.length > 80) {
      return { ok: false, error: `Category "${catName}" must contain a valid items list.` };
    }

    const cleanItems = [];
    for (const item of cat.items) {
      totalItems++;
      if (totalItems > 200) return { ok: false, error: "Menu cannot exceed 200 total items." };
      if (!item || typeof item !== "object") return { ok: false, error: `Invalid item in category "${catName}".` };
      const itemId = sanitizeText(item.id, 80);
      const itemName = sanitizeText(item.name, 100);
      if (!itemId || !/^[a-z0-9-]+$/i.test(itemId)) return { ok: false, error: `Invalid item ID: "${itemId}".` };
      if (seenItemIds.has(itemId)) return { ok: false, error: `Duplicate item ID: "${itemId}".` };
      seenItemIds.add(itemId);
      if (!itemName) return { ok: false, error: `Item "${itemId}" requires a name.` };
      if (typeof item.available !== "boolean") {
        return { ok: false, error: `Item "${itemName}" must have a boolean "available" field.` };
      }
      if (item.moq !== undefined && item.moq !== null) {
        if (!Number.isInteger(item.moq) || item.moq < 1 || item.moq > 100) {
          return { ok: false, error: `Item "${itemName}" has an invalid MOQ (must be an integer between 1 and 100).` };
        }
      }
      if (!Array.isArray(item.variants) || item.variants.length === 0 || item.variants.length > 10) {
        return { ok: false, error: `Item "${itemName}" must have between 1 and 10 valid portions.` };
      }
      const seenLabels = new Set();
      const cleanVariants = [];
      for (const v of item.variants) {
        if (!v || typeof v !== "object") return { ok: false, error: `Invalid portion for "${itemName}".` };
        const label = sanitizeText(v.label, 40);
        const price = Number(v.price);
        if (!label) return { ok: false, error: `Empty portion label for "${itemName}".` };
        if (seenLabels.has(label.toLowerCase())) return { ok: false, error: `Duplicate portion "${label}" for "${itemName}".` };
        seenLabels.add(label.toLowerCase());
        if (!Number.isFinite(price) || price <= 0 || price > 100000) {
          return { ok: false, error: `Price for "${itemName} (${label})" must be a finite positive number (₹1–₹1,00,000).` };
        }
        cleanVariants.push({ label, price: Math.round(price * 100) / 100 });
      }
      const cleanItem = {
        id: itemId,
        name: itemName,
        note: sanitizeText(item.note, 250),
        available: item.available,
        variants: cleanVariants
      };
      if (item.moq !== undefined && item.moq !== null) cleanItem.moq = item.moq;
      cleanItems.push(cleanItem);
    }

    cleanMenu.push({
      id: catId,
      name: catName,
      short: sanitizeText(cat.short || catName, 60),
      badge: sanitizeText(cat.badge || "", 40),
      blurb: sanitizeText(cat.blurb || "", 200),
      specialty: Boolean(cat.specialty),
      items: cleanItems
    });
  }

  return { ok: true, menu: cleanMenu };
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

  const verified = [];
  let total = 0;

  for (const reqItem of requestedItems) {
    if (!reqItem || typeof reqItem !== "object") {
      return { error: "Invalid item in order. Please re-select your items." };
    }
    const lookupKey = reqItem.itemId || String(reqItem.name || "").toLowerCase();
    const menuItem = index.get(lookupKey);
    if (!menuItem) {
      return { error: `Menu item not found: "${sanitizeText(reqItem.name || reqItem.itemId, 60)}". Please re-select the item and portion.` };
    }
    if (menuItem.available === false) {
      return { error: `${menuItem.name} is currently unavailable.` };
    }
    const requestedLabel = sanitizeText(reqItem.variantLabel || reqItem.label, 40);
    if (!requestedLabel) {
      return { error: `Missing portion for ${menuItem.name}. Please re-select the item and portion.` };
    }
    // NEVER silently fall back to variants[0] on unknown variant label!
    const variant = (menuItem.variants || []).find(v => v.label.toLowerCase() === requestedLabel.toLowerCase());
    if (!variant) {
      return { error: `Portion "${requestedLabel}" is not available for ${menuItem.name}. Please re-select the item and portion.` };
    }
    const qty = Number(reqItem.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      return { error: `Invalid quantity for ${menuItem.name}.` };
    }
    const moq = Number(menuItem.moq) || 1;
    if (qty < moq) {
      return { error: `Minimum order quantity for ${menuItem.name} is ${moq}.` };
    }
    const lineTotal = variant.price * qty;
    total += lineTotal;
    verified.push({
      itemId: menuItem.id,
      name: menuItem.name,
      variantLabel: variant.label,
      label: variant.label,
      price: variant.price,
      qty,
      lineTotal
    });
  }

  return { items: verified, total };
}

function hashOrderPayload(payload) {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

// ==================== PER-RECORD REDIS DATA ACCESS ====================

async function listAllOrders(cfg) {
  const ids = await redisCmd(cfg, ["ZREVRANGE", KEYS.ordersIdx, "0", "-1"]);
  if (!Array.isArray(ids) || !ids.length) return [];
  const raws = await redisCmd(cfg, ["MGET", ...ids.map(id => KEYS.orderPrefix + id)]);
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const raw = Array.isArray(raws) ? raws[i] : null;
    if (!raw) continue;
    try {
      out.push(normalizeOrder(typeof raw === "string" ? JSON.parse(raw) : raw));
    } catch (err) {
      throw new Error(`Corrupted order JSON for "${ids[i]}": ${err.message}`);
    }
  }
  return out;
}

async function listAllEnquiries(cfg) {
  const ids = await redisCmd(cfg, ["ZREVRANGE", KEYS.enquiriesIdx, "0", "-1"]);
  if (!Array.isArray(ids) || !ids.length) return [];
  const raws = await redisCmd(cfg, ["MGET", ...ids.map(id => KEYS.enquiryPrefix + id)]);
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const raw = Array.isArray(raws) ? raws[i] : null;
    if (!raw) continue;
    try {
      out.push(typeof raw === "string" ? JSON.parse(raw) : raw);
    } catch (err) {
      throw new Error(`Corrupted enquiry JSON for "${ids[i]}": ${err.message}`);
    }
  }
  return out;
}

async function findOrderByToken(cfg, token) {
  const orderId = await redisCmd(cfg, ["GET", KEYS.orderTokPrefix + token]);
  if (!orderId) return null;
  const res = await readStrictJson(redisCmd, cfg, KEYS.orderPrefix + String(orderId));
  if (!res.exists || !res.value) return null;
  const ord = normalizeOrder(res.value);
  if (!ord.trackingToken || !safeEqual(ord.trackingToken, token)) return null;
  return ord;
}

async function findLatestActiveOrderByPhone(cfg, phone10) {
  const ids = await redisCmd(cfg, ["ZREVRANGE", `${KEYS.phonePrefix}${phone10}:orders`, "0", "25"]);
  if (!Array.isArray(ids) || !ids.length) return null;
  const raws = await redisCmd(cfg, ["MGET", ...ids.map(id => KEYS.orderPrefix + id)]);
  for (let i = 0; i < ids.length; i++) {
    const raw = Array.isArray(raws) ? raws[i] : null;
    if (!raw) continue;
    const ord = normalizeOrder(typeof raw === "string" ? JSON.parse(raw) : raw);
    if (ACTIVE_ORDER_STATUSES.includes(ord.orderStatus)) return ord;
  }
  return null;
}

// ==================== MAIN REQUEST HANDLER ====================

module.exports = async function handler(req, res) {
  setSecurityHeaders(req, res);

  if (req.method === "OPTIONS") return res.status(200).end();

  const cfg = getRedisConfig();
  if (!cfg.configured) {
    return res.status(503).json({
      ok: false,
      connected: false,
      error: "Database is not configured. Connect Upstash Redis in Vercel Storage."
    });
  }

  const ip = getClientIp(req);

  try {
    // ==================== GET ====================
    if (req.method === "GET") {
      const urlObj = new URL(req.url || "/api/store", "https://localhost");
      const reqType = urlObj.searchParams.get("type") || "public";

      if (reqType === "admin_session") {
        const auth = await getAuthState(cfg);
        const sessCheck = await verifySessionCookie(req, cfg);
        return res.status(200).json({
          ok: true,
          connected: true,
          authenticated: Boolean(sessCheck.ok),
          sessionMisconfigured: Boolean(sessCheck.misconfigured),
          setupRequired: Boolean(auth.setupRequired),
          authMode: auth.mode
        });
      }

      const [menu, rawSettings, auth] = await Promise.all([
        getJsonSafe(cfg, KEYS.menu, null),
        getJsonSafe(cfg, KEYS.settings, null),
        getAuthState(cfg)
      ]);

      return res.status(200).json({
        ok: true,
        connected: true,
        setupRequired: Boolean(auth.setupRequired),
        menu: Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU,
        settings: sanitizePublicSettings(rawSettings)
      });
    }

    // ==================== POST ====================
    if (req.method === "POST") {
      let body;
      if (typeof req.body === "string") {
        try {
          body = JSON.parse(req.body || "{}");
        } catch (_) {
          return res.status(400).json({ ok: false, error: "Invalid JSON request body." });
        }
      } else if (req.body && typeof req.body === "object") {
        body = req.body;
      } else {
        return res.status(400).json({ ok: false, error: "Invalid JSON request body." });
      }
      const { action } = body;

      // 1. Customer Order Creation (Atomic Lua: ID reservation + payload-bound idempotency + indexes)
      if (action === "create_order") {
        const rl = await checkGeneralRateLimit(cfg, "order", ip, 20, 900);
        if (!rl.allowed) {
          res.setHeader("Retry-After", "900");
          return res.status(429).json({ ok: false, error: "Too many order attempts. Please wait a few minutes or chat on WhatsApp." });
        }

        const settings = sanitizePublicSettings(await getJsonSafe(cfg, KEYS.settings, null));
        if (settings.isOpen === false) {
          return res.status(400).json({ ok: false, error: "Kitchen is currently paused for new pre-orders. Please message Namrata on WhatsApp." });
        }

        const rawOrder = body.order || {};
        const customerName = sanitizeText(rawOrder.customerName, 120);
        const phone10 = normalizePhone(rawOrder.customerPhone);
        const fulfilmentType = rawOrder.fulfilmentType === "pickup" ? "pickup" : "delivery";
        const rawAddr = sanitizeText(rawOrder.address, 300);

        if (!customerName || phone10.length !== 10) {
          return res.status(400).json({ ok: false, error: "Please provide a valid name and 10-digit mobile number." });
        }
        if (fulfilmentType === "delivery" && rawAddr.length < 5) {
          return res.status(400).json({ ok: false, error: "Full delivery address is required for Delivery orders." });
        }
        const address = fulfilmentType === "pickup"
          ? (rawAddr || `Self Pickup — ${KITCHEN_PICKUP_ADDRESS}`)
          : rawAddr;

        const nowClock = (process.env.NODE_ENV === "test" && body._testNowIso) ? new Date(body._testNowIso) : new Date();
        const slotCheck = validatePickupSlot(rawOrder.pickupDate, rawOrder.pickupTime, settings, nowClock);
        if (!slotCheck.ok) {
          return res.status(400).json({ ok: false, error: slotCheck.error });
        }

        const liveMenu = await getJsonSafe(cfg, KEYS.menu, null);
        const priced = validateAndPriceItems(rawOrder.items, liveMenu);
        if (priced.error) {
          return res.status(400).json({ ok: false, error: priced.error });
        }

        const paymentMethod = (rawOrder.paymentMethod === "cod" || rawOrder.paymentMethod === "later") ? "cod" : "upi";
        const upiRef = sanitizeText(rawOrder.upiRef, 40).replace(/[^a-zA-Z0-9-]/g, "");
        if (upiRef && (upiRef.length < 6 || upiRef.length > 35)) {
          return res.status(400).json({ ok: false, error: "UPI Reference / UTR must be 6 to 35 alphanumeric characters." });
        }

        const paymentStatus = paymentMethod === "cod"
          ? "Pay on Confirmation"
          : (upiRef ? "Pending Verification" : "Awaiting Payment");

        const note = sanitizeText(rawOrder.note, 300);
        const isJain = Boolean(rawOrder.isJain);
        const idemKey = sanitizeText(body.idempotencyKey, 80);

        // Bind idempotency key strictly to the submitted payload so a different payload NEVER receives a previous private order
        const payloadHash = hashOrderPayload({
          customerName,
          customerPhone: phone10,
          address,
          fulfilmentType,
          pickupDate: slotCheck.pickupDate,
          pickupTime: slotCheck.pickupTime,
          note,
          isJain,
          paymentMethod,
          upiRef,
          items: priced.items.map(i => ({ id: i.itemId, v: i.variantLabel, q: i.qty }))
        });

        const nowIso = nowClock.toISOString();
        const scoreMs = nowClock.getTime();
        const displayTime = nowClock.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric",
          hour: "numeric", minute: "2-digit", hour12: true
        });

        // Support test-only forced ID collision check
        const forcedIds = (process.env.NODE_ENV === "test" && Array.isArray(body._testForceOrderIds))
          ? [...body._testForceOrderIds]
          : [];

        for (let attempt = 0; attempt < 8; attempt++) {
          const orderId = forcedIds.length ? String(forcedIds.shift()) : ("SCK-" + crypto.randomInt(100000, 999999));
          const trackingToken = crypto.randomBytes(24).toString("base64url");
          const cleanOrder = {
            id: orderId,
            trackingToken,
            createdAt: nowIso,
            updatedAt: nowIso,
            time: displayTime,
            customerName,
            customerPhone: phone10,
            address,
            fulfilmentType,
            fulfilledAt: null,
            fulfilledAtIst: "",
            pickupDate: slotCheck.pickupDate,
            pickupTime: slotCheck.pickupTime,
            note,
            isJain,
            paymentMethod,
            upiRef,
            paymentStatus,
            paymentVerifiedAt: null,
            orderStatus: "Pending",
            status: "Pending",
            kitchenNote: "",
            items: priced.items,
            total: priced.total
          };

          const luaRes = await redisEval(
            cfg,
            LUA_CREATE_ORDER,
            [
              idemKey ? (KEYS.idemPrefix + idemKey) : "",
              KEYS.orderPrefix + orderId,
              KEYS.ordersIdx,
              KEYS.orderTokPrefix + trackingToken,
              `${KEYS.phonePrefix}${phone10}:orders`,
              KEYS.deletedOrders
            ],
            [payloadHash, orderId, JSON.stringify(cleanOrder), scoreMs, 86400]
          );

          const statusTag = Array.isArray(luaRes) ? luaRes[0] : "";
          if (statusTag === "id_collision") continue;
          if (statusTag === "idem_conflict") {
            return res.status(409).json({
              ok: false,
              error: "This submission key was already used for a different order. Please refresh your order bag and try again."
            });
          }
          if (statusTag === "duplicate") {
            const existingOrd = normalizeOrder(JSON.parse(luaRes[1]));
            return res.status(200).json({
              ok: true,
              connected: true,
              duplicate: true,
              order: existingOrd,
              privateTrackUrl: `${getValidatedSiteUrl()}/track-order?t=${encodeURIComponent(existingOrd.trackingToken)}`
            });
          }
          if (statusTag === "created") {
            return res.status(200).json({
              ok: true,
              connected: true,
              order: cleanOrder,
              privateTrackUrl: `${getValidatedSiteUrl()}/track-order?t=${encodeURIComponent(cleanOrder.trackingToken)}`
            });
          }
        }
        return res.status(503).json({ ok: false, error: "Could not allocate a unique order ID. Please retry." });
      }

      // 2. Customer UTR Submission (STRICTLY via private tracking token ONLY; atomic Lua merge)
      if (action === "submit_utr") {
        const rl = await checkGeneralRateLimit(cfg, "utr", ip, 15, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many requests. Please try again later." });

        const token = sanitizeText(body.token, 120);
        const upiRef = sanitizeText(body.upiRef, 40).replace(/[^a-zA-Z0-9-]/g, "");
        if (!token || token.length < 16) {
          return res.status(400).json({ ok: false, error: "A valid private tracking token is required to submit a UPI UTR." });
        }
        if (upiRef.length < 6 || upiRef.length > 35) {
          return res.status(400).json({ ok: false, error: "UPI Reference / UTR must be 6 to 35 alphanumeric characters." });
        }

        const ord = await findOrderByToken(cfg, token);
        if (!ord) return res.status(404).json({ ok: false, error: "Order not found for this private tracking link." });

        const luaRes = await redisEval(
          cfg,
          LUA_PATCH_ORDER_UTR,
          [KEYS.orderPrefix + ord.id],
          [upiRef, new Date().toISOString()]
        );
        const tag = Array.isArray(luaRes) ? luaRes[0] : "";
        if (tag === "not_found") return res.status(404).json({ ok: false, error: "Order not found." });
        if (tag === "corrupt") return res.status(500).json({ ok: false, error: "Stored order data is unreadable." });
        const updatedOrd = normalizeOrder(JSON.parse(luaRes[1]));
        return res.status(200).json({
          ok: true,
          connected: true,
          orderStatus: updatedOrd.orderStatus,
          paymentStatus: updatedOrd.paymentStatus,
          paymentLabel: getReceiptPaymentLabel(updatedOrd.paymentStatus)
        });
      }

      // 3A. Private One-Tap Order Tracking (Scoped strictly to the single order matching private token)
      if (action === "track_private") {
        const rl = await checkGeneralRateLimit(cfg, "track_priv", ip, 40, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many tracking requests. Please wait a few minutes." });

        const token = sanitizeText(body.token, 120);
        if (!token || token.length < 16) {
          return res.status(400).json({ ok: false, error: "Invalid private tracking link." });
        }

        const ord = await findOrderByToken(cfg, token);
        if (!ord) return res.status(404).json({ ok: false, error: "Order not found for this private tracking link." });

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

      // 3A-ii. Fulfilment-Gated Final Receipt Endpoint
      if (action === "get_receipt") {
        const rl = await checkGeneralRateLimit(cfg, "receipt", ip, 40, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many receipt requests. Please wait a few minutes." });

        const token = sanitizeText(body.token, 120);
        if (!token || token.length < 16) {
          return res.status(400).json({ ok: false, error: "Invalid private tracking link." });
        }

        const ord = await findOrderByToken(cfg, token);
        if (!ord) return res.status(404).json({ ok: false, error: "Order not found." });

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

      // 3B. Public Mobile-Only Basic Tracking (STRICT PRIVACY: Latest Active Kitchen Status ONLY!)
      if (action === "track_order") {
        const rl = await checkGeneralRateLimit(cfg, "track", ip, 25, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many tracking requests. Please wait a few minutes." });

        const phoneFull = normalizePhone(body.phone || body.customerPhone);
        if (phoneFull.length !== 10) {
          return res.status(400).json({ ok: false, error: "Please enter a valid 10-digit mobile number." });
        }

        const latestActive = await findLatestActiveOrderByPhone(cfg, phoneFull);
        if (!latestActive) {
          return res.status(200).json({
            ok: true,
            connected: true,
            found: false,
            message: "No active order was found for this mobile number."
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

      // 4. Customer Party Enquiry (Atomic per-record Redis storage; zero 400 cap)
      if (action === "create_enquiry") {
        const rl = await checkGeneralRateLimit(cfg, "enquiry", ip, 10, 900);
        if (!rl.allowed) return res.status(429).json({ ok: false, error: "Too many enquiries. Please message us on WhatsApp." });

        const raw = body.enquiry || {};
        const name = sanitizeText(raw.name, 120);
        const phone = normalizePhone(raw.phone);
        if (!name || phone.length !== 10) {
          return res.status(400).json({ ok: false, error: "Valid name and 10-digit mobile number are required." });
        }

        const now = new Date();
        for (let attempt = 0; attempt < 6; attempt++) {
          const id = "PE-" + crypto.randomInt(10000, 99999);
          const cleanEnq = {
            id,
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
            time: now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
            name,
            phone,
            occasion: sanitizeText(raw.occasion, 80) || "Society Party",
            guests: sanitizeText(raw.guests, 40) || "To be discussed",
            dishes: sanitizeText(raw.dishes, 400) || "Mixed Menu",
            status: "New"
          };
          const luaRes = await redisEval(
            cfg,
            LUA_CREATE_ENQUIRY,
            [KEYS.enquiryPrefix + id, KEYS.enquiriesIdx],
            [id, JSON.stringify(cleanEnq), now.getTime()]
          );
          if (Array.isArray(luaRes) && luaRes[0] === "created") {
            return res.status(200).json({ ok: true, connected: true, enquiry: cleanEnq });
          }
        }
        return res.status(503).json({ ok: false, error: "Could not save enquiry. Please retry." });
      }

      // 5. Owner-Authorised First-Time Admin Passcode Setup (Requires ADMIN_SETUP_TOKEN env var + 10+ char passcode)
      if (action === "admin_setup") {
        await getOrInitSessionSecret(cfg);
        const setupTokenEnv = String(process.env.ADMIN_SETUP_TOKEN || "").trim();
        if (setupTokenEnv.length < 16) {
          return res.status(403).json({ ok: false, error: "First-time setup is locked. Set ADMIN_PASSCODE (recommended) or ADMIN_SETUP_TOKEN in Vercel Environment Variables." });
        }
        const suppliedToken = String(body.setupToken || "").trim();
        if (!safeEqual(suppliedToken, setupTokenEnv)) {
          return res.status(403).json({ ok: false, error: "Invalid setup authorization token." });
        }

        const auth = await getAuthState(cfg);
        if (!auth.setupRequired) {
          return res.status(403).json({ ok: false, error: "Admin passcode is already configured." });
        }
        const passcode = String(body.passcode || "").trim();
        if (passcode.length < MIN_PASSCODE_LEN || passcode.length > 64) {
          return res.status(400).json({ ok: false, error: `Passcode must be between ${MIN_PASSCODE_LEN} and 64 characters.` });
        }
        const hashed = hashPasscode(passcode);
        await setJson(cfg, KEYS.auth, { ...hashed, updatedAt: new Date().toISOString() });
        const token = await signSession(cfg);
        setSessionCookie(req, res, token);
        return res.status(200).json({ ok: true, connected: true, authenticated: true });
      }

      // 6. Admin Login (Failed-only atomic rate limiter + strict 32-char SESSION_SECRET + reset on success)
      if (action === "admin_login") {
        await getOrInitSessionSecret(cfg);
        const lock = await checkLoginLockout(cfg, ip);
        if (lock.locked) {
          res.setHeader("Retry-After", String(lock.retryAfter));
          return res.status(429).json({ ok: false, error: "Too many failed login attempts. Please wait 15 minutes before trying again." });
        }

        const result = await verifyPasscode(cfg, body.passcode);
        if (result.error) {
          return res.status(503).json({ ok: false, error: result.error });
        }
        if (result.setupRequired) {
          return res.status(403).json({ ok: false, setupRequired: true, error: "Admin passcode not configured yet. Set ADMIN_PASSCODE in Vercel or complete owner-authorised setup." });
        }
        if (!result.ok) {
          await recordLoginFailure(cfg, ip);
          return res.status(401).json({ ok: false, error: "Invalid admin passcode." });
        }

        // Reset this IP's failure counter on successful login
        await resetLoginFailure(cfg, ip);
        const token = await signSession(cfg);
        setSessionCookie(req, res, token);
        return res.status(200).json({ ok: true, connected: true, authenticated: true, authMode: result.mode });
      }

      // 7. Admin Logout (Server-side session revocation!)
      if (action === "admin_logout") {
        const decoded = await decodeSessionCookie(req, cfg);
        if (decoded.ok && decoded.session && decoded.session.sid) {
          const remainingSec = Math.max(60, Math.ceil((Number(decoded.session.exp) - Date.now()) / 1000));
          await redisCmd(cfg, ["SET", KEYS.revokedPrefix + decoded.session.sid, "1", "EX", String(remainingSec)]);
        }
        clearSessionCookie(req, res);
        return res.status(200).json({ ok: true, connected: true, authenticated: false });
      }

      // ==================== PROTECTED ADMIN ROUTES ====================
      const sessCheck = await verifySessionCookie(req, cfg);
      if (sessCheck.misconfigured) {
        return res.status(503).json({ ok: false, error: `Server auth misconfigured: SESSION_SECRET (${MIN_SESSION_SECRET_LEN}+ chars) is required.` });
      }
      if (!sessCheck.ok) {
        return res.status(401).json({ ok: false, error: "Unauthorized. Please sign in to the Kitchen Admin Portal." });
      }

      if (action === "admin_sync") {
        const [orders, enquiries, menu, settings] = await Promise.all([
          listAllOrders(cfg),
          listAllEnquiries(cfg),
          getJsonSafe(cfg, KEYS.menu, null),
          getJsonSafe(cfg, KEYS.settings, null)
        ]);
        return res.status(200).json({
          ok: true,
          connected: true,
          orders,
          enquiries,
          menu: Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU,
          settings: sanitizePublicSettings(settings)
        });
      }

      if (action === "update_order") {
        const orderId = sanitizeText(body.orderId, 40);
        if (!orderId) return res.status(400).json({ ok: false, error: "Order ID is required." });

        const nowClock = (process.env.NODE_ENV === "test" && body._testNowIso) ? new Date(body._testNowIso) : new Date();
        const patch = {
          nowIso: nowClock.toISOString(),
          nowIst: formatIstTimestamp(nowClock)
        };
        if (body.orderStatus !== undefined) {
          if (!VALID_ORDER_STATUSES.includes(body.orderStatus)) {
            return res.status(400).json({ ok: false, error: "Invalid order status." });
          }
          patch.orderStatus = body.orderStatus;
        }
        if (body.paymentStatus !== undefined) {
          if (!VALID_PAYMENT_STATUSES.includes(body.paymentStatus)) {
            return res.status(400).json({ ok: false, error: "Invalid payment status." });
          }
          patch.paymentStatus = body.paymentStatus;
        }
        if (typeof body.kitchenNote === "string") {
          patch.kitchenNote = sanitizeText(body.kitchenNote, 200);
        }

        const luaRes = await redisEval(cfg, LUA_PATCH_ORDER_ADMIN, [KEYS.orderPrefix + orderId], [JSON.stringify(patch)]);
        const tag = Array.isArray(luaRes) ? luaRes[0] : "";
        if (tag === "not_found") return res.status(404).json({ ok: false, error: "Order not found." });
        if (tag !== "ok") return res.status(500).json({ ok: false, error: "Could not update order record." });
        return res.status(200).json({ ok: true, connected: true, order: normalizeOrder(JSON.parse(luaRes[1])) });
      }

      if (action === "delete_order") {
        const orderId = sanitizeText(body.orderId, 40);
        if (!orderId) return res.status(400).json({ ok: false, error: "Order ID is required." });
        await redisEval(cfg, LUA_DELETE_ORDER, [KEYS.orderPrefix + orderId, KEYS.ordersIdx, KEYS.deletedOrders], [orderId]);
        return res.status(200).json({ ok: true, connected: true });
      }

      if (action === "update_enquiry") {
        const enquiryId = sanitizeText(body.enquiryId, 40);
        const status = body.status === "Handled" ? "Handled" : "New";
        const luaRes = await redisEval(cfg, LUA_PATCH_ENQUIRY, [KEYS.enquiryPrefix + enquiryId], [status, new Date().toISOString()]);
        const tag = Array.isArray(luaRes) ? luaRes[0] : "";
        if (tag === "not_found") return res.status(404).json({ ok: false, error: "Enquiry not found." });
        if (tag !== "ok") return res.status(500).json({ ok: false, error: "Could not update enquiry." });
        return res.status(200).json({ ok: true, connected: true, enquiry: JSON.parse(luaRes[1]) });
      }

      if (action === "save_menu") {
        const check = validateMenuSchema(body.menu);
        if (!check.ok) {
          return res.status(400).json({ ok: false, error: check.error });
        }
        await setJson(cfg, KEYS.menu, check.menu);
        return res.status(200).json({ ok: true, connected: true, menu: check.menu });
      }

      if (action === "save_settings") {
        if (!body.settings || typeof body.settings !== "object") {
          return res.status(400).json({ ok: false, error: "Invalid settings." });
        }
        const cleanSettings = {
          upiId: sanitizeText(body.settings.upiId, 80) || DEFAULT_SETTINGS.upiId,
          payeeName: sanitizeText(body.settings.payeeName, 80) || DEFAULT_SETTINGS.payeeName,
          whatsappPhone: normalizePhone(body.settings.whatsappPhone).length === 10
            ? "91" + normalizePhone(body.settings.whatsappPhone)
            : DEFAULT_SETTINGS.whatsappPhone,
          isOpen: body.settings.isOpen !== false,
          businessHours: sanitizeText(body.settings.businessHours, 100) || DEFAULT_SETTINGS.businessHours,
          holidayNotice: sanitizeText(body.settings.holidayNotice, 220),
          preOrderLeadHours: Math.max(1, Math.min(72, Number(body.settings.preOrderLeadHours) || 4)),
          notice: sanitizeText(body.settings.notice, 220) || DEFAULT_SETTINGS.notice
        };
        await setJson(cfg, KEYS.settings, cleanSettings);
        return res.status(200).json({ ok: true, connected: true, settings: sanitizePublicSettings(cleanSettings) });
      }

      if (action === "change_passcode") {
        if (process.env.ADMIN_PASSCODE) {
          return res.status(400).json({ ok: false, error: "Passcode is managed via Vercel ADMIN_PASSCODE environment variable. Update it in Vercel Settings and redeploy." });
        }
        const currentPasscode = String(body.currentPasscode || "").trim();
        const newPasscode = String(body.newPasscode || "").trim();
        if (!currentPasscode) {
          return res.status(400).json({ ok: false, error: "Current admin passcode is required." });
        }
        const checkCurrent = await verifyPasscode(cfg, currentPasscode);
        if (!checkCurrent.ok) {
          return res.status(401).json({ ok: false, error: "Current admin passcode is incorrect." });
        }
        if (newPasscode.length < MIN_PASSCODE_LEN || newPasscode.length > 64) {
          return res.status(400).json({ ok: false, error: `New passcode must be between ${MIN_PASSCODE_LEN} and 64 characters.` });
        }
        const hashed = hashPasscode(newPasscode);
        await setJson(cfg, KEYS.auth, { ...hashed, updatedAt: new Date().toISOString() });
        // Revoke all previous sessions by bumping session version, then issue a fresh session for current admin
        await bumpSessionVersion(cfg);
        const freshToken = await signSession(cfg);
        setSessionCookie(req, res, freshToken);
        return res.status(200).json({ ok: true, connected: true, sessionsRevoked: true });
      }

      if (action === "revoke_all_sessions") {
        const sv = await bumpSessionVersion(cfg);
        clearSessionCookie(req, res);
        return res.status(200).json({ ok: true, connected: true, sessionVersion: sv });
      }

      if (action === "run_migration") {
        const stopAfter = (process.env.NODE_ENV === "test" && body._testStopAfterOrders) ? Number(body._testStopAfterOrders) : 0;
        const report = await runLegacyMigration(redisCmd, cfg, { stopAfterOrders: stopAfter });
        return res.status(200).json({ ok: true, connected: true, report });
      }

      if (action === "export_backup") {
        const [orders, enquiries, menu, settings] = await Promise.all([
          listAllOrders(cfg),
          listAllEnquiries(cfg),
          getJsonSafe(cfg, KEYS.menu, null),
          getJsonSafe(cfg, KEYS.settings, null)
        ]);
        return res.status(200).json({
          ok: true,
          connected: true,
          backup: {
            exportedAt: new Date().toISOString(),
            schemaVersion: 2,
            counts: { orders: orders.length, enquiries: enquiries.length },
            settings: sanitizePublicSettings(settings),
            menu: Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU,
            orders,
            enquiries
          }
        });
      }

      return res.status(400).json({ ok: false, error: `Unknown action: ${sanitizeText(action, 40)}` });
    }

    return res.status(405).json({ ok: false, error: "Method not allowed." });
  } catch (err) {
    console.error("Store API Error:", err.message);
    return res.status(503).json({ ok: false, connected: false, error: "Service temporarily unavailable. Please try again." });
  }
};
