# BHASHABAHI
## Technical Stack & Implementation Specification

**Version:** 3.0 — Hackathon Round 2  
**Status:** Implementation specification  
**Product:** Voice-first bookkeeping assistant for Indian kirana shops  
**Primary objective:** Build a reproducible prototype that converts a genuine spoken sale into a validated, confirmed, and persisted transaction.

---

# 1. Technical Objectives

The implementation must satisfy these objectives in priority order:

1. Deliver one complete voice-to-confirmed-sale workflow.
2. Investigate and implement a genuine Wispr Flow integration wherever an officially supported integration path exists.
3. Maintain a usable voice-input fallback when Wispr Flow is unavailable.
4. Calculate bills, payments, credit, and stock changes deterministically.
5. Persist all related transaction records atomically.
6. Start through `docker compose up` without real API keys or a `.env` file.
7. Provide a responsive, accessible interface following the Master UI/UX Design Specification.
8. Include automated tests, implementation documentation, and reproducible setup instructions.
9. Prepare the repository for the public GitHub submission, the three-minute YouTube demonstration, and the pitch deck.

The broader product architecture should support future product management, inventory queries, customer khata, and repayments, but those features must not delay the core Round 2 workflow.

---

# 2. Technology Selection

The following is the preferred stack. It is not permission to replace an existing working project or ignore a mandatory hackathon configuration.

| Layer | Preferred technology | Purpose |
|---|---|---|
| Application framework | Next.js App Router | Routing, layouts, server-side operations |
| Language | TypeScript with strict mode | Type safety and maintainability |
| UI | React | Interactive application components |
| Styling | Tailwind CSS | Responsive design and design tokens |
| Runtime validation | Zod | Validate voice commands and API inputs |
| Database | PostgreSQL | Persistent business records |
| Database platform | Supabase, if appropriate and permitted | Managed PostgreSQL and optional supporting services |
| Voice input | Verified Wispr Flow workflow where supported | Preferred speech-input path |
| Voice fallback | Supported browser speech recognition or another verified provider | Alternative genuine speech input |
| Final input fallback | Editable text field | Allows testing when speech is unavailable |
| Unit and integration tests | Vitest | Business logic and transaction validation |
| Browser tests | Playwright | End-to-end interaction testing |
| Containerization | Docker and Docker Compose | Reproducible application startup |
| Version control | Git and GitHub | Source control and public submission |

## 2.1 Repository compatibility

Before selecting or changing a dependency:

- Inspect `package.json`, the lockfile, framework version, scripts, and installed dependencies.
- Preserve the existing package manager.
- Reuse working routes, components, database configuration, and Docker files.
- Avoid unnecessary framework migrations.
- Check compatibility against the installed versions, not just the latest documentation.
- Add dependencies only when they materially support the implementation.

If the existing repository uses a different but suitable stack, document the decision in `docs/IMPLEMENTATION_NOTES.md` and retain the working architecture where possible.

---

# 3. System Architecture

## 3.1 Logical architecture

The application should separate user interaction, voice capture, command interpretation, business rules, and persistence.

<CodeBlock language="mermaid" editable>
flowchart TD
    A[Shopkeeper] --> B[Voice Counter UI]
    B --> C[Voice Input Adapter]
    C --> D[Wispr Flow if officially supported]
    C --> E[Verified Speech Fallback]
    D --> F[Editable Transcript]
    E --> F
    F --> G[Command Interpretation]
    G --> H[Schema Validation]
    H --> I[Product and Customer Resolution]
    I --> J[Deterministic Business Logic]
    J --> K[Editable Sale Preview]
    K -->|Confirm| L[Authenticated Server Handler]
    K -->|Edit or Cancel| F
    L --> M[Server Revalidation]
    M --> N[Atomic Transaction Service]
    N --> O[(Persistent Database)]
    O --> P[Verified Result]
    P --> Q[Dashboard and Transaction History]
</CodeBlock>

