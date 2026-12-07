import crypto from "node:crypto";
import type { PlanKey } from "./plans";

export interface RazorpayConfigStatus {
  configured: boolean;
  keyId: string | null;
  hasKeySecret: boolean;
  hasWebhookSecret: boolean;
  planIds: Record<PlanKey, string | null>;
}

export function getRazorpayConfig(): RazorpayConfigStatus {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || null;
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || null;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null;
  const starterPlanId = process.env.RAZORPAY_PLAN_STARTER_MONTHLY?.trim() || null;
  const plusPlanId = process.env.RAZORPAY_PLAN_PLUS_MONTHLY?.trim() || null;

  return {
    configured: Boolean(keyId && keySecret && webhookSecret && starterPlanId && plusPlanId),
    keyId,
    hasKeySecret: Boolean(keySecret),
    hasWebhookSecret: Boolean(webhookSecret),
    planIds: {
      starter: starterPlanId,
      plus: plusPlanId,
    },
  };
}

/**
 * Verifies Razorpay webhook signature using HMAC-SHA256 on the exact raw body.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  webhookSecret: string | null | undefined
): boolean {
  if (!rawBody || !signatureHeader || !webhookSecret) return false;
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const sigBuf = Buffer.from(signatureHeader.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

/**
 * Verifies Razorpay Checkout callback signature (payment_id + "|" + subscription_id).
 * Note: This is an immediate checkout check only; authoritative activation comes from webhooks.
 */
export function verifyRazorpayCheckoutSignature(params: {
  paymentId: string;
  subscriptionId: string;
  signature: string;
  keySecret: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", params.keySecret)
    .update(`${params.paymentId}|${params.subscriptionId}`)
    .digest("hex");
  const sigBuf = Buffer.from(params.signature.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export async function createRazorpaySubscription(params: {
  planKey: PlanKey;
  shopId: string;
  shopName: string;
  ownerEmail: string;
}): Promise<{
  providerSubscriptionId: string;
  providerPlanId: string;
  keyId: string;
  shortUrl: string | null;
}> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  const planId =
    params.planKey === "plus"
      ? process.env.RAZORPAY_PLAN_PLUS_MONTHLY?.trim()
      : process.env.RAZORPAY_PLAN_STARTER_MONTHLY?.trim();

  if (!keyId || !keySecret || !webhookSecret || !planId) {
    throw new Error("RAZORPAY_NOT_CONFIGURED");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/subscriptions", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      plan_id: planId,
      total_count: 120, // 10 years of monthly billing cycles
      customer_notify: 1,
      notes: {
        shop_id: params.shopId,
        shop_name: params.shopName,
        plan_key: params.planKey,
        owner_email: params.ownerEmail,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Razorpay API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    id: string;
    plan_id: string;
    short_url?: string;
  };

  return {
    providerSubscriptionId: data.id,
    providerPlanId: data.plan_id,
    keyId,
    shortUrl: data.short_url ?? null,
  };
}

export async function cancelRazorpaySubscription(params: {
  providerSubscriptionId: string;
  cancelAtCycleEnd: boolean;
}): Promise<void> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw new Error("RAZORPAY_NOT_CONFIGURED");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(
    `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(params.providerSubscriptionId)}/cancel`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        cancel_at_cycle_end: params.cancelAtCycleEnd ? 1 : 0,
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Razorpay cancel failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}
