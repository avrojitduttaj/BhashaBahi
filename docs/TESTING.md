# BhashaBahi — Testing & Verification Report (`docs/TESTING.md`)

**Last verified:** 2026-11-29

---

## 1. Automated Commands & Actual Results

### TypeScript Strict Check
- **Command:** `npm run typecheck` (`tsc --noEmit`)
- **Result:** **PASSED** (exit code 0, 0 errors).

### Unit & Tenant-Isolation Tests (Vitest)
- **Command:** `npm run test` (`vitest run`)
- **Result:** **PASSED** — 2 test files, **16/16 tests passed**:
  - `tests/unit/money-and-commands.test.ts` (9 tests):
    - Integer paise conversion, addition, subtraction, multiplication without floating-point drift
    - Indian currency formatting (`₹300`, `₹1,250.50`)
    - Canonical Round 2 sample sale interpretation (`₹300` total, `₹100` cash, `₹200` credit)
    - Ambiguous price clarification (`"Teen biscuit packet, 30 rupaye."`) and resolution
    - Ambiguous customer clarification (multiple customers named Ravi)
    - Read-only inventory query (`"Atta kitna bacha hai?"`)
    - Repayment classification separate from sales
    - 16 kHz mono 16-bit PCM WAV resampling and RIFF/WAVE header encoding
  - `tests/integration/tenant-isolation.test.ts` (7 tests):
    - Unauthenticated request rejection (fail closed)
    - Cross-shop denial (Shop A user `user_ramesh` denied access to `shop_b` with `403 FORBIDDEN_SHOP`)
    - Distinct database routing (`shop_a` -> `bhashabahi_shop_a`, `shop_b` -> `bhashabahi_shop_b`)
    - Role-based access control (`staff` denied `manage_products` with `403 FORBIDDEN_ROLE`)
    - Revoked membership immediately blocks access
    - Secret-resolution failure fails closed (`503 SECRET_RESOLUTION_FAILED`)
    - HMAC-SHA256 signed session cookie verification and tamper rejection

### Next.js Production Build & Lint
- **Command:** `npm run build` (`next build`)
- **Result:** **PASSED** (exit code 0; compiled in 7.9s, linting & type validity passed, 18/18 static/dynamic routes built).

### Docker Compose Startup
- **Commands:** `docker compose up --build -d` and `Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing`
- **Result:** **PASSED** — `bhashabahi-postgres` (`postgres:16-alpine`) healthy, `bhashabahi-app` running on port `3000`, `http://localhost:3000` returned HTTP `200`.

---

## 2. Remaining Environment-Dependent Verification

- **Live Wispr Flow API test:** Requires `WISPR_FLOW_API_KEY` from `platform.wisprflow.ai`. Without it, the app honestly falls back to Browser Web Speech API, Wispr Flow Desktop Dictation, or editable text.
