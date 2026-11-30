# BhashaBahi — System Architecture

## 1. High-Level Pipeline

Every financial write follows a strict, deterministic, server-validated pipeline:

```
Voice Input (Wispr Flow dictation into the focused field / Browser Speech / Manual Text)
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

## 3. Voice Input Boundary

- **Wispr Flow dictation:** The user focuses the editable command field, starts Wispr Flow using its device shortcut, speaks, and reviews the inserted transcript. This is the primary supported Wispr workflow.
- **Browser Speech Recognition:** The separate microphone control uses the browser's `SpeechRecognition` implementation when available. The UI labels this as browser speech, not Wispr Flow.
- **Language choices:** The browser-mic selector includes Hindi/Hinglish, Indian English, Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu, and Urdu. Common shop terms, number words, units, and seeded product names are normalized for interpretation; browser locale availability and recognition quality vary.
- **Manual text:** The command field remains editable and usable when speech input is unavailable.
- There is no server-side audio upload/transcription adapter. A previously documented private Wispr endpoint was not verifiable in official documentation and has been removed.

## 4. Module Layout

- `src/lib/money/` — Exact integer-paise arithmetic and `₹` Indian currency formatting.
- `src/lib/validation/` — Zod schemas for commands, sale confirmation, and API payloads.
- Command parsing includes English/Hindi/Hinglish, common Indian-language phrase normalization, and deterministic proposal building. Normalization is parse-only; transaction records keep the original transcript.
- `src/lib/business/` — Entity resolver, ambiguity detector, deterministic sale calculator.
- `src/lib/db/` — Control-plane client, secret provider, tenant router, SQL migrations, seeders.
- `src/lib/auth/` — Signed session cookies, password/demo auth, RBAC checks.
- `src/lib/transactions/` — Atomic, idempotent `confirmSale()` transaction orchestrator.
- `src/lib/voice/` — Browser voice input state types and PCM utilities used by unit coverage.
