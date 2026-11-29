import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { listProducts } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

export async function GET() {
  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "read_inventory",
    });
    const products = await listProducts(ctx.pool);
    return NextResponse.json({ shopName: ctx.shopName, products });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load inventory" }, { status: 500 });
  }
}
