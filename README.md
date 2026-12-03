# Suvi's Crazy Kitchen — Pre-Order Website (Vercel + Upstash Redis)

Production URL: `https://suviscrazykitchen.vercel.app`  
Kitchen WhatsApp: `+91 9075312314` (`https://wa.me/919075312314`)  
Location: Pristine Prolife Phase 1, Wakad, Pune

## Architecture Overview
- **Zero new npm dependencies** (Node 18+ built-in `crypto` + `fetch`, vanilla JS frontend).
- **WhatsApp without Business API**: No `WHATSAPP_TOKEN` or `WHATSAPP_PHONE_NUMBER_ID` required. All chat, recovery, enquiry, and "Order on WhatsApp" buttons use direct `https://wa.me/919075312314` links with `encodeURIComponent`, synchronous user clicks (no async blocker), and a Copy Order Summary fallback.
- **Per-Record Atomic Redis Storage**: Orders (`suvis:order:<id>`) and enquiries (`suvis:enquiry:<id>`) are stored as individual Redis records indexed by sorted sets (`suvis:orders:idx`, `suvis:enquiries:idx`), phone (`suvis:phone:<phone10>:orders`), and private tracking token (`suvis:track:<token>`). Order creation, unique ID reservation, index writes, and payload-bound idempotency run inside a single atomic Redis Lua script (`EVAL`). Concurrent customer UTR submissions and admin status updates merge only their own fields via separate atomic Lua scripts.
- **Hardened Admin Auth**: Mandatory 32+ char `SESSION_SECRET` (returns HTTP 503 if missing/short; never derived from Redis token), 10+ char admin passcode minimum, owner-authorised first-time setup (`ADMIN_SETUP_TOKEN`), failed-only fail-closed login rate limiter, server-side logout revocation, `suvis:auth:sv` session versioning (Sign Out All Devices), and `change_passcode` requiring `currentPasscode`.
- **Clean History API Routing & Real 404**: `/`, `/menu`, `/specialty`, `/party-orders`, `/contact`, `/track-order`, and `/admin` rewrite to `index.html`; unknown routes serve real HTTP 404 via `404.html`; legacy `#/track-order?t=...` links redirect cleanly while preserving `?t=<token>`.
- **Local QR & Restrictive CSP**: UPI QR codes are generated locally via MIT-licensed `/js/qrcode.min.js` (zero third-party JS CDN).

### Security & Metadata Notes
- **CSP Trade-off (`vercel.json`)**: `script-src` is strictly `'self'` (no `'unsafe-inline'`). `style-src` keeps `'unsafe-inline'` alongside `'self'` and `https://fonts.googleapis.com` to support the embedded `<style>` sheet and dynamic inline layout attributes in `index.html`/`js/app.js`.
- **Structured Data (`sameAs`)**: The `FoodEstablishment` JSON-LD in `index.html` includes `hasMenu` (`https://suviscrazykitchen.vercel.app/menu`). When official social profiles (e.g., Instagram, Facebook, Google Business Profile) are ready, add `"sameAs": ["https://instagram.com/...", "..."]` to the JSON-LD block.

---

## Vercel Environment Variables Checklist

Set these in **Vercel Project → Settings → Environment Variables** (Production & Preview as needed):

| Variable | Required | Value / Rule |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | Yes | Your Upstash Redis REST endpoint URL |
| `UPSTASH_REDIS_REST_TOKEN` | Yes | Your Upstash Redis REST token |
| `SESSION_SECRET` | Yes | Random secret, **at least 32 characters** (e.g. `openssl rand -hex 32`). Admin auth returns HTTP 503 if missing or shorter than 32 chars. |
| `ADMIN_PASSCODE` | Recommended | Strong owner passcode, **at least 10 characters**. Recommended over Redis-stored passcode. |
| `ADMIN_SETUP_TOKEN` | Only if `ADMIN_PASSCODE` is unset | Random one-time setup token (**16+ characters**) required to authorize first-time browser setup (`admin_setup`). Remove after setup if desired. |
| `SITE_URL` | Optional | Defaults to `https://suviscrazykitchen.vercel.app`. Used for canonical links and admin-shared tracking links (request `Origin`/`Host`/`X-Forwarded-*` headers are never trusted). |

> **No WhatsApp Business API credentials needed:** Do **not** set `WHATSAPP_TOKEN` or `WHATSAPP_PHONE_NUMBER_ID`. If old unused WhatsApp API variables exist in Vercel, you may remove them safely.

---

## Redis Backup, Migration, Verification & Rollback Guide

### 1. Pre-Migration Backup (Before Deploying)
1. Sign in to the current Admin Portal (`/admin`) → **Analytics & CSV** → click **Export Full Backup JSON** and save it safely offline.
2. In the Upstash Redis Console, take a snapshot / verify legacy keys (`suvis:orders`, `suvis:enquiries`, `suvis:menu`, `suvis:settings`).
3. Confirm no old Vercel preview or previous production deployment is still receiving writes against the same Upstash Redis database.

### 2. Deploy & Run Idempotent Resumable Migration
1. Set all required Vercel environment variables above (especially `SESSION_SECRET` and `ADMIN_PASSCODE`).
2. Deploy the updated project to Vercel.
3. Sign in to `/admin` and trigger migration via `POST /api/store` with `{ "action": "run_migration" }` (using your authenticated admin session cookie).
   - Migration reads legacy `suvis:orders` and `suvis:enquiries` **without modifying or deleting them**.
   - Preserves original order IDs, private tracking tokens, line items, prices, timestamps, and receipt eligibility.
   - Strips legacy `settings.adminPin` safely from `suvis:settings`.
   - Respects `suvis:deleted:orders` tombstones so deleted orders are not resurrected.
   - Records any duplicate-ID conflicts in `suvis:migration:conflicts` without overwriting existing records.
   - Fails cleanly without partial overwrites if legacy JSON is corrupted.
   - Safe to re-run multiple times or resume after interruption.

### 3. Post-Migration Verification
1. Inspect the `run_migration` response report: confirm `corrupted: false`, `ordersMigrated` + `ordersSkipped` matches your pre-migration backup count, and review `conflicts` (should be empty).
2. In `/admin`, check **Live Orders**, **Party Enquiries**, **Menu & Prices**, and **Analytics & CSV** (`export_backup` now exports `schemaVersion: 2`).
3. Test an existing order's private tracking link (`/track-order?t=<token>`) and a legacy hash link (`/#/track-order?t=<token>`).

### 4. Rollback Plan (Preserving Post-Migration Orders)
Because legacy keys (`suvis:orders`, `suvis:enquiries`) are **never deleted automatically**:
- **If no new orders were placed after cutover:** Simply redeploy the previous Vercel deployment; it will read the untouched legacy `suvis:orders` and `suvis:enquiries` keys immediately.
- **If new orders WERE placed after cutover (preserving post-migration orders):**
  1. **Before switching back**, sign in to `/admin` on the new deployment and run **Export Full Backup JSON** (`action: "export_backup"`). This captures *every* migrated legacy order plus *all* newly created post-migration orders (from `suvis:order:<id>`).
  2. Merge any post-migration orders (those present in the v2 backup JSON but absent from legacy `suvis:orders`) into the legacy `suvis:orders` JSON array in Upstash Redis (and likewise for `suvis:enquiries`), keeping the original pre-migration backup untouched as an archive.
  3. Redeploy the previous Vercel build and verify the merged order count in Admin before reopening pre-orders.
