# BhashaBahi — Round 2 Pitch Deck

**Tagline:** Speak the sale. Know the hisaab.  
**Team / Event:** Scaler × Wispr Flow Hackathon · Round 2

---

## Slide 1: Title
- **BhashaBahi** — Voice-first bookkeeping assistant for Indian kirana shops
- *Speak naturally. Review clearly. Confirm confidently.*

## Slide 2: The Problem
- Kirana shopkeepers serve customers continuously while tracking bills, stock, cash, and udhaar (credit).
- Paper bahi-khata is fast to scribble but error-prone for totals, stock, and dues.
- Conventional billing apps require typing, form navigation, or barcode scanners—impractical at a busy counter.

## Slide 3: Target Users & Current Workflow
- **Primary user:** Neighbourhood kirana shopkeeper (1–3 staff, smartphone-first, Hindi/Hinglish/regional speech).
- **Daily reality:** Mixed cash + udhaar sales, loose & packaged units (packet, bottle, kg), frequent interruptions.

## Slide 4: Solution — Voice-First Bookkeeping
- Speak a sale in natural Hinglish: *"Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar."*
- BhashaBahi transcribes, resolves shop catalogue & customer, asks focused clarifications on ambiguity, and requires **explicit confirmation** before writing to the ledger.

## Slide 5: Core Product Journey (Implemented in Round 2)
- Voice Input → Editable Transcript → Zod-Validated Interpretation → Deterministic Paise Calculation → Editable Preview → Explicit Confirmation → Atomic PostgreSQL Commit → Updated Hisaab, Stock & Khata.

## Slide 6: Addressable Market (Transparent Assumptions)
- **TAM (India Kirana / Unorganized Grocery):** Widely cited industry estimates place India's kirana stores at ~12–13 million outlets (assumption: 12M stores).
- **SAM (Smartphone-enabled urban & semi-urban kiranas):** Assuming ~40% (~4.8M stores) actively use smartphones for UPI/WhatsApp business workflows.
- **SOM (Initial 3-year target):** 0.5%–1% of SAM (~24,000–48,000 active shops) via vernacular retail networks.
- *Note: Figures above are transparent market-sizing assumptions for pilot planning, not claimed customer adoption.*

## Slide 7: Third-Party Dependencies & Risks
- **Wispr Flow (Voice Interface API & Desktop Dictation):**
  - *Capabilities:* 100+ languages including Hindi & Hinglish; 16 kHz mono 16-bit PCM WAV REST/WebSocket API.
  - *Cost & Access:* Consumer Free tier (2,000 words/week), Pro ($12–15/user/mo); Developer API requires organization approval.
  - *Risks:* Connectivity dependency, API approval/quota limits, audio latency in noisy shops.
- **PostgreSQL:** Persistent relational storage with ACID transactions (self-hosted in Docker or managed in cloud).

## Slide 8: Fallback & Degraded-Mode Strategy
- **4-Tier Honest Input Hierarchy:**
  1. Wispr Flow system-wide dictation inserts text into the focused command field
  2. Wispr Flow System-Wide Desktop Dictation
  3. Browser Web Speech API (`SpeechRecognition`, explicitly labeled)
  4. Editable Text Input (always available, zero credentials required)
- App starts cleanly via `docker compose up` with **zero** external API keys.

## Slide 9: Security & Financial Integrity
- **Database-per-Shop Isolation:** Separate PostgreSQL database & role per shop (`bhashabahi_shop_a`, `bhashabahi_shop_b`), routed by a fail-closed server-side `TenantRouter`.
- **Exact Money:** Integer paise arithmetic (no floats), atomic transactions, and idempotency keys preventing duplicate bills.

## Slide 10: Go-to-Market Plan
- **Phase 1:** Assisted onboarding pilots with 20–50 neighbourhood kiranas via local retailer associations.
- **Phase 2:** Vernacular short-video demos (WhatsApp/YouTube) + referral incentives.
- **Phase 3:** Freemium model (free core ledger; paid subscription for multi-staff & cloud backup, pending pilot validation).

## Slide 11: Prototype Status & Next Steps
- **Implemented Today:** End-to-end voice-to-sale workflow, Wispr Flow PCM WAV adapter + fallbacks, ambiguity clarification, atomic PostgreSQL persistence, database-per-shop isolation, Today's Hisaab, Transactions, Stock, and Khata views.
- **Next:** Voice-driven repayments, stock-in, and field pilot with real kirana shopkeepers.
