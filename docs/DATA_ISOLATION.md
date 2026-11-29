# Data Isolation Architecture (`docs/DATA_ISOLATION.md`)

## 1. Database-per-Shop Tenancy Model

BhashaBahi implements a **database-per-shop** isolation model:

- **Control-Plane Database (`bhashabahi_control`):** Accessed by `control_user` (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`). Stores `users` (with `scrypt` `password_hash`), `shops`, `shop_memberships`, `shop_db_assignments`, and `platform_audit_logs`. Contains **zero** shop operational data.
- **Shop A Operational Database (`bhashabahi_shop_a`):** Accessed exclusively by `shop_a_user` (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`). Stores Sharma Kirana Store's products, customers, sales, payments, credit ledger, stock movements, and idempotency records.
- **Shop B Operational Database (`bhashabahi_shop_b`):** Accessed exclusively by `shop_b_user`. Stores Gupta Provision Store's records.

## 2. Server-Side Tenant Routing Flow

Every protected API route calls `resolveTenantContext({ userId, shopId, action })` in `src/lib/db/tenant-router.ts`:

1. **Authenticate:** Verify HMAC-SHA256 signed HTTP-only session cookie (`bhashabahi_session`).
2. **Verify User & Membership:** Query `users` (`is_active = TRUE`) and `shop_memberships` (`revoked_at IS NULL`) in `bhashabahi_control`.
3. **Authorize Role:** Check `ROLE_PERMISSIONS[role].has(action)` (`owner`, `manager`, `staff`).
4. **Verify Shop & Assignment:** Query `shops` (`status = 'active'`) and `shop_db_assignments` (`provisioning_status = 'active'`).
5. **Resolve Secret:** Call `getSecretProvider().resolveDatabaseUrl(assignment.secretRef)` on the server.
6. **Connect & Isolate:** Retrieve or create a bounded `pg.Pool` (`max: 5`) keyed by `shopId` + secret hash.
7. **Fail Closed:** Any failure returns `401`, `403`, or `503` and logs a safe audit event. Never falls back to another shop's database.

## 3. Network & Local vs Production Differences

- **Docker Compose (`docker-compose.yml`):** `postgres` is attached ONLY to the `bhashabahi_internal` (`internal: true`) network with **no published host ports**. Only `app` can reach `postgres:5432`.
- **Opt-In Dev Override (`docker-compose.dev.yml`):** Binds PostgreSQL strictly to `127.0.0.1:5433:5432` (never `0.0.0.0`) for running host-side PostgreSQL integration tests.
- **Production:** Replace `EnvSecretProvider` with a managed secret manager, set `APP_ENV=production` + `COOKIE_SECURE=true`, disable demo auth (`ALLOW_DEMO_AUTH=false`), and separate migration credentials from runtime credentials.
