# BHASHABAHI
## Master Product Requirements Document (PRD)
**Version:** 3.0 — Hackathon Round 2 Edition  
**Status:** Implementation-ready product specification  
**Product category:** Voice-first bookkeeping and commerce assistant  
**Primary market:** Small Indian kirana shops  
**Hackathon theme:** Livelihoods and small business  
**Tagline:** Speak the sale. Know the hisaab.

---

# 1. Executive Summary

## 1.1 Product overview

BhashaBahi is a voice-first bookkeeping assistant designed for small kirana shopkeepers in India.

A kirana shopkeeper may need to serve several customers simultaneously while preparing bills, tracking stock, recording credit purchases, remembering repayments, and updating inventory after supplier deliveries. Traditional paper ledgers are familiar but require manual effort, while many digital bookkeeping applications depend on typing, repeated form entry, or navigating multiple screens.

BhashaBahi lets shopkeepers express routine bookkeeping instructions naturally through speech. The application interprets the instruction, resolves customers and products, calculates the transaction, presents an editable review, and records the transaction only after explicit confirmation.

The product combines conversational input with deterministic bookkeeping logic. Speech recognition and language interpretation help understand what the shopkeeper says; they do not independently decide or execute financial mutations.

## 1.2 Problem statement

Small retailers need a fast and trustworthy way to maintain accurate sales, inventory, and customer credit records without interrupting the flow of serving customers.

Manual bookkeeping consumes time and can produce incomplete entries, incorrect calculations, missed stock updates, and uncertainty about outstanding customer balances. Conventional digital workflows can introduce friction when the shopkeeper must repeatedly type product names, quantities, amounts, and payment details.

The problem is not simply the absence of a digital ledger. It is the difficulty of maintaining accurate records while running a busy shop.

## 1.3 Proposed solution

BhashaBahi allows a shopkeeper to say something like:

“Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.”

BhashaBahi then:

1. Captures genuine speech through a supported voice-input workflow.
2. Presents an editable transcript.
3. Interprets the intended sale.
4. Matches the customer and products against the shop's records.
5. Validates quantities, units, and prices.
6. Calculates the bill, cash received, and credit created.
7. Presents an editable transaction preview.
8. Requires explicit confirmation.
9. Persists the transaction and related stock and credit changes atomically.
10. Shows the verified result in the dashboard, inventory, customer khata, and transaction history.

## 1.4 Product promise

**BhashaBahi turns spoken shopkeeping instructions into reviewable, traceable, and accurate bookkeeping records.**

It must not sacrifice financial correctness for conversational convenience.

---

# 2. Goals, Non-Goals, and Success Criteria

## 2.1 Product goals

| ID | Goal | Description |
|---|---|---|
| G-01 | Voice-first operation | Speaking is the primary method of entering a transaction. |
| G-02 | Accurate bookkeeping | Bills, payments, stock movements, and credit balances remain consistent. |
| G-03 | Low interaction friction | Minimize unnecessary typing, navigation, and repeated form entry. |
| G-04 | Shopkeeper control | Users can inspect, correct, confirm, or cancel proposed transactions. |
| G-05 | Trustworthy records | Financial changes are persisted and traceable. |
| G-06 | Indian retail context | Support rupee formatting, familiar shopkeeping terminology, and speech entry in a shopkeeper's preferred Indian language with English code-switching where the selected speech and command providers support it. |
| G-07 | Reproducible prototype | Reviewers can start the application through Docker Compose without real API keys. |
| G-08 | Extensible architecture | Voice providers can be changed without rewriting bookkeeping logic. |

## 2.2 Round 2 objectives

The hackathon prototype must demonstrate one complete, working core workflow.

The primary acceptance scenario is a spoken sale that produces:

- A correctly calculated bill.
- A correct cash and credit split.
- A persisted transaction.
- Correct stock changes.
- An updated customer balance.
- A visible transaction-history entry.
- A truthful success or failure result.

The application must also demonstrate a genuine speech-input path and investigate Wispr Flow's supported integration capabilities.

## 2.3 Non-goals for the Round 2 prototype

The following are outside the mandatory prototype scope unless already implemented and reliable:

- A complete enterprise resource planning system.
- Multi-branch retail management.
- Supplier procurement and purchase-order automation.
- GST filing and tax compliance automation.
- Accounting software integrations.
- Barcode scanning or barcode-based billing.
- Hardware point-of-sale integration.
- Automatic payment collection through UPI.
- Autonomous financial actions without confirmation.
- A production-grade offline synchronization engine.
- Advanced sales forecasting and business intelligence.
- Complex multi-role administration.
- A fully autonomous agent that changes records without review.

These may be future opportunities but must not distract from the core voice-to-sale workflow.

## 2.4 Success criteria

The prototype is successful when a reviewer can:

1. Clone the public repository.
2. Run `docker compose up` without a real `.env` file or secret credentials.
3. Open the main application.
4. Use a genuine supported speech-input workflow or the documented voice fallback.
5. Speak the sample sale.
6. Review and correct the interpreted transaction.
7. Confirm the transaction.
8. Verify the persisted bill, payment, credit, and stock changes.
9. See the resulting data reflected in the interface.
10. Repeat the operation without creating duplicate records through accidental resubmission.

---

# 3. Target Users and Context

## 3.1 Primary persona: Kirana shopkeeper

**Representative profile**

- Operates a small neighbourhood grocery shop.
- Serves customers throughout the day.
- Handles packaged goods, loose goods, household essentials, and other everyday products.
- Maintains some combination of paper records, mental notes, and digital records.
- May sell products for cash, partial payment, or customer credit.
- Needs quick access to stock quantities and outstanding dues.
- May be more comfortable speaking in Hindi, Hinglish, or another supported language than typing detailed transactions.

This persona is a design target, not a claim that all Indian shopkeepers have identical needs or language preferences.

## 3.2 Primary user needs

The shopkeeper needs to:

