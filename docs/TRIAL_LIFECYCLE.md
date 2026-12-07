# BhashaBahi — Trial Lifecycle

## 1. Trial Activation
- Triggered during `/signup` (`POST /api/auth/signup`).
- Inserts a `subscriptions` row in `bhashabahi_control` with:
  - `status = 'trialing'`
  - `trial_starts_at = NOW()`
  - `trial_ends_at = NOW() + INTERVAL '30 days'`
  - `provider = 'none'`
- No card, UPI AutoPay mandate, or bank details are collected during trial signup.

## 2. Trial Countdown & Reminders
- Dashboard (`/dashboard`) and Billing Settings (`/settings/billing`) display remaining days computed server-side via `GET /api/billing/subscription`.
- Reminder milestones evaluated by `evaluateSubscriptionAccess`:
  - `day_23` (7 days remaining)
  - `day_28` (2 days remaining)
  - `day_30` (trial expired)
- Reminder dispatches are deduplicated via `notification_logs.notification_key` (`UNIQUE` constraint) to guarantee notification idempotency.

## 3. Trial Expiration & Recovery
- `expireElapsedTrials()` transitions `trialing` rows where `trial_ends_at < NOW()` to `status = 'expired'`.
- Shopkeepers are never surprise-charged when the 30-day trial ends.
- To continue creating new transactions after expiry, the shop owner initiates Razorpay checkout from `/settings/billing`. Existing records remain readable, and shopkeepers can request a full export anytime via the Contact page's `"Data Export / Deletion Request"` topic.
