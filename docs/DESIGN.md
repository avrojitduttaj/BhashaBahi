# BHASHABAHI
## Master UI/UX Design Specification

**Version:** 3.0 — Hackathon Round 2  
**Product:** Voice-first bookkeeping assistant for Indian kirana shops  
**Design principle:** Speak naturally. Review clearly. Confirm confidently.  
**Primary outcome:** A shopkeeper can record a sale through genuine voice input, review the bill, confirm it, and see the persisted result without navigating complicated forms.

---

# 1. Design Vision

BhashaBahi should feel like a trusted digital hisaab-kitaab notebook built for a busy kirana shop—not a generic AI chatbot, enterprise analytics dashboard, or complicated accounting application.

The experience should combine:

- The familiarity of a traditional shop ledger.
- The speed of speaking instead of filling forms.
- The clarity of a well-designed billing interface.
- The trustworthiness of explicit financial confirmation.
- The visual quality of a modern, production-minded product.

The shopkeeper should be able to understand the main screen immediately, even if they have limited experience with digital accounting software.

## 1.1 Core design principles

1. **Voice is the primary interaction.** The main task should begin with speaking, not searching through menus or filling out a long form.
2. **Financial information is always explicit.** Show the bill total, cash received, and credit created separately.
3. **The shopkeeper remains in control.** No financial mutation occurs before explicit confirmation.
4. **The interface reflects real application state.** Never display fake listening, fabricated transcripts, or success before persistence.
5. **Ambiguity is resolved visibly.** Ask a simple question rather than guessing the product, quantity, or price.
6. **Familiarity beats novelty.** Use clear labels, readable numbers, and recognisable bookkeeping patterns.
7. **Mobile-first, desktop-ready.** The experience must work on an ordinary smartphone and remain polished on larger screens.
8. **Graceful degradation.** If Wispr Flow or another speech mechanism is unavailable, explain the limitation and provide an honest alternative.

---

# 2. Target Users and Context

## Primary user

A small Indian kirana shopkeeper who needs to record sales, track customer credit, and monitor stock while serving customers.

## Typical environment

- A busy counter with frequent interruptions.
- Customers speaking Hindi, English, Hinglish, or a supported regional language.
- Background noise from people, traffic, fans, and other shop activity.
- Limited time to interact with a screen.
- A smartphone as the primary device.
- Different product units, such as packets, pieces, bottles, kilograms, and litres.

## Design implications

- Keep the main actions reachable with one hand.
- Use large, clearly labelled touch targets.
- Avoid unnecessary typing.
- Make amounts and quantities visually distinct.
- Allow transcript editing when recognition makes a mistake.
- Avoid relying exclusively on colour, icons, or audio feedback.
- Make interrupted and failed workflows recoverable.

Do not claim that all languages, accents, or noisy environments are supported until the actual voice-input implementation has been tested.

---

# 3. Brand and Visual Identity

## 3.1 Brand personality

BhashaBahi should feel:

- Dependable.
- Grounded.
- Warm.
- Efficient.
- Financially responsible.
- Modern without being intimidating.

The brand should evoke an organised ledger and a helpful counter assistant.

## 3.2 Visual direction

Use a warm, neutral interface with deep green as the primary brand colour. The visual language should be calm and purposeful, with strong typography and clean separation between financial sections.

Avoid:

- Purple-blue AI gradients.
- Glowing orbs and decorative AI imagery.
- Excessive glassmorphism.
- Oversized marketing-style headings inside the app.
- Excessive shadows.
- Dense accounting tables on mobile.
- Decorative charts that do not help the shopkeeper act.
- Icon-only primary navigation.
- Unnecessary animation during financial operations.

---

# 4. Design System

## 4.1 Light theme tokens

Use CSS variables so that themes can be changed consistently.

| Token | Value | Purpose |
|---|---|---|
| Background | `#F7F7F2` | Main application background |
| Surface | `#FFFFFF` | Cards, dialogs, and panels |
| Surface muted | `#EFEFE6` | Secondary surfaces |
| Foreground | `#202820` | Primary text |
| Text secondary | `#586258` | Supporting text |
| Primary | `#245B43` | Main actions and brand |
| Primary hover | `#194631` | Hover and pressed states |
| Primary foreground | `#FFFFFF` | Text on primary actions |
| Border | `#D9DED4` | Dividers and outlines |
| Success | `#246B45` | Confirmed outcomes |
| Warning | `#875900` | Attention and low stock |
| Danger | `#B42318` | Errors and destructive actions |
| Focus ring | `#2879C7` | Keyboard focus indicator |