The diagram is a logical design. The actual implementation may use different internal components or framework conventions if the separation of responsibilities is preserved.

## 3.2 Required boundaries

### Presentation layer
Responsible for:

- Voice Counter.
- Transcript editing.
- Review and confirmation.
- Dashboard and transaction history.
- Loading, error, and success states.
- Accessibility and responsive behavior.

It must not be the authority for financial calculations or transaction persistence.

### Voice adapter
Responsible for:

- Starting and stopping supported capture workflows.
- Receiving actual recognized text.
- Reporting provider availability.
- Handling provider failures.
- Returning a normalized transcript to the application.

It must not create sales, deduct stock, or update credit balances.

### Command interpretation layer
Responsible for translating transcript text into a typed command proposal.

It must not execute database writes or treat its own interpretation as verified financial truth.

### Validation and business logic
Responsible for:

- Runtime schema validation.
- Product and customer resolution.
- Quantity and unit validation.
- Price interpretation.
- Exact monetary arithmetic.
- Payment allocation.
- Stock validation.
- Clarification requirements.

### Transaction layer
Responsible for:

- Server-side authorization.
- Revalidation of confirmed commands.
- Atomic persistence.
- Idempotency.
- Consistency between sale, payment, ledger, and inventory records.
- Returning success only after commit.

### Persistence layer
Responsible for storing and retrieving the source of truth for the business.

Dashboard values and transaction history must be derived from persisted records, not hardcoded demonstration values.

---

# 4. Repository Structure

Adapt this structure to the existing repository. Do not restructure working code solely to match the example.

<CodeBlock language="text" editable>
app/
  layout.tsx
  page.tsx
  voice/
    page.tsx
  transactions/
    page.tsx
  customers/
    page.tsx
  stock/
    page.tsx
  api/
    commands/
    transactions/

components/
  dashboard/
  voice/
  sales/
  customers/
  inventory/
  layout/
  ui/

lib/
  validation/
  voice/
  commands/
  business/
  money/
  db/
  auth/
  transactions/

tests/
  unit/
  integration/

e2e/

docs/
  IMPLEMENTATION_NOTES.md
  ARCHITECTURE.md
  TESTING.md

TASKS.md
README.md
.env.example
Dockerfile
docker-compose.yml
</CodeBlock>

The `app/api` structure is illustrative. Use the routing and server-action conventions already established by the repository.

## 4.1 Module responsibilities

| Module | Responsibility |
|---|---|
| `lib/voice/` | Provider adapters and normalized transcript results |
| `lib/commands/` | Typed command interpretation and dispatch |
| `lib/validation/` | Runtime schemas and input validation |
| `lib/business/` | Sale, payment, stock, and ledger rules |
| `lib/money/` | Exact monetary arithmetic |
| `lib/db/` | Database access and persistence |
| `lib/auth/` | User and shop authorization |
| `lib/transactions/` | Atomic write orchestration and idempotency |
| `tests/` | Unit and integration tests |
| `e2e/` | Browser-level workflows |

Avoid circular dependencies. Business rules should be testable without a microphone, browser, external speech service, or running UI.

---

# 5. Wispr Flow Integration Architecture

## 5.1 Documentation-first integration

Official documentation:

https://docs.wisprflow.ai/

Before implementing a direct integration, establish what Wispr Flow actually supports for the intended application environment.

Investigate:

- Public API or SDK availability.
- Browser or application integration support.
- Supported operating systems.
- Whether dictated text can be delivered programmatically to BhashaBahi.
- Authentication and access requirements.
- Cost and usage limits.
- Compatibility with the intended demo device and browser.
- External/system-wide dictation workflows.

Do not assume that Wispr Flow provides a browser microphone API, embeddable component, webhook, or public SDK without official evidence.

## 5.2 Provider adapter contract

Where a provider can be integrated, isolate it behind an application-owned interface.

Illustrative TypeScript contract:

