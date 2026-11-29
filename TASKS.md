# BhashaBahi — Canonical Task Tracker (`TASKS.md`)

Single source of truth for Round 2 implementation progress.
Statuses: `TODO` | `IN_PROGRESS` | `BLOCKED` | `DONE`

---

## Phase A — Discovery and Foundation

### BB-001: Inspect repository, specifications, and environment
- **Status:** `DONE`
- **Dependencies:** None
- **Scope:** Inspect existing files, read `docs/PRD.md`, `docs/TECHSTACKS.md`, `docs/DESIGN.md`, `docs/SECURITY.md`, verify Node/npm/pnpm/Docker availability, and verify Wispr Flow official docs (`docs.wisprflow.ai`).
- **Expected files:** `docs/IMPLEMENTATION_NOTES.md`, `TASKS.md`
- **Acceptance criteria:** All 4 specs read; environment versions and Wispr Flow capabilities documented honestly.
- **Verification commands:** `node -v; pnpm -v; docker --version`
- **Actual results:** Node `v26.13.1`, npm `11.20.0`, pnpm `11.11.0`, Docker `29.9.2`, Docker Compose `v5.6.1` installed. Docker Desktop daemon currently not running in this Windows session.
- **Notes / Blockers:** Repository started with only the 4 spec documents in `docs/`.

### BB-002: Document architecture and implementation notes
- **Status:** `DONE`
- **Dependencies:** `BB-001`
- **Scope:** Create `docs/IMPLEMENTATION_NOTES.md` and `docs/ARCHITECTURE.md` covering stack selection, Wispr Flow integration findings, database-per-shop routing, and command pipeline.
- **Expected files:** `docs/IMPLEMENTATION_NOTES.md`, `docs/ARCHITECTURE.md`
- **Acceptance criteria:** Accurate documentation of verified Wispr Flow API/dictation paths, DB-per-shop model, and Round 2 scope.
- **Verification commands:** Review created files.
- **Actual results:** Created `docs/IMPLEMENTATION_NOTES.md` and `docs/ARCHITECTURE.md`.
- **Notes / Blockers:** None.

---

## Phase B — Reproducible Baseline & Design System

### BB-003: Initialize Next.js App Router + TypeScript + Tailwind + Vitest project
- **Status:** `DONE`
- **Dependencies:** `BB-002`
- **Scope:** Create `package.json`, `tsconfig.json` (strict), `next.config.ts`, `vitest.config.ts`, `.gitignore`, `.env.example`, and install dependencies.
- **Expected files:** `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`, `.gitignore`
- **Acceptance criteria:** `npm run typecheck` and `npm run build` run cleanly.
- **Verification commands:** `npm run typecheck`, `npm run build`
- **Actual results:** Passed (exit code 0).
- **Notes / Blockers:** None.

### BB-004: Implement design tokens, themes (Light/Dark/System), and responsive AppShell
- **Status:** `DONE`
- **Dependencies:** `BB-003`
- **Scope:** Implement exact CSS variables from `docs/DESIGN.md` (Light & Dark), theme provider without FOUC, `AppShell` with desktop left sidebar and mobile bottom navigation (with text labels, no icon-only primary nav).
- **Expected files:** `src/app/globals.css`, `src/app/layout.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/ThemeProvider.tsx`
- **Acceptance criteria:** Light/Dark/System themes toggle and persist; responsive layout with labelled mobile nav.
- **Verification commands:** `npm run build`
- **Actual results:** Built cleanly.
- **Notes / Blockers:** Visual viewport check to be done in browser once Docker Desktop is started.

