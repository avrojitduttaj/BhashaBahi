import { Pool } from "pg";
import { isProductionDeployment } from "@/lib/config/env";
import type { ControlShop, ControlUser, ShopDbAssignment, ShopMembership, ShopRole } from "./types";

let controlPool: Pool | null = null;

export function getControlDatabaseUrl(): string {
  const url = process.env.CONTROL_DATABASE_URL?.trim();
  if (url && url.startsWith("postgres")) {
    return url;
  }
  if (isProductionDeployment()) {
    throw new Error("CONTROL_DATABASE_URL must be configured in production.");
  }
  return "postgresql://control_user:control_local_dev_pass@localhost:5433/bhashabahi_control";
}

export function getControlPool(): Pool {
  if (!controlPool) {
    controlPool = new Pool({
      connectionString: getControlDatabaseUrl(),
      max: 5,
      idleTimeoutMillis: 30_000,
    });
  }
  return controlPool;
}

export interface ControlUserWithPassword extends ControlUser {
  passwordHash: string | null;
}

export interface ControlPlaneStore {
  getUserById(userId: string): Promise<ControlUser | null>;
  getUserWithPasswordByEmail?(email: string): Promise<ControlUserWithPassword | null>;
  getShopById(shopId: string): Promise<ControlShop | null>;
  getMembership(userId: string, shopId: string): Promise<ShopMembership | null>;
  getShopDbAssignment(shopId: string): Promise<ShopDbAssignment | null>;
  listUserShops(userId: string): Promise<Array<{ shop: ControlShop; role: ShopRole }>>;
  recordAudit(entry: {
    requestId: string;
    userId?: string | null;
    shopId?: string | null;
    action: string;
    outcome: "allowed" | "denied" | "error";
    detail?: string;
  }): Promise<void>;
}

export class PostgresControlPlaneStore implements ControlPlaneStore {
  async getUserById(userId: string): Promise<ControlUser | null> {
    const res = await getControlPool().query(
      `SELECT id, email, display_name, is_active FROM users WHERE id = $1 LIMIT 1`,
      [userId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      isActive: row.is_active,
    };
  }

  async getUserWithPasswordByEmail(email: string): Promise<ControlUserWithPassword | null> {
    const res = await getControlPool().query(
      `SELECT id, email, display_name, password_hash, is_active FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [email.trim()]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      passwordHash: row.password_hash ?? null,
      isActive: row.is_active,
    };
  }

  async getShopById(shopId: string): Promise<ControlShop | null> {
    const res = await getControlPool().query(
      `SELECT id, slug, name, status FROM shops WHERE id = $1 LIMIT 1`,
      [shopId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      status: row.status,
    };
  }

  async getMembership(userId: string, shopId: string): Promise<ShopMembership | null> {
    const res = await getControlPool().query(
      `SELECT id, user_id, shop_id, role, revoked_at FROM shop_memberships WHERE user_id = $1 AND shop_id = $2 LIMIT 1`,
      [userId, shopId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      shopId: row.shop_id,
      role: row.role,
      revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString() : null,
    };
  }

  async getShopDbAssignment(shopId: string): Promise<ShopDbAssignment | null> {
    const res = await getControlPool().query(
      `SELECT shop_id, db_name, secret_ref, migration_version, provisioning_status
       FROM shop_db_assignments WHERE shop_id = $1 LIMIT 1`,
      [shopId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      shopId: row.shop_id,
      dbName: row.db_name,
      secretRef: row.secret_ref,
      migrationVersion: row.migration_version,
      provisioningStatus: row.provisioning_status,
    };
  }

  async listUserShops(userId: string): Promise<Array<{ shop: ControlShop; role: ShopRole }>> {
    const res = await getControlPool().query(
      `SELECT s.id, s.slug, s.name, s.status, m.role
       FROM shop_memberships m
       JOIN shops s ON s.id = m.shop_id
       WHERE m.user_id = $1 AND m.revoked_at IS NULL AND s.status = 'active'
       ORDER BY s.name ASC`,
      [userId]
    );
    return res.rows.map((r) => ({
      shop: { id: r.id, slug: r.slug, name: r.name, status: r.status },
      role: r.role as ShopRole,
    }));
  }

  async recordAudit(entry: {
    requestId: string;
    userId?: string | null;
    shopId?: string | null;
    action: string;
    outcome: "allowed" | "denied" | "error";
    detail?: string;
  }): Promise<void> {
    try {
      await getControlPool().query(
        `INSERT INTO platform_audit_logs (request_id, user_id, shop_id, action, outcome, detail)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          entry.requestId,
          entry.userId ?? null,
          entry.shopId ?? null,
          entry.action,
          entry.outcome,
          entry.detail ?? null,
        ]
      );
    } catch {
      // Audit logging failure must not leak credentials or crash request handling
    }
  }
}

let defaultControlStore: ControlPlaneStore = new PostgresControlPlaneStore();

export function getControlStore(): ControlPlaneStore {
  return defaultControlStore;
}

export function setControlStoreForTesting(store: ControlPlaneStore): void {
  defaultControlStore = store;
}
