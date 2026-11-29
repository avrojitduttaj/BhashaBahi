# Threat Model (`docs/THREAT_MODEL.md`)

| Threat | Mitigation | Residual Risk / Notes |
|---|---|---|
| **Broken Object-Level Authorization (BOLA)** | Every route resolves `shopId` from the signed server-side session cookie, never from URL/body parameters; each shop has its own DB. | Demo shop switcher in `/settings` is for hackathon evaluation and must be replaced with real password/OTP login in production. |
| **Cross-Tenant Data Leakage** | Separate PostgreSQL databases (`bhashabahi_shop_a`, `bhashabahi_shop_b`) with distinct roles (`shop_a_user`, `shop_b_user`). | Automated tests verify Shop A cannot route to Shop B. |
| **Credential Theft** | Secrets resolved server-side via `SecretProvider`; never logged or returned in API responses. | In local Docker dev, secrets come from env vars; production requires a secret manager. |
| **SQL Injection** | All PostgreSQL queries use parameterized `$1, $2, ...` bindings. | None known. |
| **Session Forgery / Theft** | HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookies verified with `crypto.timingSafeEqual`. | Requires HTTPS (`Secure` flag) in production. |
| **Duplicate Financial Submissions** | `idempotency_records` table checked inside the `BEGIN ... COMMIT` transaction with `FOR UPDATE`. | Client generates UUID per draft; conflicting payloads with same key return `409`. |
| **Malicious or Ambiguous Voice Commands** | Transcripts treated as untrusted text; validated via Zod; totals recalculated server-side in integer paise; explicit confirmation required. | Hinglish parser covers common patterns; complex phrasing triggers clarification or manual edit. |
| **Third-Party Provider Exposure** | Only audio + kirana `dictionary_context` sent to Wispr Flow when enabled; no customer ledgers or DB credentials transmitted. | Depends on Wispr Flow data retention policy when API is used. |
