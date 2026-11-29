import crypto from "node:crypto";
import { Pool } from "pg";
import { getControlStore } from "./control";
import { getSecretProvider } from "./secrets";
import type { ShopRole } from "./types";

export class TenantAccessError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "TenantAccessError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export type ShopAction =
  | "read_dashboard"
  | "read_inventory"
  | "read_customers"
  | "read_transactions"
  | "interpret_command"
  | "confirm_sale"
  | "manage_products";

const ROLE_PERMISSIONS: Record<ShopRole, Set<ShopAction>> = {
  owner: new Set([
    "read_dashboard",
    "read_inventory",
    "read_customers",
    "read_transactions",
    "interpret_command",
    "confirm_sale",
    "manage_products",
  ]),
  manager: new Set([
    "read_dashboard",
    "read_inventory",
    "read_customers",
    "read_transactions",
    "interpret_command",
    "confirm_sale",
    "manage_products",
  ]),
  staff: new Set([
    "read_dashboard",
    "read_inventory",
    "read_customers",
    "read_transactions",
    "interpret_command",
    "confirm_sale",
  ]),
};

export interface ResolvedTenantContext {
  requestId: string;
  userId: string;
  shopId: string;
  shopName: string;
  role: ShopRole;
  dbName: string;
  pool: Pool;
}

const shopPools = new Map<string, { secretHash: string; pool: Pool }>();

function hashSecret(val: string): string {
  return crypto.createHash("sha256").update(val).digest("hex");
}

function getOrCreateShopPool(shopId: string, connectionString: string): Pool {
  const nextHash = hashSecret(connectionString);
  const existing = shopPools.get(shopId);
  if (existing && existing.secretHash === nextHash) {
    return existing.pool;
  }
  if (existing) {
    void existing.pool.end().catch(() => {});
  }
  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
  shopPools.set(shopId, { secretHash: nextHash, pool });
  return pool;
}

/**
 * Trusted server-side tenant resolver.
 * Fails closed if user, membership, role, shop status, DB assignment, or secret is invalid.
 * Never falls back to another shop's database.
 */
export async function resolveTenantContext(params: {
  userId: string | null | undefined;
  shopId: string | null | undefined;
  action: ShopAction;
}): Promise<ResolvedTenantContext> {
  const requestId = crypto.randomUUID();
  const control = getControlStore();

  if (!params.userId || !params.shopId) {
    await control.recordAudit({
      requestId,
      userId: params.userId ?? null,
      shopId: params.shopId ?? null,
      action: params.action,
      outcome: "denied",
      detail: "Missing authentication or shop context",
    });
    throw new TenantAccessError("Authentication required", 401, "UNAUTHENTICATED");
  }

  const user = await control.getUserById(params.userId);
  if (!user || !user.isActive) {
    await control.recordAudit({
      requestId,
      userId: params.userId,
      shopId: params.shopId,
      action: params.action,
      outcome: "denied",
      detail: "Inactive or unknown user",
    });
    throw new TenantAccessError("Unauthorized user", 401, "UNAUTHORIZED_USER");
  }

  const membership = await control.getMembership(params.userId, params.shopId);
  if (!membership || membership.revokedAt !== null) {
    await control.recordAudit({
      requestId,
      userId: params.userId,
      shopId: params.shopId,
      action: params.action,
      outcome: "denied",
      detail: "No active membership for requested shop",
    });
    throw new TenantAccessError("Forbidden: no active shop membership", 403, "FORBIDDEN_SHOP");
  }

  if (!ROLE_PERMISSIONS[membership.role].has(params.action)) {
    await control.recordAudit({
      requestId,
      userId: params.userId,
      shopId: params.shopId,
      action: params.action,
      outcome: "denied",
      detail: `Role ${membership.role} lacks permission for ${params.action}`,
    });
    throw new TenantAccessError("Forbidden: insufficient role permissions", 403, "FORBIDDEN_ROLE");
  }

  const shop = await control.getShopById(params.shopId);
  if (!shop || shop.status !== "active") {
    await control.recordAudit({
      requestId,
      userId: params.userId,
      shopId: params.shopId,
      action: params.action,
      outcome: "denied",
      detail: "Shop is not active",
    });
    throw new TenantAccessError("Shop unavailable", 403, "SHOP_INACTIVE");
  }

  const assignment = await control.getShopDbAssignment(params.shopId);
  if (!assignment || assignment.provisioningStatus !== "active") {
    await control.recordAudit({
      requestId,
      userId: params.userId,
      shopId: params.shopId,
      action: params.action,
      outcome: "error",
      detail: "Shop database assignment missing or inactive",
    });
    throw new TenantAccessError("Shop database is not provisioned", 503, "DB_NOT_PROVISIONED");
  }

  let connectionString: string;
  try {
    connectionString = await getSecretProvider().resolveDatabaseUrl(assignment.secretRef);
  } catch {
    await control.recordAudit({
      requestId,
      userId: params.userId,
      shopId: params.shopId,
      action: params.action,
      outcome: "error",
      detail: "Failed to resolve shop database secret",
    });
    throw new TenantAccessError("Database configuration unavailable", 503, "SECRET_RESOLUTION_FAILED");
  }

  const pool = getOrCreateShopPool(params.shopId, connectionString);

  await control.recordAudit({
    requestId,
    userId: params.userId,
    shopId: params.shopId,
    action: params.action,
    outcome: "allowed",
  });

  return {
    requestId,
    userId: user.id,
    shopId: shop.id,
    shopName: shop.name,
    role: membership.role,
    dbName: assignment.dbName,
    pool,
  };
}
