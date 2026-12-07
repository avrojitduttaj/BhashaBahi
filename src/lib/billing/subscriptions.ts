import crypto from "node:crypto";
import { getControlPool } from "@/lib/db/control";
import { getPlanByKey, type PlanDefinition, type PlanKey } from "./plans";

export type SubscriptionStatus =
  | "trialing"
  | "authenticated"
  | "active"
  | "past_due"
  | "cancelled"
  | "expired";

export interface SubscriptionRecord {
  id: string;
  shopId: string;
  planKey: PlanKey;
  status: SubscriptionStatus;
  trialStartsAt: string;
  trialEndsAt: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt: string | null;
  provider: "none" | "razorpay" | "dev_mock";
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
  providerPlanId: string | null;
}

export interface BillingInvoiceRecord {
  id: string;
  shopId: string;
  subscriptionId: string;
  providerPaymentId: string | null;
  providerInvoiceId: string | null;
  amountPaise: number;
  currency: string;
  status: "paid" | "failed" | "refunded" | "pending";
  invoiceUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface SubscriptionEntitlements {
  effectiveStatus: SubscriptionStatus;
  plan: PlanDefinition;
  canWriteTransactions: boolean;
  canReadAndExport: boolean;
  isTrialActive: boolean;
  trialDaysRemaining: number;
  reminderMilestone: "day_23" | "day_28" | "day_30" | null;
}

const MS_PER_DAY = 86_400_000;

/**
 * Pure server-side entitlement evaluation.
 * Never trusts client-supplied dates, prices, or status flags.
 */
export function evaluateSubscriptionAccess(
  sub: SubscriptionRecord,
  now: Date = new Date()
): SubscriptionEntitlements {
  const plan = getPlanByKey(sub.planKey) ?? getPlanByKey("starter")!;
  const nowMs = now.getTime();
  const trialEndMs = new Date(sub.trialEndsAt).getTime();
  const periodEndMs = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : null;

  let effectiveStatus: SubscriptionStatus = sub.status;
  if (sub.status === "trialing" && nowMs > trialEndMs) {
    effectiveStatus = "expired";
  } else if (sub.status === "cancelled" && periodEndMs !== null && nowMs > periodEndMs) {
    effectiveStatus = "expired";
  }

  const isTrialActive = effectiveStatus === "trialing";
  const trialDaysRemaining = isTrialActive
    ? Math.max(0, Math.ceil((trialEndMs - nowMs) / MS_PER_DAY))
    : 0;

  let reminderMilestone: "day_23" | "day_28" | "day_30" | null = null;
  if (effectiveStatus === "expired" && sub.status === "trialing") {
    reminderMilestone = "day_30";
  } else if (isTrialActive) {
    if (trialDaysRemaining <= 2) reminderMilestone = "day_28";
    else if (trialDaysRemaining <= 7) reminderMilestone = "day_23";
  }

  const canWriteTransactions =
    effectiveStatus === "trialing" ||
    effectiveStatus === "authenticated" ||
    effectiveStatus === "active" ||
    (effectiveStatus === "cancelled" && periodEndMs !== null && nowMs <= periodEndMs);

  return {
    effectiveStatus,
    plan,
    canWriteTransactions,
    canReadAndExport: true, // Shopkeepers always retain read & export access to their records
    isTrialActive,
    trialDaysRemaining,
    reminderMilestone,
  };
}

function mapSubscriptionRow(row: Record<string, unknown>): SubscriptionRecord {
  return {
    id: String(row.id),
    shopId: String(row.shop_id),
    planKey: (row.plan_key as PlanKey) ?? "starter",
    status: row.status as SubscriptionStatus,
    trialStartsAt: new Date(row.trial_starts_at as string | Date).toISOString(),
    trialEndsAt: new Date(row.trial_ends_at as string | Date).toISOString(),
    currentPeriodStart: row.current_period_start
      ? new Date(row.current_period_start as string | Date).toISOString()
      : null,
    currentPeriodEnd: row.current_period_end
      ? new Date(row.current_period_end as string | Date).toISOString()
      : null,
    cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
    cancelledAt: row.cancelled_at ? new Date(row.cancelled_at as string | Date).toISOString() : null,
    provider: (row.provider as SubscriptionRecord["provider"]) ?? "none",
    providerCustomerId: row.provider_customer_id ? String(row.provider_customer_id) : null,
    providerSubscriptionId: row.provider_subscription_id
      ? String(row.provider_subscription_id)
      : null,
    providerPlanId: row.provider_plan_id ? String(row.provider_plan_id) : null,
  };
}

export async function getShopSubscription(shopId: string): Promise<SubscriptionRecord | null> {
  const res = await getControlPool().query(
    `SELECT * FROM subscriptions WHERE shop_id = $1 LIMIT 1`,
    [shopId]
  );
  if (!res.rows[0]) return null;
  return mapSubscriptionRow(res.rows[0]);
}

export async function listShopInvoices(shopId: string): Promise<BillingInvoiceRecord[]> {
  const res = await getControlPool().query(
    `SELECT id, shop_id, subscription_id, provider_payment_id, provider_invoice_id,
            amount_paise, currency, status, invoice_url, paid_at, created_at
     FROM billing_invoices
     WHERE shop_id = $1
     ORDER BY created_at DESC
     LIMIT 50`,
    [shopId]
  );
  return res.rows.map((r) => ({
    id: String(r.id),
    shopId: String(r.shop_id),
    subscriptionId: String(r.subscription_id),
    providerPaymentId: r.provider_payment_id ? String(r.provider_payment_id) : null,
    providerInvoiceId: r.provider_invoice_id ? String(r.provider_invoice_id) : null,
    amountPaise: Number(r.amount_paise),
    currency: String(r.currency),
    status: r.status as BillingInvoiceRecord["status"],
    invoiceUrl: r.invoice_url ? String(r.invoice_url) : null,
    paidAt: r.paid_at ? new Date(r.paid_at as string | Date).toISOString() : null,
    createdAt: new Date(r.created_at as string | Date).toISOString(),
  }));
}

/**
 * Transitions expired trials in bulk (idempotent job).
 */
export async function expireElapsedTrials(): Promise<{ expiredCount: number }> {
  const pool = getControlPool();
  const res = await pool.query(
    `UPDATE subscriptions
     SET status = 'expired', updated_at = NOW()
     WHERE status = 'trialing' AND trial_ends_at < NOW()
     RETURNING id, shop_id`
  );

  for (const row of res.rows) {
    const key = `trial_expired:${row.shop_id}:${new Date().toISOString().slice(0, 10)}`;
    await pool.query(
      `INSERT INTO notification_logs (id, shop_id, notification_key, channel, status)
       VALUES ($1, $2, $3, 'email', 'queued')
       ON CONFLICT (notification_key) DO NOTHING`,
      [`notif_${crypto.randomUUID().slice(0, 12)}`, row.shop_id, key]
    );
  }

  return { expiredCount: res.rowCount ?? 0 };
}

export async function recordWebhookAndSyncSubscription(params: {
  provider: "razorpay" | "dev_mock";
  eventId: string;
  eventType: string;
  rawPayload: string;
  providerSubscriptionId?: string | null;
  providerPlanId?: string | null;
  shopIdHint?: string | null;
  planKeyHint?: PlanKey | null;
  periodStartUnix?: number | null;
  periodEndUnix?: number | null;
  paymentId?: string | null;
  invoiceId?: string | null;
  amountPaise?: number | null;
}): Promise<{ duplicate: boolean; status: "processed" | "ignored" }> {
  const pool = getControlPool();
  const client = await pool.connect();
  const payloadHash = crypto.createHash("sha256").update(params.rawPayload).digest("hex");

  try {
    await client.query("BEGIN");

    // 1. Idempotency check on billing_events.event_id
    const existing = await client.query(
      `SELECT id FROM billing_events WHERE event_id = $1 LIMIT 1`,
      [params.eventId]
    );
    if (existing.rows.length > 0) {
      await client.query("COMMIT");
      return { duplicate: true, status: "ignored" };
    }

    // 2. Locate subscription by provider_subscription_id or shop_id hint
    let subRow: Record<string, unknown> | undefined;
    if (params.providerSubscriptionId) {
      const r = await client.query(
        `SELECT * FROM subscriptions WHERE provider_subscription_id = $1 LIMIT 1 FOR UPDATE`,
        [params.providerSubscriptionId]
      );
      subRow = r.rows[0];
    }
    if (!subRow && params.shopIdHint) {
      const r = await client.query(
        `SELECT * FROM subscriptions WHERE shop_id = $1 LIMIT 1 FOR UPDATE`,
        [params.shopIdHint]
      );
      subRow = r.rows[0];
    }

    if (!subRow) {
      await client.query(
        `INSERT INTO billing_events (id, provider, event_id, event_type, subscription_id, payload_hash, processing_status, error_detail)
         VALUES ($1, $2, $3, $4, NULL, $5, 'ignored', 'No matching subscription')`,
        [`evt_${crypto.randomUUID().slice(0, 12)}`, params.provider, params.eventId, params.eventType, payloadHash]
      );
      await client.query("COMMIT");
      return { duplicate: false, status: "ignored" };
    }

    const subId = String(subRow.id);
    const shopId = String(subRow.shop_id);
    const periodStart = params.periodStartUnix ? new Date(params.periodStartUnix * 1000) : null;
    const periodEnd = params.periodEndUnix ? new Date(params.periodEndUnix * 1000) : null;

    let nextStatus: SubscriptionStatus | null = null;
    let cancelAtPeriodEnd: boolean | null = null;

    switch (params.eventType) {
      case "subscription.authenticated":
        nextStatus = "authenticated";
        break;
      case "subscription.activated":
      case "subscription.charged":
        nextStatus = "active";
        cancelAtPeriodEnd = false;
        break;
      case "subscription.pending":
      case "subscription.halted":
      case "payment.failed":
        nextStatus = "past_due";
        break;
      case "subscription.cancelled":
        nextStatus = "cancelled";
        cancelAtPeriodEnd = true;
        break;
      case "subscription.completed":
        nextStatus = "expired";
        break;
      default:
        break;
    }

    if (nextStatus) {
      await client.query(
        `UPDATE subscriptions
         SET status = $1,
             plan_key = COALESCE($2, plan_key),
             provider = $3,
             provider_subscription_id = COALESCE($4, provider_subscription_id),
             provider_plan_id = COALESCE($5, provider_plan_id),
             current_period_start = COALESCE($6, current_period_start),
             current_period_end = COALESCE($7, current_period_end),
             cancel_at_period_end = COALESCE($8, cancel_at_period_end),
             updated_at = NOW()
         WHERE id = $9`,
        [
          nextStatus,
          params.planKeyHint ?? null,
          params.provider,
          params.providerSubscriptionId ?? null,
          params.providerPlanId ?? null,
          periodStart,
          periodEnd,
          cancelAtPeriodEnd,
          subId,
        ]
      );
    }

    // 3. Record invoice for charged or failed payment events
    if (
      (params.eventType === "subscription.charged" || params.eventType === "payment.failed") &&
      params.paymentId &&
      typeof params.amountPaise === "number"
    ) {
      const invStatus = params.eventType === "subscription.charged" ? "paid" : "failed";
      await client.query(
        `INSERT INTO billing_invoices (id, shop_id, subscription_id, provider_payment_id, provider_invoice_id, amount_paise, currency, status, paid_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'INR', $7, $8)
         ON CONFLICT (provider_payment_id) DO NOTHING`,
        [
          `inv_${crypto.randomUUID().slice(0, 12)}`,
          shopId,
          subId,
          params.paymentId,
          params.invoiceId ?? null,
          params.amountPaise,
          invStatus,
          invStatus === "paid" ? new Date() : null,
        ]
      );
    }

    await client.query(
      `INSERT INTO billing_events (id, provider, event_id, event_type, subscription_id, payload_hash, processing_status)
       VALUES ($1, $2, $3, $4, $5, $6, 'processed')`,
      [`evt_${crypto.randomUUID().slice(0, 12)}`, params.provider, params.eventId, params.eventType, subId, payloadHash]
    );

    await client.query("COMMIT");
    return { duplicate: false, status: "processed" };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
