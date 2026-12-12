# HotelOS & Nexus — Subscription Plans & Payment Gateways Guide

## 1. Product Families & Rate Card

- **HotelOS (Software-Only, Without Devices):**
  - `HOTELOS_PMS_STARTER` — ₹4,999/month (₹47,990.40/year with 20% off), up to 25 rooms
  - `HOTELOS_PMS_GROWTH` — ₹7,999/month (₹76,790.40/year with 20% off), up to 100 rooms
  - `HOTELOS_PMS_ENTERPRISE` — ₹14,999/month (₹1,43,990.40/year with 20% off), unlimited rooms
  - `HOTELOS_POS` — ₹2,999/outlet/month
- **Nexus (Custom Quote, With Devices):**
  - `NEXUS_PMS` — Custom quote with hotel hardware package
  - `NEXUS_POS` — Custom quote with restaurant POS hardware package

---

## 2. Payment Gateway Architecture

### Platform SaaS Subscriptions (Cashfree PG)

- All hotel/restaurant SaaS subscription checkouts, renewals, and upgrades use **Cashfree PG (`cashfree-pg` SDK, API `2026-01-01`)**.
- Configured globally in `apps/backend/.env` (development) or `apps/backend/.env.production` (production):
  ```env
  CASHFREE_APP_ID=...
  CASHFREE_SECRET_KEY=...
  CASHFREE_ENV=sandbox          # development: sandbox TEST* keys
  CASHFREE_WEBHOOK_SECRET=...
  CASHFREE_API_VERSION=2026-01-01
  ```
- **Development vs production keys:** use sandbox `TEST*` app IDs/secrets with `CASHFREE_ENV=sandbox` in development. For production, obtain live credentials from the Cashfree dashboard and set `CASHFREE_ENV=production`. The production env validator (`scripts/validate-production-env.js`) requires `CASHFREE_ENV=production` and rejects any `TEST*` app ID, so sandbox keys can never be shipped live by accident.
- **Webhook registration:** register these URLs on the Cashfree dashboard, using the public API origin (never localhost):
  - `https://api.<BASE_DOMAIN>/api/v1/subscriptions/webhook`
  - `https://api.<BASE_DOMAIN>/api/v1/orders/webhook`
- Webhook endpoint: `POST /api/v1/subscriptions/webhook` (raw-body HMAC-SHA256 verified). `CASHFREE_WEBHOOK_SECRET` is **required** in production (there is no fallback to the app secret) and must match the secret configured on the Cashfree webhook. The handler rejects replays older than 5 minutes and deduplicates retried events.
- **Credential precedence:** Super Admin → **Settings → Payment Gateway (Cashfree)** can store encrypted platform credentials in the database; those values override the env values at runtime. Keep the two sources in sync so the env fallback is valid if the DB record is absent. See `config/platformGateway.js` (`getEffectivePlatformCashfreeConfig`).

### Per-Hotel Guest & Dining Payments (`NONE` / `CASHFREE` / `RAZORPAY`)

- Each hotel/restaurant configures its own internal payment gateway in **Sub-Admin → Billing → Guest & Dining Online Payment Gateway**. Kitchen/receptionist staff can view the masked gateway state in **Kitchen → Billing Settings**, but only the property Sub-Admin may change credentials (which determine where guest payments are routed).
- Credentials are encrypted at rest using AES-256-GCM (`apps/backend/src/shared/services/encryption.service.js`).
- If set to `NONE` (or unconfigured), online payment options (`ONLINE` / `PAY_NOW`) are automatically hidden in the **Guest App** and **Table-Order App**.

---

## 3. Super Admin User Guide

1. **Plans & Limits (`/plans`):** Activate/deactivate plans, adjust monthly price, annual discount %, room/outlet/user/property limits, canonical feature checkboxes, and per-plan **grace days** after expiry.
2. **Offers & Promo Codes (`/offers`):** Create percentage or flat discount codes for Cashfree checkouts.
3. **Leads (`/leads`):** Review contact-form and abandoned-checkout leads, update status/notes, and start an onboarding checkout for a lead.
4. **Onboarding a Hotel & Sub-Admin (`/hotels` → Create Hotel):** Choose PMS/POS plans, billing cycle, and activation mode (`Activate Directly` vs `Sub-Admin Pays via Cashfree`), then send the Sub-Admin invitation.
5. **Nexus Custom Quotes:** In `Manage Subscription`, select `NEXUS_PMS` / `NEXUS_POS`, enter agreed monthly/annual amounts, setup fee, included devices (one per line: `Name | Model | Quantity`), warranty terms, tax and third-party notes, and installation scope.

