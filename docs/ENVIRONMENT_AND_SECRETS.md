# Environment & Secrets Management (`docs/ENVIRONMENT_AND_SECRETS.md`)

## 1. Environment Variable Inventory

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | Yes | `development` or `production` |
| `APP_ENV` | Yes (prod) | `development`, `local-docker`, or `production` (prod fails closed if secrets missing) |
| `APP_PORT` | No | HTTP port (default `3000`) |
| `ALLOW_DEMO_AUTH` | No | `true` for local/Docker demo quick-login; automatically disabled in `APP_ENV=production` |
| `COOKIE_SECURE` | No | `true` in HTTPS production; `false` for local HTTP `localhost:3000` |
| `DATABASE_ROUTER_MODE` | Yes | Must be `database-per-shop` |
| `CONTROL_DATABASE_URL` | Yes | Connection string for `bhashabahi_control` |
| `SECRET_PROVIDER` | Yes | `env` in local/Docker; server-side secret manager in production |
| `SHOP_DB_SECRET_SHOP_A` | Yes (dev) | Connection string for `bhashabahi_shop_a` (`shop_a_user`) |
| `SHOP_DB_SECRET_SHOP_B` | Yes (dev) | Connection string for `bhashabahi_shop_b` (`shop_b_user`) |
| `SESSION_SECRET` | Yes (prod) | HMAC-SHA256 key (>= 32 chars) for signing session cookies |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | Docker | PostgreSQL bootstrap superuser (used only by `postgres` container init) |
| `CONTROL_DB_PASSWORD` / `SHOP_A_DB_PASSWORD` / `SHOP_B_DB_PASSWORD` | Docker | Injected into `docker/postgres/init-multi-db.sh` |
| `WISPR_FLOW_API_KEY` | Optional | Server-side Wispr Flow Voice Interface API key |
| `WISPR_FLOW_API_URL` | Optional | Wispr Flow REST endpoint override |

## 2. Secret Rules & Incident Response

- `.env.example` contains placeholders only.
- `.env`, `.env.*` (except `.env.example`), `.env.shop-*`, `*.pem`, `*.key`, `*.dump`, `*.sql.gz`, `data/`, and `pgdata/` are excluded in `.gitignore`.
- No database URL, `SESSION_SECRET`, or `WISPR_FLOW_API_KEY` is ever prefixed with `NEXT_PUBLIC_` or sent to client bundles.
- Changing `SESSION_SECRET` or `WISPR_FLOW_API_KEY` requires restarting the `app` service.
- **Git History Note:** Initial commit `3d321eb` contained development-only placeholder passwords in `docker-compose.yml` and `init-multi-db.sql`. Removing them from HEAD does not remove them from Git history; if any real credentials were ever committed, rotate them immediately at the database/provider and rewrite history with `git filter-repo`.
