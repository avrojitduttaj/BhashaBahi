# BHASHABAHI — Security & Tenant Isolation Specification

**Version:** 1.0  
**Project:** BhashaBahi — Voice-first bookkeeping for Indian kirana shops  
**Status:** Mandatory architecture and implementation requirements  
**Security objective:** No shop, shopkeeper, or unauthorized application user may access another shop’s private data.

---

## 1. Security Objectives

BhashaBahi stores sensitive commercial and financial information, including:

- Shop sales and transaction history.
- Customer names and contact details.
- Customer credit balances and repayment history.
- Product catalogues and inventory.
- Supplier and stock-in records.
- Prices, payments, and daily financial summaries.
- Voice transcripts and transaction drafts, where retained.
- User identities, sessions, and shop memberships.

The application must enforce isolation at the authentication, authorization, database, API, and storage layers.

### Non-negotiable requirements

1. Each shop receives its own logically and operationally isolated data store.
2. The production architecture must support a **separate database per shop**.
3. Each shop's database connection configuration and secrets must be isolated from other shops.
4. Users may access only shops for which they have an authorized membership.
5. The client must never decide which database or tenant it is authorized to access.
6. No secret database credentials may be exposed to the browser.
7. All financial writes must be authorized, validated, and persisted transactionally.
8. No transaction may be reported as successful before the database confirms its commit.
9. Logs, backups, exports, and error messages must not leak another shop's information.
10. Security must be tested with multiple shops and multiple users before submission.

---

## 2. Database Isolation Architecture

### 2.1 Required production model

Use a **database-per-shop tenancy model**.

<text color="secondary" size="sm">Illustrative architecture — implement the boundaries on the server, not in client-side code.</text>

<box border radius="lg" padding={3} gap={2}>
  <box background="surface-secondary" radius="md" padding={3} align="center">
    **Authenticated BhashaBahi user**

    <text color="secondary" size="sm">Identity and verified shop membership</text>
  </box>
  <box align="center">
    <icon name="arrow-down" size="lg" />
  </box>
  <box border radius="md" padding={3} align="center">
    **Trusted server-side tenant resolver**

    <text color="secondary" size="sm">Verifies membership and retrieves the approved database configuration</text>
  </box>
  <box align="center">
    <icon name="arrow-down" size="lg" />
  </box>
  <grid columns={2} gap={2}>
    <grid-item>
      <box border radius="md" padding={3} gap={1}>
        <icon name="database" size="xl" color="#27845B" />
        **Shop A database**
        <text color="secondary" size="sm">Shop A sales, customers, stock and ledger</text>
      </box>
    </grid-item>
    <grid-item>
      <box border radius="md" padding={3} gap={1}>
        <icon name="database" size="xl" color="#27845B" />
        **Shop B database**
        <text color="secondary" size="sm">Shop B sales, customers, stock and ledger</text>
      </box>
    </grid-item>
  </grid>
  <text color="secondary" size="sm">The application must never reuse Shop A's connection for Shop B or accept an untrusted database URL from the browser.</text>
</box>

### 2.2 Control-plane database

Maintain a separate, restricted control-plane database for platform-level records, such as:

- Shop ID and registration status.
- Shop name and non-sensitive registration metadata.
- User identities or references to the identity provider.
- Shop memberships and roles.
- The identifier of the shop's assigned database.
- A reference to the secret-manager entry for that database.
- Provisioning, migration, and lifecycle status.

The control-plane database must **not** become a shared store for shop-level sales, customer credit, inventory, or transaction history.

Keep its permissions separate from the permissions used to access individual shop databases.

### 2.3 Individual shop databases

Each shop database contains only that shop's operational records:

- Products and inventory.
- Customers.
- Bills and bill items.
- Payments and repayments.
- Credit ledger entries.
- Stock movements.
- Command requests and idempotency records.
- Shop-specific audit records.

Use independent database identities and credentials for each shop. A database credential for Shop A must not grant access to Shop B's database.

### 2.4 Database-per-shop versus shared-database development

