# Environment & Secrets Management (`docs/ENVIRONMENT_AND_SECRETS.md`)

## 1. Environment Variable Inventory

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | Yes | `development` or `production` |
| `APP_PORT` | No | HTTP port (default `3000`) |
| `DATABASE_ROUTER_MODE` | Yes | `database-per-shop` |
| `CONTROL_DATABASE_URL` | Yes | Connection string for `bhashabahi_control` |
| `SECRET_PROVIDER` | Yes | `env` in local/Docker; secret manager in prod |
| `SHOP_DB_SECRET_SHOP_A` | Yes (dev) | Connection string for `bhashabahi_shop_a` (`shop_a_user`) |
| `SHOP_DB_SECRET_SHOP_B` | Yes (dev) | Connection string for `bhashabahi_shop_b` (`shop_b_user`) |
| `SESSION_SECRET` | Prod | HMAC-SHA256 key for signing session cookies |
| `WISPR_FLOW_API_KEY` | Optional | Server-side Wispr Flow Voice Interface API key |
| `WISPR_FLOW_API_URL` | Optional | Wispr Flow REST endpoint override |

## 2. Rules

- `.env.example` contains placeholders only.
- `.env`, `.env.local`, and `.env.shop-*` are excluded in `.gitignore`.
- No database URL, `SESSION_SECRET`, or `WISPR_FLOW_API_KEY` is ever prefixed with `NEXT_PUBLIC_` or sent to client bundles.
- Changing `SESSION_SECRET` or `WISPR_FLOW_API_KEY` requires restarting the `app` service.
