import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { assertCanWriteTransactions, SubscriptionAccessError } from "@/lib/billing/subscriptions";
import {
  createProductAtomic,
  listProducts,
  listStockMovements,
  SaleTransactionError,
} from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";
import { MAX_SAFE_PAISE } from "@/lib/money/paise";

const CreateProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(120),
  unit: z.string().trim().min(1, "Unit is required").max(32),
  sellingPricePaise: z.number().int().min(0).max(MAX_SAFE_PAISE).nullable(),
  openingStock: z.number().int().min(0).max(1_000_000).default(0),
  lowStockThreshold: z.number().int().min(0).max(100_000).default(5),
});

export async function GET() {
  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "read_inventory",
    });
    const [products, movements] = await Promise.all([
      listProducts(ctx.pool),
      listStockMovements(ctx.pool, 20),
    ]);
    return NextResponse.json({ shopName: ctx.shopName, role: ctx.role, products, movements });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load inventory" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "manage_products",
    });
    const entitlements = await assertCanWriteTransactions(ctx.shopId);

    const body = await req.json().catch(() => null);
    const parsed = CreateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product details" },
        { status: 400 }
      );
    }

    const product = await createProductAtomic(ctx.pool, ctx.userId, parsed.data, {
      maxActiveProducts: entitlements.plan.limits.maxActiveProducts,
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof SubscriptionAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof SaleTransactionError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
