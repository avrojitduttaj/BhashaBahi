import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { getCustomerLedger } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "read_customers",
    });

    const ledger = await getCustomerLedger(ctx.pool, id);
    if (!ledger) {
      return NextResponse.json({ error: "Customer not found", code: "CUSTOMER_NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json(ledger);
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load customer ledger" }, { status: 500 });
  }
}
