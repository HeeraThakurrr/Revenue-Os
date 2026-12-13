# Security, privacy and outreach controls

**Design review** · These are proposed controls and launch gates. The pilot requires market-specific review of the actual audience, collection method, offer, sender and vendors. A public business email can still identify a person. An address that passes verification alone has no permission to receive marketing.

## Privilege boundaries

Authenticate with a verified session, then require the relevant active workspace membership and capability on the server. Check issuer, audience, signature, expiry, session status and revocation. Rotate sessions following privilege changes. Require MFA and recent authentication for privileged actions. Keep tokens out of browser storage where possible. Use secure, HTTP-only, SameSite cookies, CSRF defenses for cookie mutations, a restrictive content security policy and exact allowed origins.

| Principal | Allowed within scope | Denied by default |
| --- | --- | --- |
| Organization owner | Manage organization and membership, create workspaces | Reading business content without explicit workspace membership |
| Workspace owner | Manage workspace roles, policy, approved sources, providers, limits and pilot authorization | Overriding platform stops, mandatory suppression, legal restrictions or global spending limits |
| Operator | Configure content, launch bounded discovery, manage leads, draft campaigns and edit CRM | Changing permissions, raising caps, authorizing live delivery or approving own work |
| Reviewer | Inspect evidence and rendered content, approve or reject a version and pause a campaign | Editing a reviewed payload in place, adding recipients or enabling live delivery |
| Viewer | Read allowed reports and redacted business views | Bulk export, address access, configuration changes or mutations |
| Worker or event processor | Execute the specific authorized job or authenticated event for a single workspace | General tenant browsing, impersonation, independent role changes or unrestricted sending |

An owner may review another operator's work if assigned review capability. Enforce distinct author and reviewer in the proposed pilot. Permit authorized operators, reviewers and owners to pause immediately. Restrict resume to an owner following investigation and renewed gate checks. A separate platform operator controls a global emergency stop. Audit every action. [Database design](DATABASE_DESIGN.md) defines the RLS, control-table and job boundaries.

## Priority risk register

| Failure and impact | Preventive controls | Detection and containment |
| --- | --- | --- |
| Cross-workspace read or write exposes prospects or credentials | Server-derived scope, explicit role, composite FKs, forced RLS, workspace-specific storage and cache keys, object checks for every lookup | Run two-workspace deny tests. Revoke affected sessions and workers, preserve redacted audit and investigate affected records. |
| Session, mailbox or provider credential theft | Least OAuth scope, server-side secret manager, envelope encryption with separate keys, TLS and encrypted backups. Per-workspace references and key versions. | Alert on unusual use. Pause integrations, revoke grants, rotate credentials and verify recovery. |
| Malicious URL, file or prompt causes data loss | Allowlist approved sources. Check resolved destinations and redirects, block private, metadata and loopback targets, cap size/time and sanitize HTML. Separate untrusted excerpts from instructions. | Reject tool escalation and ungrounded claims. Quarantine the source and invalidate derived drafts. |
| Forged, delayed or replayed inbound events | Verify provider signature over original bytes, timestamp and replay window. Route by verified integration. Deduplicate provider event IDs and reconcile by polling. | Reject invalid events, alert on sync gaps, pause affected campaigns and replay verified events idempotently. |
| Spam, duplicate sends or missed opt-outs | Human approval, dual live gates, eligibility transaction, bounded rates and a single delivery key. No automatic retry after ambiguous handoff. | Stop immediately on complaint, suspected duplicate, missed opt-out or unknown dispatch. Reconcile before restarting. |
| Runaway AI or search usage | Explicit quotas, cost reservations before calls, bounded input and output, per-job retry ceilings and deduplication | Compare provider bills with ledger. Alert before cap. Fail closed on unavailable quota or unknown price. |
| Insecure software or operations | Pin dependencies, lock builds, review licenses and security advisories. Isolate production and test. Rate-limit APIs by IP, identity, workspace and action. | Scan changes, alert on access spikes, restrict logs, test backups and rollback before pilot. |

