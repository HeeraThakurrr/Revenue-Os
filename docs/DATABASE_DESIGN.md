# PostgreSQL design

**Proposed logical schema** · Introduce tables in the phase that first uses them. This document specifies constraints and behavior for later Alembic migrations. The central invariant is that a row for one business can never point to another business's data, even when both belong to the same founder.

## Identity and tenant boundary

An **organization** owns workspaces and is the eventual commercial account. A **workspace** represents one business. A user may belong to several organizations and workspaces. Organization administration alone grants no prospect access. Require active organization and workspace membership on every business request. Keep roles and capabilities local to RevenueOS.

```mermaid
erDiagram
    USERS ||--o{ ORGANIZATION_MEMBERS : joins
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : admits
    ORGANIZATIONS ||--o{ WORKSPACES : owns
    ORGANIZATION_MEMBERS ||--o{ WORKSPACE_MEMBERS : qualifies
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : grants
    WORKSPACES ||--o{ COMPANIES : contains
    COMPANIES ||--o{ CONTACTS : employs
    WORKSPACES ||--o{ CAMPAIGNS : configures
    CONTACTS ||--o{ ENROLLMENTS : joins
    CAMPAIGNS ||--o{ ENROLLMENTS : targets
```

| Control table | Keys and principal columns |
| --- | --- |
| `users` | `id uuid PK`, `issuer text`, `subject text`, `status`, unique `(issuer, subject)`. Opaque external identity, minimal profile. |
| `organizations` | `id uuid PK`, `name`, `status`, `created_at`. |
| `organization_members` | PK `(organization_id, user_id)`, FKs to both parents, `role`, `status`. |
| `workspaces` | `id uuid PK`, `organization_id FK`, `name`, `slug`, `status`, `timezone`, `currency`, `stop_active`, `policy_version`. Unique `(organization_id, slug)` and `(organization_id, id)`. |
| `workspace_members` | `organization_id`, `workspace_id`, `user_id`, `role`, `status`, `revoked_at`. PK `(workspace_id, user_id)`. Composite FKs to `workspaces(organization_id, id)` and `organization_members(organization_id, user_id)`. |
| `platform_controls` | Singleton emergency stop, change version, actor and timestamp. Privileged updates only. No business content. |

Only narrowly scoped identity queries or audited operations may read or change these control tables. To create a workspace, verify organization authority, create the workspace and assign its initial owner in one transaction. Default to stopped delivery, no integrations and zero spend. Revoking an organization membership immediately blocks all its workspace actions. Preserve the historical actor IDs.

### Roles and trust boundaries

| Database principal | Allowed access | Excluded access |
| --- | --- | --- |
| Migration login and non-login schema owner | Controlled DDL, grants, reviewed backfills and policies during releases | Runtime pools and provider handlers |
| `revenue_api` | Verified subject lookup, approved user operations under workspace RLS | Ownership, direct unrestricted control-table access and worker claims |
| `revenue_dispatch` | Execute narrowly defined due-work and expired-lease functions | Company, contact, message and credential data |
| `revenue_worker` | Redeem a current dispatch, execute scoped job operations and settle its own attempt | Unscoped browsing, user session grants, issuing its own claims or changing policy |
| Restricted function owners | Non-login principals with only the specific grants and policies needed for lookup, claim, routing or settlement | General schema ownership or unrestricted tenant reads |

Runtime logins cannot inherit or assume each other's roles or the migration role. Revoke implicit public privileges and test effective grants including new tables, functions and views. Use invoker-security views under RLS. Restrict any security-definer function to a fixed trusted search path, qualified objects, typed inputs and explicit execution grants.

### Enforcement in depth

