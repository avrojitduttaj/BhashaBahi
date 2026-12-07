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

    if (!["active", "past_due", "authenticated", "trialing"].includes(sub.status)) {
      return NextResponse.json(
        { error: `Subscription in status "${sub.status}" cannot be cancelled.` },
        { status: 409 }
      );
    }

    const capturedProviderSubId = sub.providerSubscriptionId;
    const cancelAtCycleEnd = sub.status === "active";

    if (sub.provider === "razorpay" && capturedProviderSubId) {
      await cancelRazorpaySubscription({
        providerSubscriptionId: capturedProviderSubId,
        cancelAtCycleEnd,
      });
    }

    // For trials without current_period_end, preserve write access through trial_ends_at
    const updateRes = await getControlPool().query(
      `UPDATE subscriptions
       SET status = 'cancelled',
           cancel_at_period_end = TRUE,
           cancelled_at = NOW(),
           current_period_end = COALESCE(current_period_end, trial_ends_at),
           updated_at = NOW()
       WHERE shop_id = $1
         AND provider_subscription_id IS NOT DISTINCT FROM $2
       RETURNING id`,
      [ctx.shopId, capturedProviderSubId]
    );

    if (updateRes.rowCount === 0) {
      return NextResponse.json(
        {
          error:
            "Your subscription state changed while cancelling. Please refresh Billing and review your current subscription before trying again.",
          code: "SUBSCRIPTION_CHANGED",
        },
        { status: 409 }
      );
    }

    await getControlStore().recordAudit({
      requestId: crypto.randomUUID(),
      userId: ctx.userId,
      shopId: ctx.shopId,
      action: "billing_subscription_cancelled",
      outcome: "allowed",
      detail: cancelAtCycleEnd
        ? "Cancelled active subscription at cycle end"
        : `Cancelled ${sub.status} subscription`,
    });

    return NextResponse.json({
      cancelled: true,
      message: cancelAtCycleEnd
        ? "Subscription cancelled. You retain access until the end of your current billing period, and read/export access always remains available."
        : sub.status === "trialing"
          ? "Trial subscription cancelled. You retain access until your trial end date, and read/export access always remains available."
          : "Subscription cancelled. Read and export access to your existing records remains available.",
    });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Could not cancel subscription." }, { status: 502 });
  }
}