## 4.2 Dark theme tokens

| Token | Value | Purpose |
|---|---|---|
| Background | `#151B17` | Main application background |
| Surface | `#1D261F` | Cards, dialogs, and panels |
| Surface muted | `#263229` | Secondary surfaces |
| Foreground | `#F1F4ED` | Primary text |
| Text secondary | `#B6C2B6` | Supporting text |
| Primary | `#8DC6A3` | Main actions and brand |
| Primary hover | `#A8D7B7` | Hover and pressed states |
| Primary foreground | `#17251B` | Text on primary actions |
| Border | `#39473C` | Dividers and outlines |
| Success | `#8FD0A1` | Confirmed outcomes |
| Warning | `#F0C36D` | Attention and low stock |
| Danger | `#FF9A90` | Errors and destructive actions |
| Focus ring | `#91C9FF` | Keyboard focus indicator |

Verify actual text and component contrast in both themes. Token selection alone does not guarantee accessibility.

## 4.3 Theme behaviour

Provide three settings:

- Light.
- Dark.
- System.

Persist the selected preference. Avoid a flash of the wrong theme during page loading. Use the operating system preference when System is selected.

## 4.4 Typography

Prefer Inter or a clear system sans-serif stack.

Guidelines:

- Body text should be comfortable to read on small phones.
- Financial figures should use tabular numerals where possible.
- Bill totals should be prominent without dominating the entire screen.
- Labels should remain visible when inputs contain values.
- Use Indian number and currency formatting consistently, such as `₹1,250.00` where paise precision is needed and `₹1,250` for whole-rupee amounts.
- Do not communicate a financial status through colour alone.

## 4.5 Spacing and shape

Use a consistent spacing scale and restrained corner radii.

- Cards: medium rounded corners.
- Inputs: clearly defined boundaries.
- Primary buttons: comfortable touch height.
- Sections: separated by spacing rather than heavy borders.
- Dialogs: compact, focused, and readable on mobile.

Use the existing project's design tokens and component conventions when already established.

---

# 5. Application Information Architecture

The application should prioritise the core voice workflow and keep supporting bookkeeping features easy to find.

## 5.1 Primary navigation

1. Today's Hisaab.
2. Voice Counter.
3. Customers / Khata.
4. Stock.
5. Transactions.
6. Settings.

For the hackathon, the main navigation may be simplified if necessary, but the primary voice workflow must remain immediately discoverable.

## 5.2 Desktop layout

Use a compact left sidebar with:

- BhashaBahi brand.
- Clearly labelled navigation.
- Active page indicator.
- Shop identity where available.
- User or settings access.

The content area should have a clear page title and a predictable content hierarchy.

## 5.3 Mobile layout

Use:

- A compact top bar.
- A clearly labelled primary voice action.
- A small bottom navigation with text labels.
- Scrollable content cards.
- Full-width primary actions where appropriate.

Do not hide essential navigation labels behind icons alone.

---

# 6. Today's Hisaab Dashboard

## Purpose

Help the shopkeeper quickly understand the day's business without needing to calculate figures mentally.

## 6.1 Content hierarchy

At the top, show:

- Greeting or shop identity.
- Today's date.
- A clear **Record a Sale** action.
- Current data-loading or connection state, if relevant.

Then show concise financial summaries.

### Required financial distinctions

| Metric | Meaning |
|---|---|
| Sales | Total value of recorded sales for the selected period |
| Cash received from sales | Payments allocated to those sales |
| Credit created | Amount newly owed by customers |
| Repayments received | Money collected against previously outstanding credit |
| Outstanding dues | Remaining customer balances owed to the shop |

Do not combine sales, cash received, and repayments into one misleading figure. Define the period and calculation for every metric.

## 6.2 Additional dashboard sections

Where supported by actual data:

- Recent transactions.
- Low-stock products.
- Customers with outstanding balances.
- Shortcuts to inventory and khata.

For Round 2, prioritise the financial summaries and recent transactions needed to demonstrate the main sale workflow.

## 6.3 Dashboard states

**Loading:** Show restrained skeletons or a clear loading indicator.

**Empty:** Explain that no transactions have been recorded yet and offer the primary voice action.

**Success:** Display values retrieved from persisted records.

**Error:** Explain that data could not be loaded and provide a retry action.

