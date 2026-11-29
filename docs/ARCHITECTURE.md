# BhashaBahi — System Architecture

## 1. High-Level Pipeline

Every financial write follows a strict, deterministic, server-validated pipeline:

```
Voice Input (Wispr Flow API / Wispr Desktop Dictation / Web Speech / Manual Text)
  → Editable Transcript UI
  → Command Interpretation (POST /api/commands/interpret)
  → Zod Schema Validation
  → Shop-Scoped Entity Resolution (Products + Customers from authorized shop DB)
  → Ambiguity Check (clarification prompt if product, customer, or price is unclear)
  → Deterministic Paise Calculation (billTotal = sum(lineTotals) = cash + credit)
  → Editable Sale Preview
  → Explicit Shopkeeper Confirmation (POST /api/sales/confirm with idempotencyKey)
  → Server Re-authentication, Membership Check, & Tenant DB Routing
  → Server Re-calculation & Atomic DB Transaction (sale + items + payment + ledger + stock + idempotency)
  → Verified Receipt Result → Refreshed Today's Hisaab, History, Stock, and Khata
```

## 2. Database-per-Shop Tenant Isolation

- **Control-Plane DB (`bhashabahi_control`):** Stores platform identity, shop registry, memberships (`owner | manager | staff`), `shop_db_assignments` (secret reference, never raw credentials in client), sessions, and security audit logs.
- **Operational Shop DBs (`bhashabahi_shop_a`, `bhashabahi_shop_b`, ...):** Each shop has its own PostgreSQL database and dedicated role. Operational tables (`products`, `customers`, `sales`, `sale_items`, `payments`, `credit_ledger_entries`, `stock_movements`, `idempotency_records`) exist only inside the shop database.
- **Trusted Tenant Router (`src/lib/db/tenant-router.ts`):**
  1. Validates signed HTTP-only session cookie.
  2. Verifies active membership in `shop_memberships` for the requested `shopId`.
  3. Checks role permission for the requested action.
  4. Reads `db_name` and `secret_ref` from `shop_db_assignments`.
  5. Resolves the connection string via `SecretProvider` on the server.
  6. Returns a bounded `pg.Pool` bound exclusively to that shop's database.
  7. Never falls back to another shop's database.

## 3. Voice Adapter Boundary (`src/lib/voice/`)

- `GET /api/voice/status`: Reports whether `WISPR_FLOW_API_KEY` is configured on the server (boolean only, never leaks keys).
- `POST /api/voice/transcribe`: Accepts base64 16 kHz mono 16-bit PCM WAV from the browser and forwards to `https://platform-api.wisprflow.ai/api/v1/dash/api` with kirana `dictionary_context`. Returns `{ text, source: "wispr-flow" }`.
- Client-side `VoiceCounterClient` manages real recording states (`idle`, `permission_request`, `listening`, `processing`, `transcript_ready`, `clarification_required`, `ready_for_review`, `confirming`, `success`, `error`, `unavailable`) and falls back honestly to Web Speech API or manual/Wispr-desktop dictation.

## 4. Module Layout

- `src/lib/money/` — Exact integer-paise arithmetic and `₹` Indian currency formatting.
- `src/lib/validation/` — Zod schemas for commands, sale confirmation, and API payloads.
- `src/lib/commands/` — Hinglish/Hindi/English command parser and proposal builder.
- `src/lib/business/` — Entity resolver, ambiguity detector, deterministic sale calculator.
- `src/lib/db/` — Control-plane client, secret provider, tenant router, SQL migrations, seeders.
- `src/lib/auth/` — Signed session cookies, password/demo auth, RBAC checks.
- `src/lib/transactions/` — Atomic, idempotent `confirmSale()` transaction orchestrator.
- `src/lib/voice/` — WAV encoder and Wispr Flow / Web Speech adapter types.