A shared database with `shop_id` columns and properly enforced row-level security can be a valid alternative architecture, but it is **not equivalent to the required database-per-shop production model**.

If a simplified local-development mode uses a shared database, document that limitation explicitly. Do not silently deploy the development model as though it satisfied database-per-shop isolation.

---

## 3. Per-Shop Environment and Secret Management

The requirement is separate configuration and secrets per shop, without creating an insecure collection of `.env` files.

### 3.1 Configuration model

Each shop must have its own isolated database configuration, including the appropriate connection secret and database identifier.

In production:

- Store database credentials in a secret manager or equivalent protected server-side configuration service.
- Associate each shop with a secret reference in the restricted control plane.
- Retrieve the appropriate secret only after authentication and shop-membership authorization.
- Restrict secret access to the server-side component that needs it.
- Rotate credentials without exposing them to clients.
- Never include secrets in application logs, URLs, error messages, or telemetry.

Do not store every shop's database password in a shared client-visible configuration object.

### 3.2 Environment files

Use a safe, non-secret `.env.example` for documented configuration names and placeholders.

Example:

```dotenv
APP_ENV=development
DATABASE_ROUTER_MODE=database-per-shop
CONTROL_DATABASE_URL=replace-with-local-control-database
SECRET_PROVIDER=development
SESSION_SECRET=replace-with-a-long-random-development-secret
```

This is an illustrative template. Adapt the names to the actual implementation and never commit real credentials.

For local development, use an untracked `.env.local` or equivalent file for local-only secrets. Add secret-bearing files to `.gitignore`.

Do not create or commit `.env.shop-a`, `.env.shop-b`, or similar files containing real shop credentials. A per-shop environment file is not a safe substitute for a proper secret-management system.

### 3.3 Tenant configuration requirements

The configuration resolver must:

1. Authenticate the current user.
2. Verify that the requested shop is one the user is authorized to access.
3. Retrieve the shop's approved database assignment from trusted server-side records.
4. Retrieve the matching secret reference from the secret manager.
5. Establish a connection to the assigned database.
6. Fail closed if the membership, assignment, or connection cannot be verified.
7. Never fall back silently to another shop's database.

Do not let the browser submit a connection string, secret name, database hostname, or credential and have the server trust it.

---

## 4. Authentication and Authorization

### 4.1 Authentication

Use a maintained authentication solution suitable for the selected stack.

Requirements:

- Secure session handling.
- Server-side session validation.
- Appropriate session expiry and revocation.
- Secure cookie settings for browser sessions.
- Rate limiting on authentication endpoints.
- No credentials or session secrets in client-side JavaScript.
- No authentication bypass in production.

The application must not treat a shop ID in a URL, request body, cookie, or local storage as proof of authorization.

### 4.2 Shop membership

A user may belong to one or more shops, but membership must be explicitly established.

Suggested roles:

| Role | Permissions |
|---|---|
| Owner | Manage the shop and its authorized users; access shop records |
| Manager | Perform authorized shop operations and review records |
| Staff | Perform only the operations granted to staff |
| Platform operator | Access only the restricted operational information needed for support; no automatic access to shop financial records |

Implement only the roles needed by the product, but enforce the authorization checks on the server.

### 4.3 Authorization on every request

For every protected API action:

- Authenticate the user.
- Resolve the target shop from trusted server-side membership data.
- Check permission for the specific action.
- Route the operation to the assigned shop database.
- Return only authorized data.

Apply these checks to reads as well as writes.

Hiding a button in the UI is not authorization.

### 4.4 Cross-shop access

If a user requests another shop's transaction ID, customer ID, product ID, or bill ID:

- Do not disclose the record.
- Do not reveal the existence of another shop's records.
- Return a consistent unauthorized or not-found response according to the application's policy.
- Log the security-relevant event without logging sensitive record contents.

Changing an ID in a URL or manually constructing an API request must never bypass isolation.

---

## 5. Database Connection and Transaction Safety

### 5.1 Connection routing

Create one trusted server-side database-routing abstraction.