1. Validate the session. Resolve the subject to an active local user. Use a restricted lookup for that user's active memberships. A selector or ID from the client is a request for scope, never evidence of access.
2. In a fresh transaction, check capability, bind actor and workspace using parameterized transaction-local `set_config(..., true)` and issue workspace-filtered SQL. Require a new session per transaction. Roll back on exceptions and reset pool state on return. Do not use session-level tenant settings. Explicitly rebind on retries.
3. Enable and **force** RLS on every business table with matching `USING` and `WITH CHECK` policies. An absent or empty setting yields no visibility. Normal API and worker roles are non-owners without superuser, schema creation, `TRUNCATE` or `BYPASSRLS` rights. Use a separate migration role. Restrict membership lookups to prevent recursive RLS and arbitrary enumeration.
4. Use a narrow execution role for dispatcher, worker claim and webhook routing functions. Fix the search path, revoke public execution and grant only the required operation. Where cross-scope access is necessary, grant a specific table policy to the function's dedicated owner. Return opaque references and short-lived claims. A worker rebinds scope using a validated claim, checks service capability and actor authorization, then runs under normal scoped policies. Never trust queue or webhook tenant fields.
5. Use workspace prefixes for object paths, cache keys, model context, exports, metrics and idempotency. Include subject or permission version where output depends on the viewer. Enforce authorization on download. Invalidate on revocation. Aggregate the founder dashboard over the verified workspace list only.

**Pool contract.** Check out a clean connection, begin, resolve the verified subject and active organization, workspace, membership and capability, then bind both IDs locally. Reject missing, malformed, conflicting or revoked identity. An empty setting denies visibility and an invalid cast aborts the transaction. Neither case permits a fallback scope. Use a separate SQLAlchemy session for each unit of work, including each dashboard workspace and worker heartbeat. Close it on success, exceptions, timeouts and cancellation. Roll back before reuse. Discard connections with failed cleanup or unexpected session settings. Never reuse ORM identities across tenants or share live connections across worker forks.

**Worker contract.** Use a unique opaque dispatch token mapped to a single job by a restricted lookup. Verify its digest, expiry and status atomically. Bind the resulting workspace, job, lease generation and service identity in every transaction. Worker policies check the active claim against the authoritative job, permitted operation and resource. User-initiated work also rechecks the original user's capability. Inbound stop processing uses a dedicated verified integration grant. A missing mapping, scope mismatch or stale generation denies all work. Write safety receipts for already initiated actions through a narrowly authorized reconciliation operation.

Illustrative policy for a user-facing table. The database helper reads the transaction-local actor and checks active organization and workspace membership. Use a separate narrowly scoped worker policy for validated job claims.

```sql
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies FORCE ROW LEVEL SECURITY;

CREATE POLICY companies_api ON companies FOR ALL TO revenue_api
USING (
  workspace_id = NULLIF(current_setting('app.workspace_id', true), '')::uuid
  AND authz.active_member(workspace_id)
)
WITH CHECK (
  workspace_id = NULLIF(current_setting('app.workspace_id', true), '')::uuid
  AND authz.active_member(workspace_id)
);
```

RLS handles row scope. Use capability checks and restricted inserts or functions for sensitive mutations such as review, membership, budget and delivery. Application-set context assumes a trusted backend. Arbitrary SQL execution under that backend could change its settings. Limit privileges, parameterize every query and deny direct client access to PostgreSQL.

## Business data conventions

Every business table below includes `workspace_id uuid NOT NULL REFERENCES workspaces(id)`, `id uuid`, PK `(workspace_id, id)` and `created_at timestamptz` unless a replacement key is stated. All unique keys below implicitly start with `workspace_id`. All references to business rows include it on both sides. For example, `contacts` has `FOREIGN KEY (workspace_id, company_id) REFERENCES companies(workspace_id, id)`. References to a person acting in a workspace use `workspace_members(workspace_id, user_id)`. Preserve inactive membership rows for history.

Use server-generated UUIDs, UTC instants, explicit checked status values, nonnegative integers for quantities, integer micro-USD for provider costs and fixed-precision decimals with ISO currency for deals. Mutable records carry `updated_at` and `version bigint` for compare-and-swap. Required relations are non-null unless optional or lifecycle-dependent. Validate bounded JSONB with a versioned schema. Use columns for query keys, permissions, money and state. Reject conflicting denormalized references using composite FKs or a checked write function. Restrict parent deletion by default.

