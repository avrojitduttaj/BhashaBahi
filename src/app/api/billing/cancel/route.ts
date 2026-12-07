import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { cancelRazorpaySubscription } from "@/lib/billing/razorpay";
import { getShopSubscription } from "@/lib/billing/subscriptions";
import { getControlPool, getControlStore } from "@/lib/db/control";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const ctx = await resolveTenantContext({
      userId: session.userId,
      shopId: session.shopId,
      action: "manage_products",
    });

    if (ctx.role !== "owner") {
      return NextResponse.json(
        { error: "Only the shop owner can cancel the subscription." },
        { status: 403 }
      );
    }

    const sub = await getShopSubscription(ctx.shopId);
    if (!sub) {
      return NextResponse.json({ error: "No subscription found for this shop." }, { status: 404 });
    }

    if (sub.provider === "razorpay" && sub.providerSubscriptionId) {
      await cancelRazorpaySubscription({
        providerSubscriptionId: sub.providerSubscriptionId,
        cancelAtCycleEnd: true,
      });
    }

    await getControlPool().query(
      `UPDATE subscriptions
       SET status = 'cancelled',
           cancel_at_period_end = TRUE,
           cancelled_at = NOW(),
           updated_at = NOW()
       WHERE shop_id = $1`,
      [ctx.shopId]
    );

    await getControlStore().recordAudit({
      requestId: crypto.randomUUID(),
      userId: ctx.userId,
      shopId: ctx.shopId,
      action: "billing_subscription_cancelled",
      outcome: "allowed",
      detail: "Cancelled subscription at cycle end",
    });

    return NextResponse.json({
      cancelled: true,
      message:
        "Subscription cancelled. You retain access until the end of your current period, and read/export access always remains available.",
    });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Could not cancel subscription." }, { status: 502 });
  }
}
