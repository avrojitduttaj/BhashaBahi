#!/bin/sh
set -e

# Multi-database initialization for BhashaBahi Database-per-Shop architecture.
# Runs automatically on first PostgreSQL container startup via /docker-entrypoint-initdb.d.
# Credentials are injected via environment variables (never hardcoded in SQL).

CONTROL_PASS="${CONTROL_DB_PASSWORD:?CONTROL_DB_PASSWORD must be set}"
SHOP_A_PASS="${SHOP_A_DB_PASSWORD:?SHOP_A_DB_PASSWORD must be set}"
SHOP_B_PASS="${SHOP_B_DB_PASSWORD:?SHOP_B_DB_PASSWORD must be set}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v control_pass="$CONTROL_PASS" \
  -v shop_a_pass="$SHOP_A_PASS" \
  -v shop_b_pass="$SHOP_B_PASS" <<'EOSQL'
-- 1. Least-privilege roles (no SUPERUSER, no CREATEDB, no CREATEROLE, no BYPASSRLS)
CREATE ROLE control_user WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD :'control_pass';
CREATE ROLE shop_a_user WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD :'shop_a_pass';
CREATE ROLE shop_b_user WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD :'shop_b_pass';

-- 2. Control-plane database
CREATE DATABASE bhashabahi_control OWNER control_user;
REVOKE ALL ON DATABASE bhashabahi_control FROM PUBLIC;
GRANT ALL PRIVILEGES ON DATABASE bhashabahi_control TO control_user;

-- 3. Shop A operational database (Sharma Kirana Store)
CREATE DATABASE bhashabahi_shop_a OWNER shop_a_user;
REVOKE ALL ON DATABASE bhashabahi_shop_a FROM PUBLIC;
GRANT ALL PRIVILEGES ON DATABASE bhashabahi_shop_a TO shop_a_user;

-- 4. Shop B operational database (Gupta Provision Store)
CREATE DATABASE bhashabahi_shop_b OWNER shop_b_user;
REVOKE ALL ON DATABASE bhashabahi_shop_b FROM PUBLIC;
GRANT ALL PRIVILEGES ON DATABASE bhashabahi_shop_b TO shop_b_user;
EOSQL
