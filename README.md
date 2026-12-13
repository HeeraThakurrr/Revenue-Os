# RevenueOS

RevenueOS is a proposed sales operating system for founders who run several businesses. Each business has its own products, customer profiles, evidence, leads, campaigns, sender identities, budgets and policies. The first pilot would help PortVerity find paying customers. A second business must use the same onboarding screens and application code.

**Phase 0.1 · Documentation checkpoint.** The founder and technical architect accepted the stack, modular monolith, multi-business approach and MVP roadmap in principle. Final review and authorization for Task 1A are pending. This repository currently contains design documents and safe configuration examples.

## The first useful workflow

1. Select a workspace, describe the offer and define an ideal customer profile (ICP).
2. Run a bounded search through an approved source. Inspect each company’s provenance and merge only deterministic matches.
3. Review cited research, missing facts and a reproducible qualification score.
4. Verify a contact and review an evidence-backed draft. A human approves a specific version for a specific recipient.
5. Rehearse delivery, replies, bounces and opt-outs locally. A separately authorized, capped live pilot is required to accept the MVP.
6. Track the sales conversation through the CRM and compare outcomes with actual spend.

The proposed design uses one Next.js web client, a FastAPI modular monolith, a worker running the same Python code, PostgreSQL and Redis. Local development uses synthetic data and fake providers. The initial development target is **$0 in incremental service charges**.

## Review guide

| Question | Document |
| --- | --- |
| What did the founder specify? | [Original master brief](docs/PROJECT_CONTEXT.md) |
| What exists and what was verified? | [Project status and development environment](docs/PROJECT_STATUS.md) |
| Which choices require approval? | [Decision log](docs/DECISION_LOG.md) |
| How does the system run and what could it cost? | [Architecture, jobs and service budget](docs/ARCHITECTURE.md) |
| When would we scale each component? | [Capacity scenarios and measurement plan](docs/CAPACITY_PLANNING.md) |
| What happens when a dependency fails or a send is uncertain? | [Failure modes and recovery drills](docs/FAILURE_MODES.md) |
| How are businesses isolated and records related? | [PostgreSQL design](docs/DATABASE_DESIGN.md) |
| Which decisions can AI influence? | [Agent interfaces and output contracts](docs/AI_AGENT_DESIGN.md) |
| When may data be collected or a message sent? | [Security, privacy and pilot controls](docs/SECURITY.md) |
| What ships first and what counts as done? | [Development roadmap and next assignment](docs/DEVELOPMENT_ROADMAP.md) |
| How will all 12 acceptance criteria be demonstrated? | [Testing strategy](docs/TESTING_STRATEGY.md) |

For contributors, read the [engineering and Git workflow](AGENTS.md) before making changes. The [configuration example](.env.example) describes future settings. The [ignore rules](.gitignore) exclude common local files. Keep real credentials in the appropriate secret store and inspect staged content before committing.
