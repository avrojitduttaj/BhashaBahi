# BhashaBahi — Payment Provider Setup (Razorpay Subscriptions)

## 1. Razorpay Account & Eligibility Notes
Based on Razorpay Subscriptions documentation:
- **Account Activation:** Complete Razorpay merchant KYC and ensure **Subscriptions** (including **UPI AutoPay** / **eMandate** / **Cards**) is enabled on the merchant account.
- **UPI AutoPay Constraints:**
  - Maximum per-transaction limit for standard recurring UPI AutoPay is ₹15,000 (well above BhashaBahi's ₹99 and ₹199 monthly plans).
  - **Plan Modification Rule:** Once a UPI AutoPay mandate is authenticated, Razorpay does not allow modifying the subscription plan in-place. Plan upgrades/downgrades must cancel the existing subscription and start a new checkout.

## 2. Required Environment Variables
Set these on the server only (never expose `KEY_SECRET` or `WEBHOOK_SECRET` to `NEXT_PUBLIC_*`):

```env
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
RAZORPAY_PLAN_STARTER_MONTHLY=plan_...
RAZORPAY_PLAN_PLUS_MONTHLY=plan_...
```

## 3. Razorpay Dashboard Setup Steps
1. Create two Monthly Plans in Razorpay Dashboard (or via API):
   - **Starter Monthly:** `9900` paise (₹99.00), `period: monthly`, `interval: 1`.
   - **Plus Monthly:** `19900` paise (₹199.00), `period: monthly`, `interval: 1`.
2. Copy the resulting `plan_...` IDs into `RAZORPAY_PLAN_STARTER_MONTHLY` and `RAZORPAY_PLAN_PLUS_MONTHLY`.
3. Configure a Webhook in Razorpay Dashboard (`Settings > Webhooks`):
   - **URL:** `https://<your-domain>/api/billing/webhook`
   - **Secret:** Strong random string matching `RAZORPAY_WEBHOOK_SECRET`.
   - **Events to enable:**
     - `subscription.authenticated`
     - `subscription.activated`
     - `subscription.charged`
     - `subscription.pending`
     - `subscription.halted`
     - `subscription.cancelled`
     - `subscription.completed`
     - `payment.failed`

## 4. Local / Unconfigured Behavior
If Razorpay credentials are unset, `/api/billing/checkout` fails closed with `503 Service Unavailable` (`BILLING_NOT_CONFIGURED`). Missing credentials never produce fake successful payments.