- Record a sale without filling out a long form.
- Recognize whether a spoken amount refers to a unit price or a total.
- Track what was sold and how much stock remains.
- Know how much cash was received.
- Know how much credit was added to a customer's account.
- Record repayments separately from sales.
- Check inventory quickly.
- Correct speech-recognition or interpretation errors before committing a transaction.
- Trust that a displayed success means the data was actually saved.

## 3.3 Secondary stakeholders

| Stakeholder | Interest |
|---|---|
| Shop owner | Reliable financial records and visibility into shop performance. |
| Shop assistant | Fast, understandable transaction entry with appropriate permissions. |
| Customer | Accurate bills and customer-credit records. |
| Product evaluator | A working prototype, clear architecture, and reproducible setup. |
| Future implementation partner | Maintainable code, clear interfaces, and documented dependencies. |

## 3.4 Usage environment

The application should be designed for:

- Mobile phones as a primary interaction surface.
- Busy retail environments with background noise.
- Intermittent or limited internet connectivity where applicable.
- Short, natural commands rather than formal database-style phrases.
- Users who may not be familiar with complex software terminology.

Voice recognition performance will vary by device, provider, environment, language, and accent. The application must expose uncertainty rather than silently turn uncertain recognition into financial records.

---

# 4. Product Scope and Priorities

## 4.1 Priority definitions

- **P0 — Mandatory:** Required for a credible Round 2 submission.
- **P1 — Supporting:** Implement if necessary for the core flow or achievable without jeopardizing P0.
- **P2 — Future:** Post-hackathon expansion.

## 4.2 Feature matrix

| Feature | Priority | Round 2 expectation |
|---|---|---|
| Genuine voice input | P0 | Demonstrate an actual supported speech-input path. |
| Wispr Flow investigation and integration | P0 | Verify supported capabilities and implement an honest supported path where possible. |
| Editable transcript | P0 | Correct recognized text before processing. |
| Voice-to-sale interpretation | P0 | Convert the example command into structured sale data. |
| Product catalogue matching | P0 | Resolve products against persisted records. |
| Customer resolution | P0 | Resolve the customer and associated credit account. |
| Deterministic calculations | P0 | Correct bill totals, cash, credit, and stock quantities. |
| Review, edit, confirm, cancel | P0 | No completed transaction before explicit confirmation. |
| Persistent transaction storage | P0 | Save the transaction and related records. |
| Atomicity and duplicate protection | P0 | Avoid partial writes and duplicate transactions. |
| Dashboard and transaction history | P0 | Reflect persisted transaction results. |
| Inventory and customer balance visibility | P0 | Demonstrate the corresponding changes. |
| Docker Compose startup | P0 | Main application loads without secrets. |
| Product creation and updates | P1 | Support the catalogue required by the workflow. |
| Stock-in workflow | P1 | Implement if time permits after P0 is reliable. |
| Read-only inventory queries | P1 | Implement if they do not jeopardize P0. |
| Customer repayment workflow | P1 | Implement if time permits after P0 is reliable. |
| Full reporting and analytics | P2 | Not required for the prototype. |
| Advanced forecasting | P2 | Not required for the prototype. |

A P1 feature may become necessary if the primary workflow cannot be tested without it. P0 is the release gate.

---

# 5. Core User Journey

## 5.1 Primary journey

The main application flow is:

**Open app → Start voice input → Speak → Edit transcript → Interpret → Resolve ambiguity → Review sale → Confirm → Persist → Verify results**

Each stage must have an explicit state and meaningful error handling.

## 5.2 Step-by-step requirements

### Step 1: Open the Voice Counter

The shopkeeper should be able to reach the primary voice interaction from the main screen with minimal navigation.

Requirements:

- Make the voice action visually prominent.
- Clearly label the action.
- Request microphone access only when needed.
- Explain unsupported or denied microphone access.
- Never show an active recording state unless recording is actually occurring.

### Step 2: Capture speech

The application uses a verified supported input mechanism.

Requirements:

- Start and stop capture through real interactions.
- Indicate recording, processing, and failure states truthfully.
- Handle permission denial and empty recordings.
- Preserve text when a user needs to retry.
- Avoid falsely implying that the application is recording when it is not.

### Step 3: Edit the transcript

The recognized text must be editable.

Requirements:

- Show the transcript in a readable text field.
- Allow corrections to product names, quantities, customers, and amounts.
- Allow the user to discard the draft.
- Do not execute a transaction merely because a transcript has been recognized.

### Step 4: Interpret the command

The application converts the transcript into a typed command proposal.

Example command:

“Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.”

The interpreted proposal must contain enough information to calculate a sale:

- Customer reference.
- Product references.
- Quantities and units.
- Price interpretation.
- Line totals.
- Bill total.
- Cash payment.
- Credit amount.
- Any unresolved questions.

### Step 5: Resolve products and customer

Requirements:

- Match against the shop's persisted catalogue and customer records.
- Handle similar names.
- Ask for clarification if more than one candidate is plausible.
- Do not silently create a new product or customer when a match is uncertain.
- Preserve the original transcript for correction and audit context, subject to the application's privacy policy.

### Step 6: Calculate the proposed sale

The application must calculate amounts using deterministic business logic, not free-form language-model arithmetic.

Requirements:

- Calculate line totals and bill total.
- Validate quantities and units.
- Validate available catalogue prices or an explicitly permitted price override.
- Determine cash received.
- Determine new credit.
- Validate the payment split against the total.
- Display unresolved or inconsistent values before confirmation.

### Step 7: Review the proposal

The review screen must show:

- Customer.
- Products.
- Quantities and units.
- Unit prices where applicable.
- Line totals.
- Bill total.
- Cash received.
- New credit.
- Any stock warning.
- Any clarification required.

The shopkeeper must be able to edit, confirm, or cancel.

### Step 8: Confirm

Confirmation must be a deliberate user action.

Requirements:

- Do not commit a sale before confirmation.
- Revalidate the command on the server.
- Verify user authorization.
- Protect against duplicate submissions.
- Ensure the review corresponds to the actual command being committed.
- Prevent accidental double-clicks from creating duplicate sales.