Application features should call authorized repository or service functions rather than opening arbitrary database connections.

The router must use the verified shop assignment, not a database identifier supplied by the user.

If connections are pooled:

- Ensure the pool is bound to the correct database and credentials.
- Never share a tenant-specific connection context across requests without correct isolation.
- Clear request-specific state before reusing connections.
- Apply bounded connection limits and sensible idle timeouts.
- Prevent unbounded connection creation when many shops are registered.

### 5.2 Atomic sale writes

A confirmed sale must persist its related records in one database transaction where the database supports transactional operations.

The transaction should include the relevant:

- Bill.
- Bill items.
- Payment allocations.
- Credit ledger entries.
- Stock movements and inventory updates.
- Idempotency or request-result record.

If any required operation fails, roll back the transaction. Do not leave a partially recorded sale.

### 5.3 Idempotency

Each confirmed write must use a server-validated idempotency mechanism so that a timeout or retry cannot create duplicate bills, payments, repayments, or stock movements.

The idempotency key must be scoped to the authorized shop and the relevant operation.

### 5.4 Financial correctness

- Store money as integer paise or an exact decimal representation.
- Never use binary floating-point arithmetic for financial totals.
- Validate quantities and prices on the server.
- Recalculate totals on the server rather than trusting client-supplied totals.
- Enforce stock and payment rules consistently.
- Persist and display results based on committed records.

---

## 6. Data Access and Tenant Isolation

### 6.1 Database permissions

Use least-privilege database accounts.

- Application runtime credentials must have only the permissions required by the application.
- Migration credentials must be separate from ordinary runtime credentials.
- Administrative credentials must never be exposed to the client.
- A shop-specific runtime credential must not grant access to another shop database.
- Disable unnecessary database features and public access.
- Use encrypted connections where supported by the deployment environment.

### 6.2 Row-level security

If PostgreSQL row-level security is used for any shared control-plane tables or shared-database development mode, configure and test it explicitly.

Important: PostgreSQL table owners and roles with `BYPASSRLS` can bypass ordinary row-level security policies unless the design accounts for those privileges. Do not rely on an RLS policy that the application runtime can bypass.

Row-level security is defence in depth; it does not replace server-side authentication and authorization.

### 6.3 Storage isolation

If the application stores receipts, exports, audio files, or attachments:

- Scope every object to an authorized shop.
- Use private storage by default.
- Validate access on every download.
- Avoid predictable public URLs for sensitive documents.
- Apply retention and deletion policies.
- Do not retain raw voice recordings unless the feature requires them and the retention purpose is documented.

### 6.4 Cache isolation

If caching is implemented, tenant identity must be part of the cache key, and authorization must be checked before serving private data.

Never cache a customer balance, dashboard summary, or transaction response under a key shared by every shop.

---

## 7. Voice and AI Security

Voice input must not weaken financial authorization.

### Requirements

- Treat transcripts as untrusted user input.
- Validate interpreted commands against a strict schema.
- Resolve products and customers within the authorized shop database only.
- Do not allow the model to choose a database or change the tenant context.
- Never execute arbitrary SQL or code generated from speech.
- Ask for clarification when an item, quantity, unit, customer, or price is ambiguous.
- Require explicit confirmation before committing financial mutations.
- Revalidate permissions and transaction details on the server at confirmation time.
- Never treat a model's claim of success as proof that a transaction was saved.

### Wispr Flow and external providers

Use Wispr Flow only through a verified, supported input workflow.

Before enabling any third-party speech or AI provider, document:

- What data is sent to the provider.
- Whether audio, transcripts, or both are transmitted.
- Whether processing is local or remote.
- Applicable retention and training settings, where documented.
- Costs, limits, availability, and fallback behaviour.
- How the user is informed about external processing.

Do not send customer ledgers, database credentials, or unrelated shop records to a speech provider just to transcribe a command.

If a provider is unavailable, preserve the draft when possible and show an honest fallback.

---

## 8. API Security

Every protected endpoint must enforce authentication, shop authorization, schema validation, and appropriate error handling.

