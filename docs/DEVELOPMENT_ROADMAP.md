# Development roadmap

**Current gate** · Phase 0.1 ends with a local documentation checkpoint and founder review. The roadmap is accepted in principle. Each planned row is one reviewable assignment with a measurable exit. Task 1A requires separate approval and its own feature branch. See the [Git workflow](../AGENTS.md).

## MVP boundary

The MVP is a Level 2 workflow for an internal team. A founder can set up two unrelated businesses, run a bounded search, review evidence and scores, approve specific messages, conduct a small authorized email pilot, see responses and cost, and manage the resulting deals. PortVerity is the first workspace. The reusable platform has no dependency on that product.

- **First value check, 3D** · Show founders an evidence-backed shortlist. Compare lead relevance, coverage, time and cost per accepted lead against manual research before building additional automation.
- **Offline rehearsal, 5C** · Demonstrate the full flow with synthetic workspaces, simulated providers, duplicate events, failed sends and opt-outs. The transport remains closed to external recipients.
- **Operational MVP, 5E** · Require evidence for all [12 acceptance criteria](TESTING_STRATEGY.md), including approved real-source discovery, live provider integration, controlled delivery and processing of responses. Missing evidence stays open. Measure genuine conversations, demos, conversions and costs separately from engineering acceptance.

Advanced multi-agent coordination, automatic campaign optimization, calendar orchestration, social platform automation, team billing, public self-service SaaS, custom model training and enterprise infrastructure are outside this initial scope.

## Exact next assignment after approval

> **Task 1A — Establish a local FastAPI health check.** Read the master brief, AGENTS.md and project status. Inspect existing work and describe a short plan. In `backend/`, create a Python 3.12 uv project with a locked FastAPI and Uvicorn runtime, Pytest and HTTPX for tests, and a packaged `src/revenueos/` module. Verify the existing ignore rules exclude the virtual environment and keep the lockfile trackable. Implement only `GET /health/live` in `revenueos.main:app`. Return HTTP 200 with exactly `{"status":"ok"}` and no environment or dependency details. Test the exact body and status, and test that POST is rejected with 405. Document the local commands in README. Use no secrets, database, broker, frontend, authentication or external service. From `backend/` run the checks below with locked dependencies. Review the diff, record results and limitations in the project status, then stop for review.

Proposed verification commands for 1A, to be run only after the project exists and its lock has been generated.

```sh
cd backend
uv sync --frozen
uv run --frozen pytest -q
uv run --frozen uvicorn revenueos.main:app --host 127.0.0.1 --port 8004
```

In a second terminal, run `curl --fail --silent --show-error http://127.0.0.1:8004/health/live`. Confirm the exact JSON response and stop the local server. Repeat the frozen install with no lockfile drift. Require at least the two specified passing tests, a successful HTTP probe and a clean scope review. No provider account or paid prerequisite is needed.

## Stage contracts

For each stage, read its linked design, state expected behavior, implement only the named slice after approval, run the matching tests and record actual results. Review security and data handling. Create a scoped Git checkpoint through the authorized workflow and stop for review. Record any unmet gate, evidence and recovery path in [project status](PROJECT_STATUS.md).

### Phase 1 · Foundation

| Task | Scope | Evidence required for review |
| --- | --- | --- |
| 1A | Local API health check, lockfile and test baseline | Exact contract and commands above pass. |
| 1B | Next.js, TypeScript and Tailwind shell, npm lock and a typed health view | Frozen install, types, production build and browser check show healthy and unavailable states. |
| 1C | PostgreSQL in local Compose, SQLAlchemy sessions, Alembic baseline and runtime roles | Empty upgrade and repeat succeed. Readiness fails on DB loss while liveness stays available. |
| 1D | Local identity adapter, organizations, workspace memberships, roles and RLS | Both same-organization and unrelated-organization isolation suites pass. Revocation denies the next request. |
| 1E | Workspace selector, onboarding, published business knowledge and policy versions | Two different synthetic profiles created through the UI. Switching workspaces clears prior data. New workspaces have no send or spend capacity. |
| 1F | Basic founder dashboard and audit trail | Aggregates match accessible workspaces only. Denied operations are traceable without sensitive content. |

