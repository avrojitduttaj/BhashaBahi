import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getPlanByKey } from "@/lib/billing/plans";
import { verifyRazorpayWebhookSignature } from "@/lib/billing/razorpay";
import { recordWebhookAndSyncSubscription } from "@/lib/billing/subscriptions";

interface RazorpayWebhookPayload {
  event?: string;
  created_at?: number;
  payload?: {
    subscription?: {
      entity?: {
        id?: string;
        plan_id?: string;
        current_start?: number;
        current_end?: number;
        notes?: {
          shop_id?: string;
          plan_key?: string;
        };
      };
    };
    payment?: {
      entity?: {
        id?: string;
        invoice_id?: string;
        amount?: number;
      };
    };
  };
}

export async function POST(req: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret is not configured on this server." },
      { status: 503 }
    );
  }

  // Must read exact raw body bytes/string before JSON parsing for HMAC verification
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
  }

  const eventType = parsed.event;
  if (!eventType) {
    return NextResponse.json({ error: "Missing event type" }, { status: 400 });
  }

  const eventId =
    req.headers.get("x-razorpay-event-id")?.trim() ||
    `hash_${crypto.createHash("sha256").update(rawBody).digest("hex").slice(0, 24)}`;

  const subEntity = parsed.payload?.subscription?.entity;
  const payEntity = parsed.payload?.payment?.entity;
  const planHint = getPlanByKey(subEntity?.notes?.plan_key)?.key ?? null;

  try {
    const result = await recordWebhookAndSyncSubscription({
      provider: "razorpay",
      eventId,
      eventType,
      rawPayload: rawBody,
      eventCreatedAtUnix: typeof parsed.created_at === "number" ? parsed.created_at : null,
      providerSubscriptionId: subEntity?.id ?? null,
      providerPlanId: subEntity?.plan_id ?? null,
      shopIdHint: subEntity?.notes?.shop_id ?? null,
      planKeyHint: planHint,
      periodStartUnix: subEntity?.current_start ?? null,
      periodEndUnix: subEntity?.current_end ?? null,
      paymentId: payEntity?.id ?? null,
      invoiceId: payEntity?.invoice_id ?? null,
      amountPaise: typeof payEntity?.amount === "number" ? payEntity.amount : null,
    });

    return NextResponse.json({
      received: true,
      duplicate: result.duplicate,
      status: result.status,
    });
  } catch {
    return NextResponse.json({ error: "Failed to process webhook" }, { status: 500 });
  }
}
