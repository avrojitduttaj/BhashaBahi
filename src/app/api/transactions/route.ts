import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { listRepayments, listSales } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

export async function GET() {
  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "read_transactions",
    });
    const [sales, repayments] = await Promise.all([
      listSales(ctx.pool, 50),
      listRepayments(ctx.pool, 50),
    ]);
    return NextResponse.json({ shopName: ctx.shopName, sales, repayments });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load transactions" }, { status: 500 });
  }
}