For example, expose a unique parent tuple `source_records(workspace_id, company_id, id)` and require the non-null child tuple `evidence(workspace_id, company_id, source_record_id)` to reference it. This prevents assigning a valid source to the wrong company within one workspace. Carry `campaign_id` on the draft and reference both enrollment and step using the same three-column pattern. Bind pilot recipients to that same campaign. Make workspace ownership immutable. Protect partial unique keys against concurrent inserts. Use controlled mutation functions for transitions that compare several records.

### Phases 1–2 · Business configuration

| Table | Columns and rules beyond common fields |
| --- | --- |
| `business_profiles` | `revision int`, `state`, `description`, `website`, `catalog jsonb`, `positioning jsonb`, `brand_voice`, `strategy`, `published_by`. Unique revision and a partial unique workspace index for one active profile. Catalog contains products, prices, currencies and offers. Positioning includes pains, value propositions and competitors. |
| `knowledge_items` | `profile_id`, `title`, `origin`, `excerpt`, `content_hash`, `review_state`, `reviewed_by`, `expires_at`. Unique profile and hash. Only reviewed, current claims may be cited. |
| `icps` | `profile_id`, `name`, `revision`, `criteria jsonb`, `weights jsonb`, `threshold`, `state`. Unique name and revision. Validate industries, geography, sizes, roles, exclusions and weights before publication. |
| `workspace_policies` | `revision`, `allowed_regions`, `automation_level`, `ai_settings jsonb`, `retention_rules jsonb`, `send_enabled boolean DEFAULT false`, `daily_send_limit int DEFAULT 0`, `review_rules`, `approved_by`. Unique revision. Bind active policy via scoped workspace and revision. |

Published content is immutable. Supersede a revision and record the reason instead of rewriting earlier inputs. An updated profile, ICP or policy requires fresh review of affected work. New industries and products are data.

### Phases 2–3 · Discovery and evidence

| Table | Columns and rules |
| --- | --- |
| `source_policies` | `adapter`, `source_key`, `permitted_uses`, `regions`, `terms_version`, `reviewed_by`, `expires_at`, `state`. Unique source key and terms version. |
| `discovery_runs` | `icp_id`, `source_policy_id`, `query_hash`, `max_results`, `requested_by`, `status`, `cursor`. |
| `companies` | `name`, optional `canonical_domain`, `country`, `industry`, `owner_id`, `stage`, `merged_into_id`. Partial unique active, verified canonical domain when present. Ambiguous shared domains require manual review. Each active company is a lead. |
| `source_records` | `discovery_run_id`, `source_policy_id`, optional `company_id`, `external_key`, `locator`, `captured_at`, `content_hash`, `retain_until`. Unique policy, external key and hash. Keep attribution across repeated imports. |
| `evidence` | `company_id`, `source_record_id`, `claim`, `excerpt`, `verification_state`, `checked_at`, `expires_at`. Require the source to belong to the same company. |
| `research_reports` | `company_id`, `agent_run_id`, `revision`, `summary`, `gaps jsonb`, `review_state`. Unique company and revision. |
| `qualifications` | `report_id`, `icp_id`, `agent_run_id`, `rubric_version`, `factors jsonb`, nullable `score smallint` checked 0–100, `coverage`, `decision`, `explanation`. Store abstentions explicitly. |
| `report_evidence`, `qualification_evidence` | Parent ID, `evidence_id`, claim or factor key. Unique parent, evidence and key. Enforce same company as parent. |

Normalize website hosts using a versioned rule. Keep the original locator. Prefer stable source IDs, treat unverified name or domain similarities as candidates, and never merge on a guessed identity. Merge with an audited transaction that retains provenance and applies the most restrictive contact state.

### Phases 4–5 · Contacts, CRM and outreach

