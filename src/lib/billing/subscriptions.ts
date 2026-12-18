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
  pendingPlanKey?: PlanKey | null;
  status: SubscriptionStatus;
  endedFromTrial?: boolean;
  trialStartsAt: string;
  trialEndsAt: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt: string | null;
  lastProviderEventAt?: string | null;
  provider: "none" | "razorpay" | "dev_mock";
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
  providerPlanId: string | null;
}

export class SubscriptionAccessError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "SubscriptionAccessError";
    this.statusCode = statusCode;
    this.code = code;
  }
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
  if (
    (effectiveStatus === "expired" && sub.status === "trialing") ||
    (sub.status === "expired" && Boolean(sub.endedFromTrial))
  ) {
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
    pendingPlanKey: row.pending_plan_key ? (row.pending_plan_key as PlanKey) : null,
    status: row.status as SubscriptionStatus,
    endedFromTrial: Boolean(row.ended_from_trial),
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
    lastProviderEventAt: row.last_provider_event_at
      ? new Date(row.last_provider_event_at as string | Date).toISOString()
      : null,
    provider: (row.provider as SubscriptionRecord["provider"]) ?? "none",
    providerCustomerId: row.provider_customer_id ? String(row.provider_customer_id) : null,
    providerSubscriptionId: row.provider_subscription_id
      ? String(row.provider_subscription_id)
      : null,
    providerPlanId: row.provider_plan_id ? String(row.provider_plan_id) : null,
  };
}

/**
 * Shared server-side guard enforcing subscription write entitlements.
 * Fails closed if the shop has no subscription row or if writes are blocked (expired / past_due).
 * Read and export endpoints do not call this guard, preserving data access.
 */