```ts
export type VoiceInputStatus =
  | "idle"
  | "listening"
  | "processing"
  | "success"
  | "unavailable"
  | "error";

export type VoiceTranscript = {
  text: string;
  source: "wispr-flow" | "browser-speech" | "manual";
  receivedAt: string;
};

export interface VoiceInputAdapter {
  getAvailability(): Promise<{
    available: boolean;
    reason?: string;
  }>;
}
```

This is an illustrative interface, not a claim about a Wispr Flow SDK. Extend it according to the actual verified integration and the application's interaction requirements.

The adapter must not silently fabricate a transcript when a provider is unavailable.

## 5.3 Input hierarchy

Use the following hierarchy according to verified capabilities:

1. Direct Wispr Flow integration, if officially supported.
2. Documented Wispr Flow system-wide or external dictation, where compatible.
3. Genuine in-browser speech recognition, where supported.
4. Editable text input as the final fallback.

Document which paths are actually implemented and tested.

## 5.4 Provider failures

The application must handle:

- Missing credentials.
- Unsupported browser or operating system.
- Microphone permission denial.
- Network failures.
- Provider timeouts.
- Empty transcripts.
- Interrupted capture.
- Provider quota or access errors.

A missing provider credential must not prevent the application shell from loading.

## 5.5 Security

- Keep secrets server-side where the integration requires them.
- Never commit real provider keys.
- Never include credentials in URLs, client bundles, or application logs.
- Document provider configuration using placeholder values.
- Do not send financial records to a speech provider unless required and documented.

## 5.6 Verification

Record the following in `docs/IMPLEMENTATION_NOTES.md`:

- Official documentation reviewed.
- Actual supported integration method.
- Tested platform and browser.
- Required configuration.
- Cost or access limitations, if verified.
- Fallback behavior.
- Known limitations.

The pitch deck and demo narration must distinguish direct integration from external dictation or browser-native fallback.

---

# 6. Voice Command Pipeline

## 6.1 Processing stages

Every write command must pass through the following stages:

1. Genuine voice capture or explicit text fallback.
2. Editable transcript.
3. Command interpretation.
4. Runtime schema validation.
5. Product and customer resolution.
6. Clarification, if needed.
7. Deterministic calculation.
8. Editable transaction preview.
9. Explicit user confirmation.
10. Server-side validation and authorization.
11. Atomic persistence.
12. Verified result.

No write operation may skip the confirmation and server-validation stages.

## 6.2 Command types

Use typed command categories:

```ts
type CommandType =
  | "create_sale"
  | "create_product"
  | "update_product"
  | "add_stock"
  | "check_inventory"
  | "check_low_stock"
  | "record_repayment";
```

The actual schemas should contain the fields required by each command and reject invalid values.

## 6.3 Example sale proposal

For the transcript:

“Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.”

The interpreter should propose a structured command equivalent to:

```ts
type SaleProposal = {
  customerId: string;
  items: Array<{
    productId: string;
    quantity: string;
    unit: string;
    lineTotalPaise: number;
  }>;
  totalPaise: number;
  cashReceivedPaise: number;
  creditCreatedPaise: number;
};
```

The schema is illustrative. Use an appropriate exact quantity representation and validate that the supplied totals agree with deterministic business calculations.

Expected test values:

- Atta: two packets, combined line total ₹120.
- Oil: one configured unit, line total ₹180.
- Bill total: ₹300.
- Cash received: ₹100.
- Credit created: ₹200.

Do not hardcode these values into the application as a special case. They are acceptance-test inputs.

---

# 7. Domain Model and Persistence

Use the existing database design where suitable. Otherwise, define a small persistent schema that supports the core workflow.

## 7.1 Logical entities

| Entity | Purpose |
|---|---|
| Shop | Tenant/business boundary |
| Shop membership or user | Access and permissions |
| Product | Catalogue and stock |
| Customer | Customer identity and khata |
| Sale | Sale header and total |
| Sale item | Product, quantity, and historical price |
| Payment | Cash received and other supported payments |
| Ledger entry | Customer credit and repayment records |
| Stock movement | Traceable inventory changes |
| Command request | Duplicate prevention and retry safety |
| Audit record | Traceability for important mutations |

