# RevenueOS

RevenueOS is a proposed sales operating system for founders who run several businesses. Each business has its own products, customer profiles, evidence, leads, campaigns, sender identities, budgets and policies. The first pilot would help PortVerity find paying customers. A second business must use the same onboarding screens and application code.

**Task 1B · Frontend foundation.** The RevenueOS welcome page shows whether the web server rendered the page and whether the FastAPI process answered its liveness check. The sales workflow below is planned. External providers and paid services still require approval.

## Run the backend locally

Use Python 3.12 and uv. From the repository root, install the locked project and its test dependencies into `backend/.venv`.

```sh
cd backend
uv lock --check
uv sync --locked
```

The first installation needs package registry access or a populated cache. If the default uv cache is read-only, run `export UV_CACHE_DIR=.uv-cache` from `backend/` before running uv. The project needs no environment file or service credentials.

Run the in-process HTTPX tests and start Uvicorn from `backend/`.

```sh
uv run --frozen pytest -q
uv run --frozen uvicorn revenueos.main:app --host 127.0.0.1 --port 8004
```

In another terminal, check the running server.

```sh
curl --fail --silent --show-error http://127.0.0.1:8004/health/live
```

`GET /health/live` returns HTTP 200 with exactly `{"status":"ok"}`. It checks only whether the API process can answer a request. `POST /health/live` returns HTTP 405. Stop the server with Ctrl+C in its terminal.

## Run the frontend locally

Use Node.js 24 and npm. In a separate terminal, start at the repository root. Install the locked dependencies once and run the development server.

```sh
cd apps/web
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open `http://127.0.0.1:3000/`. With the backend running, both cards should show **Online**. Stop Uvicorn and choose **Refresh**. The backend should show **Unavailable** while the frontend stays online. Restart Uvicorn and refresh again to check recovery.

The Next.js server contacts `http://127.0.0.1:8004` by default. To change it, set `API_ORIGIN` in the web server's environment or in an ignored `apps/web/.env.local`, then restart Next.js. Use a trusted HTTP(S) origin without credentials, a path, query or fragment. Keep this setting server-side. The browser only requests the frontend. Each page load or refresh makes an uncached check with a 2.5-second timeout.

### Build and test

Stop the dev server with Ctrl+C. From `apps/web/`, run the following checks and start the production build locally. The build works with FastAPI stopped.

```sh
npm run typecheck
npm run lint
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

For the desktop and mobile Chromium tests, first complete `uv sync --locked` in `backend/` and build the frontend as above. Playwright starts its own production server, real FastAPI process and synthetic failure fixtures on loopback. Leave ports 3100 and 8104 free. From `apps/web/` run the following commands. The first installs the matching browser once.

```sh
npx playwright install chromium
npm run test:e2e
```

With a compatible local Chromium already installed, skip the download and run `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e` using the appropriate executable path.

Next.js generation of nested agent instructions and its associated agent upgrade reminders are disabled. Follow the root [engineering instructions](AGENTS.md) and review framework security updates when maintaining the lockfile.

## Planned sales workflow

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

For contributors, read the [engineering and Git workflow](AGENTS.md) before making changes. The [configuration example](.env.example) identifies active and proposed settings. The [ignore rules](.gitignore) exclude common local files. Keep real credentials in the appropriate secret store and inspect staged content before committing.
