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
- Configured globally in `apps/backend/.env`:
  ```env
  CASHFREE_APP_ID=...
  CASHFREE_SECRET_KEY=...
  CASHFREE_ENV=sandbox # or production
  CASHFREE_WEBHOOK_SECRET=...
  CASHFREE_API_VERSION=2026-01-01
  ```
- Webhook endpoint: `POST /api/v1/subscriptions/webhook` (raw-body HMAC-SHA256 verified). `CASHFREE_WEBHOOK_SECRET` is **required** in production (there is no fallback to the app secret). The handler rejects replays older than 5 minutes and deduplicates retried events.

### Per-Hotel Guest & Dining Payments (`NONE` / `CASHFREE` / `RAZORPAY`)

- Each hotel/restaurant configures its own internal payment gateway in **Sub-Admin → Billing → Guest & Dining Online Payment Gateway**. Kitchen/receptionist staff can view the masked gateway state in **Kitchen → Billing Settings**, but only the property Sub-Admin may change credentials (which determine where guest payments are routed).
- Credentials are encrypted at rest using AES-256-GCM (`apps/backend/src/shared/services/encryption.service.js`).
- If set to `NONE` (or unconfigured), online payment options (`ONLINE` / `PAY_NOW`) are automatically hidden in the **Guest App** and **Table-Order App**.

---

## 3. Super Admin User Guide

1. **Plan Catalog & Limits (`/subscriptions` → Plan Catalog):** Activate/deactivate plans, adjust monthly price, annual discount %, room/outlet/user/property limits, and feature keys.
2. **Offers & Promo Codes (`/subscriptions` → Offers):** Create percentage or flat discount codes for Cashfree checkouts.
3. **Onboarding a Hotel & Sub-Admin (`/hotels` → Create Hotel):** Choose PMS/POS plans, billing cycle, and activation mode (`Activate Directly` vs `Sub-Admin Pays via Cashfree`), then send the Sub-Admin invitation.
4. **Nexus Custom Quotes:** In `Manage Subscription`, select `NEXUS_PMS` / `NEXUS_POS`, enter agreed monthly/annual amounts, setup fee, included devices (one per line: `Name | Model | Quantity`), warranty terms, tax and third-party notes, and installation scope.

---

### Super-Admin payment collection

From a hotel's **Subscription & Billing** tab, Super Admin can:

1. **Generate a Cashfree payment link** — creates/reuses a PENDING invoice and returns a shareable link. The subscription activates automatically when the owner pays.
2. **Record an offline/manual payment** — for owners who pay Super Admin directly. Requires a transaction/reference ID, payment mode (cash / UPI / bank transfer / online-recorded-manually), amount and notes. The invoice is marked PAID with `gateway: OFFLINE` and the badge explicitly says it was recorded by Super Admin.
3. **Activate directly** — no invoice (trial/internal use).

### Billing intents

`intent: NEW | RENEW | EXTEND | UPGRADE` is stored on the invoice. **EXTEND** keeps the current plans and starts the new term after the current expiry (full price). **UPGRADE** applies immediately and credits the unused portion of the current paid period before GST. Webhooks handle SUCCESS, FAILED, CANCELLED, USER_DROPPED and VOID; cancelled/dropped payments mark the invoice VOID instead of leaving it PENDING forever.

---

## 4. Sub-Admin User Guide

1. **Billing & Checkout (`/billing`):** View live usage meters (`Rooms`, `Outlets`, `Users`), complete pending Cashfree invoices, upgrade plans, apply promo codes, and download GST PDF invoices.
2. **Outlets (`/outlets`):** Create and manage restaurant/POS outlets within your plan's `maxOutlets` limit.
3. **Property Payment Gateway (`/billing`):** Configure your property's Cashfree or Razorpay keys to accept online payments from guests.
