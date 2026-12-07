import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { hashPassword } from "@/lib/auth/password";
import { assertValidProductionEnv, isDemoAuthAllowed, isProductionDeployment } from "@/lib/config/env";
import { getControlDatabaseUrl } from "./control";

function readMigration(filename: string): string {
  const filePath = path.join(process.cwd(), "src", "lib", "db", "migrations", filename);
  return fs.readFileSync(filePath, "utf8");
}

function getShopDbUrl(envKey: string, fallbackDb: string, fallbackUser: string, fallbackPass: string): string {
  const configured = process.env[envKey]?.trim();
  if (configured && configured.startsWith("postgres")) {
    return configured;
  }
  if (isProductionDeployment()) {
    throw new Error(`${envKey} must be configured in production.`);
  }
  return `postgresql://${fallbackUser}:${fallbackPass}@localhost:5433/${fallbackDb}`;
}

export async function initializeAllDatabases(): Promise<void> {
  assertValidProductionEnv();

  const controlSql = readMigration("control.sql");
  const shopSql = readMigration("shop.sql");
  const seedDemo = isDemoAuthAllowed() || process.env.ALLOW_DEMO_SEED === "true";

  const controlPool = new Pool({ connectionString: getControlDatabaseUrl(), max: 2 });
  try {
    await controlPool.query(controlSql);

    if (seedDemo) {
      const rameshHash = hashPassword("demo-ramesh-2026");
      const staffHash = hashPassword("demo-staff-2026");
      const anitaHash = hashPassword("demo-anita-2026");

      // Seed demo users (idempotent; updates password_hash only if currently NULL)
      await controlPool.query(
        `INSERT INTO users (id, email, display_name, password_hash, is_active)
         VALUES
           ('user_ramesh', 'ramesh@sharmakirana.demo', 'Ramesh Sharma (Owner)', $1, TRUE),
           ('user_staff', 'staff@sharmakirana.demo', 'Mohan (Staff)', $2, TRUE),
           ('user_anita', 'anita@guptaprovision.demo', 'Anita Gupta (Owner)', $3, TRUE)
         ON CONFLICT (id) DO UPDATE
           SET password_hash = COALESCE(users.password_hash, EXCLUDED.password_hash)`,
        [rameshHash, staffHash, anitaHash]
      );

      // Seed demo shops (Shop A & Shop B for multi-tenant isolation)
      await controlPool.query(`
        INSERT INTO shops (id, slug, name, status)
        VALUES
          ('shop_a', 'sharma-kirana', 'Sharma Kirana Store', 'active'),
          ('shop_b', 'gupta-provision', 'Gupta Provision Store', 'active')
        ON CONFLICT (id) DO NOTHING;
      `);

      // Seed memberships (Ramesh & Mohan belong ONLY to Shop A; Anita belongs ONLY to Shop B)
      await controlPool.query(`
        INSERT INTO shop_memberships (id, user_id, shop_id, role)
        VALUES
          ('mem_ramesh_a', 'user_ramesh', 'shop_a', 'owner'),
          ('mem_staff_a', 'user_staff', 'shop_a', 'staff'),
          ('mem_anita_b', 'user_anita', 'shop_b', 'owner')
        ON CONFLICT (user_id, shop_id) DO NOTHING;
      `);

      // Seed DB assignments (each shop points to its own isolated PostgreSQL DB & secret ref)
      await controlPool.query(`
        INSERT INTO shop_db_assignments (shop_id, db_name, secret_ref, migration_version, provisioning_status)
        VALUES
          ('shop_a', 'bhashabahi_shop_a', 'env:SHOP_DB_SECRET_SHOP_A', 1, 'active'),
          ('shop_b', 'bhashabahi_shop_b', 'env:SHOP_DB_SECRET_SHOP_B', 1, 'active')
        ON CONFLICT (shop_id) DO NOTHING;
      `);

      // Seed demo subscriptions (30-day free trial records)
      await controlPool.query(`
        INSERT INTO subscriptions (id, shop_id, plan_key, status, trial_starts_at, trial_ends_at, provider)
        VALUES
          ('sub_demo_a', 'shop_a', 'plus', 'trialing', NOW() - INTERVAL '6 days', NOW() + INTERVAL '24 days', 'none'),
          ('sub_demo_b', 'shop_b', 'starter', 'trialing', NOW() - INTERVAL '15 days', NOW() + INTERVAL '15 days', 'none')
        ON CONFLICT (shop_id) DO NOTHING;
      `);
    }
  } finally {
    await controlPool.end();
  }

  if (!seedDemo) {
    return;
  }

  // Initialize Shop A DB
  const shopAPool = new Pool({
    connectionString: getShopDbUrl("SHOP_DB_SECRET_SHOP_A", "bhashabahi_shop_a", "shop_a_user", "shop_a_local_dev_pass"),
    max: 2,
  });
  try {
    await shopAPool.query(shopSql);
    await shopAPool.query(`
      INSERT INTO products (id, name, normalized_name, aliases, unit, selling_price_paise, stock_quantity, low_stock_threshold)
      VALUES
        ('prod_a_atta', 'Atta (5kg Packet)', 'atta', ARRAY['atta', 'aata', 'wheat flour', 'atta packet'], 'packet', 6000, 24, 5),
        ('prod_a_oil', 'Cooking Oil (1L)', 'oil', ARRAY['oil', 'tel', 'cooking oil', 'mustard oil'], 'bottle', 18000, 15, 4),
        ('prod_a_biscuit', 'Parle-G Biscuit', 'biscuit', ARRAY['biscuit', 'biscuits', 'biskut'], 'packet', 1000, 40, 10),
        ('prod_a_sugar', 'Chini (Sugar)', 'chini', ARRAY['chini', 'sugar', 'shakkar'], 'kg', 4500, 30, 8),
        ('prod_a_dal', 'Toor Dal', 'dal', ARRAY['dal', 'toor dal', 'arhar dal'], 'kg', 12000, 4, 5)
      ON CONFLICT (id) DO NOTHING;
    `);
    await shopAPool.query(`
      INSERT INTO customers (id, name, normalized_name, phone)
      VALUES
        ('cust_a_ravi', 'Ravi', 'ravi', NULL),
        ('cust_a_suresh', 'Suresh', 'suresh', NULL),
        ('cust_a_meena', 'Meena', 'meena', NULL)
      ON CONFLICT (id) DO NOTHING;
    `);
  } finally {
    await shopAPool.end();
  }

  // Initialize Shop B DB (completely isolated catalogue & customers)
  const shopBPool = new Pool({
    connectionString: getShopDbUrl("SHOP_DB_SECRET_SHOP_B", "bhashabahi_shop_b", "shop_b_user", "shop_b_local_dev_pass"),
    max: 2,
  });
  try {
    await shopBPool.query(shopSql);
    await shopBPool.query(`
      INSERT INTO products (id, name, normalized_name, aliases, unit, selling_price_paise, stock_quantity, low_stock_threshold)
      VALUES
        ('prod_b_rice', 'Basmati Rice', 'rice', ARRAY['rice', 'chawal', 'basmati'], 'kg', 9500, 50, 10),
        ('prod_b_tea', 'Chai Patti', 'tea', ARRAY['chai', 'tea', 'chai patti'], 'packet', 14000, 18, 5)
      ON CONFLICT (id) DO NOTHING;
    `);
    await shopBPool.query(`
      INSERT INTO customers (id, name, normalized_name, phone)
      VALUES
        ('cust_b_amit', 'Amit', 'amit', NULL),
        ('cust_b_pooja', 'Pooja', 'pooja', NULL)
      ON CONFLICT (id) DO NOTHING;
    `);
  } finally {
    await shopBPool.end();
  }
}

// Allow running directly via `tsx src/lib/db/init.ts`
if (require.main === module) {
  initializeAllDatabases()
    .then(() => {
      console.log("BhashaBahi databases initialized successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Database initialization failed:", err instanceof Error ? err.message : "Unknown error");
      process.exit(1);
    });
}