### Phase 2 · Lead discovery

| Task | Scope | Evidence required for review |
| --- | --- | --- |
| 2A | ICP editor and source policy registry | Two different ICPs validate. Missing rights, expired approval and invalid regions block discovery. |
| 2B | PostgreSQL job ledger, dispatcher, Redis and RQ with one harmless job | Duplicate queue deliveries produce one result. Broker loss and expired leases recover. Revocation blocks execution. |
| 2C | Search adapter against a synthetic directory, attribution, company list and deduplication | Repeating an import preserves provenance without adding duplicate companies. Ambiguous identities remain reviewable. |
| 2D | One search adapter and evidence capture using recorded synthetic responses | Test pagination, quotas, permitted sources and provenance locally. Require the 3A ledger and approved provider terms before any external search. Verify live evidence separately by 5D. |

### Phase 3 · AI intelligence

| Task | Scope | Evidence required for review |
| --- | --- | --- |
| 3A | Ledger, shared provider interface and deterministic fake | Concurrent requests respect shared and workspace ceilings. Retries account for every billable attempt. |
| 3B | Business intelligence and lead research with cited claims | Missing or conflicting evidence produces gaps. Injection and false citation fixtures block acceptance. |
| 3C | Versioned qualification rubric and review screen | Scores reproduce from evidence and ICP. Show factor reasons, confidence limits and abstentions. |
| 3D | First model adapter and shortlist evaluation | Run offline contract tests, then only authorized live evaluation under an approved cap. Compare relevance and cost with human labels. Review before increasing volume. |

### Phase 4 · Outreach and CRM

| Task | Scope | Evidence required for review |
| --- | --- | --- |
| 4A | Contacts, proof of permitted use, eligibility, suppression and deletion | Re-import cannot revive a suppressed address. Unknown permission blocks progression. |
| 4B | CRM stage transitions, owners, notes, tasks and deals | Walk a synthetic lead through won and lost scenarios. Invalid transitions and foreign owners fail. |
| 4C | Campaigns, audience, send windows, steps and pause/resume | Recompute a scheduled step across a time-zone change. Pause blocks queued work. |
| 4D | Grounded email drafts and immutable reviewer decisions | Unsupported personalization fails. Changing one byte, target, sender or policy invalidates approval. No delivery occurs. |

### Phase 5 · Controlled acquisition

| Task | Scope | Evidence required for review |
| --- | --- | --- |
| 5A | Fake verifier, mailbox, send gates and delivery ledger | Exercise every denied gate and a single simulated success. Simulate an ambiguous timeout without duplicate delivery. |
| 5B | Signed inbound events, conversations and bounded follow-up scheduling | Replayed and out-of-order replies, bounces and opt-outs prevent subsequent sends. |
| 5C | Basic performance and AI cost reporting, offline end-to-end rehearsal | Reconcile dashboard to fixture records and run two independent business journeys, including emergency stop and recovery. |
| 5D | Hosted identity, eligible source and model, one approved verifier and mailbox, operational readiness | Separate provider and deployment approval required. Verify MFA, signed events, protected secrets, backups, local rules, provider policies and designated test mailbox scenarios before releasing a campaign. |
| 5E | Founder-authorized PortVerity pilot and review | Freeze the exact audience, message versions and caps. Execute only the authorization, reconcile events and costs, document remaining unknowns and evaluate all 12 criteria. |

### Beyond the MVP

| Phase | Possible increments, each requiring its own review | First validation |
| --- | --- | --- |
| 6 · Advanced intelligence | Reply classification and reviewed response drafts, calendar and meeting assistance, cohort analytics, strategy suggestions and experiments | Compare reply labels to reviewed examples, verify consented calendar actions and reproduce recommendations from metrics. |
| 7 · Scaling and commercialization | Load-driven optimization, further connectors, organization administration, self-service signup and billing if approved | Load and tenant escape tests, billing reconciliation and independent security review before commercial access. |

Revisit Levels 3 and 4 only after a separate risk review, operating limits and evidence that the earlier workflow creates customer value. The [decision log](DECISION_LOG.md) records dependencies that require founder action.
