# BhashaBahi — Implementation Notes

**Last updated:** 2026-11-30
**Status:** Submission sprint in progress; local build verified, Docker runtime not verified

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

## 2. Wispr Flow Integration Findings

The official Wispr Flow documentation describes Flow dictating into the currently focused text field. I could not verify the repository's previously documented audio-upload REST endpoint in official documentation, so I removed that unverified API client, server route, credentials, and claims.

Supported input paths:

1. **Wispr Flow dictation:** Focus the command field and dictate using Flow's desktop or mobile controls; the inserted transcript remains editable.
2. **Browser Speech Recognition:** The mic button invokes the browser's `SpeechRecognition` API and is labeled separately from Wispr Flow.
3. **Manual text:** Always available.

## 3. Known Limitations

- The real Wispr Flow dictation workflow still needs a manual demonstration on the submission device.
- Hindi/English selection configures the browser speech fallback; actual Wispr Flow language selection is managed by Flow.
- Docker Compose and PostgreSQL runtime could not be verified because the Docker Desktop daemon was unavailable during this session.
- The existing Playwright end-to-end flow was updated for the new command desk but could not run without the Docker-backed app and database.
