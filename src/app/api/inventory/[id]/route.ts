import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { SaleTransactionError, updateProductAtomic } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";
import { MAX_SAFE_PAISE } from "@/lib/money/paise";

const UpdateProductSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  unit: z.string().trim().min(1).max(32).optional(),
  sellingPricePaise: z.number().int().min(0).max(MAX_SAFE_PAISE).nullable().optional(),
  lowStockThreshold: z.number().int().min(0).max(100_000).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "manage_products",
    });

    const body = await req.json().catch(() => null);
    const parsed = UpdateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product update payload" },
        { status: 400 }
      );
    }

    const product = await updateProductAtomic(ctx.pool, ctx.userId, id, parsed.data);
    return NextResponse.json({ product });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof SaleTransactionError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}