| Table | Columns and rules |
| --- | --- |
| `contacts` | `company_id`, `name_ciphertext`, `role_title`, `address_ciphertext`, `address_hmac`, `key_version`, `source_record_id`, `verification_state`, `verified_at`, `expires_at`. Unique keyed digest for a normalized email in one workspace. |
| `contact_permissions` | `contact_id`, `channel`, `jurisdiction`, `purpose`, `lawful_basis`, `proof_ref`, `notice_at`, `status`, `valid_until`. Version decisions. Missing, conflicting or expired permission blocks sending. |
| `suppressions` | `channel`, `address_hmac`, `key_version`, `reason`, `effective_at`, `source_event_id` if available. Unique channel, digest and key version. Keep minimal authorized suppression independent of the contact's lifetime. |
| `integrations`, `senders` | Integration holds `kind`, `provider`, `account_ref`, `secret_ref`, `scopes`, `state`, `last_sync_at`. Sender holds `integration_id`, `identity`, `verified_at`, `daily_limit`, `state`. One verified mailbox maps to one workspace via a restricted routing registry. |
| `campaigns`, `campaign_steps` | Campaign stores `icp_id`, `sender_id`, `name`, `status`, `window`, `timezone`, `daily_limit`, `revision`. Steps have `campaign_id`, `position`, `delay`, `channel`, `template_revision`. Unique campaign and position. |
| `enrollments` | `campaign_id`, `contact_id`, `status`, `next_due_at`, `stop_reason`. Unique campaign and contact. Block parallel active outreach to the same contact and enforce a workspace cooldown. |
| `drafts`, `draft_evidence` | Draft has `enrollment_id`, `step_id`, `revision`, `sender_id`, `agent_run_id` if generated, `subject`, `body`, `content_hash`, `policy_revision`. Unique enrollment, step and revision. Link claims to evidence or knowledge rows using exactly one scoped FK per citation. |
| `approvals` | `draft_id`, `reviewer_id`, `decision`, `snapshot_hash`, `decided_at`, `expires_at`, optional `revoked_at`. One valid approval per version. Validate reviewer status at execution. |
| `pilot_authorizations` | `campaign_id`, `campaign_revision`, `audience_hash`, `sender_id`, `authorized_by`, `starts_at`, `ends_at`, `recipient_cap`, `status`. Freeze eligible enrollment IDs in scoped `pilot_recipients` keyed by authorization and enrollment. |
| `deliveries` | `enrollment_id`, `step_id`, `approval_id`, `authorization_id`, `sender_id`, `idempotency_key`, `state`, `provider_message_id`, `reserved_at`, `accepted_at`. Unique enrollment and step, unique idempotency key, unique sender and provider ID when known. |
| `mail_events`, `conversations`, `messages` | Deduplicate events by integration and provider event ID. Record type, occurrence, receipt, delivery reference and processing result. Thread by integration and provider thread ID. Store scoped contact, direction, encrypted content, provider ID and retention deadline for messages. |
| `deals`, `activities`, `tasks` | Scope each to company and owner. Deals hold stage, amount, currency, close time and optional campaign attribution. Activities hold actor, kind, old/new stage, timestamp and protected note or event reference. Tasks hold due date, assignee and status. |

### Guarded state transitions

Use a checked set of states and an expected version on every change. Validate prerequisites and update the current row, timeline, audit and derived jobs atomically. Reject an illegal edge or stale version with a conflict. Treat repeated event IDs as idempotent. Delayed evidence can add history without moving the pipeline backward.

| Entity | Permitted path | Guard or exception |
| --- | --- | --- |
| Lead assessment | discovered → researched → qualified → contact verified | Current cited report, passing rubric and a verified contact respectively. Incomplete evidence holds for review. An exclusion records disqualification. Return to research only on a recorded reassessment. |
| Lead outreach | contact verified → outreach approved → contacted → replied | Exact human approval, confirmed provider acceptance, then authenticated reply. Approval expiry invalidates pending outreach. An unknown delivery leaves the contacted transition pending reconciliation. |
| Lead outcome | replied → interested → demo booked → negotiation → won or lost | Operator records interest, appointment and deal evidence. Allow an earlier loss with reason. Require amount, currency and attribution for a win. Closed outcomes retain history. |
| Campaign | draft → in review → approved → active → completed | Freeze the revision and audience at review. Rejection or edits return it to draft. Activation requires current pilot authorization. Each recipient and step still needs reviewed content and eligibility. Complete after pending effects are resolved. |
| Interruptions | active → paused → active or cancelled | Pause blocks claims and invalidates pending work. Only the owner may resume after renewed checks. A campaign may be cancelled from any nonterminal state. Completed and cancelled campaigns are terminal. |
| Enrollment | pending → eligible → in progress → completed or stopped | Reply, opt-out or hard bounce stops further steps from any open state. Soft bounce or uncertainty holds for review. Replaying events or resuming a campaign cannot clear suppression. |

