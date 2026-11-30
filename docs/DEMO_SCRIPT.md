# BhashaBahi — 3-Minute YouTube Demo Script

**Total duration:** ~2:50 (strictly under 3:00 limit)

## 0:00–0:20 — Problem & Product Intro
- Show **Today's Hisaab** dashboard (`http://localhost:3000`) for Sharma Kirana Store.
- Explain: Indian kirana shopkeepers serve multiple customers at once and struggle to type bills, stock updates, and udhaar into forms. BhashaBahi lets them speak naturally, review deterministically, and confirm safely.

## 0:20–0:45 — Wispr Flow & Honest Voice Input
- Navigate to **Voice Counter** (`/voice`).
- Select the language being spoken, then tap **Tap to speak your entry**. The mic starts immediately; when speech ends, BhashaBahi interprets the transcript and opens the review.
- Keep the transcript editable and identify the actual input mechanism used in this recording. Recognition and mixed-language accuracy depend on the browser speech engine.
- If browser speech is unavailable, use Wispr Flow system-wide dictation into the transcript field, then tap **Understand entry**.
- Keep the transcript editable and identify the actual input mechanism used in this recording.

## 0:45–1:25 — Sample Sale & Editable Transcript
- Speak: *"Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar."*
- Review and edit the inserted transcript, then use automatic speech interpretation, or click **Understand entry** for Wispr Flow or typed text.
- Show the structured **Sale Review & Confirmation** screen:
  - Customer: Ravi
  - Atta: 2 packets → ₹120
  - Oil: 1 bottle → ₹180
  - Bill Total: **₹300** | Cash Received: **₹100** | Credit Created: **₹200**

## 1:25–1:50 — Explicit Confirmation & Atomic Persistence
- Click **Confirm Sale**.
- Show the verified receipt (`Sale record ho gayi`, reference code, timestamp, updated Ravi balance).

## 1:50–2:20 — Persisted Updates Across App
- Navigate to **Today's Hisaab** (shows ₹300 sales, ₹100 cash, ₹200 credit, ₹200 outstanding dues).
- Show **Transactions** (`/transactions`), **Stock** (`/stock` — Atta down from 24 to 22, Oil down from 15 to 14), and **Customers / Khata** (`/customers` — Ravi owes ₹200).

## 2:20–2:45 — Architecture & Security Highlights
- Briefly mention Next.js + PostgreSQL **database-per-shop** isolation (Shop A vs Shop B), integer-paise arithmetic, idempotency protection, and `docker compose up` zero-secret startup.

## 2:45–3:00 — Closing
- "BhashaBahi: Speak the sale. Know the hisaab."
