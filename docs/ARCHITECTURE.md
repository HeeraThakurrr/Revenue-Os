# Proposed architecture

**Phase 0.1** · The overall architecture is accepted in principle. The following flows and operating limits are proposed for review. The first proof of business value is a qualified conversation with a real prospect at a known cost. See the [decision log](DECISION_LOG.md).

## System context

```mermaid
flowchart LR
    People["Founders, operators and reviewers"] -->|Authenticated workspace actions| RevenueOS
    RevenueOS -->|Scoped totals and review queues| People
    RevenueOS <-->|Identity verification| Identity["Identity provider"]
    RevenueOS <-->|Permitted queries and evidence| Source["Approved data source"]
    RevenueOS <-->|Minimized context and typed results| AI["AI provider"]
    RevenueOS <-->|Verify contact and mailbox events| Mail["Verifier and mailbox"]
    Mail -->|Authorized pilot only| Prospect["Prospect"]
    Prospect -->|Reply or opt out| Mail
    Prospect -->|Unsubscribe| RevenueOS
```

The business boundary follows each workspace from onboarding to deletion. External parties see only the fields permitted for the current operation. All provider connections start disabled. Development uses local fixtures.

## Component diagram

```mermaid
flowchart LR
    U[Founder or operator] --> Web[Next.js web]
    Web -->|session and explicit workspace| API[FastAPI]
    Web --> IdP[Identity adapter]
    API -->|verify issuer and keys| IdP
    API -->|transaction| DB[(PostgreSQL)]
    D[Dispatcher] -->|claim due references| DB
    D -->|job identifiers| R[(Redis)]
    R --> W[RQ worker]
    W -->|recheck scope and persist results| DB
    W --> P[Approved provider adapters]
    P -->|signed events| API
```

Use one repository and one versioned backend artifact. Run API, dispatcher and worker as separate processes. Share domain logic, policy checks and migrations. The web app calls the API. Only backend processes have database access. Production puts web and API behind one TLS origin and keeps data services private. Route provider events to a dedicated authenticated webhook path. Local runs substitute deterministic adapters.

### Proposed toolchain

- **Web** · Next.js App Router, React, strict TypeScript and Tailwind CSS on Node 24 with npm and a committed package lock. Use the FastAPI OpenAPI document for client types. Clear client state on workspace switch. Disable shared caching for private pages and API responses.
- **Backend** · Python 3.12, uv project and lockfile, FastAPI, Pydantic v2, synchronous SQLAlchemy 2 sessions with Psycopg 3 and Alembic. Use bounded connection pools and synchronous handlers for blocking database work. Use Pytest, Ruff, a type checker and Playwright. Pin supported patch versions at the relevant implementation stage.
- **Data** · PostgreSQL 17 stores authoritative state, evidence, budgets, audit and jobs. Redis with RQ provides low-latency work distribution. Use a supported pinned release and review license and hosting terms. PostgreSQL full-text search and curated excerpts are sufficient for the first knowledge base.
- **Identity** · Clerk for future hosted login, server-side verification and local role checks. Synthetic users only in isolated development and test. Keep a replaceable identity boundary.
- **Providers** · Narrow adapters for search, model inference, email verification, mailbox and eventually calendar. Start with deterministic fakes. The first proposed model adapter is OpenAI. No provider SDK types in domain contracts.

## Proposed repository layout

These are future paths. Create each one with its first tested use.

```text
apps/web/                     Next.js routes, components, typed API client
backend/                      Python project, lockfile and tests
  src/revenueos/
    api/                      HTTP routing, session checks, webhook ingress
    modules/                  business use cases and persistence by domain
    adapters/                 identity, source, model and mail integrations
    jobs/                     dispatcher, RQ entry point and job handlers
    platform/                 settings, DB context, time, telemetry
  migrations/                 one Alembic history
tests/e2e/                    browser journeys against local services
infra/                        local Compose and later deployment definitions
docs/                         source brief, design, verification and decisions
```

