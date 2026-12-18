# BhashaBahi — SaaS Architecture

## 1. High-Level System Topology

BhashaBahi uses a **Control-Plane + Database-per-Shop** multi-tenant architecture:

- **Public Marketing & Auth Surface (Next.js App Router):**
  - Public routes (`/`, `/features`, `/how-it-works`, `/pricing`, `/demo`, `/faq`, `/about`, `/contact`, `/terms`, `/privacy`, `/refund-policy`) render without requiring a shop session.
  - `/demo` runs in an **isolated client-side sandbox** backed by deterministic fictional data (`src/lib/demo/fictional-shop.ts`). It never queries or mutates any PostgreSQL shop database.
  - `/login` and `/signup` authenticate or onboard shopkeepers via `/api/auth/session` and `/api/auth/signup`.
- **Authenticated Shop Counter (`/dashboard`, `/voice`, `/customers`, `/stock`, `/transactions`, `/settings`, `/settings/billing`):**
  - Protected by `AuthenticatedPageShell` on the client and `getServerSession()` + `resolveTenantContext()` on every API route.
  - Every shop operational query routes strictly to that shop's isolated PostgreSQL database.
- **Control Plane (`bhashabahi_control`):**
  - Stores platform-level identity, tenancy, and commercial state:
    - `users`, `shops`, `shop_memberships`, `shop_db_assignments`, `platform_audit_logs`
    - `subscriptions` (plan key, status, trial window, current billing period, Razorpay IDs, cancel-at-period-end flag)
    - `billing_events` (webhook event ID uniqueness for idempotency, payload hash, processing status)
    - `billing_invoices` (server-recorded invoice history in integer paise)
    - `contact_inquiries` (support/contact form submissions)
    - `notification_logs` (idempotent trial reminder tracking)
- **Billing & Entitlement Layer (`src/lib/billing/`):**
  - `plans.ts`: Server-controlled pricing catalogue (`starter` = 9900 paise/month, `plus` = 19900 paise/month, 30-day free trial) and feature entitlements. Client-submitted prices or plan flags are never trusted.
  - `subscriptions.ts`: Server-side trial lifecycle, subscription state transitions, entitlement checks, and read-only grace/export guarantees upon expiry.
  - `razorpay.ts`: Modular Razorpay Subscriptions API client and HMAC-SHA256 webhook signature verifier.

---

## 2. Tenant Isolation & Provisioning

1. **Session Authority:** `bhashabahi_session` is an HTTP-only, `SameSite=Lax`, HMAC-SHA256 signed cookie containing `{ userId, shopId, exp }`.
2. **Fail-Closed Routing:** Every shop API route calls `resolveTenantContext({ userId, shopId, action })` which verifies:
   - Active user in `users`
   - Non-revoked membership in `shop_memberships`
   - Role permission (`owner`, `manager`, `staff`)
   - Active shop in `shops`
   - Active DB assignment in `shop_db_assignments`
   - Server-side database URL resolution via `SecretProvider`
3. **Safe Shop Provisioning (`/api/auth/signup`):**
   - Validates input with Zod, hashes password with `scrypt`, creates `users`, `shops`, `shop_memberships` (`owner`), and a 30-day `trialing` record in `subscriptions` inside a control-plane transaction.
   - Records `shop_db_assignments` (`pending` -> `active` once shop DB is provisioned or assigned). In environments without `CREATEDB` superuser privileges (e.g., managed Postgres with pre-provisioned tenant slots or local dev), provisioning fails cleanly with an explicit recoverable error rather than leaving partial orphaned accounts.

---

## 3. Billing & Trial State Machine

- `trialing`: Activated on signup for 30 days (`trial_ends_at = NOW() + INTERVAL '30 days'`). Full Starter/Plus evaluation access as configured, with visible countdown banner and reminder schedule (Day 23, Day 28, Day 30).
- `active`: Paid subscription confirmed by Razorpay webhook (`subscription.activated` / `subscription.charged`).
- `past_due`: Payment failed (`subscription.halted` / `payment.failed`); shopkeeper retains read and export access while prompted to update payment method.
- `cancelled`: User requested cancellation; access continues until `current_period_end`, then transitions to `expired`.
- `expired`: Trial ended without active subscription or cancelled period ended. **Data-first guarantee:** Shopkeepers are never locked out of viewing their existing financial records and can request a full data export via the Contact page's `"Data Export / Deletion Request"` topic; creating new transactions is blocked until a plan is activated.

---

## 4. Security Boundaries

- **No Client Trust:** Plan prices, trial end dates, and entitlements are computed exclusively on the server.
- **Webhook Verification:** `/api/billing/webhook` verifies `x-razorpay-signature` using `crypto.timingSafeEqual` against `RAZORPAY_WEBHOOK_SECRET` on the raw request body, and deduplicates `x-razorpay-event-id` via `billing_events`.
- **No Raw Payment Secrets:** Card numbers, CVVs, UPI PINs, and banking passwords are never collected, logged, or stored by BhashaBahi.
- **No Fake Production Payments:** Missing Razorpay credentials in production fail closed with `503 Service Unavailable` and clear setup instructions.