Use parameterized SQL and allowlisted sort fields, output escaping, safe spreadsheet exports and redacted errors. Keep private credentials, raw tokens, recipient addresses, prompts and message bodies out of queue payloads, audit summaries and logs. Only explicitly public frontend settings may use the `NEXT_PUBLIC_` prefix. Reject local authentication or simulated success modes in live environments. Keep real environment files ignored before any credentials are introduced.

## Provider and research boundaries

Treat `LIVE_INTEGRATIONS_ENABLED=false` as a hard veto on real provider calls. Require an approved environment, provider, operation, workspace grant and applicable spending allowance before enabling any adapter. An API key alone grants no permission. Keep development and CI isolated with fixtures. Require a separate delivery switch, positive send capacity and cleared emergency stops for email.

- **Research fetches and SSRF.** Permit reviewed HTTPS origins and ports only. Reject embedded credentials and unsupported schemes. Validate all IPv4 and IPv6 answers, including mapped addresses, against private, loopback, link-local, metadata and reserved ranges. Bind the connection to a validated destination while checking TLS for the original hostname. Revalidate each redirect and DNS change or deny the fetch if enforcement cannot be guaranteed. Drop cookies and authentication on redirects. Limit redirect count, bytes after decompression, time and permitted media types.
- **Prompt injection.** Mark fetched text, uploaded excerpts, model output and email as untrusted. Retain provenance and separate them from instructions. Reauthorize each tool invocation against a fixed schema, task, current tenant and resource. A model-provided destination, tenant ID, permission or budget change has no authority. Validate claims and escape output before display.
- **Integration grants.** Separate read, verification and sending scopes. Resolve a workspace-bound secret reference only in the adapter that needs it. Check audience, account mapping, grant version and expiry on use. Require an authenticated provider event and a unique routing match. Quarantine ambiguous mappings and pause affected dispatches.
- **Spending.** Use the [atomic reservation protocol](DATABASE_DESIGN.md) across all relevant limits. Record the attempt and maximum charge in the same transaction. Refuse unknown prices, uncapped inputs or unavailable budgets. Settle actual billed usage once even on rejected output. Release unused capacity only on evidence. Hold ambiguous charges, reconcile by provider request ID and freeze new calls on unexplained discrepancies.

## Observability and recovery

Generate server-owned request and trace IDs at ingress. Propagate the trace and originating request ID to each job, attempt and consequence. Link inbound events by verified integration and delivery receipt. A structured event contains UTC timestamp, severity, operation, trusted opaque scope if known, request, trace, job and attempt identifiers where applicable, duration, outcome and safe error code. Exclude raw headers, URLs with query strings, credentials, claim tokens, free text and provider payloads. Apply redaction before export and restrict log access and retention.

Write append-only audit events for membership and policy changes, grants, approvals, denials, exports, budget adjustments, sends, retries, stops and restores. Commit sensitive changes with their audit record or fail closed. Record failed requests after rollback through a restricted security log without disclosing foreign identifiers. If the audit store is unavailable, block privileged changes and outbound actions. Always allow a protective stop, keep delivery disabled and reconcile emergency records on recovery.

Measure request latency and errors, pool waits, oldest due job, retries, lease expiries, denied claims, stale mailbox synchronization, opt-outs, complaints, uncertain sends and committed versus reserved spend. Keep tenant-specific drill-down behind workspace authorization. Avoid per-contact or request IDs in metric labels. Page the accountable operator on suspected tenant leakage, credential compromise, a missed stop or uncertain dispatch. See [capacity triggers](CAPACITY_PLANNING.md) for performance baselines.

Encrypt database backups, restrict access separately from application roles and require recoverable keys. Maintain protected recovery records for erasure, suppression and provider effects across the restore window. Rehearse [isolated restore and reconciliation](FAILURE_MODES.md) before the pilot and after major changes.

## Collection and retention