### Dependency rules

- HTTP routes and RQ handlers decode inputs, establish identity and call the same application use cases. Only the composition root selects concrete adapters. The web client consumes the versioned API.
- Use cases own transaction boundaries and invoke domain rules and narrow interfaces. Domain rules depend on value types and policies. Keep FastAPI, SQLAlchemy, Redis and provider SDKs at the edges. Adapters implement interfaces owned by their callers.
- Modules expose use cases or versioned job inputs. Only the owning module writes its records. Compose calls in a common transaction when an invariant spans modules, for example suppression plus enrollment stop. Commit a job for deferred work. Reject circular imports and direct cross-module table writes in review.
- Keep shared platform code limited to mechanics such as clocks, transactions and telemetry. Business settings, templates and target markets belong to versioned workspace data.

| Module group | Owns | Initial UI |
| --- | --- | --- |
| Identity and workspaces | Organizations, members, permissions, onboarding, business versions, knowledge, ICPs | Selector, accessible-workspaces dashboard, onboarding, knowledge, ICPs, settings |
| Discovery and intelligence | Source policies, companies, evidence, research, scoring, agent runs | Search, lead list, research and qualification detail, agent activity |
| Contacts and compliance | Contact points, verification, legal decisions, suppression and stop checks | Contact detail, eligibility and exceptions |
| Campaigns and messaging | Audience, steps, immutable drafts, approvals, authorized dispatch, mailbox events | Campaign editor, review queue, delivery history, basic reply view |
| CRM | Stage transitions, owners, notes, tasks, deals and timeline | Pipeline and lead detail |
| Operations | Budget ledger, rate limits, audit, job state and deterministic reports | Usage, campaign metrics, integrations and audit |
| Later capabilities | Reply assistance, meeting briefs, deep analysis and strategy | Unified inbox, calendar, experiments and advanced analytics |

## One workflow, two different businesses

A user enters a business profile, approved facts, target regions, offer, exclusions, sales strategy, tone, cost limits and policy. Publish an immutable profile revision and one or more ICP revisions. Require an eligible source before discovery. Capture source, timestamp and permitted use before interpreting evidence. Research and qualification feed the review screen. A verified contact may receive a draft recommendation. Approval attaches to a frozen version. Only the delivery use case can evaluate a separate live authorization. Inbound events update eligibility before analytics.

For a synthetic acceptance test, configure PortVerity with export-document checking and freight forwarders. Configure a fictional appointment service with neighborhood salons and a different voice. Import the same example domain into both. Each gets its own evidence, score, owners, sender, policies and spend. Changing the second profile must affect only subsequent runs in that workspace. All differences come from validated data. Structured settings cannot contain executable code, arbitrary tool URLs or permission grants.

### Discovery, research and qualification

```mermaid
flowchart TD
    A["Select workspace, ICP revision and approved source"] --> B{"Source, grant and budget valid?"}
    B -->|No| H["Hold with reason"]
    B -->|Yes| C["Create discovery run and job atomically"]
    C --> D["Get bounded results and record source, time and permitted use"]
    D --> E["Normalize and deduplicate within workspace"]
    E -->|Ambiguous identity| H
    E -->|Resolved company| F["Research cited evidence through the agent interface"]
    F --> G{"Claims current and supported?"}
    G -->|No| H
    G -->|Yes| I["Validate factors and compute coverage and score in code"]
    I --> J["Record decision and reasons for human review"]
```

A job processes one bounded page or company. Commit the cursor, deduplicated records and next job together. Recheck source rights and budgets on each page. Invalid agent output stops the chain. A qualified lead still requires contact permission. See the [provider sequence and validation rules](AI_AGENT_DESIGN.md).

