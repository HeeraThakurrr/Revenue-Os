# Testing strategy

**Status** · Phases 0 and 0.1 verify documents, diagrams and configuration examples. The following application tests are planned. They begin with [task 1A](DEVELOPMENT_ROADMAP.md) after approval.

## Acceptance evidence

Each row maps to the same number in section 12 of the [brief](PROJECT_CONTEXT.md). Record revision, environment, fixture or authorized cohort, command, observed result, failures, skips and a redacted evidence reference. A passing fixture test can establish an invariant. Live provider behavior requires its own observation.

| ID | Stage | Test and pass condition | Evidence |
| --- | --- | --- | --- |
| M01 | 1E | A founder creates two independent workspaces and switches between them. Only memberships granted to that user are selectable. | Browser trace and scoped records |
| M02 | 2A | Publish different products, offers, ICPs, regions and voices. Update one. The other retains its revision, criteria and content. | API snapshots and revision history |
| M03 | 2D, 5D | Use an approved source to find at least one relevant company, verify source terms, timestamp, original reference and query scope, then replay without duplicates. | Reviewed real-source sample and import counts |
| M04 | 3D | Research and qualify a real permitted sample. Recompute scores and trace each finding to current evidence. An insufficient fixture abstains. | Reviewed shortlist, citations, versions and factor calculations |
| M05 | 4D | Generate a personalized draft from reviewed facts, then remove the supporting evidence. The unsupported version is blocked. | Redacted draft, cited facts and rejection reason |
| M06 | 4D, 5A | Human reviewer approves one version. Deny unapproved, rejected, edited, expired, self-approved and revoked-reviewer cases. | Decision audit and zero simulated handoffs on denial |
| M07 | 5E | A founder authorizes a small, time-bound live pilot. Every accepted provider message matches one approved recipient and step. Count stays within every cap. | Signed-off authorization and provider receipts reconciled to delivery ledger |
| M08 | 5B, 5D–5E | Detect a reply, bounce and opt-out, stop follow-ups and deduplicate replayed events. Verify each event type using authorized provider test facilities or designated controlled mailboxes. | Authenticated event records, state transitions and proof of blocked follow-ups |
| M09 | 4B, 5E | Walk a lead across the CRM with owner, history and outcome. Confirm real pilot activity appears in the correct business. | Transition history and pilot timeline |
| M10 | 5C, 5E | Compare unique campaign events, reply metrics and AI usage to the source ledger and provider receipts. Unknown states stay visible. | Reconciliation by campaign, currency and reporting window |
| M11 | 1D onward | Cross-workspace reads, references, writes, jobs, caches, provider routing and exports fail under actual runtime roles. | Negative suite for same and different organizations, with pool reuse |
| M12 | 5C | Onboard an unrelated business solely through configuration on the same build, then repeat discovery, scoring and draft review. | Same build identifier, independent settings and a browser journey |

**Release rule** · Every criterion must have an observed passing result. Record pending live checks explicitly. A real prospect need never be used to induce a bounce or opt-out. Provider-supported test events and consenting controlled accounts can cover those paths. Acquiring a paying customer is the business objective. Track conversations, demos, won revenue, time and cost separately.

## Test layers and cadence

- **Per change** · Use locked environments. Run backend formatting, lint, type checks and targeted Pytest tests, web lint, strict TypeScript checks and affected UI tests when their components exist. Review schema changes and generated API client drift. Build the affected application. Use an isolated temporary database or schema per test run.
- **Integration** · Use real PostgreSQL with Alembic, real Redis and a worker against fake transports. Test migrations from empty and previous schemas, role grants, RLS, locks and uniqueness under concurrent requests. Avoid SQLite substitutes for these behaviors. Verify workers use runtime roles.
- **Contracts** · Verify OpenAPI paths and error codes, strict agent schemas, source pagination and limits, identity verification, signed event fixtures, provider refusals and timeout classification. Freeze clocks, fixture hashes, model configuration and recorded costs. Block external network access by default.
- **Browser** · Use Playwright with fresh sessions, desktop and mobile sizes. Cover keyboard navigation, visible focus, form errors, loading, empty and denied states. Verify history navigation, simultaneous tabs, expired sessions and workspace switching never display a previous business's data.
- **Before a release** · Run the full offline suite, inspect secret and dependency scans, test restore and recovery, and exercise the emergency stop. Run separately approved sandbox checks only against designated resources. Live pilot authorization is outside the normal test runner.
- **Reporting** · Require a nonzero expected test count. Distinguish passed, failed, expected failures, skipped and unrun tests. Preserve the runner exit status. Record exact commands in README as each toolchain becomes runnable. Retain only redacted artifacts.

