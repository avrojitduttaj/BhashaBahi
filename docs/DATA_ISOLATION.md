# Data Isolation Architecture (`docs/DATA_ISOLATION.md`)

## 1. Database-per-Shop Tenancy Model

BhashaBahi implements a **database-per-shop** isolation model:

- **Control-Plane Database (`bhashabahi_control`):** Accessed by `control_user`. Stores `users`, `shops`, `shop_memberships`, `shop_db_assignments`, and `platform_audit_logs`. Contains **zero** shop operational data (no sales, products, customers, or credit balances).
- **Shop A Operational Database (`bhashabahi_shop_a`):** Accessed exclusively by `shop_a_user`. Stores Sharma Kirana Store's products, customers, sales, payments, credit ledger, stock movements, and idempotency records.
- **Shop B Operational Database (`bhashabahi_shop_b`):** Accessed exclusively by `shop_b_user`. Stores Gupta Provision Store's records.

## 2. Server-Side Tenant Routing Flow

Every protected API route calls `resolveTenantContext({ userId, shopId, action })` in `src/lib/db/tenant-router.ts`:

1. **Authenticate:** Verify HMAC-SHA256 signed HTTP-only session cookie (`bhashabahi_session`).
2. **Verify User & Membership:** Query `users` and `shop_memberships` in `bhashabahi_control`. Reject if user is inactive or membership is missing/revoked.
3. **Authorize Role:** Check `ROLE_PERMISSIONS[role].has(action)` (`owner`, `manager`, `staff`).
4. **Verify Shop & Assignment:** Query `shops` (`status = 'active'`) and `shop_db_assignments` (`provisioning_status = 'active'`).
5. **Resolve Secret:** Call `getSecretProvider().resolveDatabaseUrl(assignment.secretRef)` on the server.
6. **Connect & Isolate:** Retrieve or create a bounded `pg.Pool` (`max: 5`) keyed by `shopId` + secret hash.
7. **Fail Closed:** Any failure returns `401`, `403`, or `503` and logs a safe audit event. Never falls back to another shop's database.

## 3. Local vs Production Differences

- **Local / Docker Compose:** Uses PostgreSQL 16 container with `docker/postgres/init-multi-db.sql` creating 3 databases and 3 distinct roles, with `SECRET_PROVIDER=env`.
- **Production:** Replace `EnvSecretProvider` with a managed secret manager (e.g., AWS Secrets Manager / GCP Secret Manager / HashiCorp Vault) and run migrations with a separate privileged migration role.
