import { beforeEach, describe, expect, it } from "vitest";
import { createSessionToken, verifySessionToken } from "@/lib/auth/session";
import { setControlStoreForTesting, type ControlPlaneStore } from "@/lib/db/control";
import { setSecretProviderForTesting } from "@/lib/db/secrets";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";
import type { ControlShop, ControlUser, ShopDbAssignment, ShopMembership, ShopRole } from "@/lib/db/types";

function createMockControlStore(): ControlPlaneStore & { revokeMembership: (u: string, s: string) => void } {
  const users = new Map<string, ControlUser>([
    ["user_ramesh", { id: "user_ramesh", email: "ramesh@a.test", displayName: "Ramesh", isActive: true }],
    ["user_anita", { id: "user_anita", email: "anita@b.test", displayName: "Anita", isActive: true }],
    ["user_staff", { id: "user_staff", email: "staff@a.test", displayName: "Staff", isActive: true }],
  ]);

  const shops = new Map<string, ControlShop>([
    ["shop_a", { id: "shop_a", slug: "shop-a", name: "Sharma Kirana", status: "active" }],
    ["shop_b", { id: "shop_b", slug: "shop-b", name: "Gupta Provision", status: "active" }],
  ]);

  const memberships = new Map<string, ShopMembership>([
    ["user_ramesh:shop_a", { id: "m1", userId: "user_ramesh", shopId: "shop_a", role: "owner", revokedAt: null }],
    ["user_anita:shop_b", { id: "m2", userId: "user_anita", shopId: "shop_b", role: "owner", revokedAt: null }],
    ["user_staff:shop_a", { id: "m3", userId: "user_staff", shopId: "shop_a", role: "staff", revokedAt: null }],
  ]);

  const assignments = new Map<string, ShopDbAssignment>([
    ["shop_a", { shopId: "shop_a", dbName: "bhashabahi_shop_a", secretRef: "env:TEST_SHOP_A", migrationVersion: 1, provisioningStatus: "active" }],
    ["shop_b", { shopId: "shop_b", dbName: "bhashabahi_shop_b", secretRef: "env:TEST_SHOP_B", migrationVersion: 1, provisioningStatus: "active" }],
  ]);

  return {
    async getUserById(id) {
      return users.get(id) ?? null;
    },
    async getShopById(id) {
      return shops.get(id) ?? null;
    },
    async getMembership(u, s) {
      return memberships.get(`${u}:${s}`) ?? null;
    },
    async getShopDbAssignment(s) {
      return assignments.get(s) ?? null;
    },
    async listUserShops(u) {
      const out: Array<{ shop: ControlShop; role: ShopRole }> = [];
      for (const m of memberships.values()) {
        if (m.userId === u && !m.revokedAt) {
          const shop = shops.get(m.shopId);
          if (shop) out.push({ shop, role: m.role });
        }
      }
      return out;
    },
    async recordAudit() {},
    revokeMembership(u, s) {
      const m = memberships.get(`${u}:${s}`);
      if (m) m.revokedAt = new Date().toISOString();
    },
  };
}

describe("Database-per-Shop Tenant Isolation & Session Security", () => {
  let mockControl: ReturnType<typeof createMockControlStore>;

  beforeEach(() => {
    mockControl = createMockControlStore();
    setControlStoreForTesting(mockControl);
    setSecretProviderForTesting({
      async resolveDatabaseUrl(secretRef) {
        if (secretRef === "env:TEST_SHOP_A") return "postgresql://shop_a_user:pass@localhost:5432/bhashabahi_shop_a";
        if (secretRef === "env:TEST_SHOP_B") return "postgresql://shop_b_user:pass@localhost:5432/bhashabahi_shop_b";
        throw new Error("Missing secret");
      },
    });
  });

  it("rejects unauthenticated requests (fail closed)", async () => {
    await expect(
      resolveTenantContext({ userId: null, shopId: "shop_a", action: "read_dashboard" })
    ).rejects.toThrow(TenantAccessError);
  });

  it("denies Shop A user from accessing Shop B", async () => {
    await expect(
      resolveTenantContext({ userId: "user_ramesh", shopId: "shop_b", action: "read_dashboard" })
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN_SHOP" });
  });

  it("routes Shop A and Shop B to distinct databases", async () => {
    const ctxA = await resolveTenantContext({
      userId: "user_ramesh",
      shopId: "shop_a",
      action: "confirm_sale",
    });
    const ctxB = await resolveTenantContext({
      userId: "user_anita",
      shopId: "shop_b",
      action: "confirm_sale",
    });
    expect(ctxA.dbName).toBe("bhashabahi_shop_a");
    expect(ctxB.dbName).toBe("bhashabahi_shop_b");
    expect(ctxA.pool).not.toBe(ctxB.pool);
  });

  it("enforces role permissions (staff cannot manage_products)", async () => {
    await expect(
      resolveTenantContext({ userId: "user_staff", shopId: "shop_a", action: "manage_products" })
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN_ROLE" });
  });

  it("blocks access immediately when membership is revoked", async () => {
    mockControl.revokeMembership("user_ramesh", "shop_a");
    await expect(
      resolveTenantContext({ userId: "user_ramesh", shopId: "shop_a", action: "read_dashboard" })
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN_SHOP" });
  });

  it("fails closed when secret resolution fails", async () => {
    setSecretProviderForTesting({
      async resolveDatabaseUrl() {
        throw new Error("Secret manager unreachable");
      },
    });
    await expect(
      resolveTenantContext({ userId: "user_ramesh", shopId: "shop_a", action: "read_dashboard" })
    ).rejects.toMatchObject({ statusCode: 503, code: "SECRET_RESOLUTION_FAILED" });
  });

  it("signs and verifies session cookies, rejecting tampered tokens", () => {
    const token = createSessionToken({ userId: "user_ramesh", shopId: "shop_a" });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("user_ramesh");
    expect(verified?.shopId).toBe("shop_a");

    const tampered = `${token.slice(0, -3)}xxx`;
    expect(verifySessionToken(tampered)).toBeNull();
  });
});
