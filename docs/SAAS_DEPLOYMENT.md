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
| `SECRET_PROVIDER` | Server | `env` (current implementation uses `EnvSecretProvider`, which requires `env:` references injected via process environment variables; any alternative secret manager requires implementing its `SecretProvider` adapter first) |
| `RAZORPAY_KEY_ID` | Server | Razorpay Live Key ID |
| `RAZORPAY_KEY_SECRET` | Secret | Razorpay Live Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Secret | Razorpay Webhook Secret |
| `RAZORPAY_PLAN_STARTER_MONTHLY` | Server | Razorpay Plan ID for ₹99/mo |
| `RAZORPAY_PLAN_PLUS_MONTHLY` | Server | Razorpay Plan ID for ₹199/mo |
| `WISPR_FLOW_API_KEY` | Secret | Optional; leave unset to use browser speech + text |

## 2. Database Migration & Per-Shop Provisioning Order
1. Apply `src/lib/db/migrations/control.sql` to `bhashabahi_control`.
2. For each newly signed-up shop (`shops.status = 'provisioning'`, `shop_db_assignments.provisioning_status = 'pending'`):
   - Create a dedicated least-privilege PostgreSQL role (no `SUPERUSER`, no `CREATEDB`, no `CREATEROLE`, no `BYPASSRLS`) and its isolated database (`bhashabahi_<shop_id>`).
   - Set the process environment variable matching `shop_db_assignments.secret_ref` (for `env:SHOP_DB_SECRET_<SHOP_ID>`, set `SHOP_DB_SECRET_<SHOP_ID>=postgresql://...` using the dedicated role's credentials).
   - Apply `src/lib/db/migrations/shop.sql` to that shop's database using the dedicated least-privilege role.
   - Activate the assignment and shop records in `bhashabahi_control`:
     `UPDATE shop_db_assignments SET provisioning_status = 'active', updated_at = NOW() WHERE shop_id = $1;`
     `UPDATE shops SET status = 'active' WHERE id = $1;`
3. Verify `shop_db_assignments.provisioning_status = 'active'` and `shops.status = 'active'`.

## 3. Pre-Deploy Verification
```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```
Run PostgreSQL integration tests (`RUN_POSTGRES_TESTS=1 pnpm test`) and Playwright E2E tests (`E2E_BASE_URL=<staging-url> npx playwright test`) against staging before promoting to production.