**Offline or unavailable:** Clearly distinguish cached information from current server data if caching is implemented.

Never use fabricated charts or hardcoded sales totals to make the dashboard appear complete.

---

# 7. Voice Counter — The Core Experience

The Voice Counter is the centre of BhashaBahi and should receive the most implementation and visual-design attention.

## 7.1 Primary interaction

The screen should make the following sequence obvious:

1. Start voice input.
2. Speak naturally.
3. Review the transcript.
4. Interpret the requested transaction.
5. Review the structured bill.
6. Edit or cancel if needed.
7. Explicitly confirm.
8. Receive a verified result after persistence.

The user should not need to navigate through multiple screens just to record a straightforward sale.

## 7.2 Screen hierarchy

At the top:

- Page title: **Voice Counter**.
- Brief instruction, such as “Boliye, aaj ki sale record karein.”
- A visible explanation of the currently available voice-input method when needed.

In the main interaction area:

- Large, clearly labelled microphone or voice-input control.
- Recording status.
- Short instructions.
- Editable transcript area.
- Clear error and permission feedback.

Below the transcript:

- Recognised products and quantities.
- Matched customer, where applicable.
- Validation or clarification prompts.
- A transaction preview after interpretation.

## 7.3 Voice-input states

<box></box>

The implementation must represent real states rather than decorative animation.

| State | UI behaviour |
|---|---|
| Idle | Show the voice action and explain how to begin |
| Permission request | Explain why microphone access is needed |
| Listening | Show actual active-capture status |
| Processing | Indicate that the received transcript is being processed |
| Transcript ready | Display editable recognised text |
| Clarification required | Ask one focused question at a time |
| Ready for review | Display the structured transaction |
| Confirming | Disable duplicate submission and indicate progress |
| Success | Show the persisted result |
| Error | Explain the failure and provide a recovery action |
| Unavailable | Explain the unavailable voice method and show the supported fallback |

Do not display a live waveform unless it is driven by actual audio input. Do not display “Listening” when capture has stopped or permission has been denied.

## 7.4 Wispr Flow presentation

Wispr Flow is the preferred input path **only to the extent supported by its verified integration workflow**.

The UI must distinguish between:

- Direct integration, if officially supported and implemented.
- System-wide dictation or another documented Wispr Flow workflow.
- Browser speech recognition, if actually implemented.
- Manual text fallback.

Do not label a browser-native transcript as a direct Wispr Flow transcript.

If Wispr Flow is not directly embeddable in the application, the interface can explain how to use its supported dictation workflow, provided that workflow has been verified on the target demo environment.

Never fabricate a Wispr Flow connection status, SDK call, transcript, or microphone capability.

## 7.5 Transcript editor

After voice input, display the received text in an editable field.

Requirements:

- Preserve the transcript returned by the actual input mechanism.
- Allow corrections before interpretation or confirmation.
- Provide a clear “Interpret” or equivalent action.
- Preserve the draft if the user returns from a clarification or validation error where feasible.
- Make the text readable on mobile.
- Keep manual editing as a fallback, not the primary visual focus.

## 7.6 Clarification experience

When a command is ambiguous, ask the smallest question needed to continue.

Examples:

- “Aapke paas atta ke do products hain. Kaunsa wala?”
- “₹120 dono packets ka total hai ya ek packet ka?”
- “Ravi naam ke do customers hain. Kaunse Ravi?”
- “Is product ki selling price set nahi hai. Price kya rakhein?”

Do not ask the user to repeat the entire transaction if only one detail is unclear.

Preserve the already understood parts of the command while asking for clarification.

---

# 8. Sale Review and Confirmation

## Purpose

Give the shopkeeper a clear opportunity to verify the interpretation before money, stock, or credit records change.

This is the most important trust boundary in the UI.

## 8.1 Preview layout

Show a structured, editable sale summary:

- Customer, if identified.
- Product name.
- Quantity and unit.
- Applicable unit price when known.
- Line total.
- Bill total.
- Cash received.
- Credit created.

Use a simple list or compact table on desktop and stacked line-item cards on mobile.

## 8.2 Example preview

For the test utterance:

“Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.”

The preview should show:

| Item | Quantity | Line total |
|---|---:|---:|
| Atta | 2 packets | ₹120 |
| Oil | 1 configured unit | ₹180 |
| **Bill total** | | **₹300** |

Payment summary:

- Cash received: ₹100.
- Credit created: ₹200.