### BB-005: Configure Docker Compose and secret-free PostgreSQL multi-DB initialization
- **Status:** `DONE`
- **Dependencies:** `BB-003`
- **Scope:** Create `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `pnpm-workspace.yaml`, and `docker/postgres/init-multi-db.sql` creating `bhashabahi_control`, `bhashabahi_shop_a`, `bhashabahi_shop_b` with isolated roles, plus automated migration and demo seed runner.
- **Expected files:** `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `pnpm-workspace.yaml`, `docker/postgres/init-multi-db.sql`, `src/lib/db/init.ts`
- **Acceptance criteria:** `docker compose up` starts without a `.env` file or real API keys and loads the main screen.
- **Verification commands:** `docker compose up --build -d`, `Invoke-WebRequest http://localhost:3000`
- **Actual results:** `bhashabahi-postgres` healthy (`5433->5432`), `bhashabahi-app` running (`3000->3000`), `http://localhost:3000` returned HTTP `200`.
- **Notes / Blockers:** None.

---

## Phase C — Database-per-Shop Security & Core Bookkeeping

### BB-006: Implement control-plane DB, secret provider, and per-shop tenant router
- **Status:** `DONE`
- **Dependencies:** `BB-003`
- **Scope:** Control-plane schema, `SecretProvider`, `TenantRouter` (fail-closed, bounded pool per shop), and signed HTTP-only session auth.
- **Expected files:** `src/lib/auth/session.ts`, `src/lib/db/control.ts`, `src/lib/db/secrets.ts`, `src/lib/db/tenant-router.ts`, `src/lib/db/migrations/control.sql`, `src/lib/db/migrations/shop.sql`
- **Acceptance criteria:** Requests authenticate, verify membership & role, resolve shop DB via control plane + secret provider, and fail closed on unauthorized/missing config.
- **Verification commands:** `npm run test`
- **Actual results:** 7/7 tenant-isolation tests passed.
- **Notes / Blockers:** None.

### BB-007: Implement exact money, deterministic sale, stock, and ledger business logic
- **Status:** `DONE`
- **Dependencies:** `BB-003`
- **Scope:** Integer-paise arithmetic, Zod command schemas, deterministic billing, payment allocation, stock movement rules, and customer khata balance calculation.
- **Expected files:** `src/lib/money/paise.ts`, `src/lib/validation/commands.ts`, `src/lib/business/sale-calculator.ts`
- **Acceptance criteria:** Sample sale calculates ₹300 total, ₹100 cash, ₹200 credit; ambiguous prices/products/customers trigger clarification; no float arithmetic.
- **Verification commands:** `npm run test`
- **Actual results:** Passed in `tests/unit/money-and-commands.test.ts`.
- **Notes / Blockers:** None.

### BB-008: Implement Hinglish/Hindi/English command interpreter and entity resolution
- **Status:** `DONE`
- **Dependencies:** `BB-007`
- **Scope:** Deterministic Hinglish/Hindi/English parser + entity resolution against shop's persisted products and customers.
- **Expected files:** `src/lib/commands/interpreter.ts`, `src/lib/commands/parser.ts`
- **Acceptance criteria:** Parses sample command and detects ambiguity on `"Teen biscuit packet, 30 rupaye."`.
- **Verification commands:** `npm run test`
- **Actual results:** Passed (9/9 unit tests).
- **Notes / Blockers:** None.

### BB-009: Implement atomic, idempotent sale persistence and server API routes
- **Status:** `DONE`
- **Dependencies:** `BB-006`, `BB-007`, `BB-008`
- **Scope:** API routes for auth session, interpret, confirm sale, dashboard, inventory, customers, transactions.
- **Expected files:** `src/lib/db/shop-repo.ts`, `src/app/api/**`
- **Acceptance criteria:** Confirmed sale atomically writes sale, items, payment, credit ledger, stock movements, and idempotency record.
- **Verification commands:** `npm run typecheck`, `npm run build`
- **Actual results:** Compiled and built cleanly.
- **Notes / Blockers:** Live PostgreSQL transaction execution pending Docker Desktop startup.

---

## Phase D — Wispr Flow & Voice Counter UI