## 7.2 Database requirements

- Persist transactions beyond process restarts.
- Use database transactions for related writes.
- Enforce foreign keys and appropriate constraints.
- Use indexes for common shop, customer, product, and transaction queries.
- Scope business records to the correct shop.
- Apply authorization on server-side operations.
- Prevent duplicate transaction requests.
- Preserve historical line-item amounts.
- Maintain a clear stock movement history.
- Use database migrations or reproducible initialization scripts.

## 7.3 Monetary representation

Represent money as integer paise or a database-supported exact decimal type.

For integer paise:

```ts
type MoneyPaise = number;
```

This type alias is illustrative. Add validation to ensure values are safe integers within the application's permitted range.

Never calculate money using unvalidated floating-point arithmetic.

## 7.4 Quantity representation

Quantities must respect the product's configured unit.

- Use integer quantities for discrete packaged goods where appropriate.
- Support fractional quantities only when the product unit and business rules allow them.
- Validate precision and minimum quantities.
- Never assume every product is sold by the piece.

## 7.5 Atomic sale operation

A confirmed sale should perform the required writes in a single transaction:

1. Validate request and authorization.
2. Check the idempotency key.
3. Resolve and validate products and customer.
4. Recalculate amounts.
5. Validate stock and payment allocation.
6. Create the sale header.
7. Create sale line items.
8. Create payment records.
9. Create credit ledger entries where applicable.
10. Create stock movements.
11. Update inventory through the same transaction or a reliable equivalent.
12. Record the request result.
13. Commit.
14. Return the committed result.

If any required step fails, roll back the transaction.

---

# 8. Deterministic Business Logic

Keep financial rules independent of the language model and presentation layer.

## 8.1 Bill calculation

For every line:

\[
\text{Line total} = \text{validated quantity} \times \text{applicable unit price}
\]

Where the command specifies a combined line total rather than a unit price, the system must preserve that meaning and must not silently divide or multiply the amount.

\[
\text{Bill total} = \sum \text{line totals}
\]

## 8.2 Payment allocation

For the supported cash-and-credit sale:

\[
\text{Bill total} = \text{cash received} + \text{credit created}
\]

Reject inconsistent allocations or request correction before confirmation.

## 8.3 Stock updates

For a confirmed sale:

\[
\text{New stock} = \text{previous stock} - \text{validated sold quantity}
\]

The actual write must use concurrency-safe database logic. The formula alone is not sufficient to protect against simultaneous sales.

## 8.4 Customer balance

Define and document a single ledger sign convention.

A possible convention is:

- Credit sale increases amount owed.
- Repayment reduces amount owed.
- Balance represents the remaining amount owed by the customer.

Use the same convention consistently in the database, business layer, and UI.

## 8.5 Repayments

Repayments must be recorded as repayments, not sales. They must not increase sales totals or reduce product stock.

---

# 9. API and Server Operation Requirements

Use the existing repository's server-action or API-handler conventions. The following are logical operations, not mandatory URL paths.

| Operation | Purpose |
|---|---|
| Interpret command | Produce a validated proposal |
| Resolve entities | Find candidate products and customers |
| Preview sale | Calculate totals and validation status |
| Confirm sale | Revalidate and persist the transaction |
| Read dashboard | Retrieve actual business summary |
| Read transaction history | Retrieve persisted transactions |
| Read inventory | Retrieve stock data |
| Create or update product | Maintain catalogue |
| Record stock-in | Record incoming stock, if implemented |
| Record repayment | Record customer repayment, if implemented |

Requirements:

- Validate all request payloads.
- Enforce authorization on every protected operation.
- Return consistent success and error structures.
- Do not expose database internals or secrets.
- Do not trust client-supplied totals.
- Recalculate financial values on the server.
- Return success only after the relevant write has committed.
- Use an idempotency mechanism for confirmed write requests.

