import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { PLAN_CATALOGUE, TRIAL_DAYS, getPlanByKey } from "@/lib/billing/plans";
import {
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/billing/razorpay";
import { evaluateSubscriptionAccess, type SubscriptionRecord } from "@/lib/billing/subscriptions";
import {
  applyDemoRepayment,
  applyDemoSale,
  createInitialDemoState,
} from "@/lib/demo/fictional-shop";

describe("Server-Controlled Pricing Catalogue", () => {
  it("defines Starter at ₹99/mo (9900 paise), Plus at ₹199/mo (19900 paise), and 30-day trial", () => {
    expect(TRIAL_DAYS).toBe(30);
    expect(PLAN_CATALOGUE.starter.pricePaise).toBe(9900);
    expect(PLAN_CATALOGUE.plus.pricePaise).toBe(19900);
    expect(getPlanByKey("starter")?.name).toBe("Starter");
    expect(getPlanByKey("plus")?.name).toBe("Plus");
    expect(getPlanByKey("enterprise")).toBeNull();
  });
});

describe("Trial Lifecycle & Entitlement Enforcement", () => {
  const baseSub: SubscriptionRecord = {
    id: "sub_test",
    shopId: "shop_test",
    planKey: "starter",
    status: "trialing",
    trialStartsAt: "2026-12-01T00:00:00.000Z",
    trialEndsAt: "2026-12-31T00:00:00.000Z",
    currentPeriodStart: null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    cancelledAt: null,
    provider: "none",
    providerCustomerId: null,
    providerSubscriptionId: null,
    providerPlanId: null,
  };

  it("allows writes during active trial and computes remaining days + reminders", () => {
    const day24 = new Date("2026-12-25T00:00:00.000Z"); // 6 days left
    const ent = evaluateSubscriptionAccess(baseSub, day24);
    expect(ent.effectiveStatus).toBe("trialing");
    expect(ent.isTrialActive).toBe(true);
    expect(ent.trialDaysRemaining).toBe(6);
    expect(ent.canWriteTransactions).toBe(true);
    expect(ent.canReadAndExport).toBe(true);
    expect(ent.reminderMilestone).toBe("day_23");

    const day29 = new Date("2026-12-30T00:00:00.000Z"); // 1 day left
    expect(evaluateSubscriptionAccess(baseSub, day29).reminderMilestone).toBe("day_28");
  });

  it("transitions to expired after trialEndsAt while preserving read/export access", () => {
    const afterExpiry = new Date("2027-01-01T00:00:00.000Z");
    const ent = evaluateSubscriptionAccess(baseSub, afterExpiry);
    expect(ent.effectiveStatus).toBe("expired");
    expect(ent.isTrialActive).toBe(false);
    expect(ent.trialDaysRemaining).toBe(0);
    expect(ent.canWriteTransactions).toBe(false);
    expect(ent.canReadAndExport).toBe(true);
    expect(ent.reminderMilestone).toBe("day_30");
  });

  it("blocks writes on past_due while keeping read/export open", () => {
    const pastDue: SubscriptionRecord = { ...baseSub, status: "past_due" };
    const ent = evaluateSubscriptionAccess(pastDue, new Date("2026-12-10T00:00:00.000Z"));
    expect(ent.effectiveStatus).toBe("past_due");
    expect(ent.canWriteTransactions).toBe(false);
    expect(ent.canReadAndExport).toBe(true);
  });

  it("allows writes for cancelled subscription until currentPeriodEnd, then expires", () => {
    const cancelled: SubscriptionRecord = {
      ...baseSub,
      status: "cancelled",
      currentPeriodStart: "2026-12-01T00:00:00.000Z",
      currentPeriodEnd: "2026-12-20T00:00:00.000Z",
      cancelAtPeriodEnd: true,
    };
    const beforeEnd = evaluateSubscriptionAccess(cancelled, new Date("2026-12-15T00:00:00.000Z"));
    expect(beforeEnd.effectiveStatus).toBe("cancelled");
    expect(beforeEnd.canWriteTransactions).toBe(true);

    const afterEnd = evaluateSubscriptionAccess(cancelled, new Date("2026-12-21T00:00:00.000Z"));
    expect(afterEnd.effectiveStatus).toBe("expired");
    expect(afterEnd.canWriteTransactions).toBe(false);
    expect(afterEnd.canReadAndExport).toBe(true);
  });
});

describe("Razorpay Signature Verification", () => {
  it("verifies valid webhook HMAC-SHA256 signature and rejects tampered payloads", () => {
    const secret = "test_webhook_secret_12345";
    const rawBody = JSON.stringify({ event: "subscription.charged", payload: { payment: { entity: { amount: 9900 } } } });
    const sig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody + " ", sig, secret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, sig, "wrong_secret")).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, null, secret)).toBe(false);
  });

  it("verifies Razorpay checkout callback signature", () => {
    const keySecret = "rzp_test_secret";
    const paymentId = "pay_123";
    const subscriptionId = "sub_456";
    const sig = crypto
      .createHmac("sha256", keySecret)
      .update(`${paymentId}|${subscriptionId}`)
      .digest("hex");

    expect(
      verifyRazorpayCheckoutSignature({ paymentId, subscriptionId, signature: sig, keySecret })
    ).toBe(true);
    expect(
      verifyRazorpayCheckoutSignature({ paymentId, subscriptionId: "sub_999", signature: sig, keySecret })
    ).toBe(false);
  });
});

describe("Isolated Interactive Demo State", () => {
  it("records a split sale, updates customer udhaar & stock, and resets cleanly", () => {
    const initial = createInitialDemoState();
    const saleRes = applyDemoSale(initial, {
      productId: "demo_atta",
      quantity: 2,
      customerId: "demo_rajesh",
      cashPaidPaise: 5000, // ₹50 cash out of ₹120 total -> ₹70 udhaar
    });

    expect(saleRes.ok).toBe(true);
    if (!saleRes.ok) return;

    const rajesh = saleRes.next.customers.find((c) => c.id === "demo_rajesh")!;
    expect(rajesh.balancePaise).toBe(25000 + 7000);
    const atta = saleRes.next.products.find((p) => p.id === "demo_atta")!;
    expect(atta.stock).toBe(22);

    const repayRes = applyDemoRepayment(saleRes.next, {
      customerId: "demo_rajesh",
      amountPaise: 10000,
    });
    expect(repayRes.ok).toBe(true);
    if (!repayRes.ok) return;
    expect(repayRes.next.customers.find((c) => c.id === "demo_rajesh")!.balancePaise).toBe(22000);

    // Reject overpayment
    const overpay = applyDemoRepayment(repayRes.next, {
      customerId: "demo_rajesh",
      amountPaise: 999900,
    });
    expect(overpay.ok).toBe(false);
  });
});