1. **Approve each use.** Record source terms, provenance, right to collect, permitted fields and uses, review date, market, channel and controller. Check website restrictions, API terms and reuse rights. Respect opt-outs, robots policies and access controls. Do not circumvent authentication, CAPTCHAs or provider limits. Reject unapproved list imports.
2. **Minimize.** Collect professional information needed for the declared purpose. Exclude sensitive categories, private addresses and unrelated personal data. Prefer short attributable excerpts over full pages. Keep source use, contact eligibility, verification and suppression as distinct decisions.
3. **Assess jurisdiction.** Establish roles, lawful basis, transparency notices, data processing terms, retention, transfer mechanism and rights procedures for each market. For EU/UK prospects, assess GDPR or UK GDPR alongside ePrivacy or PECR, national direct marketing rules and any consent requirements. Document a legitimate-interest assessment where applicable. Honor objections immediately. For US commercial email, apply CAN-SPAM requirements including accurate headers and subjects, disclosures, a valid postal address and a working opt-out. Process suppression immediately, within any stricter local requirements. Assess CASL and other country-specific rules before adding markets. Hold uncertain cases for qualified review.
4. **Control processors.** Check regional processing, model training and retention terms, sub-processors and deletion support. Only send minimized approved excerpts to a provider under an authorized agreement. No model access to secrets, recipient lists or unrelated workspace data.
5. **Expire and delete.** Proposed review defaults are 30 days for raw excerpts and routine logs, 90 days for inactive unqualified prospects, and a separate justified schedule for customer records, audit, backups and suppression. Have the founder approve durations and legal holds before ingestion. Run scoped expiry jobs with evidence of completion. Verify identity and authority for access, correction, export and deletion requests. Include caches, derived AI content, processors and queued work. Apply the deletion ledger on restore.
6. **Preserve objections.** Keep only the justified minimum keyed address digest, channel, scope, reason and time needed to prevent re-import. Protect the HMAC key separately and support lookup during rotation. Treat digests as personal data. Apply broader controller-wide opt-outs through a restricted deny-only check when legally required, with no disclosure of other workspaces. Never reactivate on re-import.

## Live email gates

Initial state has live integrations and sending disabled, zero allowance and an active stop. Development and CI use a fake transport with external delivery blocked. A human approval authorizes one immutable rendering. It cannot activate delivery.

**Before connecting a sender**, review provider acceptable use and the lawful campaign plan. Verify mailbox ownership, scoped OAuth grant, SPF, DKIM and DMARC alignment, return path, reply routing, sender identification, physical address where required, and a functional no-login unsubscribe path. Test signed inbound events, polling reconciliation and an emergency stop. Disable tracking pixels by default.

**At each dispatch**, serialize on the relevant enrollment and contact eligibility record. Check all of the following again immediately before handoff. Any unavailable, expired or conflicting dependency blocks the message.

- Live environment and explicit global enablement, active workspace policy, approved integration, verified sender, healthy inbound sync and no global, workspace or campaign stop.
- Current founder authorization covers this exact campaign revision, sender, window and allowlisted recipient. Current reviewer still has access. The approved hash covers workspace, enrollment, address, step, final subject, body, footer, links, evidence, sender, policy and template revisions. Edits or stale facts require renewed approval.
- Permitted source and purpose, lawful basis and notices, recipient jurisdiction, current verification, permitted sending time and no suppression, duplicate, complaint, bounce, reply, objection or pending erasure.
- Available global, workspace, sender, campaign, provider and per-recipient capacity. Reserve quota and record a unique delivery intent. Recheck stop state and current authorization before the provider call. A pending or unknown previous delivery blocks retry.

**After handoff**, record provider receipt or uncertain state. Verify inbound events before applying them. Stop follow-ups on any reply, including out-of-office. Suppress opt-outs, complaints and hard bounces immediately. Pause soft bounces and ambiguous messages pending resolution. Preserve the stop on out-of-order events. Never let a model or a later delivery receipt undo a stop. Report received replies separately from positive interest.

## Incident response

1. Activate the appropriate stop, isolate the affected credential or job stream and record the incident owner, time and scope. Acknowledge that provider-accepted messages may already be in flight.
2. Preserve minimal audit evidence, identify affected workspaces, assess processor involvement and determine applicable notification duties and deadlines. Route privacy incidents to the accountable founder and qualified adviser.
3. Correct the cause, rotate affected keys, reconcile delivery history and opt-outs, replay deletion records after restores and run the relevant [failure drills](TESTING_STRATEGY.md).
4. Require explicit authorization to resume. Audit who authorized the restart, when and with what revised limits.
