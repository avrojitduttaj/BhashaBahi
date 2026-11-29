# Threat Model (`docs/THREAT_MODEL.md`)

| Threat | Mitigation | Residual Risk / Notes |
|---|---|---|
| **Public Database Exposure** | `docker-compose.yml` removes all published PostgreSQL ports and places `postgres` on an `internal: true` network. Opt-in `docker-compose.dev.yml` binds strictly to `127.0.0.1`. | Host firewall must still protect any external deployment. |
| **Broken Object-Level Authorization (BOLA)** | Every route resolves `shopId` from the signed server-side session cookie, never from URL/body parameters; each shop has its own DB and least-privilege role. | Verified with real PostgreSQL two-shop isolation tests. |
| **Cross-Tenant Data Leakage** | Separate PostgreSQL databases (`bhashabahi_shop_a`, `bhashabahi_shop_b`) with distinct roles (`shop_a_user`, `shop_b_user`); `shop_a_user` cannot connect to `bhashabahi_shop_b`. | Automated PostgreSQL test verifies cross-DB connection denial. |
| **Authentication Bypass / Demo Auth** | Standard email + `scrypt`-hashed password login works in all modes; passwordless demo quick-login is gated by `isDemoAuthAllowed()` and hard-disabled when `APP_ENV=production`. | Demo passwords are for local evaluation only. |
| **Credential Theft** | Secrets resolved server-side via `SecretProvider`; never logged or returned in API responses; production fails closed if `SESSION_SECRET` or `CONTROL_DATABASE_URL` is missing. | In local Docker dev, secrets come from env vars; production requires a secret manager. |
| **SQL Injection** | All PostgreSQL queries use parameterized `$1, $2, ...` bindings. | None known. |
| **Session Forgery / CSRF / Abuse** | HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookies; `isSameOriginRequest` checks on mutations; sliding-window rate limiting on login, confirm, and transcribe; security headers in `next.config.ts`. | Requires HTTPS (`COOKIE_SECURE=true`) in production. |
| **Duplicate / Concurrent Financial Writes** | `idempotency_records` checked with `FOR UPDATE`; product stock locked with `FOR UPDATE` inside `BEGIN ... COMMIT`; overpayment rejected. | Tested under concurrent sale race in PostgreSQL. |
| **Malicious or Ambiguous Voice Commands** | Transcripts treated as untrusted text; validated via Zod; totals recalculated server-side in integer paise; explicit confirmation required. | Hinglish parser covers common patterns; complex phrasing triggers clarification or manual edit. |
| **Third-Party Provider Exposure** | Only audio + kirana `dictionary_context` sent to Wispr Flow when enabled; no customer ledgers or DB credentials transmitted. | Depends on Wispr Flow data retention policy when API is used. |
