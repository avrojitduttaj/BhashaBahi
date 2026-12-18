import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { assertCanWriteTransactions, SubscriptionAccessError } from "@/lib/billing/subscriptions";
import { recordRepaymentAtomic, SaleTransactionError } from "@/lib/db/shop-repo";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";
import { MAX_SAFE_PAISE } from "@/lib/money/paise";

const RepaymentSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  amountPaise: z.number().int().positive("Repayment must be greater than zero").max(MAX_SAFE_PAISE),
  note: z.string().trim().max(120).optional(),
});

export async function POST(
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
      action: "confirm_sale",
    });
    await assertCanWriteTransactions(ctx.shopId);

    const body = await req.json().catch(() => null);
    const parsed = RepaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid repayment payload" },
        { status: 400 }
      );
    }

    const result = await recordRepaymentAtomic(ctx.pool, ctx.userId, {
      idempotencyKey: parsed.data.idempotencyKey,
      customerId: id,
      amountPaise: parsed.data.amountPaise,
      note: parsed.data.note,
    });
    return NextResponse.json(result, { status: 201 });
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
    return NextResponse.json({ error: "Failed to record repayment" }, { status: 500 });
  }
}