### Required protections

- Strict request-body validation using the selected schema library.
- Parameterized database queries.
- Rate limiting for sensitive or expensive operations.
- Request size limits.
- CSRF protection where applicable to cookie-based authentication.
- Secure session cookie configuration.
- Safe CORS configuration where cross-origin access is necessary.
- Appropriate security headers.
- Safe error responses that do not expose secrets or SQL details.
- Server-side authorization on all data access and mutations.
- Duplicate-request protection for financial operations.

Never accept client-provided `shop_id`, `owner_id`, `database_url`, or `role` as authoritative. Such fields may identify a requested resource, but the server must verify them against trusted membership and configuration records.

---

## 9. Audit Logging and Privacy

Maintain an audit trail for security-sensitive events, including:

- Authentication and authorization failures.
- Shop creation and provisioning.
- Membership and role changes.
- Database assignment or credential rotation.
- Confirmed financial transactions.
- Failed transaction attempts where useful for investigation.
- Sensitive administrative actions.

Logs should contain the minimum necessary information, such as a request ID, shop reference, actor reference, action, timestamp, and outcome.

Do not log:

- Passwords.
- Session tokens.
- Database URLs containing credentials.
- Secret values.
- Full payment credentials.
- Full voice recordings by default.
- Entire transcripts when a smaller event record is sufficient.

Restrict audit-log access and retention. A platform operator should not gain unrestricted access to shop financial records merely because they can view operational logs.

---

## 10. Backups, Recovery, and Shop Lifecycle

### Backups

- Back up each shop database independently.
- Restrict backup access to authorized operational roles.
- Encrypt backups where supported.
- Document retention periods.
- Test restoration, not just backup creation.
- Ensure restoring one shop does not overwrite another shop's data.

### Database provisioning

When a shop is created:

1. Create a unique shop identity.
2. Create its database and least-privilege database credentials.
3. Apply the approved schema migrations.
4. Verify database connectivity and isolation.
5. Store the database assignment and secret reference securely.
6. Activate the shop only after provisioning succeeds.

If provisioning fails, do not leave a partially active shop with an ambiguous database assignment.

### Database migrations

- Version schema migrations.
- Run migrations using a separate privileged identity.
- Track migration status for each shop.
- Prevent incompatible application/database versions from being used silently.
- Report partial migration failures.
- Never run an unreviewed destructive migration across every shop database.

### Deletion and retention

Document how a shop is deactivated, exported, retained, and deleted. Deletion must include applicable backups and external storage according to the documented retention policy and legal obligations.

---

## 11. Security Testing Requirements

Security tests must use at least two independent shops, Shop A and Shop B, with distinct users and deliberately overlapping record IDs where practical.

### Mandatory test scenarios

**Tenant isolation**
- Shop A cannot list Shop B's customers.
- Shop A cannot read Shop B's bills by changing an ID.
- Shop A cannot retrieve Shop B's inventory.
- Shop A cannot inspect Shop B's customer balances.
- Shop A cannot mutate Shop B's records.
- An unauthenticated request cannot access either shop.

**Membership and roles**
- A user without membership cannot access a shop.
- A staff user cannot perform an owner-only operation.
- Revoked membership stops granting access.
- A forged role or shop ID does not bypass authorization.

**Database routing**
- Shop A requests use Shop A's assigned database.
- Shop B requests use Shop B's assigned database.
- Missing or invalid configuration fails closed.
- Shop A credentials cannot connect to Shop B's database.
- A routing failure never falls back to another shop's database.

**Financial integrity**
- A failed transaction leaves no partial sale, payment, ledger, or stock records.
- Repeating a confirmed request does not create duplicate financial records.
- Server-side recalculation prevents tampered client totals.
- A repayment does not create a sale or alter stock.
- A failed database write never produces a success screen.

**Secret management**
- Real secrets are absent from Git history and client bundles.
- `.env.example` contains placeholders only.
- API responses and logs do not expose connection strings.
- Shop-specific secrets are accessible only to authorized server-side components.