### Step 9: Persist

Persist the related sale data atomically.

At minimum, this includes:

- Sale header.
- Sale line items.
- Payment allocation.
- Customer credit ledger entry, if applicable.
- Stock movements.
- Any necessary audit and idempotency records.

If the operation fails, the application must not present a successful completed sale.

### Step 10: Show the result

After the database confirms success, show:

- A transaction reference.
- Total sale amount.
- Cash received.
- Credit created.
- Updated stock where relevant.
- Updated customer balance.
- A link or action to view the transaction.

The dashboard and history must read the persisted result rather than a temporary client-side estimate.

---

# 6. Functional Requirements

## 6.1 Voice input and provider management

**FR-VOICE-001:** The application shall provide a primary voice-input action for the main sale workflow.

**FR-VOICE-002:** The application shall use a genuine supported speech-input mechanism.

**FR-VOICE-003:** The application shall make recognized text editable before command interpretation.

**FR-VOICE-004:** The application shall handle empty transcripts, capture errors, unsupported browsers, and permission denial.

**FR-VOICE-005:** The application shall distinguish recognition failures from command-interpretation failures.

**FR-VOICE-006:** The application shall allow a user to retry or correct the transcript without losing unrelated work.

**FR-VOICE-007:** The application shall never represent fabricated text as a real transcription.

**FR-VOICE-008:** The voice-input mechanism shall be isolated behind an adapter or equivalent boundary so that supported providers can be changed without rewriting the business logic.

**FR-VOICE-009:** The main application shall load when optional speech-provider credentials are missing.

**FR-VOICE-010:** A provider's actual supported languages and limitations shall be documented accurately.

**FR-VOICE-011:** The primary voice action shall be immediately visible and start genuine speech capture in the selected locale. When capture ends, the application shall interpret the transcript and show an editable review; it shall not commit a financial change without explicit confirmation.

**FR-VOICE-012:** The user shall be able to choose a speech locale, use English terms within a supported Indian-language command, and correct the resulting transcript. A locale choice must not imply that every browser or speech engine supports that language or code-switching pattern.

## 6.2 Wispr Flow

**FR-WISPR-001:** The implementation team shall inspect official Wispr Flow documentation before selecting an integration method.

**FR-WISPR-002:** The implementation shall distinguish direct programmatic integration from external/system-wide dictation.

**FR-WISPR-003:** The application shall implement a direct integration only if a supported mechanism is verified.

**FR-WISPR-004:** If direct integration is unavailable, the application shall document the verified limitation and use a suitable genuine voice-input fallback.

**FR-WISPR-005:** The application shall not invent Wispr Flow API endpoints, SDKs, webhooks, or authentication flows.

**FR-WISPR-006:** Wispr Flow credentials, if needed, shall not be committed to source control or exposed to the browser unnecessarily.

**FR-WISPR-007:** Wispr Flow's cost, platform support, availability, and authentication requirements shall be investigated and documented using reliable sources.

**FR-WISPR-008:** The prototype shall remain startable through Docker Compose without Wispr Flow credentials.

**FR-WISPR-009:** Documentation and demo narration shall accurately distinguish the verified Wispr Flow workflow from any fallback.

## 6.3 Sales and billing

**FR-SALE-001:** The application shall create a sale proposal from a supported voice command.

**FR-SALE-002:** The application shall resolve each product to an existing catalogue record or request clarification.

**FR-SALE-003:** The application shall validate quantity, unit, and price.

**FR-SALE-004:** The application shall calculate line totals and bill total deterministically.

**FR-SALE-005:** The application shall support a cash payment and an outstanding credit amount for the primary demonstration.

**FR-SALE-006:** The application shall validate that the payment allocation matches the bill total under the supported payment model.

**FR-SALE-007:** The application shall display the complete transaction before confirmation.

**FR-SALE-008:** The application shall permit editing and cancellation before confirmation.

**FR-SALE-009:** The application shall persist the confirmed sale and related records atomically.

**FR-SALE-010:** The application shall prevent a failed or cancelled sale from appearing as a completed sale.

**FR-SALE-011:** The application shall protect against duplicate sale creation caused by retries or repeated requests.

**FR-SALE-012:** The application shall make completed sales available in transaction history.

## 6.4 Product catalogue

**FR-PRODUCT-001:** Products shall have a stable identifier and a shop-scoped identity.

**FR-PRODUCT-002:** A product shall store its display name, unit, current selling price, stock quantity, and applicable low-stock threshold.

**FR-PRODUCT-003:** Product prices and units shall be validated.

**FR-PRODUCT-004:** The application shall distinguish product names from product units.

**FR-PRODUCT-005:** The application shall not silently select an ambiguous product match.

**FR-PRODUCT-006:** Product creation and editing shall use the same validated business rules as voice-generated product proposals.

**FR-PRODUCT-007:** Product updates shall not retroactively change the stored totals of completed historical transactions.

## 6.5 Inventory

**FR-STOCK-001:** Confirmed sales shall generate the appropriate stock movements.

**FR-STOCK-002:** Cancelled proposals shall not change stock.

**FR-STOCK-003:** Inventory checks shall be read-only.

**FR-STOCK-004:** Stock-in transactions, when implemented, shall record quantities and update stock atomically.

**FR-STOCK-005:** The application shall display the unit used for each stock quantity.

**FR-STOCK-006:** Negative stock shall be prevented unless the product requirements explicitly permit it and the behavior is documented.

**FR-STOCK-007:** The stock shown after a sale shall reflect persisted data.

**FR-STOCK-008:** Duplicate requests shall not deduct stock more than once.

## 6.6 Customer and khata

**FR-CUSTOMER-001:** A customer shall have a stable identifier and a shop-scoped record.

**FR-CUSTOMER-002:** The application shall resolve customer names against persisted records.

**FR-CUSTOMER-003:** Ambiguous customer matches shall trigger clarification.

**FR-CUSTOMER-004:** Credit created by a confirmed sale shall be recorded in the customer's ledger.