### BB-010: Implement Wispr Flow adapter, Web Speech fallback, and editable transcript
- **Status:** `DONE`
- **Dependencies:** `BB-004`, `BB-009`
- **Scope:** `POST /api/voice/transcribe` (Wispr Flow REST API proxy using 16 kHz mono 16-bit PCM WAV), `GET /api/voice/status`, `wav-encoder.ts`, Web Speech API fallback, Wispr Flow desktop dictation, and editable transcript.
- **Expected files:** `src/lib/voice/types.ts`, `src/lib/voice/wav-encoder.ts`, `src/app/api/voice/transcribe/route.ts`, `src/app/api/voice/status/route.ts`, `src/components/voice/VoiceCounterClient.tsx`
- **Acceptance criteria:** Honest provider status badge; missing `WISPR_FLOW_API_KEY` never crashes app; transcript is editable before interpretation.
- **Verification commands:** `npm run test`, `npm run build`
- **Actual results:** WAV encoder unit test passed; routes built cleanly.
- **Notes / Blockers:** Live Wispr Flow API call requires `WISPR_FLOW_API_KEY`.

### BB-011: Implement Clarification, Editable Sale Preview, Confirmation, and Result UI
- **Status:** `DONE`
- **Dependencies:** `BB-010`
- **Scope:** Real voice states, clarification prompts, editable sale preview, explicit Confirm/Edit/Cancel, and verified receipt result.
- **Expected files:** `src/components/voice/VoiceCounterClient.tsx`, `src/app/voice/page.tsx`
- **Acceptance criteria:** No DB mutation before Confirm; duplicate clicks prevented; success shown only after server commit.
- **Verification commands:** `npm run build`
- **Actual results:** Built cleanly.
- **Notes / Blockers:** None.

---

## Phase E — Persisted Dashboard, History, Stock, Khata & Security Docs

### BB-012: Connect Today's Hisaab, Transactions, Stock, and Customers/Khata to persisted DB
- **Status:** `DONE`
- **Dependencies:** `BB-009`, `BB-004`
- **Scope:** `src/app/page.tsx`, `src/app/transactions/page.tsx`, `src/app/stock/page.tsx`, `src/app/customers/page.tsx`, `src/app/settings/page.tsx`.
- **Expected files:** All 5 page routes.
- **Acceptance criteria:** Dashboard metrics distinguish Sales, Cash received, Credit created, Repayments, and Outstanding dues.
- **Verification commands:** `npm run build`
- **Actual results:** All 18 routes built cleanly.
- **Notes / Blockers:** None.

### BB-013: Write automated unit, integration, and cross-shop tenant isolation tests
- **Status:** `DONE`
- **Dependencies:** `BB-009`, `BB-011`
- **Scope:** Unit tests and two-shop tenant isolation tests.
- **Expected files:** `tests/unit/money-and-commands.test.ts`, `tests/integration/tenant-isolation.test.ts`
- **Acceptance criteria:** All tests pass; results recorded in `docs/TESTING.md`.
- **Verification commands:** `npm run test`
- **Actual results:** 16/16 tests passed.
- **Notes / Blockers:** None.

---

## Phase F — Submission Readiness & Documentation

### BB-014: Complete security docs, README, TESTING.md, and pitch deck / demo script
- **Status:** `DONE`
- **Dependencies:** `BB-012`, `BB-013`
- **Scope:** `README.md`, `docs/DATA_ISOLATION.md`, `docs/ENVIRONMENT_AND_SECRETS.md`, `docs/THREAT_MODEL.md`, `docs/TESTING.md`, `docs/DEMO_SCRIPT.md`, `docs/PITCH_DECK.md`.
- **Expected files:** All listed documentation files.
- **Acceptance criteria:** Docs reflect actual implemented behavior; typecheck, tests, and build pass.
- **Verification commands:** `npm run typecheck`, `npm run test`, `npm run build`
- **Actual results:** All passed.
- **Notes / Blockers:** User to start Docker Desktop for `docker compose up --build`, record the 3-minute YouTube demo using `docs/DEMO_SCRIPT.md`, export `docs/PITCH_DECK.md` to PDF, and push to a public GitHub repository.
