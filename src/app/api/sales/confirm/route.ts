import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { assertCanWriteTransactions, SubscriptionAccessError } from "@/lib/billing/subscriptions";
import { confirmSaleAtomic, SaleTransactionError } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";
import { ConfirmSaleRequestSchema } from "@/lib/validation/commands";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const rate = checkRateLimit({
    key: `sales_confirm:${getClientIp(req)}`,
    maxRequests: 60,
    windowMs: 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait." }, { status: 429 });
  }

  try {
    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action: "confirm_sale",
    });
    await assertCanWriteTransactions(ctx.shopId);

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
    if (err instanceof SubscriptionAccessError) {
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
