import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { getRazorpayConfig } from "@/lib/billing/razorpay";
import {
  evaluateSubscriptionAccess,
  getShopSubscription,
  listShopInvoices,
} from "@/lib/billing/subscriptions";
import { resolveTenantContext, TenantAccessError } from "@/lib/db/tenant-router";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const ctx = await resolveTenantContext({
      userId: session.userId,
      shopId: session.shopId,
      action: "read_dashboard",
    });

    const subscription = await getShopSubscription(ctx.shopId);
    const invoices = await listShopInvoices(ctx.shopId);
    const razorpay = getRazorpayConfig();

    const entitlements = subscription ? evaluateSubscriptionAccess(subscription) : null;

    return NextResponse.json({
      shopId: ctx.shopId,
      shopName: ctx.shopName,
      role: ctx.role,
      subscription,
      entitlements,
      invoices,
      providerConfigured: razorpay.configured,
    });
  } catch (err) {
    if (err instanceof TenantAccessError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Billing information unavailable" }, { status: 503 });
  }
}
