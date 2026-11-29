import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { confirmSaleAtomic, SaleTransactionError } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";
import { ConfirmSaleRequestSchema } from "@/lib/validation/commands";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "confirm_sale",
    });

    const body = await req.json().catch(() => null);
    const parsed = ConfirmSaleRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid sale confirmation payload" },
        { status: 400 }
      );
    }

    const result = await confirmSaleAtomic(ctx.pool, ctx.userId, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof SaleTransactionError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Sale could not be saved. Database transaction rolled back safely." },
      { status: 500 }
    );
  }
}
