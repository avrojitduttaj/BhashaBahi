# BhashaBahi — Commercial Launch Checklist

## Technical & Security
- [x] `pnpm typecheck` passes with 0 errors
- [x] `pnpm lint` passes with 0 warnings/errors
- [x] Unit & billing regression tests pass (`pnpm test`)
- [x] Production Next.js build succeeds (`pnpm build`)
- [ ] Real PostgreSQL integration tests pass (`RUN_POSTGRES_TESTS=1 pnpm test`)
- [ ] Playwright E2E suite passes against staging (`E2E_BASE_URL=<staging-url> npx playwright test` with seeded Shop A & Shop B test accounts)
- [ ] `APP_ENV=production`, `NODE_ENV=production`, `ALLOW_DEMO_AUTH=false`, `COOKIE_SECURE=true` verified

## Billing & Razorpay
- [ ] Razorpay KYC & Subscriptions (UPI AutoPay / eMandate / Cards) approved
- [ ] Starter (₹99/mo) and Plus (₹199/mo) plans created in Razorpay Live Dashboard
- [ ] `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and Plan IDs set in production secrets
- [ ] Razorpay Webhook pointing to `https://<domain>/api/billing/webhook` tested with live/test event

## Operations & Legal
- [ ] Managed PostgreSQL backups & Point-in-Time Recovery (PITR) verified
- [ ] Implement and verify trial reminder delivery (Day 23, Day 28, Day 30) and support notification emails via configured transactional email provider
- [ ] `support@bhashabahi.in` inbox active and monitored
- [ ] Terms, Privacy Policy, and Refund Policy reviewed for business entity details