---

# 10. Frontend Implementation Requirements

Follow the separate Master UI/UX Design Specification for exact layout, design tokens, theme behavior, and accessibility.

## 10.1 Core screens

For Round 2, prioritize:

1. Today's Hisaab.
2. Voice Counter.
3. Sale review and confirmation.
4. Sale result.
5. Transaction history.
6. Minimal stock and customer-balance views.

## 10.2 Interaction states

The voice workflow should explicitly represent:

- Idle.
- Permission request, where applicable.
- Listening.
- Processing.
- Transcript available.
- Interpretation in progress.
- Clarification required.
- Ready for review.
- Validation error.
- Confirming.
- Persisted success.
- Failed persistence.
- Provider unavailable.

Only display states supported by actual application behavior.

## 10.3 Data freshness

After a confirmed transaction:

- Refresh or update dashboard values from persisted results.
- Show the transaction in history.
- Reflect stock changes.
- Reflect the customer's outstanding balance.

Do not use a hardcoded demonstration response as a substitute for a database write.

## 10.4 Responsive behavior

Verify the application at approximately:

- 360 px.
- 390 px.
- 768 px.
- 1024 px.
- 1440 px.

The primary workflow must remain usable on a mobile phone.

---

# 11. Docker Compose and Environment Configuration

## 11.1 Required startup

The primary startup command is:

```bash
docker compose up
```

The application must start without real provider keys and without requiring the user to create a `.env` file.

## 11.2 Docker responsibilities

- Build the application reproducibly.
- Start required local services.
- Initialize the database safely.
- Wait for dependencies where appropriate.
- Expose the application through a documented port.
- Report useful startup errors.
- Avoid assuming optional external services are available.

Use health checks or dependency readiness mechanisms when appropriate.

## 11.3 Environment example

Maintain `.env.example` with placeholder values, such as:

```dotenv
# Local application configuration
NODE_ENV=development
APP_PORT=3000

# Optional provider configuration (only add variables for integrations that are implemented and verified)
SPEECH_PROVIDER_API_KEY=
LLM_API_KEY=

# Database configuration
DATABASE_URL=
```

These variable names are illustrative only. Keep variables that correspond to actual implementation choices. Do not invent a Wispr Flow credential requirement unless official documentation confirms one.

The actual database configuration must be compatible with the documented Docker setup. Do not leave required variables empty if doing so prevents startup.

## 11.4 Startup acceptance test

From a clean checkout:

1. Ensure no real `.env` file is present.
2. Run `docker compose up`.
3. Verify the main screen loads.
4. Verify the optional-provider state is honest.
5. Verify the persistent storage is initialized.
6. Run the primary workflow using the documented available input path.
7. Restart the services and verify the committed transaction remains available.

Record the actual results in `docs/TESTING.md`.

---

# 12. Security and Privacy

## 12.1 Secrets

- Never commit real credentials.
- Never expose private keys to client-side JavaScript.
- Do not log secrets.
- Keep `.env.example` safe for public repositories.
- Inspect the Git history for accidental secret exposure before submission.

## 12.2 Authorization

- Protect shop-level data boundaries.
- Prevent one shop from reading or mutating another shop's records.
- Revalidate permissions on the server.
- Avoid relying on UI visibility to enforce access.

## 12.3 Input validation

- Validate transcript-derived commands.
- Validate all IDs and quantities.
- Validate price and payment relationships.
- Reject malformed or unsupported requests.
- Use parameterized database operations or the equivalent safe ORM interface.

## 12.4 Provider privacy

Document:

- Whether audio is processed locally or remotely.
- Which provider receives audio or text.
- What credentials are needed.
- Known data-retention terms.
- What happens when the provider is unavailable.

Do not claim local-only processing, zero retention, or end-to-end encryption without evidence.

---