## Request, authentication and workspace authorization

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js
    participant ID as Identity adapter
    participant API as FastAPI
    participant DB as PostgreSQL
    User->>Web: Sign in and select workspace
    Web->>ID: Authenticate
    ID-->>Web: Session
    Web->>API: Session, workspace path and operation
    API->>ID: Verify token, issuer, expiry and revocation
    alt Invalid or unverifiable identity
        API-->>Web: Deny or report verification unavailable
    else Verified subject
        API->>DB: Begin and resolve active memberships and capability
        alt Missing scope or denied action
            API->>DB: Roll back and clear context
            API-->>Web: Safe denial
        else Authorized
            API->>DB: Bind actor and workspace locally, check resource under RLS
            API->>DB: Commit authorized use case, audit and any job
            DB-->>API: Scoped result
            API-->>Web: Result or accepted job reference
        end
    end
```

Resolve membership again for every request, including idempotency replays and job status reads. Deny object mismatches before mutation. Roll back any failed check. If the identity or policy store cannot establish authority, return a safe 503 and perform no business operation. Never substitute a default workspace. See [database role and session rules](DATABASE_DESIGN.md).

### Request and event contracts

- Use versioned resource paths such as `POST /v1/workspaces/{workspace_id}/discovery-runs`, `GET /v1/workspaces/{workspace_id}/leads` and `POST /v1/workspaces/{workspace_id}/drafts/{id}/approvals`. Select the actor from the verified session. Derive organization and workspace access from membership. Reject scope fields in submitted data that conflict with the path.
- Scope retriable requests to workspace, actor, operation and idempotency key. Hash the normalized payload and resource path. Reauthorize before returning a recorded outcome. A different hash under the same key returns 409. Use version preconditions on configuration, CRM moves and reviews. Return 202 with a scoped job identifier for long operations. Poll for state initially.
- Return typed errors with a trace ID, safe code and field errors. Use 401 for missing identity, 404 for inaccessible resources, 403 for a disallowed action in a visible workspace, 409 for stale state, 422 for invalid inputs and 429 with retry guidance for throttling.
- A cross-business dashboard first lists authorized workspace IDs. Read each workspace's aggregate under its own scope. Label currencies and time windows. Keep raw prospect data out of global views. Recheck membership on every drill-down.

## Durable background work

PostgreSQL owns scheduling and state. A row in `jobs` is also the transactional outbox entry. Redis may lose a queue without losing the plan. Assume **at-least-once execution**.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> dispatched: claim due work
    dispatched --> pending: dispatch lease expired
    dispatched --> running: claim valid token
    running --> succeeded: fenced commit
    running --> retry_wait: safe transient failure
    retry_wait --> pending: due and eligible
    running --> uncertain: possible external effect
    uncertain --> succeeded: confirmed and reconciled
    uncertain --> retry_wait: proven absent and eligible
    uncertain --> failed: closed without retry
    running --> failed: permanent or exhausted
    pending --> cancelled: stop
    dispatched --> cancelled: invalidate claim
    retry_wait --> cancelled: stop
    running --> cancelled: safe cancellation
    succeeded --> [*]
    failed --> [*]
    cancelled --> [*]
```

