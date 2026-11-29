-- Multi-database initialization for BhashaBahi Database-per-Shop architecture.
-- Runs automatically on first PostgreSQL container startup via /docker-entrypoint-initdb.d.

-- 1. Least-privilege roles (each shop role can ONLY access its own database)
CREATE ROLE control_user WITH LOGIN PASSWORD 'control_dev_pass';
CREATE ROLE shop_a_user WITH LOGIN PASSWORD 'shop_a_dev_pass';
CREATE ROLE shop_b_user WITH LOGIN PASSWORD 'shop_b_dev_pass';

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
