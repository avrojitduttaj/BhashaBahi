# BhashaBahi — Billing Security

## 1. Core Security Controls
1. **Server-Side Price & Plan Validation:** `/api/billing/checkout` accepts only `planKey` (`"starter"` | `"plus"`) and resolves the Razorpay `plan_id` and integer-paise price from `PLAN_CATALOGUE` on the server.
2. **Never Trust Client Redirects:** Checkout success redirects or client callbacks are never treated as proof of payment. Subscription activation and invoice recording occur only after verified Razorpay webhooks.
3. **Raw-Body Webhook Signature Verification:** `/api/billing/webhook` reads the exact raw request string (`await req.text()`) before JSON parsing and verifies `x-razorpay-signature` using HMAC-SHA256 and `crypto.timingSafeEqual` against `RAZORPAY_WEBHOOK_SECRET`.
4. **Webhook Idempotency:** Every processed event ID (`x-razorpay-event-id`, or SHA-256 payload hash fallback) is recorded in `billing_events` with a `UNIQUE (event_id)` constraint inside a PostgreSQL transaction (`FOR UPDATE` row lock on `subscriptions`). Duplicate deliveries are safely ignored.
5. **Owner-Only Billing Actions:** `/api/billing/checkout` and `/api/billing/cancel` enforce `ctx.role === "owner"` via `resolveTenantContext` plus `isSameOriginRequest` CSRF checks and per-shop rate limiting.
6. **Zero Raw Payment Data:** BhashaBahi never collects, transmits, logs, or stores raw card numbers, CVVs, UPI PINs, or banking passwords.