**FR-CUSTOMER-005:** The customer balance shall be derived from consistent ledger entries or an equivalently reliable accounting mechanism.

**FR-CUSTOMER-006:** Customer balances shall update only after the relevant transaction is persisted.

**FR-CUSTOMER-007:** The application shall distinguish newly created credit from total outstanding dues.

## 6.7 Repayments

This is a supporting capability, not a reason to delay the primary sale workflow.

**FR-REPAY-001:** A repayment shall be recorded as a payment against customer dues, not as a sale.

**FR-REPAY-002:** A repayment shall not increase sales totals or deduct inventory.

**FR-REPAY-003:** The application shall validate the customer and repayment amount.

**FR-REPAY-004:** The application shall update the outstanding balance only after successful persistence.

**FR-REPAY-005:** Repayment history shall be traceable.

## 6.8 Dashboard

The dashboard, labelled **Today's Hisaab**, shall show data derived from persisted records.

For the Round 2 prototype, prioritize:

- Sales value.
- Cash received from sales.
- New credit created.
- Outstanding customer dues.
- Recent transactions.
- Relevant stock changes.

Repayments must be tracked separately from sales. Do not label the sum of all incoming cash as sales revenue.

Dashboard calculations must use clearly documented time boundaries and consistent financial definitions.

**FR-DASH-001:** Dashboard figures shall be calculated from persisted data.

**FR-DASH-002:** Empty states shall be clearly explained.

**FR-DASH-003:** The dashboard shall update after a confirmed transaction.

**FR-DASH-004:** The interface shall not present hardcoded example values as live business results.

## 6.9 Transaction history

**FR-HISTORY-001:** The application shall list persisted transactions.

**FR-HISTORY-002:** Each sale shall display its total, payment allocation, customer where applicable, and transaction time.

**FR-HISTORY-003:** Users shall be able to open a sale detail view.

**FR-HISTORY-004:** Failed, cancelled, and proposed transactions shall not be confused with completed sales.

**FR-HISTORY-005:** Historical records shall retain the prices and totals recorded at the time of the transaction.

---

# 7. Business Rules and Worked Examples

## 7.1 Primary sale example

Input:

“Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.”

Assumptions for this test:

- Ravi exists in the customer records.
- Atta and oil exist in the product catalogue.
- The atta phrase clearly indicates ₹120 for the two packets together.
- The oil price is clearly established as ₹180 for one configured unit.
- The shop has enough stock under the configured inventory policy.

Expected result:

| Item | Quantity | Line total |
|---|---:|---:|
| Atta | 2 packets | ₹120 |
| Oil | 1 configured unit | ₹180 |
| **Bill total** | | **₹300** |

Payment allocation:

| Component | Amount |
|---|---:|
| Cash received | ₹100 |
| Credit created | ₹200 |
| Total allocated | ₹300 |

Validation:

\[
\text{Bill total} = \sum \text{line totals}
\]

\[
\text{Bill total} = \text{cash received} + \text{credit created}
\]

The expected stock movements are a decrease of two atta packets and one configured oil unit. Ravi's outstanding balance increases by ₹200 after the transaction commits, assuming no other simultaneous balance changes.

## 7.2 Ambiguous price example

Input:

“Teen biscuit packet, 30 rupaye.”

This may mean ₹30 per packet or ₹30 for all three.

Expected behavior:

- Do not silently choose an interpretation.
- Ask a concise clarification question.
- Recalculate the proposal after the user clarifies.
- Require confirmation before persistence.

## 7.3 Ambiguous customer example

Input:

“Ravi ka bill bana do.”

If multiple customers named Ravi exist, request clarification. Do not select the first search result automatically.

## 7.4 Inventory query example

Input:

“Atta kitna bacha hai?”

Expected behavior:

- Resolve the product.
- Read the persisted quantity.
- Display the quantity and unit.
- Do not change inventory or create a sale.

## 7.5 Repayment example

Input:

“Ravi ne 200 rupaye purana udhaar chukaya.”

Expected behavior when the repayment workflow is implemented:

- Resolve Ravi.
- Validate the repayment amount.
- Record a repayment transaction.
- Reduce Ravi's outstanding balance according to the ledger rules.
- Do not increase sales totals.
- Do not change product stock.

---

# 8. Command Interpretation and Validation

## 8.1 Structured command model

The interpretation layer should return a typed command proposal rather than executable database instructions.

Supported command categories:

- `create_sale`
- `create_product`
- `update_product`
- `add_stock`
- `check_inventory`
- `check_low_stock`
- `record_repayment`

Each proposal should contain, where relevant:

- Command type.
- Original transcript.
- Parsed customer reference.
- Parsed product references.
- Quantities and units.
- Price interpretations.
- Payment details.
- Required clarifications.
- Validation errors.
- Confidence or uncertainty metadata, if supported by the chosen mechanism.
- A stable request or draft identifier.

The exact schema should follow the technical stack specification and actual application architecture.

## 8.2 Interpretation versus business logic

The interpretation layer may extract intent and propose values.

The business layer must:

- Validate the schema.
- Resolve catalogue records.
- Apply the shop's pricing rules.
- Calculate totals.
- Validate stock and payment allocation.
- Produce a reviewable proposal.

The server must independently validate the confirmed request before committing it.

A language model must not be the final authority for financial arithmetic.

## 8.3 Clarification rules

Request clarification when:

- A product cannot be identified.
- A customer is ambiguous.
- A unit is missing and affects the transaction.
- The meaning of a price is unclear.
- Quantities or payment values conflict.
- The payment split does not reconcile.
- The command is unsupported.
- The transcript is empty or incomplete.

Clarification should be concise, actionable, and understandable to the shopkeeper.

---

# 9. Data Requirements and Domain Model

The following is a logical model, not a requirement to create one table per concept if the existing architecture provides an equivalent safe design.

## 9.1 Shop

Represents the retail business.

Suggested fields:

- `id`
- `name`
- `created_at`
- `updated_at`

A user must not be able to access another shop's records without authorization.

