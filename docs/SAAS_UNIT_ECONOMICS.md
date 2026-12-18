# BhashaBahi — SaaS Unit Economics

> **Important:** Pricing tiers (₹99/mo Starter, ₹199/mo Plus) are initial hypotheses. Infrastructure and third-party costs below clearly distinguish **verified/reference rates** from **operational estimates** (assumed exchange rate reference: 1 USD ≈ ₹84–₹86; verify current vendor pricing before launch).

---

## 1. Revenue & Payment Processing

- **Starter Plan (Hypothesis):** ₹99/month
- **Plus Plan (Hypothesis):** ₹199/month
- **Razorpay Standard Domestic Fee (Reference Rate, excl. 18% GST):** ~2.0% per successful transaction (~₹1.98 on ₹99, ~₹3.98 on ₹199, plus 18% GST on the fee ≈ ₹2.34 / ₹4.70).
- **Net Revenue After Payment Fee (Estimated):**
  - Starter: ~₹96.66 / shop / month
  - Plus: ~₹194.30 / shop / month

---

## 2. Infrastructure & Operating Cost Estimates by Scale

| Cost Component | Status | Pilot (1–10 shops) | Early Traction (100 shops) | Growth (1,000 shops) |
|----------------|--------|--------------------|----------------------------|----------------------|
| **App Compute (Next.js container)** | Estimate | ₹600–₹1,200/mo ($7–$15) | ₹2,000–₹4,000/mo ($24–$48) | ₹8,000–₹16,000/mo (multi-instance) |
| **PostgreSQL + Backups** | Estimate | ₹1,200–₹2,000/mo ($15–$24) | ₹4,000–₹8,000/mo (pooled/larger RAM) | ₹20,000–₹45,000/mo (connection pooling + PITR) |
| **Transactional Email (Trial/Auth)** | Estimate | ₹0–₹500/mo (free/low tier) | ₹500–₹1,500/mo | ₹2,000–₹5,000/mo |
| **Domain, DNS & Monitoring** | Estimate | ₹150/mo amortized | ₹500–₹1,500/mo | ₹2,000–₹5,000/mo |
| **Voice Input (Browser / OS Dictation)** | Verified | ₹0 (runs on user device) | ₹0 (runs on user device) | ₹0 (runs on user device) |
| **Optional Server Voice Proxy (Wispr)** | Estimate | ₹0 if disabled; usage-based if enabled | Must be metered/capped on Plus tier | Must be metered/capped on Plus tier |

---

## 3. Per-Shop Economics Summary (Estimates)

- **Pilot (10 shops):** Fixed baseline infra (~₹2,000–₹3,700/mo) exceeds revenue (~₹1,000–₹1,500/mo); expected during pilot validation.
- **Early Traction (100 shops, blended ~₹130 ARPU):**
  - Gross revenue: ~₹13,000/mo
  - Payment fees: ~₹300/mo
  - Infra + email: ~₹7,000–₹15,000/mo -> near break-even depending on DB density.
- **Growth (1,000 shops, blended ~₹140 ARPU):**
  - Gross revenue: ~₹1,40,000/mo
  - Payment fees: ~₹3,300/mo
  - Infra + pooling + support tooling: ~₹32,000–₹71,000/mo -> positive unit margin **provided** database-per-shop connection pooling (e.g., PgBouncer or bounded pools) is tuned so 1,000 DBs do not exhaust PostgreSQL `max_connections`.
