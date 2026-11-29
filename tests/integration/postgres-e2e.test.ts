import crypto from "node:crypto";
import { Pool } from "pg";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeAllDatabases } from "@/lib/db/init";
import {
  confirmSaleAtomic,
  getDashboardSummary,
  listCustomers,
  listProducts,
  recordRepaymentAtomic,
  recordStockInAtomic,
  SaleTransactionError,
} from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

const RUN_PG = process.env.RUN_POSTGRES_TESTS === "1";

describe.skipIf(!RUN_PG)("Real PostgreSQL Integration & Two-Shop Isolation", () => {
  beforeAll(async () => {
    process.env.CONTROL_DATABASE_URL ??=
      "postgresql://control_user:control_local_dev_pass@localhost:5433/bhashabahi_control";
    process.env.SHOP_DB_SECRET_SHOP_A ??=
      "postgresql://shop_a_user:shop_a_local_dev_pass@localhost:5433/bhashabahi_shop_a";
    process.env.SHOP_DB_SECRET_SHOP_B ??=
      "postgresql://shop_b_user:shop_b_local_dev_pass@localhost:5433/bhashabahi_shop_b";

    await initializeAllDatabases();
    // Calling a second time must be idempotent without duplicating seeded rows
    await initializeAllDatabases();
  }, 30_000);

  it("enforces database-level credential isolation between Shop A and Shop B", async () => {
    const shopACredsOnShopB = new Pool({
      connectionString:
        process.env.SHOP_DB_SECRET_SHOP_A?.replace("bhashabahi_shop_a", "bhashabahi_shop_b") ??
        "postgresql://shop_a_user:shop_a_local_dev_pass@localhost:5433/bhashabahi_shop_b",
      connectionTimeoutMillis: 3000,
    });
    await expect(shopACredsOnShopB.query("SELECT 1")).rejects.toThrow();
    await shopACredsOnShopB.end().catch(() => {});
  });

  it("routes Shop A and Shop B to distinct PostgreSQL databases and denies cross-shop access", async () => {
    const ctxA = await resolveTenantContext({
      userId: "user_ramesh",
      shopId: "shop_a",
      action: "read_dashboard",
    });
    const ctxB = await resolveTenantContext({
      userId: "user_anita",
      shopId: "shop_b",
      action: "read_dashboard",
    });

    expect(ctxA.dbName).toBe("bhashabahi_shop_a");
    expect(ctxB.dbName).toBe("bhashabahi_shop_b");

    const productsA = await listProducts(ctxA.pool);
    const productsB = await listProducts(ctxB.pool);
    expect(productsA.some((p) => p.id === "prod_a_atta")).toBe(true);
    expect(productsA.some((p) => p.id === "prod_b_rice")).toBe(false);
    expect(productsB.some((p) => p.id === "prod_b_rice")).toBe(true);
    expect(productsB.some((p) => p.id === "prod_a_atta")).toBe(false);

    // Cross-shop denial
    await expect(
      resolveTenantContext({ userId: "user_ramesh", shopId: "shop_b", action: "read_dashboard" })
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN_SHOP" });

    // Staff role restriction
    await expect(
      resolveTenantContext({ userId: "user_staff", shopId: "shop_a", action: "manage_products" })
    ).rejects.toBeInstanceOf(TenantAccessError);
  });

  it("persists a sale atomically, handles idempotency, rolls back on failure, and prevents negative stock", async () => {
    const ctx = await resolveTenantContext({
      userId: "user_ramesh",
      shopId: "shop_a",
      action: "confirm_sale",
    });

    const beforeProducts = await listProducts(ctx.pool);
    const attaBefore = beforeProducts.find((p) => p.id === "prod_a_atta")!.stockQuantity;
    const oilBefore = beforeProducts.find((p) => p.id === "prod_a_oil")!.stockQuantity;

    const beforeCusts = await listCustomers(ctx.pool);
    const raviBefore = beforeCusts.find((c) => c.id === "cust_a_ravi")!.outstandingBalancePaise;

    // 1. Atomic rollback test: item 1 valid (Atta), item 2 invalid/insufficient (Oil qty 99999)
    await expect(
      confirmSaleAtomic(ctx.pool, ctx.userId, {
        idempotencyKey: `rollback_${crypto.randomUUID()}`,
        transcript: "Rollback test",
        customerId: "cust_a_ravi",
        items: [
          { productId: "prod_a_atta", quantity: 1, pricingMode: "line_total", lineTotalPaise: 6000 },
          { productId: "prod_a_oil", quantity: 99999, pricingMode: "catalogue", lineTotalPaise: 18000 * 99999 },
        ],
        cashReceivedPaise: 0,
        creditCreatedPaise: 6000 + 18000 * 99999,
      })
    ).rejects.toMatchObject({ code: "INSUFFICIENT_STOCK" });

    // Verify Atta stock was NOT deducted after rollback
    const afterRollbackProds = await listProducts(ctx.pool);
    expect(afterRollbackProds.find((p) => p.id === "prod_a_atta")!.stockQuantity).toBe(attaBefore);

    // 2. Confirm real sample sale: 2 Atta (₹120) + 1 Oil (₹180) = ₹300; ₹100 cash + ₹200 udhaar
    const idemKey = `sale_${crypto.randomUUID()}`;
    const salePayload = {
      idempotencyKey: idemKey,
      transcript: "Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.",
      customerId: "cust_a_ravi",
      items: [
        { productId: "prod_a_atta", quantity: 2, pricingMode: "line_total" as const, lineTotalPaise: 12000 },
        { productId: "prod_a_oil", quantity: 1, pricingMode: "line_total" as const, lineTotalPaise: 18000 },
      ],
      cashReceivedPaise: 10000,
      creditCreatedPaise: 20000,
    };

    const confirmed = await confirmSaleAtomic(ctx.pool, ctx.userId, salePayload);
    expect(confirmed.billTotalPaise).toBe(30000);
    expect(confirmed.cashReceivedPaise).toBe(10000);
    expect(confirmed.creditCreatedPaise).toBe(20000);
    expect(confirmed.idempotentReplay).toBe(false);

    // 3. Idempotent replay returns cached result without double deduction
    const replay = await confirmSaleAtomic(ctx.pool, ctx.userId, salePayload);
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.saleId).toBe(confirmed.saleId);

    const afterProds = await listProducts(ctx.pool);
    expect(afterProds.find((p) => p.id === "prod_a_atta")!.stockQuantity).toBe(attaBefore - 2);
    expect(afterProds.find((p) => p.id === "prod_a_oil")!.stockQuantity).toBe(oilBefore - 1);

    const afterCusts = await listCustomers(ctx.pool);
    expect(afterCusts.find((c) => c.id === "cust_a_ravi")!.outstandingBalancePaise).toBe(raviBefore + 20000);

    // 4. Repayment reduces dues without altering sales or stock, and rejects overpayment
    const dashBeforeRepay = await getDashboardSummary(ctx.pool);
    const repay = await recordRepaymentAtomic(ctx.pool, ctx.userId, {
      idempotencyKey: `repay_${crypto.randomUUID()}`,
      customerId: "cust_a_ravi",
      amountPaise: 15000,
      note: "Integration test repayment",
    });
    expect(repay.remainingBalancePaise).toBe(raviBefore + 5000);

    const dashAfterRepay = await getDashboardSummary(ctx.pool);
    expect(dashAfterRepay.salesTotalPaise).toBe(dashBeforeRepay.salesTotalPaise);
    expect(dashAfterRepay.repaymentsReceivedPaise).toBe(dashBeforeRepay.repaymentsReceivedPaise + 15000);

    await expect(
      recordRepaymentAtomic(ctx.pool, ctx.userId, {
        idempotencyKey: `overpay_${crypto.randomUUID()}`,
        customerId: "cust_a_ravi",
        amountPaise: raviBefore + 50000,
      })
    ).rejects.toBeInstanceOf(SaleTransactionError);

    // 5. Stock-in increases stock without altering sales
    const stockIn = await recordStockInAtomic(ctx.pool, ctx.userId, {
      idempotencyKey: `stockin_${crypto.randomUUID()}`,
      productId: "prod_a_atta",
      quantity: 5,
      note: "Supplier delivery",
    });
    expect(stockIn.newStockQuantity).toBe(attaBefore - 2 + 5);
  });

  it("prevents negative stock under concurrent sale requests", async () => {
    const ctx = await resolveTenantContext({
      userId: "user_ramesh",
      shopId: "shop_a",
      action: "confirm_sale",
    });

    const prods = await listProducts(ctx.pool);
    const dal = prods.find((p) => p.id === "prod_a_dal")!;
    const qtyEach = Math.max(1, Math.floor(dal.stockQuantity / 2) + 1);

    const req1 = confirmSaleAtomic(ctx.pool, ctx.userId, {
      idempotencyKey: `race1_${crypto.randomUUID()}`,
      transcript: "Concurrent sale 1",
      customerId: null,
      items: [
        {
          productId: "prod_a_dal",
          quantity: qtyEach,
          pricingMode: "catalogue",
          lineTotalPaise: (dal.sellingPricePaise ?? 12000) * qtyEach,
        },
      ],
      cashReceivedPaise: (dal.sellingPricePaise ?? 12000) * qtyEach,
      creditCreatedPaise: 0,
    });

    const req2 = confirmSaleAtomic(ctx.pool, ctx.userId, {
      idempotencyKey: `race2_${crypto.randomUUID()}`,
      transcript: "Concurrent sale 2",
      customerId: null,
      items: [
        {
          productId: "prod_a_dal",
          quantity: qtyEach,
          pricingMode: "catalogue",
          lineTotalPaise: (dal.sellingPricePaise ?? 12000) * qtyEach,
        },
      ],
      cashReceivedPaise: (dal.sellingPricePaise ?? 12000) * qtyEach,
      creditCreatedPaise: 0,
    });

    const results = await Promise.allSettled([req1, req2]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const after = await listProducts(ctx.pool);
    const dalAfter = after.find((p) => p.id === "prod_a_dal")!;
    expect(dalAfter.stockQuantity).toBeGreaterThanOrEqual(0);
  });
});