Keep pause and suppression independent of the recorded lead milestone. A company may have several contacts. A milestone from one contact can never authorize outreach to another. The [job lifecycle](ARCHITECTURE.md) governs deferred work.

### Shared operational tables introduced as needed

| Table | Columns and constraints |
| --- | --- |
| `request_keys` | Actor, operation, key, request hash, response reference and expiry. Unique actor, operation and key. |
| `jobs` | Kind, scoped input reference, hash and version, actor or service grant, dedupe key, status, due time, attempts, dispatch digest and expiry, lease generation and expiry, hard deadline, cancellation time, safe error, request and trace IDs. Unique kind and dedupe key. Index due and expired rows by status/time. |
| `job_attempts` | Job, attempt number, lease generation, operation reference, provider request ID if known, started and finished times, outcome and safe error. Unique job and attempt. Keep durable intent before I/O and preserve uncertain outcomes for investigation. |
| `agent_runs` | Job, task, provider/model, input hash, profile/ICP revisions, prompt/schema versions, status, token counts, cost, output reference, validation outcome, timestamps and trace. One row per logical run. Add an optional campaign reference in phase 4 for attribution. |
| `budget_windows`, `usage_entries` | Window by resource, start, end and scope with limit, reserved and settled amounts. Unique resource, scope and start. Ledger stores window, operation key, attempt, pricing snapshot, units, reservation, actual charge and state. Unique window, operation and attempt. |
| `audit_events` | Actor or service, action, target type and ID, reason, result, trace ID, event time and redacted change summary. Runtime append-only. Restrict retention operations to a separate maintenance role. |

Use a platform-wide cost window as a separate control record with no prospect data. Lock shared, workspace, campaign and sender windows in a stable order. Reserve capacity atomically only if each cap can cover settled plus outstanding plus new usage. Settle every known billed attempt once. Keep uncertain charges reserved pending reconciliation. Store physical send counts separately from monetary units.

## Queries, lifecycle and recovery

- Index scoped lookups such as `(workspace_id, stage, updated_at, id)`, `(workspace_id, company_id, created_at)`, `(workspace_id, campaign_id, status)` and `(workspace_id, created_at, id)` for audit and cost histories. Index referencing FK columns. Use keyset pagination and inspect query plans against representative data.
- For metrics, count unique delivery IDs, never webhook attempts. Show provider-accepted, delivered, bounced and unknown separately. Define reply rate as distinct replying recipients divided by distinct delivered recipients in the same campaign cohort and window. Show missing denominators as unavailable. Sum settled costs by provider, business and time with pending reservations visible. Link usage to its originating job and optional campaign. Keep unattributed overhead separate.
- Calculate qualification rate over completed assessments and report abstentions separately. For later analysis, count positive replies, demo bookings and distinct new customers by cohort. Sum closed-won amounts per currency. State the attribution window and cost categories before dividing acquisition costs by new customers. Flag incomplete spending data rather than presenting a partial total as full acquisition cost.
- Apply retention by data class. Purge or anonymize expired evidence, contact content, generated artifacts and derived caches together. Invalidate pending work and remove identifiers from indexes and exports. Retain only justified minimal suppression and audit records. Test re-import prevention and restore-time erasure replay.
- Build from an empty database and upgrade from the previous revision. Install policies and privileges in the same migration as each table. Verify scoped reads, writes and background execution under actual runtime roles. Use reviewed recovery or forward repair for irreversible transformations. Keep synthetic test data out of production migrations.

See the [security policy](SECURITY.md) for privilege boundaries and [testing strategy](TESTING_STRATEGY.md) for isolation and concurrency checks.