## 9.2 Shop membership or user

Represents the person using the application and their shop-level permissions.

Suggested fields:

- `id`
- `shop_id`
- `user_id` or equivalent local identity
- `role`
- `created_at`

Authentication requirements should follow the actual prototype architecture and hackathon constraints.

## 9.3 Product

Suggested fields:

- `id`
- `shop_id`
- `name`
- `normalized_name` or equivalent matching field
- `unit`
- `selling_price_paise`
- `stock_quantity` in a validated exact representation
- `low_stock_threshold`
- `is_active`
- `created_at`
- `updated_at`

## 9.4 Customer

Suggested fields:

- `id`
- `shop_id`
- `name`
- Optional contact information only when needed and consented to.
- `created_at`
- `updated_at`

Do not require unnecessary personal information for the demo.

## 9.5 Sale

Suggested fields:

- `id`
- `shop_id`
- `customer_id`, nullable where anonymous sales are supported
- `bill_total_paise`
- `created_at`
- `created_by`
- `status`
- `idempotency_key` or equivalent request identity

## 9.6 Sale line item

Suggested fields:

- `id`
- `sale_id`
- `product_id`
- `product_name_snapshot`
- `quantity`
- `unit_snapshot`
- `unit_price_paise`, where applicable
- `line_total_paise`

Historical line items must not change when the current product name or price is edited.

## 9.7 Payment

Suggested fields:

- `id`
- `shop_id`
- `sale_id`, where applicable
- `customer_id`, where applicable
- `payment_type`
- `amount_paise`
- `created_at`

Keep sale payments and repayments distinguishable.

## 9.8 Ledger entry

Suggested fields:

- `id`
- `shop_id`
- `customer_id`
- `transaction_type`
- `amount_paise`
- `sale_id` or related transaction reference
- `created_at`

Define the sign convention and balance-calculation rules explicitly. Never mix incompatible conventions across the application.

## 9.9 Stock movement

Suggested fields:

- `id`
- `shop_id`
- `product_id`
- `movement_type`
- `quantity_delta`
- `source_transaction_id`
- `created_at`

Stock changes must be traceable to their source transaction.

## 9.10 Command request and audit data

Where appropriate, maintain request identifiers and audit records to support:

- Duplicate protection.
- Transaction traceability.
- Safe retries.
- Debugging failed operations.

Do not store unnecessary sensitive audio or transcripts indefinitely. Retention must be deliberate and documented.

---

# 10. Non-Functional Requirements

## 10.1 Reliability

- Related financial and stock changes must commit atomically.
- Failures must be visible to the user.
- Retries must not duplicate a committed sale.
- Database errors must not be disguised as successful operations.
- The application must preserve user edits when possible after recoverable errors.

## 10.2 Performance

For the prototype, aim for:

- Main application becoming usable promptly after startup.
- Responsive interactions for local UI operations.
- A visible processing state during transcription and interpretation.
- No blocking animation that prevents users from reviewing a transaction.
- Efficient queries for dashboard, stock, and transaction history.

Speech recognition and external-provider latency depend on the actual provider, device, and network. Do not promise a fixed transcription latency without measurement.

## 10.3 Accessibility and usability

- Mobile-first responsive design.
- Readable text and financial figures.
- Visible focus indicators.
- Keyboard navigation for essential controls.
- Accessible labels for microphone and confirmation controls.
- Clear distinction between destructive, secondary, and primary actions.
- Error messages that explain how to recover.
- Support reduced-motion preferences.
- Aim for WCAG 2.2 AA, including contrast checks.

## 10.4 Privacy

- Collect only information required for the workflow.
- Do not expose provider credentials in browser code.
- Avoid logging secrets, payment credentials, or unnecessary personal information.
- Explain when speech is processed by an external provider.
- Document whether audio or transcript data is transmitted, stored, or retained.
- Do not claim that voice processing is local or private unless the actual architecture supports that claim.

## 10.5 Security

- Validate all untrusted input on the server.
- Enforce shop-level authorization.
- Protect against cross-shop data access.
- Use safe database queries and framework protections.
- Keep secrets out of source control.
- Avoid exposing internal errors or sensitive information to users.
- Use database transactions and constraints to protect integrity.
- Do not rely solely on client-side checks.

## 10.6 Maintainability

- Keep speech recognition separate from transaction processing.
- Use explicit schemas and typed interfaces.
- Keep monetary calculations deterministic.
- Document important architectural decisions.
- Maintain one authoritative task tracker.
- Provide reproducible setup and test commands.

---

# 11. Voice and Wispr Flow Integration Requirements

## 11.1 Integration discovery

Before implementation, investigate official Wispr Flow documentation:

https://docs.wisprflow.ai/

Record:

- Supported integration mechanisms.
- Supported platforms.
- Whether application-level transcript access is available.
- Authentication requirements.
- Pricing and usage restrictions, where verifiable.
- Network and deployment dependencies.
- Known limitations and fallback requirements.

## 11.2 Integration policy

The application must distinguish between:

1. Direct, documented programmatic integration.
2. External or system-wide dictation into an application field.
3. Browser-native speech recognition.
4. Manual transcript entry.

These mechanisms are not interchangeable and must be described accurately.

If direct integration is documented and accessible, implement it through the voice adapter.

If only external dictation is supported, document and test the actual user interaction where feasible.

If no suitable direct integration is supported, record the limitation and implement the best genuine speech-input fallback.

Never invent SDKs, API routes, browser integrations, or provider behavior.

## 11.3 Provider independence

The transaction engine must accept validated text or a typed command regardless of the speech-input provider.

This separation ensures that:

- Provider credentials do not control the availability of the main UI.
- The bookkeeping logic can be tested independently of speech recognition.
- A provider can be replaced without rewriting financial rules.
- Missing speech services do not produce fake transcriptions.

## 11.4 Startup without credentials

The application must:

- Start through `docker compose up`.
- Load its main interface without real provider credentials.
- Show a clear status when a provider is not configured.
- Offer an honest supported fallback.
- Document any prerequisite required for real Wispr Flow use.