**Voice security**
- Malformed or adversarial transcripts cannot trigger arbitrary database operations.
- Ambiguous financial commands require clarification.
- The model cannot override the authorized shop context.
- A voice command cannot bypass explicit confirmation.

Automate these tests where practical and include the actual verification commands and results in `docs/TESTING.md`.

---

## 12. Required Security Documentation

Create and maintain these files in the repository:

### `docs/SECURITY.md`

This specification, updated to match the implementation. Include the threat model, tenant isolation design, authorization rules, voice/AI boundaries, audit logging, and security acceptance criteria.

### `docs/DATA_ISOLATION.md`

Document:

- Database-per-shop architecture.
- Control-plane responsibilities.
- Database assignment and secret lookup.
- Provisioning and migrations.
- Connection pooling rules.
- Backup and restoration isolation.
- Cross-shop isolation tests.
- Any local-development differences from production.

### `docs/ENVIRONMENT_AND_SECRETS.md`

Document:

- Environment variable inventory.
- `.env.example` usage.
- Secret storage and access.
- Local versus production configuration.
- Per-shop database configuration.
- Secret rotation and incident response.
- Which settings require a restart or redeployment.

Never include real secret values.

### `docs/THREAT_MODEL.md`

Document assets, trust boundaries, threats, mitigations, and residual risks. At minimum, assess:

- Broken object-level authorization.
- Cross-tenant data leakage.
- Credential theft.
- SQL injection.
- Session theft.
- Duplicate financial submissions.
- Malicious or ambiguous voice commands.
- Third-party provider exposure.
- Backup leakage.
- Privileged operator access.

### `docs/TESTING.md`

Include executable security and isolation tests, commands, expected results, and known gaps.

### `README.md`

Include a concise security overview, safe local setup, required configuration, and the distinction between the local development configuration and the production database-per-shop model.

---

## 13. Implementation Acceptance Criteria

The implementation is not complete merely because these documents exist.

- [ ] Every shop has its own assigned database in the target architecture.
- [ ] Shop database credentials are separately managed.
- [ ] The control plane stores only the metadata needed to route and authorize access.
- [ ] No client can choose an arbitrary database connection.
- [ ] Every protected request is authenticated and authorized.
- [ ] Cross-shop reads and writes are denied.
- [ ] Runtime credentials follow least privilege.
- [ ] Financial operations are atomic and idempotent.
- [ ] Secrets are absent from the repository and client bundles.
- [ ] Security-relevant events are logged safely.
- [ ] Automated tests verify isolation across at least two shops.
- [ ] The application starts locally using documented safe configuration.
- [ ] Production deployment instructions explain secure secret provisioning.
- [ ] Documentation accurately describes implemented protections and any remaining limitations.

Any unchecked item must be documented as incomplete rather than claimed as secure.

---

## 14. Required Instruction for the Build Agent

Before implementing the application, inspect the existing repository, authentication implementation, database schema, deployment files, and any existing security controls.

Then:

1. Create or update `docs/SECURITY.md`, `docs/DATA_ISOLATION.md`, `docs/ENVIRONMENT_AND_SECRETS.md`, `docs/THREAT_MODEL.md`, and `docs/TESTING.md`.
2. Implement the database-per-shop routing and authorization boundaries required by this specification.
3. Keep database credentials and secret resolution server-side.
4. Add two-shop isolation tests before considering the security task complete.
5. Update `TASKS.md` with unique task IDs, dependencies, acceptance criteria, verification commands, results, and blockers.
6. Run the tests and report actual results.
7. Do not claim a security control is implemented merely because a document describes it.
8. Do not expose secrets, introduce fake authentication, silently downgrade to shared-database tenancy, or leave protected endpoints without authorization.

If the existing framework or hosting platform cannot support a requirement as written, explain the limitation and propose a safe alternative before weakening the isolation boundary.

**Final rule: A shop's data must remain inaccessible to every other shop, even if a user manipulates URLs, request bodies, record IDs, or client-side state.**
