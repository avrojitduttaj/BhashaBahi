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
- Choose a speech language, tap **Speak your entry**, and say what happened. English terms can be mixed into the selected Indian language.
- Browser speech is interpreted when the utterance ends. Wispr Flow dictation and typed text remain editable and use **Understand entry**.
- BhashaBahi resolves shop catalogue & customer, asks focused clarifications on ambiguity, and requires **explicit confirmation** before writing to the ledger.

## Slide 5: Core Product Journey
- Voice Input → Editable Transcript → Command Interpretation → Deterministic Paise Calculation → Editable Preview → Explicit Confirmation → Atomic PostgreSQL Commit → Updated Hisaab, Stock & Khata.
## Slide 6: Addressable Market (Transparent Assumptions)
- **TAM (India Kirana / Unorganized Grocery):** Widely cited industry estimates place India's kirana stores at ~12–13 million outlets (assumption: 12M stores).
- **SAM (Smartphone-enabled urban & semi-urban kiranas):** Assuming ~40% (~4.8M stores) actively use smartphones for UPI/WhatsApp business workflows.
- **SOM (Initial 3-year target):** 0.5%–1% of SAM (~24,000–48,000 active shops) via vernacular retail networks.
- *Note: Figures above are transparent market-sizing assumptions for pilot planning, not claimed customer adoption.*

## Slide 7: Third-Party Dependencies & Risks
- **Wispr Flow:** Used as system-wide dictation into the focused editable command field. The app does not upload microphone audio to a Wispr API.
- **Browser SpeechRecognition:** The in-app mic offers Hindi/Hinglish, Indian English, Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu, and Urdu locale choices where the browser speech engine supports them.
- **Language limitation:** Common shop command phrases and number words are normalized for these languages; speech accuracy, code-switching, and locale availability depend on the selected speech engine and still need device-level evaluation.
- **PostgreSQL:** Persistent relational storage with ACID transactions (self-hosted in Docker or managed in cloud).

## Slide 8: Voice Entry & Fallback
1. One-tap browser speech CTA starts listening in the selected language and interprets the transcript when speech ends.
2. Wispr Flow system-wide dictation inserts text into the editable command field.
3. Manual text remains available when speech is unavailable.
- Every path shows a review step; the app never saves a financial change without confirmation.
- App starts cleanly via Docker Compose with **zero** speech-provider API keys.
## Slide 9: Security & Financial Integrity
- **Database-per-Shop Isolation:** Separate PostgreSQL database & role per shop (`bhashabahi_shop_a`, `bhashabahi_shop_b`), routed by a fail-closed server-side `TenantRouter`.
- **Exact Money:** Integer paise arithmetic (no floats), atomic transactions, and idempotency keys preventing duplicate bills.

## Slide 10: Go-to-Market Plan
- **Phase 1:** Assisted onboarding pilots with 20–50 neighbourhood kiranas via local retailer associations.
- **Phase 2:** Vernacular short-video demos (WhatsApp/YouTube) + referral incentives.
- **Phase 3:** Freemium model (free core ledger; paid subscription for multi-staff & cloud backup, pending pilot validation).

## Slide 11: Prototype Status & Next Steps
- **Implemented:** Voice-first sale review and confirmation, one-tap speech entry, multilingual locale choices with common-command normalization, Wispr Flow text dictation, atomic PostgreSQL persistence, database-per-shop isolation, Today's Hisaab, Transactions, Stock, and Khata views.
- **Still to verify:** Real speech recognition and mixed-language accuracy on the submission device; end-to-end locale coverage with representative shop commands.