---

# 12. User Interface Requirements

The detailed layout, tokens, typography, theme behavior, and accessibility requirements are governed by the separate **Master UI/UX Design Specification**.

This section defines product-level expectations.

## 12.1 Today's Hisaab

The dashboard should provide a clear summary of the shop's bookkeeping.

For the prototype, prioritize:

- Today's sales.
- Cash received from sales.
- Credit created.
- Outstanding dues.
- Recent transactions.
- Relevant low-stock indicators.

The interface must distinguish these financial measures rather than combining them into a misleading single number.

## 12.2 Voice Counter

The Voice Counter is the primary screen.

It should provide:

- A prominent voice action.
- Honest recording and processing status.
- Editable recognized text.
- A way to retry or cancel.
- Clear provider availability status.
- A structured sale preview.
- A confirmation path.

It must not resemble a generic AI chat application.

## 12.3 Sale review

The sale review must present the bill in a way a shopkeeper can verify quickly.

Display:

- Customer.
- Product names.
- Quantities and units.
- Unit prices where relevant.
- Line totals.
- Bill total.
- Cash received.
- Credit created.
- Stock warnings.
- Clarification or validation messages.

Use clear Edit, Confirm, and Cancel actions.

## 12.4 Transaction result

After successful persistence, show the confirmed result and provide access to the corresponding history record.

A success message must not appear before the transaction has committed.

## 12.5 Supporting views

Where included, product, stock, customer, repayment, and history screens must use real persisted records. Do not use fabricated figures to make a screen look populated.

---

# 13. Design and Brand Requirements

BhashaBahi should feel like a trustworthy, organised extension of a familiar shop ledger.

The design must be:

- Dependable.
- Warm.
- Efficient.
- Financially responsible.
- Readable in a busy shop.
- Familiar without looking outdated.
- Modern without unnecessary decoration.

The separate UI/UX specification defines the canonical design tokens:

### Light theme

- Background: `#F7F7F2`
- Surface: `#FFFFFF`
- Muted surface: `#EFEFE6`
- Foreground: `#202820`
- Secondary text: `#586258`
- Primary: `#245B43`
- Primary hover: `#194631`
- Border: `#D9DED4`
- Success: `#246B45`
- Warning: `#875900`
- Danger: `#B42318`
- Focus ring: `#2879C7`

### Dark theme

- Background: `#151B17`
- Surface: `#1D261F`
- Muted surface: `#263229`
- Foreground: `#F1F4ED`
- Secondary text: `#B6C2B6`
- Primary: `#8DC6A3`
- Primary hover: `#A8D7B7`
- Primary foreground: `#17251B`
- Border: `#39473C`
- Success: `#8FD0A1`
- Warning: `#F0C36D`
- Danger: `#FF9A90`
- Focus ring: `#91C9FF`

Implementation must verify actual contrast and usability rather than assuming every token combination meets accessibility requirements.

The application should support Light, Dark, and System theme preferences.

Avoid:

- Barcode functionality.
- Fake microphone activity.
- Fake financial data.
- Dead controls.
- Excessive animation.
- Unnecessary gradients or glassmorphism.
- Icon-only navigation.
- Huge headings that displace the core workflow.
- Claims of functionality that is not implemented.

---

# 14. Architecture and Technology Constraints

The existing Technical Stack & Implementation Specification is the authority for preferred technology choices, subject to the existing repository and hackathon rules.

The preferred stack, if compatible, is:

- Next.js App Router.
- TypeScript with strict checking.
- Tailwind CSS.
- Zod.
- PostgreSQL.
- Supabase, if suitable and permitted.
- Vitest.
- Playwright.

Do not change the stack merely because a different framework is fashionable.

The implementation must separate:

1. User interface.
2. Speech-input adapter.
3. Transcript and command interpretation.
4. Schema validation.
5. Product and customer resolution.
6. Deterministic bookkeeping logic.
7. Authorization.
8. Database persistence.
9. Transaction and idempotency handling.
10. Tests.

The architecture may be organised differently if the existing repository already provides an equivalent clean separation.

---

# 15. Docker, Configuration, and Reproducibility

## 15.1 Mandatory startup behavior

A reviewer must be able to run:

`docker compose up`

The main application must load without a real `.env` file or external API credentials.

## 15.2 Environment variables

Maintain `.env.example` containing every supported environment variable name with safe placeholder values.

Never commit real keys or credentials.

## 15.3 Missing integrations

When optional credentials are missing:

- The application must still start.
- The main screen must remain available.
- The UI must communicate which optional service is not configured.
- The application must not claim the unavailable service is working.
- A genuine supported fallback should be offered where possible.

## 15.4 Database setup

The repository must provide a reproducible way to initialise the required local database or storage layer.

Use automated initialization where practical. Document any unavoidable manual steps clearly.

An in-memory store is not acceptable as evidence that financial transactions persist across restarts.

---

# 16. Data Integrity and Financial Rules

## 16.1 Exact arithmetic

Represent currency using integer paise or an exact decimal type. Do not use floating-point arithmetic for financial calculations.

## 16.2 Transaction atomicity

A confirmed sale and its related records must be committed as one atomic operation.

If one required write fails, the operation must not leave a partially recorded sale, payment, credit balance, or stock movement.

## 16.3 Idempotency

Repeated submissions of the same confirmed request must not create duplicate bills, payments, ledger entries, or stock deductions.

## 16.4 Server-side validation

The server must validate:

- Request structure.
- User permissions.
- Shop ownership.
- Product and customer references.
- Quantities and units.
- Prices and totals.
- Payment allocation.
- Stock constraints.
- Duplicate request identifiers.

## 16.5 Historical accuracy

Historical transactions must retain their original transaction amounts and relevant product snapshots. Editing a current catalogue price must not rewrite a completed historical sale.

## 16.6 Auditability

Important financial mutations should be traceable to their source transaction. Failed or cancelled proposals must not appear as successful financial events.

---

