import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { recordStockInAtomic, SaleTransactionError } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

const StockInSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  productId: z.string().min(1),
  quantity: z.number().int().positive("Stock-in quantity must be positive").max(1_000_000),
  note: z.string().trim().max(120).optional(),
});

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

    const body = await req.json().catch(() => null);
    const parsed = StockInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid stock-in payload" },
        { status: 400 }
      );
    }

    const result = await recordStockInAtomic(ctx.pool, ctx.userId, parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof SaleTransactionError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to record stock-in" }, { status: 500 });
  }
}
