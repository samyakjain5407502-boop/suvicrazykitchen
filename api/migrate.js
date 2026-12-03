// Suvi's Crazy Kitchen — Non-Destructive, Resumable Legacy Redis Migration
// Migrates legacy JSON-array keys (suvis:orders, suvis:enquiries) into per-record keys + indexes
// without deleting legacy keys. Preserves IDs, private tokens, saved prices, payment states,
// timestamps, and receipt eligibility. Reports duplicate ID conflicts instead of overwriting.

const crypto = require("crypto");
function hashLegacyPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(pin), salt, 64).toString("hex");
  return { salt, hash, updatedAt: new Date().toISOString() };
}


const LEGACY_KEYS = {
  orders: "suvis:orders",
  enquiries: "suvis:enquiries",
  settings: "suvis:settings"
};

const NEW_KEYS = {
  orderPrefix: "suvis:order:",
  ordersIdx: "suvis:orders:idx",
  orderTokPrefix: "suvis:order:tok:",
  phonePrefix: "suvis:phone:",
  deletedOrders: "suvis:deleted:orders",
  enquiryPrefix: "suvis:enquiry:",
  enquiriesIdx: "suvis:enquiries:idx",
  migrationState: "suvis:migration:state",
  migrationConflicts: "suvis:migration:conflicts"
};

const VALID_ORDER_STATUSES = [
  "Pending", "Confirmed", "Preparing", "Ready for Pickup",
  "Picked up", "Delivered", "Completed", "Cancelled"
];
const VALID_PAYMENT_STATUSES = [
  "Awaiting Payment", "Pending Verification", "Verified", "Failed", "Pay on Confirmation"
];

function normalizePhone(raw) {
  return String(raw || "").replace(/\D/g, "").slice(-10);
}

function parseCreatedMs(obj, fallbackOffsetMs) {
  if (obj && obj.createdAt) {
    const t = Date.parse(obj.createdAt);
    if (Number.isFinite(t)) return t;
  }
  return Date.now() - (fallbackOffsetMs || 0);
}

function normalizeLegacyOrder(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || "").trim();
  if (!id) return null;
  const orderStatus = VALID_ORDER_STATUSES.includes(raw.orderStatus)
    ? raw.orderStatus
    : (VALID_ORDER_STATUSES.includes(raw.status) ? raw.status : "Pending");
  let paymentStatus = VALID_PAYMENT_STATUSES.includes(raw.paymentStatus) ? raw.paymentStatus : null;
  if (!paymentStatus) {
    if (raw.paymentMethod === "cod" || raw.paymentMethod === "later") paymentStatus = "Pay on Confirmation";
    else if (raw.upiRef) paymentStatus = "Pending Verification";
    else paymentStatus = "Awaiting Payment";
  }
  const trackingToken = (typeof raw.trackingToken === "string" && raw.trackingToken.length >= 16)
    ? raw.trackingToken
    : crypto.randomBytes(24).toString("base64url");
  return {
    ...raw,
    id,
    trackingToken,
    orderStatus,
    status: orderStatus,
    paymentStatus,
    fulfilmentType: raw.fulfilmentType === "pickup" ? "pickup" : "delivery",
    fulfilledAt: raw.fulfilledAt || null,
    fulfilledAtIst: raw.fulfilledAtIst || "",
    pickupDate: raw.pickupDate || "",
    pickupTime: raw.pickupTime || "",
    kitchenNote: raw.kitchenNote || ""
  };
}

function normalizeLegacyEnquiry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || "").trim();
  if (!id) return null;
  return {
    ...raw,
    id,
    status: raw.status === "Handled" ? "Handled" : "New"
  };
}

/**
 * Safely reads a Redis JSON key. Throws on corrupted/unreadable JSON so callers
 * NEVER treat corrupted data as empty and accidentally overwrite it.
 */
async function readStrictJson(redisCmd, cfg, key) {
  const raw = await redisCmd(cfg, ["GET", key]);
  if (raw === null || raw === undefined) return { exists: false, value: null };
  if (typeof raw !== "string") return { exists: true, value: raw };
  try {
    return { exists: true, value: JSON.parse(raw) };
  } catch (err) {
    throw new Error(`Corrupted JSON in Redis key "${key}": ${err.message}`);
  }
}

