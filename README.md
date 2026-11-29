# BhashaBahi — “Speak the sale. Know the hisaab.”

Voice-first bookkeeping assistant for small Indian kirana shopkeepers, built for the **Scaler × Wispr Flow Hackathon (Round 2)**.

---

## 1. What BhashaBahi Does

BhashaBahi turns natural spoken shopkeeping instructions (Hindi, Hinglish, English) into **reviewable, deterministic, and atomically persisted** bookkeeping records:

1. **Voice Capture:** Captures real speech via Wispr Flow API (when configured), Wispr Flow desktop dictation, or Browser Web Speech API fallback.
2. **Editable Transcript:** Shopkeeper can inspect and correct any recognition errors before interpretation.
3. **Command Interpretation & Entity Resolution:** Parses items, quantities, units, customer, and payment split against the shop's own PostgreSQL catalogue.
4. **Ambiguity Clarification:** Asks focused questions if a product, customer, or price meaning (e.g., total vs per-unit) is unclear.
5. **Explicit Confirmation:** Shows the deterministic bill preview (integer-paise arithmetic) and writes nothing until the shopkeeper clicks **Confirm Sale**.
6. **Atomic & Idempotent Persistence:** Commits sale header, line items, cash payment, credit ledger entry, stock deduction, stock movements, and idempotency record in a single PostgreSQL transaction.

---

## 2. Technology Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (`strict: true`)
- **Styling:** Tailwind CSS v4 + CSS design tokens (Light / Dark / System themes)
- **Validation:** Zod
- **Database:** PostgreSQL 16 (`pg`) with **Database-per-Shop** tenant isolation (`bhashabahi_control`, `bhashabahi_shop_a`, `bhashabahi_shop_b`)
- **Voice Input:** Wispr Flow Voice Interface API + Web Speech API fallback + Editable Text
- **Testing:** Vitest
- **Containerization:** Docker & Docker Compose

---

## 3. Quick Start (Docker Compose — No `.env` or API Keys Required)

Prerequisites: Docker Desktop / Docker Engine + Docker Compose v2+.

```bash
docker compose up --build
```

Then open **http://localhost:3000** in your browser.

- PostgreSQL automatically initializes `bhashabahi_control`, `bhashabahi_shop_a`, and `bhashabahi_shop_b` with isolated database roles (`docker/postgres/init-multi-db.sql`).
- The app container automatically runs schema migrations and controlled demo seeding (`src/lib/db/init.ts`).
- **No `.env` file or Wispr Flow API key is required** to load the main screen or test the end-to-end sale workflow.

---

## 4. Local Development (Without Docker)

```bash
pnpm install
cp .env.example .env.local   # Configure local PostgreSQL URLs
pnpm db:init                 # Apply control & shop migrations + demo seed
pnpm dev                     # Start Next.js dev server at http://localhost:3000
```

---

## 5. Wispr Flow Integration & Honest Fallback Hierarchy

Per `https://docs.wisprflow.ai/`:

1. **Wispr Flow Voice Interface API (Server Proxy):** When `WISPR_FLOW_API_KEY` is set on the server, the Voice Counter records mic audio, resamples/encodes it to **16 kHz mono 16-bit PCM WAV** (`src/lib/voice/wav-encoder.ts`), and sends it to `/api/voice/transcribe` -> `https://platform-api.wisprflow.ai/api/v1/dash/api` with kirana `dictionary_context`. The API key never leaves the server.
2. **Wispr Flow Desktop Dictation:** Shopkeepers running Wispr Flow on macOS/Windows can focus the editable transcript box and dictate directly.
3. **Browser Web Speech API Fallback:** In Chromium/Chrome/Edge when `WISPR_FLOW_API_KEY` is unset, the mic button uses `SpeechRecognition` / `webkitSpeechRecognition` and explicitly labels the source as `browser-speech` (never misrepresented as Wispr Flow).
4. **Editable Text Fallback:** Always available for zero-credential testing and correction.

---

## 6. Test Commands

```bash
pnpm typecheck
pnpm test
pnpm build
```

See [docs/TESTING.md](docs/TESTING.md) for recorded test outputs.

---

## 7. Security & Tenant Isolation

- **Database-per-Shop:** Control plane (`bhashabahi_control`) stores only users, shops, memberships, DB assignments, and audit logs. Shop data lives in `bhashabahi_shop_a` and `bhashabahi_shop_b` with separate PostgreSQL roles.
- **Fail-Closed Routing:** Every API route validates the signed HTTP-only session cookie, checks active shop membership and role, resolves the shop's secret reference server-side, and connects only to that shop's pool.
- **No Barcode Functionality:** Explicitly excluded per PRD.

See [docs/SECURITY.md](docs/SECURITY.md), [docs/DATA_ISOLATION.md](docs/DATA_ISOLATION.md), and [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).