## High-value failure drills

Use the [failure matrix](FAILURE_MODES.md) as the drill checklist. Map F01 and F09 to phases 1C–1D, F02–F03 and F06 to 2B, F04–F05 and F08 to phase 3, F07 to 5A–5B and F10–F11 to the pre-pilot review. Rerun relevant drills after changes to permissions, migrations, provider versions or retry behavior. Record injected fault, initial counts, resulting states, external call count, recovery evidence and measured time.

Use the [capacity plan](CAPACITY_PLANNING.md) for separate performance experiments. A successful document review or a higher throughput result cannot establish tenant safety.

### Tenant isolation and privacy

Create A and B under one organization and C under another. Use a founder in A and B, a user in A only, a reviewer in B, a revoked user and an unrelated C owner. Seed identical domain and email strings with different content. Alternate their requests on a one-connection pool.

- Substitute workspace, object and nested IDs in routes, search, pagination, updates, joins, batch import, exports, dashboard requests and background payloads. Confirm no foreign data, existence hint or changed rows. Verify an unauthorized mutation cannot affect another workspace through a duplicate key or guessed file URL.
- Run direct SQL using the API role with no tenant, an empty setting and each active binding. Confirm RLS blocks foreign reads, inserts and reparenting. Verify a composite FK rejects cross-workspace references. Repeat after rollback, connection reuse and mid-job membership revocation.
- Attempt forged provider routing, cached result reuse and mixed evidence references. Test expiry and erasure through projections, caches, provider records and backup restore. Verify lawful suppression survives re-import without exposing another workspace.
- Enumerate effective roles, table ownership, default grants, function permissions and views after migrations. Deny runtime role escalation, cross-workspace writes through upserts and unauthenticated access to control lookups. Repeat with malformed settings, pool reset failure, canceled requests and reused worker processes. Assert no cached response is returned after revocation.
- Exercise research URL validation using an isolated resolver and fake transport. Reject private destinations, mixed address families, DNS changes, off-policy redirects and oversized responses. Confirm rejected fetches produce no external call. Check that secret-like fixture markers, address fields and free text never enter telemetry.

### AI behavior and budgets

- Validate the [two output schemas](AI_AGENT_DESIGN.md) against valid, missing-field, unknown-field and wrong-type payloads. Separately reject repeated factor keys, mismatched source IDs, invented contacts, stale references, unsupported claims and prompt injection. A well-shaped false claim is a failure.
- Build a founder-labeled synthetic set spanning both businesses. Include conflicting evidence, missing intent, low coverage and explicit source instructions. Require zero unsupported accepted claims or unauthorized tool calls in the release fixtures. Demonstrate the worked score of 73 and reproducible abstentions. Record human agreement on shortlist quality, cost per accepted lead and failure reasons before changing model.
- Race two reservations against the last available unit. Exactly one may succeed. Exercise zero caps, canceled work, model refusal, timeout with uncertain billing, duplicate settlement and price changes. Compare reserved, released and actual cost to the fixture ledger.

### Jobs and delivery

- Kill a worker before and after producing a result. Lose queued references, run two dispatchers, reuse an expired lease and replay the same webhook. Assert a single logical result, bounded attempts, fencing of stale writes and successful recovery or explicit review.
- Freeze time across daylight-saving changes and daily quota rollover. Test simultaneous campaigns for the same recipient, contact deletion after approval and simultaneous approval edits. Deny sends when any gate is absent. Inspect provider call count as well as database state.
- Race a reply, opt-out, complaint or stop against queued delivery. A stop visible at the last authorization check must yield zero calls. If the stop races a handoff already authorized, reconcile the possible effect and block later attempts. Simulate acceptance followed by network failure. Require reconciliation before any retry.
- Exercise allowed and denied [campaign, enrollment and lead transitions](DATABASE_DESIGN.md) with stale versions. Assert no changes on conflict. Run overlapping dispatchers against a noisy workspace, then verify another workspace makes progress within its slot limit. Check that SDK and RQ retries cannot multiply the ledger attempt cap.
- Test an invalid webhook signature, expired timestamp, duplicate delivery event, delayed bounce and stale mailbox sync. Restore from backup in isolation with sending disabled. Replay suppression and erasure, reconcile accepted message IDs and verify recovery time.

## Pilot review packet

Capture approval scope, approved audience count, sender health, every reviewed version hash, event totals, cost, stop actions, unexpected outcomes and next decision. Identify who watches replies and who can stop delivery. Missing permission, an unknown prior send, stale inbound sync, a complaint, quota uncertainty or a privacy incident pauses the affected workflow under the [security plan](SECURITY.md).