/**
 * Runs a repeatable, resumable, non-destructive migration from legacy array keys
 * into per-record keys + sorted-set indexes.
 *
 * Options:
 *   stopAfterOrders (number, optional): for testing interrupted migration resume
 */
async function runLegacyMigration(redisCmd, cfg, opts = {}) {
  const stateRes = await readStrictJson(redisCmd, cfg, NEW_KEYS.migrationState);
  const migState = (stateRes.exists && stateRes.value && typeof stateRes.value === "object")
    ? stateRes.value
    : { startedAt: new Date().toISOString(), ordersProcessed: 0, enquiriesProcessed: 0, completed: false };

  const conflictsRes = await readStrictJson(redisCmd, cfg, NEW_KEYS.migrationConflicts);
  const conflicts = Array.isArray(conflictsRes.value) ? conflictsRes.value : [];

  const report = {
    startedAt: migState.startedAt,
    resumedFrom: { ordersProcessed: migState.ordersProcessed || 0, enquiriesProcessed: migState.enquiriesProcessed || 0 },
    legacyOrdersCount: 0,
    ordersImported: 0,
    ordersSkippedExisting: 0,
    ordersSkippedDeleted: 0,
    orderConflicts: 0,
    legacyEnquiriesCount: 0,
    enquiriesImported: 0,
    enquiriesSkippedExisting: 0,
    enquiryConflicts: 0,
    legacyAdminPinRemoved: false,
    interrupted: false,
    legacyKeysPreserved: true,
    conflicts: []
  };

  // 1. Safely strip legacy settings.adminPin while preserving all other settings
  const settingsRes = await readStrictJson(redisCmd, cfg, LEGACY_KEYS.settings);
  if (settingsRes.exists && settingsRes.value && typeof settingsRes.value === "object" && "adminPin" in settingsRes.value) {
    const legacyPin = String(settingsRes.value.adminPin || "").trim();
    if (legacyPin) {
      const existingAuth = await redisCmd(cfg, ["GET", "suvis:auth"]);
      if (!existingAuth) {
        await redisCmd(cfg, ["SET", "suvis:auth", JSON.stringify(hashLegacyPin(legacyPin))]);
      }
    }
    const cleaned = { ...settingsRes.value };
    delete cleaned.adminPin;
    await redisCmd(cfg, ["SET", LEGACY_KEYS.settings, JSON.stringify(cleaned)]);
    report.legacyAdminPinRemoved = true;
  }

  // 2. Migrate legacy suvis:orders
  const legacyOrdersRes = await readStrictJson(redisCmd, cfg, LEGACY_KEYS.orders);
  if (legacyOrdersRes.exists) {
    if (!Array.isArray(legacyOrdersRes.value)) {
      throw new Error('Legacy key "suvis:orders" is not a JSON array; aborting migration.');
    }
    const legacyOrders = legacyOrdersRes.value;
    report.legacyOrdersCount = legacyOrders.length;

    const seenInRun = new Set();
    let processedThisRun = 0;

    for (let i = 0; i < legacyOrders.length; i++) {
      const ord = normalizeLegacyOrder(legacyOrders[i]);
      if (!ord) continue;

      // Check if deleted in new schema -> NEVER re-import deleted orders!
      const isDeleted = Number(await redisCmd(cfg, ["SISMEMBER", NEW_KEYS.deletedOrders, ord.id])) === 1;
      if (isDeleted) {
        report.ordersSkippedDeleted++;
        continue;
      }

      // Detect duplicate ID inside legacy array -> preserve first record, log conflict
      if (seenInRun.has(ord.id)) {
        const conflictEntry = { type: "order_duplicate_id", id: ord.id, index: i, record: ord, detectedAt: new Date().toISOString() };
        conflicts.push(conflictEntry);
        report.orderConflicts++;
        report.conflicts.push({ type: conflictEntry.type, id: ord.id, index: i });
        await redisCmd(cfg, ["SET", NEW_KEYS.migrationConflicts, JSON.stringify(conflicts)]);
        continue;
      }
      seenInRun.add(ord.id);

      const orderKey = NEW_KEYS.orderPrefix + ord.id;
      const existingRaw = await redisCmd(cfg, ["GET", orderKey]);
      if (existingRaw !== null && existingRaw !== undefined) {
        // Ensure indexes exist even if an earlier run stopped mid-way
        const existingOrd = JSON.parse(existingRaw);
        const score = parseCreatedMs(existingOrd, i * 1000);
        await redisCmd(cfg, ["ZADD", NEW_KEYS.ordersIdx, String(score), existingOrd.id]);
        if (existingOrd.trackingToken) {
          await redisCmd(cfg, ["SET", NEW_KEYS.orderTokPrefix + existingOrd.trackingToken, existingOrd.id]);
        }
        const ph = normalizePhone(existingOrd.customerPhone);
        if (ph.length === 10) {
          await redisCmd(cfg, ["ZADD", `${NEW_KEYS.phonePrefix}${ph}:orders`, String(score), existingOrd.id]);
        }
        report.ordersSkippedExisting++;
      } else {
        const score = parseCreatedMs(ord, i * 1000);
        await redisCmd(cfg, ["SET", orderKey, JSON.stringify(ord)]);
        await redisCmd(cfg, ["ZADD", NEW_KEYS.ordersIdx, String(score), ord.id]);
        await redisCmd(cfg, ["SET", NEW_KEYS.orderTokPrefix + ord.trackingToken, ord.id]);
        const ph = normalizePhone(ord.customerPhone);
        if (ph.length === 10) {
          await redisCmd(cfg, ["ZADD", `${NEW_KEYS.phonePrefix}${ph}:orders`, String(score), ord.id]);
        }
        report.ordersImported++;
      }

      processedThisRun++;
      migState.ordersProcessed = Math.max(migState.ordersProcessed || 0, i + 1);
      await redisCmd(cfg, ["SET", NEW_KEYS.migrationState, JSON.stringify(migState)]);

      if (opts.stopAfterOrders && processedThisRun >= opts.stopAfterOrders) {
        report.interrupted = true;
        return report;
      }
    }
  }

  // 3. Migrate legacy suvis:enquiries
  const legacyEnqRes = await readStrictJson(redisCmd, cfg, LEGACY_KEYS.enquiries);
  if (legacyEnqRes.exists) {
    if (!Array.isArray(legacyEnqRes.value)) {
      throw new Error('Legacy key "suvis:enquiries" is not a JSON array; aborting migration.');
    }
    const legacyEnqs = legacyEnqRes.value;
    report.legacyEnquiriesCount = legacyEnqs.length;
    const seenEnq = new Set();

    for (let i = 0; i < legacyEnqs.length; i++) {
      const enq = normalizeLegacyEnquiry(legacyEnqs[i]);
      if (!enq) continue;

      if (seenEnq.has(enq.id)) {
        const conflictEntry = { type: "enquiry_duplicate_id", id: enq.id, index: i, record: enq, detectedAt: new Date().toISOString() };
        conflicts.push(conflictEntry);
        report.enquiryConflicts++;
        report.conflicts.push({ type: conflictEntry.type, id: enq.id, index: i });
        await redisCmd(cfg, ["SET", NEW_KEYS.migrationConflicts, JSON.stringify(conflicts)]);
        continue;
      }
      seenEnq.add(enq.id);

      const enqKey = NEW_KEYS.enquiryPrefix + enq.id;
      const existingRaw = await redisCmd(cfg, ["GET", enqKey]);
      if (existingRaw !== null && existingRaw !== undefined) {
        report.enquiriesSkippedExisting++;
      } else {
        const score = parseCreatedMs(enq, i * 1000);
        await redisCmd(cfg, ["SET", enqKey, JSON.stringify(enq)]);
        await redisCmd(cfg, ["ZADD", NEW_KEYS.enquiriesIdx, String(score), enq.id]);
        report.enquiriesImported++;
      }
      migState.enquiriesProcessed = Math.max(migState.enquiriesProcessed || 0, i + 1);
      await redisCmd(cfg, ["SET", NEW_KEYS.migrationState, JSON.stringify(migState)]);
    }
  }

  migState.completed = true;
  migState.completedAt = new Date().toISOString();
  await redisCmd(cfg, ["SET", NEW_KEYS.migrationState, JSON.stringify(migState)]);
  return report;
}

module.exports = {
  LEGACY_KEYS,
  NEW_KEYS,
  readStrictJson,
  runLegacyMigration
};