1. **Create.** In one database transaction write the domain change and `pending` job. Uniqueness covers workspace, kind and stable semantic key, for example enrollment plus step. Bind the input hash and revision. A later step gets its own key. Repeated matching intent returns the prior job. Reject conflicting reuse. Persist due times in UTC and re-evaluate local sending windows using the campaign's IANA time zone at execution.
2. **Dispatch.** The dispatcher selects eligible workspaces round-robin, then locks small due batches with `FOR UPDATE SKIP LOCKED`. Under a workspace scheduling lock, count active dispatch and running leases against its cap. Give time-sensitive inbound work priority while aging ordinary work. Reserve a slot and unique dispatch token, set `dispatched` and commit before enqueue. Send only the opaque job reference and one-time claim token to a private Redis queue. Use RQ JSON serialization, restricted writers and an allowlisted handler. A protected database claim verifies the token. The queue cannot grant authority.
3. **Claim.** Atomically change a current, unexpired dispatch to `running`, increment the execution attempt and issue a new lease generation. Duplicate or stale messages exit without side effects. The claim establishes exactly one workspace. Recheck service scope, current actor grant, policy and cancellation under RLS before work and on each later transaction. Deny incomplete claims. Never fall back to an administrator role.
4. **Execute.** Set per-kind deadlines. Example starting values for research are a 20-second provider timeout, a 60-second renewable lease, heartbeat every 15 seconds and a 120-second hard execution timeout. Keep provider I/O outside transactions. Commit cost reservations and an operation intent before external calls. Renew only while the same generation owns the job and before the hard deadline. A lease loss blocks further calls and result writes.
5. **Complete.** Require the current generation, valid lease, allowed state and matching input version. Atomically record outcome, usage, audit and follow-on jobs. Release the slot on leaving active states. Unique domain keys protect against duplicate results. Fencing protects database writes only. It cannot undo a remote request.
6. **Reconcile.** Scan expired dispatches and running leases periodically using database time. Requeue an unclaimed dispatch after a delay, invalidating the old token. Dispatch outages consume no execution attempts. Back off and alert on repeated enqueue failures. A crashed execution counts toward the attempt cap. Inspect operation intents before classifying it as safe to retry or uncertain. Reconcile uncertain results via authenticated receipts, provider history or operator investigation. Keep unresolved work on hold.

**Retry ownership.** PostgreSQL schedules retries. Disable nested RQ and SDK retries. Default to three execution attempts total, with at most one provider invocation per attempt. Use uniform jitter from zero to `min(60s, 2s × 2^(attempt − 1))`. Honor longer provider retry delays, absolute deadlines and send windows. Denials, exhausted budgets and invalid inputs stop work. Only a permitted schema repair may retry malformed model output under the [AI contract](AI_AGENT_DESIGN.md). Inspect failed and uncertain rows in a scoped view with safe errors, attempts, timestamps and trace IDs. Replay requires recorded authorization, fresh checks and the original logical key. Never reset the attempt history.

**Stops.** Set the durable stop first, increment the campaign version and cancel pending, dispatched and waiting jobs for the affected run. A worker checks cancellation before handoff and at safe checkpoints. Inbound safety processing and reconciliation continue during a stop. Preserve uncertain or accepted provider effects. Resuming requires renewed authorization and freshly eligible work. See [failure recovery](FAILURE_MODES.md).

## Outreach approval and delivery

```mermaid
flowchart TD
    Draft["Render message with verified claims and footer"] --> Review{"Independent reviewer approves exact snapshot?"}
    Review -->|No or edited| Draft
    Review -->|Yes| Check{"Current pilot grant, recipient, policy, stops and caps valid?"}
    Check -->|No| Hold["Hold and record reason"]
    Check -->|Yes| Intent["Reserve unique delivery and quota"]
    Intent --> Gate{"Final authorization and lease still valid?"}
    Gate -->|No| Hold
    Gate -->|Yes| Submit["Record handoff intent and call mailbox once"]
    Submit -->|Confirmed| Record["Record receipt and reconcile usage"]
    Submit -->|Timeout or crash| Unknown["Hold pending provider reconciliation"]
    Unknown -->|Accepted| Record
    Unknown -->|Proven absent and retry permitted| Check
    Record --> Event["Authenticate and deduplicate inbound events"]
    Event --> Stop["Reply, bounce or opt-out stops follow-ups"]
```

Use the [send gates](SECURITY.md) on every attempt. Commit authenticated safety events and stop changes before acknowledging ingress. A delayed receipt cannot reactivate an enrollment. If provider acceptance is unknown, a missing webhook alone never proves absence. See [delivery recovery](FAILURE_MODES.md).

## Deployment and horizontal scaling

