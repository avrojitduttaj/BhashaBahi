# BhashaBahi — Implementation Notes

**Last updated:** 2026-11-29  
**Round:** Scaler × Wispr Flow Hackathon — Round 2

---

## 1. Repository Audit Findings

- **Initial repository state:** Greenfield project containing only the four specification documents in `docs/`:
  - `docs/PRD.md` (v3.0)
  - `docs/TECHSTACKS.md` (v3.0)
  - `docs/DESIGN.md` (v3.0)
  - `docs/SECURITY.md` (v1.0)
- **Runtime environment verified:**
  - Node.js `v26.13.1`
  - npm `11.20.0`
  - pnpm `11.11.0`
  - Docker `29.9.2`, Docker Compose `v5.6.1` (note: Docker Desktop daemon was not running during initial audit)
- **Selected stack (per `docs/TECHSTACKS.md`):**
  - Next.js 15 (App Router) + React 19 + TypeScript (`strict: true`)
  - Tailwind CSS v4 with CSS variables matching `docs/DESIGN.md`
  - Zod for runtime command and API validation
  - PostgreSQL (`pg`) with separate control-plane DB and per-shop operational DBs
  - Vitest for unit and integration testing

---

## 2. Verified Wispr Flow Integration Findings

Inspected official Wispr Flow documentation (`https://docs.wisprflow.ai/`):

1. **Direct Programmatic API (Verified):**
   - Wispr Flow provides a **Voice Interface API** at `https://platform-api.wisprflow.ai/api/v1/dash/api` (REST) and `wss://platform-api.wisprflow.ai/api/v1/dash/client_ws` (WebSocket).
   - **Audio requirement:** Single-channel (mono), 16-bit PCM WAV sampled at **16 kHz**, base64-encoded. Standard browser `MediaRecorder` outputs `.webm`/Opus, so browser audio must be resampled/encoded to 16 kHz 16-bit PCM WAV before sending.
   - **Languages:** Supports 100+ languages including **Hindi** (`"hi"`) and **Hinglish** (configured explicitly rather than auto-detected from `["hi", "en"]`), plus `dictionary_context` for domain terms (e.g., `"atta"`, `"udhaar"`, `"khata"`, `"rupaye"`).
   - **Authentication:** Organization API key (`WISPR_FLOW_API_KEY`) on the server, or short-lived client JWT tokens minted from the org API key. Developer API access requires organization approval on `platform.wisprflow.ai`.
2. **External / System-Wide Dictation (Verified):**
   - Wispr Flow desktop apps (macOS, Windows) provide system-wide dictation into any focused text input.
   - **Pricing tiers (verified):** Free plan ($0/mo, 2,000 words/week on desktop), Pro ($12/user/mo annual or $15/mo monthly), Growth ($18/user/mo annual or $23/mo monthly), Enterprise (custom).
3. **Implemented Fallback Hierarchy in BhashaBahi:**
   1. **Wispr Flow REST API Adapter** (`POST /api/voice/transcribe`): Enabled when `WISPR_FLOW_API_KEY` is configured on the server. Browser records mic audio, encodes 16 kHz mono 16-bit PCM WAV, and posts to our server route (key never leaves server).
   2. **Wispr Flow System-Wide Dictation**: Shopkeeper focuses the editable transcript box and dictates via Wispr Flow desktop hotkey.
   3. **Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)**: Genuine in-browser speech fallback when supported by Chromium/Edge/Chrome, clearly labeled as `Browser Speech Recognition` (never mislabeled as Wispr Flow).
   4. **Editable Text Input**: Always available final fallback; zero credentials required.

---

## 3. Architectural & Scope Decisions

- **Round 2 Priority:** Complete, reliable end-to-end voice-to-confirmed-sale workflow (`create_sale`) with deterministic paise arithmetic, ambiguity clarification, explicit confirmation, atomic persistence, idempotency, and database-per-shop tenant isolation.
- **Database-per-Shop Isolation:**
  - `bhashabahi_control` database holds `users`, `shops`, `shop_memberships`, `shop_db_assignments`, `sessions`, and `audit_logs`.
  - `bhashabahi_shop_a` ("Sharma Kirana Store") and `bhashabahi_shop_b` ("Gupta Provision Store") each have their own PostgreSQL database and distinct least-privilege database user (`shop_a_user`, `shop_b_user`).
  - `TenantRouter` resolves `(userId, shopId)` -> verifies membership -> looks up `shop_db_assignments` -> fetches credential from `SecretProvider` -> connects only to that shop's pool. Fails closed on any error.
- **No Barcodes:** Barcode scanning and barcode-based billing are explicitly excluded.
- **Command Interpretation:** Deterministic Hinglish/Hindi/English parser (`src/lib/commands/parser.ts`) works offline with zero external LLM keys required, while cleanly supporting an optional LLM enhancement boundary if configured later.