The example is a test fixture. Product names, prices, customer details, and resulting records must be resolved and validated through the actual application.

## 8.3 Price ambiguity

If a phrase can reasonably mean either a unit price or a combined line total, the interface must resolve the ambiguity before confirmation.

For example, if the shopkeeper says “do packet, 120 rupaye,” the system must not silently assume whether ₹120 is per packet or for both packets when the distinction affects the bill.

## 8.4 Actions

Provide clearly differentiated actions:

- **Confirm Sale** — primary action.
- **Edit** — return to the editable draft.
- **Cancel** — discard the proposed transaction.

Do not style Confirm and Cancel as indistinguishable actions.

Do not persist the sale merely because interpretation has completed or a preview is visible.

## 8.5 Confirming state

When the user confirms:

- Prevent accidental repeated submissions.
- Show a clear in-progress indicator.
- Keep the amount and customer context visible.
- Handle retry safely.
- Never report success before the server confirms the committed transaction.

If persistence fails, explain that the sale was not confirmed and offer a safe retry or recovery path.

---

# 9. Transaction Result

After the server confirms a successful commit, show a concise receipt-like summary.

Include:

- Sale identifier or reference.
- Date and time.
- Customer, where applicable.
- Confirmed items and total.
- Cash received.
- Credit created.
- Stock update status where relevant.

Provide useful next actions:

- Record another sale.
- View transaction.
- Return to Today's Hisaab.

The success screen must be based on the committed transaction result. If the server response is ambiguous because of a timeout, check the transaction status or idempotency result before encouraging the user to submit again.

Do not display a success animation or receipt before persistence.

---

# 10. Customer and Khata Experience

## Purpose

Help the shopkeeper understand who owes money and record repayments accurately.

## 10.1 Customer list

Where implemented, show:

- Customer name.
- Outstanding balance.
- Recent activity.
- Search by name or supported identifier.
- Clear empty and loading states.

Do not show customer details from another shop or tenant.

## 10.2 Customer detail

Show:

- Customer identity.
- Current outstanding balance.
- Credit entries.
- Repayment entries.
- Recent sales where relevant.

Make it clear which entries increased the amount owed and which reduced it.

## 10.3 Repayment workflow

Repayment should be a distinct operation.

The UI should:

1. Identify the customer.
2. Capture or edit the repayment amount.
3. Show the proposed amount and resulting balance.
4. Request confirmation before recording the repayment.
5. Display success only after persistence.

A repayment must not be presented as a new sale or change stock quantities.

If repayment is outside the selected Round 2 scope, keep the page minimal and do not present nonfunctional controls.

---

# 11. Stock and Product Management

## 11.1 Stock list

Show:

- Product name.
- Current quantity.
- Unit.
- Selling price where configured.
- Low-stock status when supported by the product's threshold.

Avoid dense spreadsheet-like tables on mobile.

## 11.2 Product creation and editing

Use short forms with persistent labels:

- Product name.
- Unit.
- Selling price.
- Opening stock, if supported.
- Low-stock threshold, if supported.

Use appropriate validation and explain errors in plain language.

Do not require barcode scanning or include barcode-based billing.

## 11.3 Stock-in

When implemented, the stock-in workflow should show:

- Product.
- Quantity received.
- Unit.
- Proposed stock after the change.
- Explicit confirmation where a mutation occurs.

After success, reflect the persisted inventory state.

## 11.4 Low-stock states

Use text alongside colour, such as “Low stock,” so the status remains understandable to users with colour-vision deficiencies.

Never invent stock values or low-stock alerts.

---

# 12. Transactions and History

The transaction list should help the shopkeeper review what was recorded.

Where supported, show:

- Date and time.
- Customer.
- Total amount.
- Cash received.
- Credit created.
- Transaction type.
- Persisted status.

Use familiar, concise language. Avoid exposing internal database terminology.

A transaction detail view should show the line items, amounts, payment split, and related ledger or stock effects where relevant.

Use empty, loading, and error states that reflect actual data retrieval.

---

# 13. Language and Microcopy

## 13.1 Tone

Use short, direct, respectful language.

The interface should feel like a helpful assistant at the counter, not a technical tool speaking to a developer.

Avoid:

- Long AI-generated explanations.
- Unnecessary English accounting terminology.
- Overly casual or patronising language.
- Unverified claims about speech accuracy.

## 13.2 Suggested microcopy

