# BhashaBahi — Pricing & Entitlements

> **Pricing Hypothesis Notice:** The Starter (₹99/month) and Plus (₹199/month) tiers are initial commercial hypotheses for pilot testing, not final market-validated prices.

## 1. Server-Controlled Plan Catalogue (`src/lib/billing/plans.ts`)

All plan keys, prices (stored in integer paise), billing intervals, and feature limits are defined exclusively on the server:

| Plan Key | Name | Monthly Price | Integer Paise | Trial Days | Team Members | Active Products | Universal Voice Assistant |
|----------|------|---------------|---------------|------------|--------------|-----------------|---------------------------|
| `starter` | Starter | ₹99/month | `9900` | `30` | `1` (Owner) | `250` | No |
| `plus` | Plus | ₹199/month | `19900` | `30` | `3` (Owner + Staff) | Unlimited (`null`) | Yes |

## 2. Entitlement Enforcement (`src/lib/billing/subscriptions.ts`)

- `evaluateSubscriptionAccess(sub, now)` computes `effectiveStatus`, `canWriteTransactions`, `canReadAndExport`, `trialDaysRemaining`, and `reminderMilestone` on the server.
- **Data-First Guarantee:** `canReadAndExport` is always `true`. Even when a trial expires (`expired`) or a payment fails (`past_due`), shopkeepers are never locked out of viewing or exporting their existing sales, customer khata balances, or inventory records.
- Client-side UI cannot override plan prices, trial end dates, or subscription status.
