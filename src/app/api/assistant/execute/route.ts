import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { AssistantExecuteRequestSchema } from "@/lib/assistant/schemas";
import { executeAssistantMutationAtomic } from "@/lib/assistant/services";
import { assertCanWriteTransactions, SubscriptionAccessError } from "@/lib/billing/subscriptions";
import { confirmSaleAtomic, SaleTransactionError } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError, type ShopAction } from "@/lib/db/tenant-router";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = AssistantExecuteRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid execution payload" },
        { status: 400 }
      );
    }

    const action: ShopAction =
      parsed.data.type === "create_product" ||
      parsed.data.type === "add_stock" ||
      parsed.data.type === "adjust_stock"
        ? "manage_products"
        : "confirm_sale";

    const session = await getServerSession();
    const ctx = await resolveTenantContext({
      userId: session?.userId,
      shopId: session?.shopId,
      action,
    });
    const entitlements = await assertCanWriteTransactions(ctx.shopId);

    if (parsed.data.type === "create_sale") {
      const res = await confirmSaleAtomic(ctx.pool, ctx.userId, parsed.data);
      return NextResponse.json({ type: "create_sale", ...res });
    }

    const res = await executeAssistantMutationAtomic(ctx.pool, ctx.userId, parsed.data, {
      maxActiveProducts: entitlements.plan.limits.maxActiveProducts,
    });
    return NextResponse.json(res);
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
      { error: "Operation could not be saved. Database transaction rolled back safely." },
      { status: 500 }
    );
  }
}