| Situation | Suggested text |
|---|---|
| Start | “Boliye, aaj ki sale record karein.” |
| Listening | “Sun raha hoon…” |
| Transcript ready | “Suniye aur zarurat ho toh badal dijiye.” |
| Review | “Sale confirm karne se pehle hisaab check karein.” |
| Ambiguous item | “Kaunsa product keh rahe hain?” |
| Ambiguous price | “Yeh dono ka total hai ya ek ka?” |
| Confirmation | “Sale confirm karein?” |
| Success | “Sale record ho gayi.” |
| Provider unavailable | “Voice input abhi available nahi hai. Aap text likh sakte hain.” |
| Save error | “Sale save nahi ho paayi. Dobara try karne se pehle status check kar rahe hain.” |
| Empty history | “Abhi koi sale record nahi hui hai.” |

Use Hindi or bilingual microcopy where it improves usability, but keep terminology consistent. Do not hardcode a language switch that changes only a few labels while leaving the rest of the UI untranslated.

## 13.3 Language configuration

If multilingual UI is implemented, keep text in a central translation structure rather than scattering conditional language expressions throughout components.

Language selection should not falsely imply that a voice provider supports the selected language.

---

# 14. Loading, Error, and Recovery Design

Every asynchronous action must have a meaningful UI state.

## 14.1 Error categories

Distinguish:

- Microphone permission denied.
- Voice provider unavailable.
- Empty transcript.
- Unsupported language or recognition failure.
- Unknown product.
- Unknown customer.
- Ambiguous price.
- Invalid quantity.
- Insufficient stock, where enforced.
- Server validation failure.
- Authorization failure.
- Database failure.
- Network timeout.
- Duplicate submission.

## 14.2 Recovery behaviour

- Preserve a useful draft when possible.
- Do not discard a transcript after a temporary failure.
- Do not create a second sale when retrying a request whose result is unknown.
- Provide a clear retry action.
- Explain what the user should do next.
- Never show raw stack traces or internal secrets.

The UI should make the difference between “not saved” and “save status being checked” clear.

---

# 15. Accessibility and Touch Interaction

Target WCAG 2.2 AA.

## 15.1 Requirements

- Normal text contrast of at least 4.5:1.
- Large text contrast of at least 3:1.
- Visible keyboard focus.
- Logical keyboard navigation.
- Proper labels for inputs.
- Accessible names for controls.
- Error messages associated with the relevant fields.
- Status changes exposed appropriately to assistive technologies.
- Respect reduced-motion preferences.
- Do not communicate status through colour alone.

## 15.2 Touch targets

Use comfortable touch targets for the main voice action and primary buttons. Aim for at least 44 × 44 CSS pixels for key controls where practical.

The microphone control must have an accessible name describing its actual action, such as “Start voice input” or “Stop voice input,” depending on state.

---

# 16. Responsive Design Requirements

Verify these viewport widths:

| Viewport | Expected behaviour |
|---|---|
| 360 px | No horizontal scrolling; core sale workflow remains usable |
| 390 px | Comfortable mobile layout and touch controls |
| 768 px | Tablet layout with sensible content width |
| 1024 px | Compact desktop or tablet landscape layout |
| 1440 px | Full desktop sidebar and well-proportioned content |

Mobile requirements:

- Voice input and transcript are easy to reach.
- Sale totals remain visible.
- Confirmation buttons do not overflow.
- Line items use readable stacked layouts where necessary.
- Dialogs fit within the viewport.
- Navigation labels remain understandable.

Desktop requirements:

- Sidebar remains compact.
- Content is not stretched across the entire display.
- Tables and summaries align consistently.
- The primary workflow remains prominent.

---

# 17. Motion and Feedback

Use restrained motion to communicate state changes, not to decorate the screen.

Appropriate examples:

- A subtle change when voice capture begins.
- A brief transition into the sale preview.
- A clear progress indicator during persistence.
- A restrained confirmation response after a verified commit.

Avoid:

- Constantly moving waveforms when no audio is being captured.
- Long transitions that delay the next action.
- Confetti or celebratory animations for ordinary bookkeeping.
- Motion that hides changes to financial amounts.
- Animation as a substitute for an explicit status message.

Respect reduced-motion settings.

---

# 18. Design and Component Architecture

Use reusable components where they improve consistency.

Suggested components:

