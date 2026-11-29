# BhashaBahi — Implementation Notes

**Last updated:** 2026-11-29  
**Status:** Security-hardened & functionally repaired

---

## 1. Repository & Repair Findings

- **Stack:** Next.js 15.2 (App Router), React 19, TypeScript 5.7 (`strict: true`), Tailwind CSS v4, Zod, PostgreSQL 16 (`pg`), Vitest, Playwright.
- **Package Manager:** `pnpm` (`pnpm-lock.yaml` preserved).
- **Security & Functional Repairs Applied:**
  - Removed public PostgreSQL port publishing from `docker-compose.yml`; isolated `postgres` on `bhashabahi_internal` (`internal: true`).
  - Replaced hardcoded SQL passwords with environment-driven `docker/postgres/init-multi-db.sh` and least-privilege roles (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`).
  - Added startup env validation (`src/lib/config/env.ts`) that fails closed in production (`APP_ENV=production`).
  - Added `scrypt` password login, `isDemoAuthAllowed()` guard, `isSameOriginRequest` CSRF check, rate limiting, security headers, and Sign Out UI.
  - Implemented full Inventory CRUD + Stock-In (`/api/inventory`, `/api/inventory/[id]`, `/api/inventory/stock-in`, `/stock`), Customer Khata + Repayment (`/api/customers`, `/api/customers/[id]`, `/api/customers/[id]/repayments`, `/customers`) with overpayment rejection, and separated Sales vs Repayments in `/transactions`.

---

## 2. Verified Wispr Flow Integration Findings

Inspected official Wispr Flow documentation (`https://docs.wisprflow.ai/`):

1. **Direct Programmatic API:**
   - Endpoint: `https://platform-api.wisprflow.ai/api/v1/dash/api` (REST), requiring `WISPR_FLOW_API_KEY` (server-side only).
   - Audio format: 16 kHz mono 16-bit PCM WAV, base64-encoded (`src/lib/voice/wav-encoder.ts`).
2. **Honest Fallback Hierarchy:**
   1. **Wispr Flow REST API Adapter** (`POST /api/voice/transcribe`): Used only when `WISPR_FLOW_API_KEY` is configured on the server.
   2. **Wispr Flow System-Wide Dictation**: Shopkeeper focuses the editable transcript box and dictates via Wispr Flow desktop app.
   3. **Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)**: Genuine in-browser speech fallback when supported, labeled as `browser-speech`.
   4. **Editable Text Input**: Always available final fallback; zero credentials required.

---

## 3. Known Limitations

- Live Wispr Flow REST API transcription requires a valid `WISPR_FLOW_API_KEY` and network access to `platform.wisprflow.ai`; when unset, the UI honestly reports that it is unconfigured and uses browser speech or editable text.
- Automated Playwright E2E tests verify the UI using editable text input; real microphone speech recognition depends on browser support (`SpeechRecognition` in Chromium/Edge/Chrome) and OS microphone permissions.