```mermaid
flowchart LR
    Browser --> TLS["Single HTTPS origin"]
    subgraph Host["Pilot application host"]
        Web["Next.js"]
        API["FastAPI"]
        D["Dispatcher"]
        W["RQ workers"]
        R[("Private Redis")]
    end
    TLS --> Web
    TLS --> API
    D --> R --> W
    API --> DB[("Private managed PostgreSQL")]
    D --> DB
    W --> DB
    DB --> Backup["Encrypted recovery storage"]
    W --> External["Approved provider endpoints"]
    External -->|Signed webhooks| TLS
```

Local development can use host runtimes and Compose on about four cores, 8 GiB RAM and 10 GiB free. For a small pilot with 2–5 users and hundreds of queued tasks per day, begin with one region, roughly 2 vCPU and 4 GiB RAM on the application host, a private Redis and managed PostgreSQL with 1–2 GiB RAM and 10–20 GiB disk. These are sizing estimates. The example configuration starts with one worker slot. Measure two slots separately.

Run additive migrations once using a separate role before rolling compatible releases. Drain workers by stopping claims and allowing leases to finish. Keep old contract readers until prior jobs drain. Roll back to a compatible build or recover from a tested backup. Separate liveness from dependency readiness.

Keep browser sessions verifiable across replicas and all durable state in PostgreSQL. Scale stateless web/API processes and bounded worker pools independently. Multiple dispatchers must share claims and workspace caps. Move Redis off-host only when processes need a shared endpoint or contention warrants it. Follow [capacity measurements and triggers](CAPACITY_PLANNING.md), [operational signals](SECURITY.md) and [recovery drills](FAILURE_MODES.md) before adding infrastructure.

## Service and cost plan

These are approximate USD planning allowances for low volume. Verify vendor prices before approval. Free offers can change or exclude production. No credit, domain, provider account or infrastructure purchase is assumed.

| Dependency and earliest need | Development path | Paid exposure and control |
| --- | --- | --- |
| Git, GitHub, CI, Node, Python, web and API libraries, Playwright | Existing Git access, local tools, open-source dependencies, included CI allowance if available | Hosted minutes and artifacts beyond quota. Use local tests and cap CI storage. |
| PostgreSQL, Redis, RQ, Compose | Local containers and workers with no additional hosted subscription | Managed PostgreSQL with backups roughly $15–50/month. Start Redis on the app host. Managed Redis adds cost if selected. |
| App compute, TLS, logs, backups | Local processes and local logs | Approximately $10–30/month for compute plus $0–15 for storage, logs or backup extras. Automated TLS may be included. |
| Authentication and secret storage | Test identities and generated local secrets | Clerk entry tier and host secret store where eligible. Review user, MFA, regional and key-management charges before use. |
| Approved discovery and contact verification | Synthetic fixture directory, local syntax checks and simulated verification | Permitted directory or search API and verifier needed for live workflow. Free quotas depend on use rights. Budget per search and verified address. |
| AI inference | Deterministic fixtures and recorded synthetic responses | OpenAI API requires separate usage authorization. Meter input and output tokens, tools and retries. Use the smallest model passing evaluations. |
| Mailbox, domain, DNS, inbound events | Fake transport and signed event fixtures | One authorized mailbox, approved sending methods and a verified domain required for pilot. Allow $5–20/month per mailbox and roughly $10–30/year for a new domain if needed. Check acceptable use. |
| Calendar, enrichment, billing, vector stores | Deferred | No subscription required for the proposed MVP. |

Illustrative fixed pilot cost with one mailbox is **$30–115/month**, plus any domain, identity overages, search, verification, model usage, taxes and traffic fees. Developer target is **$0 incremental spend**. Example usage forecast for 100 leads with two 2,000-input / 400-output token calls each is 0.4 million input and 0.08 million output tokens. Multiply by approved per-million rates, then add search requests, contact checks and retries. Count reservations until reconciled. Do not infer permission to spend from this estimate. Check legitimate GitHub Student Developer Pack benefits and trial expiry before using credits. Set a hard ceiling before enabling paid adapters.