- `AppShell`
- `DesktopSidebar`
- `MobileNavigation`
- `PageHeader`
- `MetricCard`
- `VoiceInputControl`
- `VoiceStatus`
- `TranscriptEditor`
- `ClarificationPrompt`
- `SalePreview`
- `SaleLineItem`
- `PaymentSummary`
- `ConfirmSaleDialog` or equivalent review section
- `TransactionStatus`
- `EmptyState`
- `ErrorState`
- `LoadingState`
- `ThemeSelector`

These are suggested names, not mandatory files. Reuse existing components when suitable.

## Component rules

- Keep business logic out of purely presentational components.
- Use real application state.
- Make form validation and error feedback consistent.
- Avoid duplicating financial calculations in UI components.
- Do not use decorative mock components as substitutes for real functionality.
- Keep components keyboard-accessible.
- Avoid creating abstractions that slow down the small Round 2 implementation.

---

# 19. Demo-First Design Priorities

The prototype is evaluated through a short live voice-interaction video. The main workflow must be understandable within a few seconds.

## Required demo sequence

1. Open BhashaBahi and show Today's Hisaab.
2. Open Voice Counter.
3. Start the actual supported voice-input workflow.
4. Speak a realistic sale in the supported language.
5. Show the real transcript and correct it if necessary.
6. Show the structured sale preview.
7. Verify the customer, quantities, total, cash, and credit.
8. Confirm the sale explicitly.
9. Show success only after the transaction is persisted.
10. Show the updated transaction history and relevant stock or customer balance.

Use a controlled, documented demo dataset. Label any seeded data appropriately.

Do not present a typed transcript as a live microphone demonstration. If Wispr Flow is used through an external dictation workflow rather than a direct app integration, explain that accurately in the demo.

## Visual priorities

- The microphone action must be immediately discoverable.
- The transcript must be readable in the video.
- Financial amounts must be large enough to see.
- The review step must clearly show user control.
- The success screen must show the result of the actual transaction.
- Avoid unnecessary navigation or animations during the demonstration.

---

# 20. What Not to Build

To protect the Round 2 deadline, do not prioritise:

- A full accounting suite.
- Complicated analytics dashboards.
- AI chat as the primary interface.
- Barcode scanning or barcode-based billing.
- Decorative animations.
- Fake voice waveforms.
- Fake charts or fabricated transaction history.
- Nonfunctional buttons.
- A large settings system.
- Multiple provider integrations without a clear need.
- Complex multi-role administration unless required by the existing implementation.
- Direct Wispr Flow integration based on unverified assumptions.

The primary outcome is a genuine, reliable, voice-first transaction workflow.

---

# 21. UI Acceptance Checklist

## Core workflow

- [ ] Voice Counter is easy to find.
- [ ] Actual supported voice input works in the demo environment.
- [ ] The UI accurately identifies the active input method.
- [ ] Transcript can be edited.
- [ ] Ambiguous products and prices trigger clarification.
- [ ] Sale preview shows correct line items and totals.
- [ ] Cash received and credit created are separate.
- [ ] Explicit confirmation is required.
- [ ] Success appears only after verified persistence.
- [ ] A failed save has a clear recovery path.
- [ ] Duplicate confirmation does not create duplicate sales.

## Visual quality

- [ ] Design tokens are implemented consistently.
- [ ] Light and dark themes work.
- [ ] Theme preference persists.
- [ ] Financial figures are readable.
- [ ] No horizontal scrolling at the target mobile widths.
- [ ] No fake graphs, fake listening indicators, or hardcoded success.
- [ ] Primary actions have visible labels.
- [ ] The interface is visually polished but restrained.

## Accessibility

- [ ] Keyboard navigation works.
- [ ] Focus indicators are visible.
- [ ] Contrast is verified.
- [ ] Inputs have labels.
- [ ] Status changes are accessible.
- [ ] Reduced motion is respected.
- [ ] Touch targets are practical for mobile use.

## Demo readiness

- [ ] The main flow can be demonstrated within three minutes.
- [ ] Demo data is clearly controlled and reproducible.
- [ ] The spoken interaction is genuine.
- [ ] The persisted result is visible.
- [ ] The demo does not misrepresent Wispr Flow capabilities.

---

# 22. Final Design Principle

**BhashaBahi should make speaking feel easier than typing, while making the resulting financial record easier to trust than an unreviewed voice command.**

The design is successful when a shopkeeper can speak naturally, understand what the application heard, correct mistakes, confirm the financial result, and see the actual saved transaction—with minimal friction and no ambiguity about what has or has not been recorded.
