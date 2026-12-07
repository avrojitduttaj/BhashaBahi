# BhashaBahi — SaaS Deployment Guide

## 1. Required Production Environment Variables
All secrets must be injected via your hosting provider's secret manager (never committed to Git):

| Variable | Visibility | Requirement |
|----------|------------|-------------|
| `NODE_ENV` | Server | `production` |
| `APP_ENV` | Server | `production` (disables demo auth automatically) |
| `ALLOW_DEMO_AUTH` | Server | `false` |
| `COOKIE_SECURE` | Server | `true` (requires HTTPS) |
| `SESSION_SECRET` | Secret | Random >= 32 chars |
| `CONTROL_DATABASE_URL` | Secret | PostgreSQL 16 URI for `bhashabahi_control` |
| `DATABASE_ROUTER_MODE` | Server | `database-per-shop` |
| `SECRET_PROVIDER` | Server | `env` (or production secret manager) |
| `RAZORPAY_KEY_ID` | Server | Razorpay Live Key ID |
| `RAZORPAY_KEY_SECRET` | Secret | Razorpay Live Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Secret | Razorpay Webhook Secret |
| `RAZORPAY_PLAN_STARTER_MONTHLY` | Server | Razorpay Plan ID for ₹99/mo |
| `RAZORPAY_PLAN_PLUS_MONTHLY` | Server | Razorpay Plan ID for ₹199/mo |
| `WISPR_FLOW_API_KEY` | Secret | Optional; leave unset to use browser speech + text |

## 2. Database Migration & Provisioning Order
1. Apply `src/lib/db/migrations/control.sql` to `bhashabahi_control`.
2. For each provisioned shop database, apply `src/lib/db/migrations/shop.sql` using that shop's dedicated least-privilege PostgreSQL role.
3. Verify `shop_db_assignments.provisioning_status = 'active'` and `shops.status = 'active'`.

## 3. Pre-Deploy Verification
```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```
Run PostgreSQL integration tests (`RUN_PG_TESTS=true pnpm test`) and Playwright E2E tests against staging before promoting to production.
