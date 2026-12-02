# Suvi's Crazy Kitchen — Premium Full-Stack Vercel Platform (v3.0)

Production-ready food ordering, UPI payment verification, order tracking, and kitchen management platform for **Suvi's Crazy Kitchen** (Wakad, Pune — Namrata Jain).

## Included Files
- `index.html` — Upgraded 6-page boutique web application (Home, Menu, Our Specialty, Party Orders, Contact + Policies, Track Order) + discreet Admin Portal (`· Staff Access` in footer).
- `api/store.js` — Hardened zero-dependency Vercel Serverless API (Upstash Redis cloud persistence, signed `HttpOnly` session cookies, rate limiting, server-side price & MOQ calculation, idempotency duplicate-order prevention, separate order & payment verification states, masked order tracking, CSV/JSON backups).
- `api/catalog.js` — Authoritative server-side menu catalog & default kitchen settings.
- `vercel.json` — Security headers (`HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag: noindex` for `/api/*`) & clean rewrites.
- `robots.txt` & `sitemap.xml` — Local SEO & admin route crawl protection.
- `package.json` — Node 18+ engine declaration.

---

## Required Vercel Configuration (2 Minutes)
1. **Upload all files** (including `api/store.js` and `api/catalog.js`) to your GitHub repo (`suviscrazykitchenfullstack`).
2. In **Vercel Project Settings → Environment Variables**, add:
   - `ADMIN_PASSCODE` — Your private Kitchen Admin passcode (6+ characters; never exposed in frontend code).
   - `SESSION_SECRET` — Any random 32+ character string for signing `HttpOnly` admin session cookies.
3. In **Vercel Storage**, ensure **Upstash Redis** is connected to the project (`UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` are injected automatically).
   - All existing v1 Redis records (`suvis:orders`, `suvis:enquiries`, `suvis:menu`, `suvis:settings`) are preserved and normalized non-destructively!
4. Click **Redeploy** in Vercel.

---

## Optional: Automatic Background WhatsApp Message to Customer
By default, customers get a 1-tap **"Get Copy on My WhatsApp"** button on their order receipt and Namrata gets a 1-tap **"WhatsApp"** confirmation button in Admin (100% free, zero setup).

If you want **fully automatic background WhatsApp messages** sent to the customer's mobile number immediately on checkout, add these two Meta WhatsApp Cloud API variables in **Vercel → Project Settings → Environment Variables**:
- `WHATSAPP_TOKEN` — Meta WhatsApp Cloud API permanent access token.
- `WHATSAPP_PHONE_NUMBER_ID` — Your Meta WhatsApp Business Phone Number ID.