---

### Super-Admin payment collection

From a hotel's **Subscription & Billing** tab, Super Admin can:

1. **Generate a Cashfree payment link** — creates/reuses a PENDING invoice and returns a shareable link. The subscription activates automatically when the owner pays.
2. **Record an offline/manual payment** — for owners who pay Super Admin directly. Requires a transaction/reference ID, payment mode (cash / UPI / bank transfer / online-recorded-manually), amount and notes. The invoice is marked PAID with `gateway: OFFLINE` and the badge explicitly says it was recorded by Super Admin.
3. **Activate directly** — no invoice (trial/internal use).

### Billing intents

`intent: NEW | RENEW | EXTEND | UPGRADE | DOWNGRADE` is stored on the invoice.

- **EXTEND** keeps the current plans and starts the new term after the current expiry (full price).
- **UPGRADE** applies immediately and credits the unused portion of the current paid period before GST.
- **DOWNGRADE** is paid now but queued: the lower plan starts at the current paid expiry, current features stay until then, and no credit or refund is given. Only cheaper plan combinations are accepted, and only one downgrade can be queued at a time. The expiry worker applies the queued plan; Super Admin can cancel it from the hotel's Subscription & Billing tab.

Webhooks handle SUCCESS, FAILED, CANCELLED, USER_DROPPED and VOID; cancelled/dropped payments mark the invoice VOID instead of leaving it PENDING forever.

### Per-plan grace and deactivation

Each plan has `graceDays` (0–365, set in `/plans`). After the paid `endDate`:

- during the grace window the status is `GRACE`: features remain usable and the owner sees a renewal warning;
- after `endDate + graceDays` the expiry worker sets `EXPIRED`, marks the hotel `INACTIVE`, and emails the owner;
- all tenant APIs then return `SUBSCRIPTION_EXPIRED` with `ownerContact`. Only the owner's SUB_ADMIN Billing/Renew surface remains reachable. Staff, guest, QR and kiosk portals render a friendly renewal screen with the owner's email/phone.
- owners see a 14-day countdown before expiry; Super Admin sees countdown, grace state and "expiring soon" filters on hotels.

### Gateway configuration & test

Super Admin **Settings → Payment Gateway (Cashfree)** stores encrypted platform credentials (with environment variables as fallback). **Test connection** performs a read-only Cashfree order lookup using a deliberately non-existent order ID, so no order or charge is created; a 404 confirms credentials. Results and timestamps are shown in Settings and never include secrets.

---

## 3a. Self-serve HotelOS onboarding (marketing)

Hotel owners and restaurant owners can buy **HOTELOS** plans directly from `/pricing` → `/checkout`; NEXUS (custom hardware plans) remains sales-assisted through `/contact`.

Checkout is a four-step flow: choose plans → owner & property details → review & confirm → pay via Cashfree. One checkout can contain a PMS + POS bundle and up to five properties. The owner creates a password at checkout; the SUB_ADMIN account is created immediately with a bcrypt hash but is **inactive**, and the hotel, subscription, PAID invoices and activation happen only after a verified SUCCESS payment (signed webhook or client verification). Failed, cancelled-by-customer, pending-confirmation and expired sessions leave no live hotel or invoice; the checkout page shows a retry action and abandoned checkouts become Super Admin leads.

Multi-property owners sign in once and switch the active property from the sub-admin sidebar; the scoped JWT is validated centrally against the owner's allow-list on every request.

Endpoints (public, token-scoped): `POST /api/v1/onboarding/quote`, `POST /api/v1/onboarding/checkout`, `GET /api/v1/onboarding/checkout/:token`, `POST /:token/verify`, `POST /:token/retry`, `POST /:token/cancel`. Onboarding orders use the `onb_` prefix and share the signed Cashfree webhook.

---

## 4. Sub-Admin User Guide

1. **Billing & Checkout (`/billing`):** View live usage meters (`Rooms`, `Outlets`, `Users`) and the 14-day expiry countdown, complete pending Cashfree invoices, extend/upgrade/downgrade plans, apply promo codes, and download GST PDF invoices. When a subscription is expired, Billing is the only reachable area so the owner can renew.
2. **Property switcher:** Multi-property owners can switch the active property from the sidebar; access is scoped by a validated JWT.
3. **Outlets (`/outlets`):** Create and manage restaurant/POS outlets within your plan's `maxOutlets` limit.
4. **Property Payment Gateway (`/billing`):** Configure your property's Cashfree or Razorpay keys to accept online payments from guests.
