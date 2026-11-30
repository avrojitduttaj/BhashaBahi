# BhashaBahi — “Speak the sale. Know the hisaab.”

Voice-first bookkeeping assistant for small Indian kirana shopkeepers, built with **Next.js 15**, **PostgreSQL 16 (Database-per-Shop)**, and **Wispr Flow / Web Speech / Editable Text**.

**Voice input:** The Voice Counter has a prominent one-tap speech action: choose a language, speak, and the browser transcript is interpreted when you finish. The editable result still requires review and confirmation before saving. The language menu offers Hindi/Hinglish, Indian English, Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu, and Urdu where the browser speech engine supports them. Common bookkeeping phrases and product words are normalized for those languages; real recognition accuracy and code-switching depend on the browser engine and must be checked on the demo device. Wispr Flow remains available as system-wide dictation into the focused editable field; it is not represented as a Wispr API integration.

---

## 1. Security & Architecture Highlights

- **Database-per-Shop Isolation:** `bhashabahi_control` stores identities, memberships, DB assignments, and audit logs. Operational data lives in isolated per-shop databases (`bhashabahi_shop_a`, `bhashabahi_shop_b`) with least-privilege roles (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`).
- **No Public Database Ports:** `docker-compose.yml` places `postgres` on an `internal: true` Docker network (`bhashabahi_internal`) with no host port exposure.
- **Fail-Closed Auth & Env Validation:** Production (`NODE_ENV=production` + `APP_ENV=production`) requires `SESSION_SECRET` (>= 32 chars) and `CONTROL_DATABASE_URL`, and disables passwordless demo login.
- **Exact Financial Arithmetic:** All monetary values use integer paise (`src/lib/money/paise.ts`), server-side recalculation, `FOR UPDATE` row locking, and `idempotency_records`.

---

## 2. Quick Start (Docker Compose — Local Demo)

Prerequisites: Docker Desktop / Docker Engine + Docker Compose v2+.

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

### Local Development Demo Credentials (Development / Local-Docker Only)
- **Shop A (Sharma Kirana Store — Owner):** `ramesh@sharmakirana.demo` / `demo-ramesh-2026`
- **Shop A (Sharma Kirana Store — Staff):** `staff@sharmakirana.demo` / `demo-staff-2026`
- **Shop B (Gupta Provision Store — Owner):** `anita@guptaprovision.demo` / `demo-anita-2026`

> Demo quick-login buttons and seeded demo passwords are automatically disabled when `APP_ENV=production` and `NODE_ENV=production`.

---

## 3. Local Development (Without Docker App Container)

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres
pnpm db:init
pnpm dev
```

---

## 4. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | Yes | `development` or `production` |
| `APP_ENV` | Yes (prod) | `development`, `local-docker`, or `production` |
| `APP_PORT` | No | App HTTP port (default `3000`) |
| `ALLOW_DEMO_AUTH` | No | `true` for local demo; ignored/disabled in `APP_ENV=production` |
| `COOKIE_SECURE` | No | `true` for HTTPS production; `false` for local HTTP |
| `DATABASE_ROUTER_MODE` | Yes | `database-per-shop` |
| `CONTROL_DATABASE_URL` | Yes | PostgreSQL URI for `bhashabahi_control` |
| `SECRET_PROVIDER` | Yes | `env` (local) or secret manager (prod) |
| `SHOP_DB_SECRET_SHOP_A` | Yes (dev) | PostgreSQL URI for `bhashabahi_shop_a` |
| `SHOP_DB_SECRET_SHOP_B` | Yes (dev) | PostgreSQL URI for `bhashabahi_shop_b` |
| `SESSION_SECRET` | Yes (prod) | >= 32-char random HMAC secret |

---

## 5. Verification Commands

```bash
pnpm typecheck          # TypeScript strict check
pnpm lint               # ESLint (non-interactive)
pnpm test               # Unit + mocked tenant-isolation tests
pnpm test:integration   # Real PostgreSQL integration tests (requires dev postgres on 127.0.0.1:5433)
pnpm test:e2e           # Playwright E2E tests (requires running app + postgres)
pnpm build              # Production Next.js build
```

See [docs/TESTING.md](docs/TESTING.md) and [docs/RECTIFICATION_REPORT.md](docs/RECTIFICATION_REPORT.md) for detailed verification results and limitations.
