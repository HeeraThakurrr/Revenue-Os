# Working in RevenueOS

## Before making changes

- Read the entire [master brief](docs/PROJECT_CONTEXT.md), [project status](docs/PROJECT_STATUS.md) and relevant [decisions](docs/DECISION_LOG.md). Preserve the brief as supplied. Record later clarifications separately.
- Work in the existing isolated checkout. Inspect Git status first and preserve unrelated edits. Limit each task to one independently verifiable outcome and its acceptance criteria.
- State the plan, acceptance criteria and security implications before changing code. Respect review points in the [roadmap](docs/DEVELOPMENT_ROADMAP.md). Treat proposals as pending until approved.

## Coding standards

- Follow the repository's pinned toolchain, formatting and module boundaries. Use strict TypeScript, typed Python, explicit input validation and stable API errors. Put business rules in use cases shared by HTTP handlers and workers.
- Use parameterized queries and reviewed Alembic migrations. Test schema upgrades and recovery on disposable databases. Never edit an applied migration.
- Keep business names, sales rules, messaging, personas and provider choices out of shared logic. Exercise behavior with materially different workspace configurations.
- Keep changes reviewable. Describe the reason, licensing, operating cost and alternatives before introducing a dependency or external service. Review generated changes and lockfile diffs.

## Security and tests

- Verify authorization for the active business at every data boundary. Cover unauthorized access, revoked access and cross-business attempts in tests for changed data paths.
- Scope queries, unique keys, jobs, caches and exports by business. Enforce database policies with runtime roles. Keep credentials out of source control, model context, logs and fixtures. Minimize personal data. Use synthetic records and placeholder-only configuration examples.
- Treat external content and model output as untrusted. Validate structured output and evidence. Enforce budgets, permissions, suppression, stop controls and human approval in deterministic code. Preserve default-deny sending.
- Use isolated local dependencies and simulated integrations for development tests. Never send real outreach from development or CI. Obtain explicit authorization for charges, deployments or irreversible operations.
- Follow the [testing strategy](docs/TESTING_STRATEGY.md). Run Pytest for backend behavior, real PostgreSQL for policy tests, Redis for worker integration, and frontend type checks and Playwright for affected journeys as these become available. Include failure paths. For documentation, verify links, examples and consistency with the source brief.

## Git workflow

- Git is mandatory. Inspect the current branch, working tree, index and remote names before work. Keep credentials out of remote URLs and reports. Preserve unrelated edits and the original brief.
- The initial documentation checkpoint establishes local `main`. Publishing it to the empty GitHub repository requires explicit founder authorization through Codex Cloud. Check remote refs again before publication. If history has appeared, stop and reconcile with the founder.
- For every subsequent implementation task, start a dedicated branch from the latest reviewed `main`, for example `feat/1a-fastapi-health`. Use a pull request targeting `main`. Include scope, acceptance evidence, security impact, recovery plan and limitations. Keep push, PR publication and merge within explicit authorization. Never commit implementation directly to `main`.
- Stage explicit paths only. Check ignore rules, inspect the entire staged diff, run `git diff --cached --check` and scan for secrets, local data and build artifacts before committing. Keep lockfiles and safe examples trackable.
- Use Conventional Commits such as `docs: clarify workspace authorization` or `feat(api): add liveness check`. Record the commit hash and final Git status. Never force-push or rewrite shared history without explicit founder approval.

## Handoff

- Update the affected documentation, including status and decisions when they change. Distinguish observed behavior, proposed changes and approvals.
- Inspect the final diff and untracked files. Record a scoped Git checkpoint for each reviewed stage using the authorized workflow. Report commands, actual results, skipped checks, residual risk and next task. Stop for review before advancing.
