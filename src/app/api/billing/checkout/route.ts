import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, isSameOriginRequest } from "@/lib/auth/security";
import { getServerSession } from "@/lib/auth/session";
import { getPlanByKey } from "@/lib/billing/plans";
import {
  cancelRazorpaySubscription,
  createRazorpaySubscription,
} from "@/lib/billing/razorpay";
import { getShopSubscription } from "@/lib/billing/subscriptions";
import { getControlPool, getControlStore } from "@/lib/db/control";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

const CheckoutSchema = z.object({
  planKey: z.enum(["starter", "plus"]),
});

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rate = checkRateLimit({
    key: `billing_checkout:${session.shopId}`,
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = CheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });
  }

  const plan = getPlanByKey(parsed.data.planKey);
  if (!plan) {
    return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
  }

  try {
    const ctx = await resolveTenantContext({
      userId: session.userId,
      shopId: session.shopId,
      action: "manage_products",
    });

    if (ctx.role !== "owner") {
      return NextResponse.json(
        { error: "Only the shop owner can manage subscription billing." },
        { status: 403 }
      );
    }

    const existing = await getShopSubscription(ctx.shopId);
    if (!existing) {
      return NextResponse.json(
        {
          error: "Subscription record not initialized for this shop. Please contact support.",
          code: "SUBSCRIPTION_ROW_MISSING",
        },
        { status: 404 }
      );
    }

    if (
      existing.provider === "razorpay" &&
      existing.providerSubscriptionId &&
      ["active", "authenticated", "past_due"].includes(existing.status)
    ) {
      await cancelRazorpaySubscription({
        providerSubscriptionId: existing.providerSubscriptionId,
        cancelAtCycleEnd: false,
      });
    }

    const user = await getControlStore().getUserById(ctx.userId);
    const ownerEmail = user?.email ?? "owner@bhashabahi.in";

    const rz = await createRazorpaySubscription({
      planKey: plan.key,
      shopId: ctx.shopId,
      shopName: ctx.shopName,
      ownerEmail,
    });

    try {
      const updateRes = await getControlPool().query(
        `UPDATE subscriptions
         SET pending_plan_key = $1,
             provider = 'razorpay',
             provider_subscription_id = $2,
             provider_plan_id = $3,
             updated_at = NOW()
         WHERE shop_id = $4
         RETURNING id`,
        [plan.key, rz.providerSubscriptionId, rz.providerPlanId, ctx.shopId]
      );
      if (updateRes.rowCount === 0) {
        throw new Error("SUBSCRIPTION_UPDATE_MISSED");
      }
    } catch (dbErr) {
      await cancelRazorpaySubscription({
        providerSubscriptionId: rz.providerSubscriptionId,
        cancelAtCycleEnd: false,
      }).catch(() => {});
      throw dbErr;
    }

    await getControlStore().recordAudit({
      requestId: crypto.randomUUID(),
      userId: ctx.userId,
      shopId: ctx.shopId,
      action: "billing_checkout_initiated",
      outcome: "allowed",
      detail: `Initiated Razorpay subscription for pending plan ${plan.key}`,
    });

    return NextResponse.json({
      provider: "razorpay",
      keyId: rz.keyId,
      subscriptionId: rz.providerSubscriptionId,
      shortUrl: rz.shortUrl,
      plan: {
        key: plan.key,
        name: plan.name,
        pricePaise: plan.pricePaise,
      },
    });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof Error && err.message === "RAZORPAY_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error:
            "Razorpay billing credentials are not configured on this server. Live checkout is unavailable until RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, and plan IDs are set.",
          code: "BILLING_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Could not initiate subscription checkout." },
      { status: 502 }
    );
  }
}