export async function assertCanWriteTransactions(shopId: string): Promise<SubscriptionEntitlements> {
  const sub = await getShopSubscription(shopId);
  if (!sub) {
    throw new SubscriptionAccessError(
      "No active trial or subscription found for this shop. Please contact support or activate a plan.",
      403,
      "SUBSCRIPTION_REQUIRED"
    );
  }
  const entitlements = evaluateSubscriptionAccess(sub);
  if (!entitlements.canWriteTransactions) {
    throw new SubscriptionAccessError(
      "Your trial or subscription has ended or payment is past due. Existing records remain readable and exportable; activate a plan in Settings → Billing to record new transactions.",
      403,
      "SUBSCRIPTION_WRITE_BLOCKED"
    );
  }
  return entitlements;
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
 * Transitions expired trials in bulk within a single atomic transaction
 * so status updates and notification queue inserts commit together.
 */
export async function expireElapsedTrials(): Promise<{ expiredCount: number }> {
  const pool = getControlPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await client.query(
      `UPDATE subscriptions
       SET status = 'expired',
           ended_from_trial = TRUE,
           updated_at = NOW()
       WHERE status = 'trialing' AND trial_ends_at < NOW()
       RETURNING id, shop_id`
    );

    const dayKey = new Date().toISOString().slice(0, 10);
    for (const row of res.rows) {
      const key = `trial_expired:${row.shop_id}:${dayKey}`;
      await client.query(
        `INSERT INTO notification_logs (id, shop_id, notification_key, channel, status)
         VALUES ($1, $2, $3, 'email', 'queued')
         ON CONFLICT (notification_key) DO NOTHING`,
        [`notif_${crypto.randomUUID().slice(0, 12)}`, row.shop_id, key]
      );
    }

    await client.query("COMMIT");
    return { expiredCount: res.rowCount ?? 0 };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function recordWebhookAndSyncSubscription(params: {
  provider: "razorpay" | "dev_mock";
  eventId: string;
  eventType: string;
  rawPayload: string;
  eventCreatedAtUnix?: number | null;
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
    const storedProviderSubId = subRow.provider_subscription_id
      ? String(subRow.provider_subscription_id)
      : null;

    // Prevent stale/old subscription events from overwriting a newer replacement subscription
    if (
      params.providerSubscriptionId &&
      storedProviderSubId &&
      storedProviderSubId !== params.providerSubscriptionId
    ) {
      await client.query(
        `INSERT INTO billing_events (id, provider, event_id, event_type, subscription_id, payload_hash, processing_status, error_detail)
         VALUES ($1, $2, $3, $4, $5, $6, 'ignored', 'Mismatched provider_subscription_id')`,
        [`evt_${crypto.randomUUID().slice(0, 12)}`, params.provider, params.eventId, params.eventType, subId, payloadHash]
      );
      await client.query("COMMIT");
      return { duplicate: false, status: "ignored" };
    }

    // Reject stale events older than the last applied provider event timestamp
    const eventAt =
      typeof params.eventCreatedAtUnix === "number" && params.eventCreatedAtUnix > 0
        ? new Date(params.eventCreatedAtUnix * 1000)
        : null;
    const lastEventAt = subRow.last_provider_event_at
      ? new Date(subRow.last_provider_event_at as string | Date)
      : null;
    if (eventAt && lastEventAt && eventAt.getTime() < lastEventAt.getTime()) {
      await client.query(
        `INSERT INTO billing_events (id, provider, event_id, event_type, subscription_id, payload_hash, processing_status, error_detail)
         VALUES ($1, $2, $3, $4, $5, $6, 'ignored', 'Stale provider event')`,
        [`evt_${crypto.randomUUID().slice(0, 12)}`, params.provider, params.eventId, params.eventType, subId, payloadHash]
      );
      await client.query("COMMIT");
      return { duplicate: false, status: "ignored" };
    }

    const periodStart = params.periodStartUnix ? new Date(params.periodStartUnix * 1000) : null;
    const periodEnd = params.periodEndUnix ? new Date(params.periodEndUnix * 1000) : null;

    let nextStatus: SubscriptionStatus | null = null;
    let cancelAtPeriodEnd: boolean | null = null;
    let activatePendingPlan = false;

    const preserveLocalCancel =
      Boolean(subRow.cancel_at_period_end) &&
      storedProviderSubId !== null &&
      storedProviderSubId === params.providerSubscriptionId;

    switch (params.eventType) {
      case "subscription.authenticated":
        nextStatus = preserveLocalCancel ? "cancelled" : "authenticated";
        break;
      case "subscription.activated":
      case "subscription.charged":
        nextStatus = preserveLocalCancel ? "cancelled" : "active";
        cancelAtPeriodEnd = preserveLocalCancel ? true : false;
        activatePendingPlan = true;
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
             plan_key = CASE WHEN $10 THEN COALESCE(pending_plan_key, $2, plan_key) ELSE plan_key END,
             pending_plan_key = CASE WHEN $10 THEN NULL ELSE pending_plan_key END,
             ended_from_trial = CASE WHEN $10 THEN FALSE ELSE ended_from_trial END,
             provider = $3,
             provider_subscription_id = COALESCE($4, provider_subscription_id),
             provider_plan_id = COALESCE($5, provider_plan_id),
             current_period_start = COALESCE($6, current_period_start),
             current_period_end = COALESCE($7, current_period_end),
             cancel_at_period_end = COALESCE($8, cancel_at_period_end),
             last_provider_event_at = COALESCE($11, last_provider_event_at),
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
          activatePendingPlan,
          eventAt,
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

    const evtInsert = await client.query(
      `INSERT INTO billing_events (id, provider, event_id, event_type, subscription_id, payload_hash, processing_status)
       VALUES ($1, $2, $3, $4, $5, $6, 'processed')
       ON CONFLICT (event_id) DO NOTHING
       RETURNING id`,
      [`evt_${crypto.randomUUID().slice(0, 12)}`, params.provider, params.eventId, params.eventType, subId, payloadHash]
    );

    if (evtInsert.rowCount === 0) {
      await client.query("ROLLBACK");
      return { duplicate: true, status: "ignored" };
    }

    await client.query("COMMIT");
    return { duplicate: false, status: "processed" };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