# 13. Testing Strategy

## 13.1 Unit tests

At minimum:

- Monetary arithmetic.
- Line totals.
- Bill totals.
- Payment allocation.
- Credit balance calculation.
- Product and customer resolution.
- Quantity and unit validation.
- Ambiguity detection.
- Stock movement calculations.
- Repayment classification.

## 13.2 Integration tests

At minimum:

- Confirmed sale persistence.
- Atomic rollback on failure.
- Duplicate request handling.
- Server-side revalidation.
- Authorization and shop isolation.
- Stock consistency.
- Ledger consistency.
- Missing provider configuration.
- Database initialization.

## 13.3 End-to-end tests

Test:

1. Opening the Voice Counter.
2. Receiving a genuine transcript in the real demo environment.
3. Editing the transcript.
4. Interpreting the command.
5. Reviewing the sale.
6. Cancelling without mutation.
7. Confirming the sale.
8. Verifying persisted results.
9. Verifying dashboard, inventory, and history.
10. Handling provider and database failures.

Automated tests may use controlled transcript fixtures to test the command pipeline, but fixtures must never be presented as proof that real microphone recognition works.

## 13.4 Quality commands

Use commands appropriate to the actual repository, such as:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
docker compose up
```

Do not add scripts with these names unless implemented. Inspect existing scripts and record the exact commands that actually run.

---

# 14. Required Project Documentation

Maintain the following files.

## `README.md`

Include:

- Product overview.
- Primary workflow.
- Technology stack.
- Prerequisites.
- Docker Compose startup.
- Environment variables.
- How to use the prototype.
- Verified Wispr Flow workflow and limitations.
- Voice-input fallback.
- Test commands.
- Known limitations.
- Demo and deployment links when verified.

## `docs/ARCHITECTURE.md`

Include:

- System architecture.
- Voice-input adapter.
- Command pipeline.
- Business logic boundaries.
- Data model.
- Persistence and transaction strategy.
- Authorization.
- Provider dependencies.

## `docs/IMPLEMENTATION_NOTES.md`

Include:

- Repository findings.
- Source documents inspected.
- Technical decisions.
- Verified Wispr Flow findings.
- Unresolved issues.
- Known limitations.
- Dependency cost and availability risks.

## `docs/TESTING.md`

Include:

- Actual test commands.
- Test results.
- Docker startup verification.
- Manual end-to-end test instructions.
- Failures and remaining limitations.

## `TASKS.md`

Maintain the single authoritative implementation tracker.

Each task must include:

- Unique task ID.
- Status.
- Dependencies.
- Scope.
- Expected files.
- Acceptance criteria.
- Verification commands.
- Actual results.
- Notes or blockers.

Mark tasks complete only when their acceptance criteria have actually passed.

---

# 15. Implementation Sequence

## Phase A — Inspect and plan

1. Inspect the repository and specification documents.
2. Record the actual stack and current state.
3. Inspect Docker Compose and startup dependencies.
4. Investigate Wispr Flow using official documentation.
5. Create or update architecture and implementation notes.
6. Create a dependency-aware `TASKS.md`.

## Phase B — Reproducible baseline

7. Ensure Docker Compose starts without secrets.
8. Ensure persistent storage is initialized.
9. Implement or verify schemas and error handling.
10. Apply the design system to the existing application.

## Phase C — Bookkeeping foundation

11. Implement or verify product and customer records.
12. Implement deterministic monetary calculations.
13. Implement payment allocation and credit rules.
14. Implement stock movements.
15. Implement atomic sale persistence and duplicate protection.
16. Add unit and integration tests.

## Phase D — Voice workflow

17. Implement the verified Wispr Flow path where supported.
18. Implement an honest, genuine fallback.
19. Implement editable transcripts.
20. Implement command interpretation and entity resolution.
21. Implement clarification and preview.
22. Implement explicit confirmation.
23. Connect the workflow to persistent transaction processing.

## Phase E — Visible product flow

24. Connect the Voice Counter to the actual transaction pipeline.
25. Connect dashboard and transaction history to persisted data.
26. Show the updated stock and customer balance.
27. Test the complete sample sale.
28. Test cancellation, ambiguity, and failures.
29. Check mobile usability and accessibility.

## Phase F — Submission

30. Run tests and the production build.
31. Verify `docker compose up` from a clean environment.
32. Complete README and project documentation.
33. Verify public GitHub repository visibility.
34. Prepare the genuine voice-interaction demo within three minutes.
35. Prepare the pitch deck PDF within 30 pages and 10 MB.
36. Verify all submission links and known limitations.

Adjust the order to reflect repository dependencies, but do not postpone the core sale workflow until every supporting feature is complete.

---

# 16. Acceptance Criteria

The technical implementation is accepted when all applicable conditions below pass.

### Functional correctness

- [ ] Genuine supported speech input is available in the demo environment.
- [ ] The transcript can be edited before interpretation.
- [ ] Ambiguous products, prices, and customers trigger clarification.
- [ ] The sample sale calculates ₹300 total, ₹100 cash, and ₹200 credit.
- [ ] The application requires explicit confirmation.
- [ ] A confirmed sale is persisted atomically.
- [ ] Stock and customer balance update correctly.
- [ ] A failed write does not produce a success state.
- [ ] Duplicate requests do not duplicate transactions.
- [ ] Dashboard and transaction history reflect persisted data.

### Wispr Flow

- [ ] Official documentation has been inspected.
- [ ] Actual supported integration capabilities are documented.
- [ ] Any claimed direct integration has been verified.
- [ ] The demo accurately identifies which voice-input mechanism is being used.
- [ ] Missing provider credentials do not break startup.
- [ ] Provider cost, access, and availability risks are documented where verifiable.

### Engineering quality

- [ ] Existing project configuration is preserved where appropriate.
- [ ] Financial calculations use exact arithmetic.
- [ ] Server-side validation is implemented.
- [ ] Authorization and shop isolation are addressed.
- [ ] Persistence and idempotency are tested.
- [ ] Docker Compose startup is verified.
- [ ] `.env.example` contains safe placeholders.
- [ ] No secrets are committed.
- [ ] Automated test results are recorded honestly.

### Submission readiness

- [ ] Public GitHub repository is verified.
- [ ] README contains working setup instructions.
- [ ] YouTube demo is public or unlisted and no longer than three minutes.
- [ ] Pitch deck is a valid PDF within the page and size limits.
- [ ] The repository, demo, and deck describe the same actual implementation.

---

# 17. Official Reference Documentation

Use the official documentation for the installed versions and verify current behavior before implementing provider-specific functionality.

- Next.js: https://nextjs.org/docs/app/getting-started
- TypeScript: https://www.typescriptlang.org/docs/handbook/
- Tailwind CSS: https://tailwindcss.com/docs
- Zod: https://zod.dev/
- PostgreSQL: https://www.postgresql.org/docs/current/
- Supabase: https://supabase.com/docs
- Vitest: https://vitest.dev/guide/
- Playwright: https://playwright.dev/docs/intro
- Wispr Flow: https://docs.wisprflow.ai/
- Docker Compose: https://docs.docker.com/compose/gettingstarted/

The listed technologies are preferred options, not proof that a particular provider integration exists or that a specific service is already configured.

---

# 18. Final Technical Principle

**Speech reduces input effort. Deterministic logic protects financial correctness. Explicit confirmation preserves shopkeeper control. Persistent records establish trust.**

BhashaBahi should remain useful when an optional speech or AI provider is unavailable, should never pretend that an operation succeeded when it did not, and should make every confirmed financial change traceable to persisted records.

The Round 2 implementation is complete when a reviewer can run the project using Docker Compose, speak a sale through the documented genuine voice-input path, review and confirm it, and verify the resulting sale, payment, credit, stock, and history records.
