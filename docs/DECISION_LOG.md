# Decision log

## Basis for review

The [master brief](PROJECT_CONTEXT.md) establishes a reusable multi-business product, an internal founding team first, PostgreSQL, assisted automation, source attribution, human control, a near-zero development budget and an authorized pilot as part of operational MVP acceptance.

**Review on 2026-12-13** · The founder and technical architect accepted the technology stack, modular monolith, multi-business design and MVP roadmap in principle. D01–D10 preserve the Phase 0 reasoning. Specific providers, limits, deployment plans and implementation tasks still require the applicable approvals. D11–D14 describe the proposed Phase 0.1 refinements. Record subsequent decisions by approver, date, ID, reason and affected documents.

| ID | Recommendation and reason | Cost, trade-off or reason to revisit |
| --- | --- | --- |
| D01 | Use Next.js, TypeScript and Tailwind with one FastAPI application and the same Python package in workers. Shared use cases keep permissions and campaign rules consistent. | Two runtimes and an API contract. Split a module into a service only when measured scaling or isolation needs justify it. |
| D02 | Use PostgreSQL, SQLAlchemy, Psycopg and Alembic. A workspace is the business boundary. Combine explicit membership, composite references and forced row-level security (RLS). | Shared infrastructure needs careful policy and pool tests. Consider a dedicated database for contractual residency or isolation requirements. |
| D03 | Store versioned business profiles, ICPs, policy and knowledge per workspace. Freeze inputs used for decisions. | Versions require invalidation and retention rules. A different business must be onboarded from the UI without a release. |
| D04 | Use Clerk for hosted identity behind an adapter. Keep authorization and revocation in RevenueOS. Use an isolated local identity fixture for tests. | Hosted identity adds availability, privacy and pricing dependencies. Reassess if regional requirements or account costs change. |
| D05 | Keep jobs and their outcomes in PostgreSQL, use Redis and RQ for wake-ups and concurrent workers. | Additional process and broker. A durable job ledger supports recovery from queue loss and incident review. Reassess after measuring queue age and database contention. |
| D06 | Start with a fake AI provider and an OpenAI structured-output adapter. Models extract and explain evidence. Code scores, enforces caps and authorizes actions. | Model changes require evaluation. Weak evidence must be visible even if that reduces the number of qualified leads. |
| D07 | Prioritize Level 2. Automate bounded discovery, research and qualification. Require human review of every outbound version and separate pilot authorization. | Lower volume in exchange for traceability and sender protection. Levels 3 and 4 require additional policy and authorization. |
| D08 | Rehearse locally with simulators before connecting one approved source, verifier and mailbox for a tiny pilot. Keep technical rehearsal and operational MVP acceptance distinct. | Real delivery, permissions and provider behavior need live evidence. A simulator cannot establish them. |
| D09 | Use conventional tables, SQL rollups and small bounded knowledge selections first. | Inspect retrieval quality, latency and query plans before paying for vector search, a warehouse or another cache. |
| D10 | Begin with an internal, single-region installation with managed PostgreSQL for the live pilot. Use Docker Compose locally. | A single app host has downtime risk. Review recovery drills, data location, uptime needs and total cost before hosting. |
| D11 | Bind every transaction to a verified membership or a short-lived job claim. Separate API, dispatcher, worker and migration privileges. | RLS trusts a constrained application boundary. Verify effective grants and connection reuse under failure. |
| D12 | Let the PostgreSQL ledger own retries and record uncertain effects before replay. Use current leases to fence completion. | Reconciliation can delay work. Provider idempotency, lookup support and retention windows influence adapter selection. |
| D13 | Keep the same deployment units across the [capacity scenarios](CAPACITY_PLANNING.md). Add resources based on measured pressure and available quota. | Validate with tenant skew, actual worker memory and realistic provider delays. Scenario sizes are planning inputs. |
| D14 | Require an isolated restore rehearsal with outgoing traffic blocked and current safety records reconciled. | Confirm a protected record source for changes since the restored point, backup coverage, cost and acceptable recovery objectives before live use. |
| D15 | For Task 1B, keep the [liveness adapter](../apps/web/src/lib/health.ts) on the Next.js server. Only a trusted server setting selects the API origin. Require HTTP 200 and exactly `{"status":"ok"}` at runtime. Return a boolean to the page. | The small handwritten type can drift. Test it against FastAPI and failure fixtures. Replace it with OpenAPI-generated client types when a schema export is available, retaining runtime validation. Public OpenAPI stays disabled. |

**Founder instruction, Phase 0.1** · Establish the initial documentation checkpoint locally on `main`. Use [dedicated implementation branches, Conventional Commits and pull requests](../AGENTS.md) thereafter. Remote publication is a separate action.

## Founder decisions

| When | Decision to record | Proposed starting position |
| --- | --- | --- |
| Phase 1 entry, 2026-12-13 | Founder approved the architectural direction for implementation and authorized Task 1A only. | Local FastAPI foundation and reviewable pull request. External providers, spend, deployment and subsequent tasks require separate approval. |
| Task 1B, 2026-12-13 | After merging PR #1 the founder authorized a frontend foundation and reviewable pull request, including a temporary handwritten health contract (D15). | Check liveness on demand without polling or browser access to FastAPI. Stop for review before Task 1C. |
| Before using business data | Confirm founder access, workspace operators, reviewers, whether self-approval is allowed, MFA and identity provider. | Explicit membership for each business, separate reviewer for pilot outreach, MFA for privileged actions. |
| Before discovery | Choose one PortVerity segment, geography, offer, success measure and lawful source. Supply verified product claims and a second unrelated workspace description. | Test one narrow segment first. Measure qualified conversations and demos, then paying conversions and acquisition cost. Use synthetic records until source terms are reviewed. |
| Before remote processing | Select providers, models, data region, processor terms, retention windows, recovery targets and credentials owner. | Minimize inputs. Hold any transfer with unresolved rights, retention or residency. |
| Before incurring a charge | Approve total monthly ceiling, business allocations, per-run and daily caps, prices and alert owner. | Zero paid usage by default. Credits and student offers count only after eligibility and limits are verified. |
| Before any send | Approve the legal playbook per market, sender and domain, exact audience, campaign window, response owner, stop criteria and pilot caps. | Start with at most five individually reviewed recipients in one approved market, one initial email each and manual follow-up review. This is a suggested ceiling, pending approval. |
| After pilot | Choose whether to expand based on verified replies, conversion, delivery quality and cost. | Defer advanced automation, subscriptions and commercial onboarding until pilot evidence supports them. |

See [security gates](SECURITY.md), [cost assumptions](ARCHITECTURE.md) and [acceptance evidence](TESTING_STRATEGY.md) before making these decisions.