# 17. Acceptance Criteria

## 17.1 Primary end-to-end acceptance test

**Given** the product catalogue contains atta and oil, the customer Ravi exists, and sufficient stock is available,

**when** the shopkeeper speaks the primary example command, reviews the interpreted sale, and confirms it,

**then** the application must:

1. Display an editable transcript produced by a genuine supported input mechanism.
2. Identify Ravi and the correct catalogue products.
3. Interpret two atta packets with a combined line total of ₹120.
4. Interpret one configured oil unit with a line total of ₹180.
5. Calculate a total bill of ₹300.
6. Allocate ₹100 to cash and ₹200 to new credit.
7. Display the proposal before confirmation.
8. Make no completed-sale mutation before confirmation.
9. Persist the sale, line items, payment allocation, credit ledger entry, and stock movements atomically.
10. Show success only after persistence succeeds.
11. Show the sale in transaction history.
12. Show the updated inventory and customer balance.
13. Prevent duplicate writes if the confirmation request is repeated.

## 17.2 Cancellation test

**Given** a valid sale proposal,

**when** the shopkeeper cancels it,

**then** no completed sale, payment, credit entry, or stock deduction is created.

## 17.3 Clarification test

**Given** an ambiguous price or customer match,

**when** the command is interpreted,

**then** the application requests clarification and does not silently commit an assumed transaction.

## 17.4 Failure test

**Given** a persistence failure,

**when** the shopkeeper confirms a sale,

**then** the application shows a failure state, does not report a completed sale, and does not leave partial transaction records.

## 17.5 Provider-unavailable test

**Given** Wispr Flow credentials are absent or the provider is unavailable,

**when** the application starts,

**then** the main screen loads and the UI honestly describes the available voice-input options.

## 17.6 Docker test

**Given** a clean checkout with no real `.env` file or API keys,

**when** a reviewer runs `docker compose up`,

**then** the application starts and exposes its main screen according to the documented setup.

## 17.7 Dashboard consistency test

**Given** a sale has been committed,

**when** the dashboard, stock view, customer balance, and transaction history are refreshed,

**then** the displayed values reflect the persisted transaction and remain internally consistent.

---

# 18. Testing Strategy

## 18.1 Unit tests

Test:

- Monetary calculations.
- Line totals and bill totals.
- Payment allocation.
- Credit balance calculations.
- Product and customer resolution.
- Quantity and unit validation.
- Clarification conditions.
- Stock movements.
- Repayment classification.
- Command schema validation.

## 18.2 Integration tests

Test:

- Sale persistence.
- Atomic database transactions.
- Rollback after failure.
- Idempotency.
- Shop-level authorization.
- Inventory consistency.
- Customer ledger consistency.
- Missing provider configuration.
- Safe error handling.

## 18.3 End-to-end tests

Test the complete workflow:

- Voice-input initiation.
- Genuine transcription where the test environment supports it, or a clearly labelled test fixture for automated command-pipeline tests.
- Transcript editing.
- Interpretation.
- Review.
- Confirmation.
- Persisted result.
- Dashboard and history updates.

Automated test fixtures must never be presented as proof that real microphone transcription works. The actual demo must demonstrate a genuine voice-input interaction.

## 18.4 Docker verification

Record the actual result of:

- `docker compose up`.
- Application health check or browser access.
- Database initialization.
- Main-screen loading without real credentials.
- The core workflow under the documented environment.

Document the commands and results in `docs/TESTING.md`.

---

# 19. Privacy, Safety, and Trust

## 19.1 Financial consent

The shopkeeper must have a clear opportunity to review and confirm financial changes.

No autonomous sale, credit creation, or stock mutation may occur solely because a model or speech recognizer produced an interpretation.

## 19.2 Speech data

Document which speech service receives audio or text, where processing occurs, and any known retention limitations.

Do not store raw audio unless the implementation has a clear need and documented handling policy.

## 19.3 Provider failure

When a provider is unavailable, explain what is unavailable and offer a real fallback if possible. Do not manufacture a transcript or success state.

## 19.4 Data integrity

Use server-side validation, atomic transactions, idempotency, and authorization to protect financial records.

## 19.5 Human-readable errors

Errors should help the shopkeeper recover. For example:

- “I couldn't identify the product. Please select the correct item.”
- “I heard ₹30, but couldn't tell whether you meant each packet or all three.”
- “The sale wasn't saved. Please retry.”
- “Voice input isn't available in this browser. You can enter or dictate the text into the field instead.”

The exact wording may vary, but the application must not hide uncertainty.

---

# 20. Third-Party Dependencies and Risks

Maintain an explicit dependency inventory in the project documentation and pitch deck.

| Dependency | Intended role | Risks to investigate |
|---|---|---|
| Wispr Flow | Preferred voice-input workflow where supported | Integration access, supported platforms, authentication, pricing, availability, system-level versus embedded operation |
| Browser speech recognition | Possible in-app voice fallback | Browser compatibility, language support, connectivity, recognition accuracy |
| Structured interpretation provider, if used | Convert text into a typed command proposal | Cost, latency, rate limits, data privacy, schema reliability |
| PostgreSQL or equivalent database | Persistent transaction records | Availability, backup, migrations, deployment configuration |
| Supabase, if selected | Database and related backend services | Free-tier limitations, credentials, service availability, network dependency |
| Docker | Reproducible local startup | Platform differences, service health, dependency initialization |
| Hosting provider, if used | Optional public demonstration | Free-tier suspension, quotas, availability, configuration |

These are dependencies to evaluate, not claims that every service is already integrated.

For each selected provider, record the official source, verified capability, setup requirements, known cost, and fallback. Do not invent prices or claim that a free tier is guaranteed.

---

# 21. Go-to-Market Direction

The initial target market is small Indian kirana retailers who need a simpler way to maintain sales, inventory, and customer credit records.

Potential future acquisition channels include:

- Local retailer communities.
- Kirana and small-business associations.
- Demonstrations through neighbourhood retail networks.
- Partnerships with retail-service providers.
- Referral-led onboarding.
- Short vernacular-language product demonstrations.
- Assisted onboarding for shopkeepers unfamiliar with digital bookkeeping.

These are hypotheses for future validation, not established distribution partnerships.

## 21.1 Initial validation plan

A future pilot should investigate:

- Whether shopkeepers prefer speaking to typing for common transactions.
- Which languages and code-switching patterns are most useful.
- Whether users trust an editable confirmation step.
- How often product names or prices require clarification.
- Whether bookkeeping time decreases.
- Whether users understand cash, credit, repayment, and outstanding-balance displays.
- Whether the product remains usable in noisy shop environments.

## 21.2 Potential pricing research

Potential future models may include a free trial, affordable monthly subscription, or a tiered small-business plan. Pricing must be validated with actual users and costs before being presented as a committed business model.

---

# 22. Impact Measurement

The product should be evaluated through measurable outcomes rather than unverified claims.

Potential metrics:

- Time taken to record a sale.
- Percentage of spoken commands successfully interpreted.
- Percentage of transactions requiring clarification.
- Percentage of proposed transactions corrected before confirmation.
- Percentage of confirmed transactions persisted successfully.
- Duplicate transaction rate.
- Stock discrepancy rate in a pilot.
- Customer balance discrepancy rate in a pilot.
- Number of transactions recorded per active shop.
- User-reported ease of use and trust.

Define measurement methods before making claims. Do not present prototype test results as real-world shopkeeper impact.

---

# 23. Roadmap

## Phase 1 — Round 2 prototype

Mandatory:

- Reproducible Docker startup.
- Genuine voice-input workflow.
- Wispr Flow integration discovery and verified integration where supported.
- Editable transcript.
- Product and customer matching.
- One end-to-end sale.
- Deterministic financial calculations.
- Explicit confirmation.
- Atomic persistence.
- Correct stock and credit updates.
- Dashboard and history reflecting persisted data.
- Automated tests.
- Public repository, YouTube demo, and PDF pitch deck.

## Phase 2 — Stronger bookkeeping foundation

Potential additions:

- Complete product management.
- Stock-in workflow.
- Read-only inventory voice queries.
- Customer khata screens.
- Repayment recording.
- Improved command clarification.
- More robust handling of speech errors.
- Better transaction filtering and reporting.

## Phase 3 — Pilot readiness

Potential additions:

- User authentication and shop onboarding.
- Multi-shop authorization and access controls.
- Backup and recovery.
- Better offline and intermittent-connectivity behavior.
- Broader language evaluation.
- Privacy and retention controls.
- Production monitoring and operational support.

## Phase 4 — Long-term product expansion

Potential research areas:

- Supplier records and purchase tracking.
- Sales summaries and reporting.
- Demand and inventory forecasting.
- Accounting integrations.
- Optional integrations with other retail tools.
- Broader regional-language support.

Each phase requires user validation and a security review appropriate to its scope.

---

# 24. Open Questions and Decisions

These questions must be resolved from the existing repository, official documentation, and actual implementation rather than guessed.

1. **Wispr Flow integration:** What documented integration mechanism is actually available for this application and demo platform?
2. **Speech fallback:** Which browser or speech provider provides genuine speech input in the intended demo environment?
3. **Data persistence:** Which database or persistent local storage implementation already exists and can reliably run under Docker Compose?
4. **Authentication:** What authentication is needed for the prototype, and how will the demo avoid unnecessary setup while preserving appropriate authorization?
5. **Catalogue assumptions:** Which products, units, and initial records are needed to demonstrate the sample sale?
6. **Pricing interpretation:** Which spoken price formats are supported, and when must the application ask for clarification?
7. **Stock policy:** How should the prototype behave if a sale exceeds available stock?
8. **External processing:** What audio or text data leaves the application, and what provider terms or retention limits apply?
9. **Deployment:** Is a live URL feasible without putting the mandatory submission deliverables at risk?
10. **Language coverage:** Which specific language and code-switching combinations have been verified in the actual demo?

Document decisions and limitations in `docs/IMPLEMENTATION_NOTES.md`.

---

# 25. Release Checklist

Before marking the Round 2 prototype complete:

- [ ] Repository and canonical specification documents inspected.
- [ ] Existing working code and configuration preserved where appropriate.
- [ ] One authoritative task tracker maintained.
- [ ] Wispr Flow documentation inspected and actual capabilities recorded.
- [ ] Any claimed direct integration verified.
- [ ] Genuine voice input demonstrated.
- [ ] Transcript editing works.
- [ ] Ambiguity triggers clarification.
- [ ] Sale calculations are deterministic and exact.
- [ ] Cash and credit allocation reconcile with the bill.
- [ ] Confirmation is required before financial mutations.
- [ ] Sale, payment, credit, and stock changes persist atomically.
- [ ] Duplicate submissions are protected against.
- [ ] Dashboard and transaction history use persisted data.
- [ ] Missing optional credentials do not break startup.
- [ ] No real secrets are committed.
- [ ] `.env.example` is complete.
- [ ] No barcode functionality has been introduced.
- [ ] Tests and production build have actually been run.
- [ ] `docker compose up` has been tested.
- [ ] README and implementation documentation are accurate.
- [ ] Public GitHub repository is verified.
- [ ] YouTube demo is no longer than three minutes and shows real functionality.
- [ ] Pitch deck PDF is within 30 pages and 10 MB.
- [ ] Market, cost, and provider claims are supported or clearly labelled as assumptions.
- [ ] Known limitations are documented honestly.

---

# 26. Final Product Principle

BhashaBahi is not simply a speech interface placed on top of a digital ledger.

It is a bookkeeping system in which speech reduces the effort of entering information, deterministic logic protects financial correctness, and explicit user confirmation preserves shopkeeper control.

**The Round 2 release is complete when a reviewer can speak a sale, inspect and confirm the interpretation, and verify that the correct financial and inventory records have actually been saved—all in a reproducible application that starts without secret credentials.**

Everything else is secondary to that outcome.
