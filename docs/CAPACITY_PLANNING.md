# Capacity planning

**Proposed experiments for Phase 0.1.** The counts below are illustrative workloads. They establish neither verified capacity limits nor MVP acceptance requirements. Scale from observations on the [pilot topology](ARCHITECTURE.md). No infrastructure purchase follows from a row in this table.

## Workload model

Assume one lead is one company with contacts, short evidence excerpts, one research report, one qualification and a bounded activity history. Model **40 KiB per lead** for live rows plus indexes, excluding attachments, raw documents, backups, WAL and free space. Start with an extra 50% for growth and maintenance when estimating working storage. Measure actual bytes by relation and repeat at 10 and 100 KiB per lead. A fixed database floor can dominate small installations.

Assume a worker slot spends an average of 10 seconds on one job with one provider call and short database transactions. For a steady backlog, the ideal throughput in jobs per minute is `slots × 60 / mean seconds`. Actual throughput is constrained by the slowest of workers, database, provider quotas and budget. A lead may require several jobs. Interactive user demand is independent of the job count.

| Scenario | Workspaces | Total leads | Concurrent jobs | Live rows and indexes | Ideal jobs/min | First pressure to investigate |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Internal pilot | 2 | 1,000 | 2 | 39.1 MiB | 12 | Provider latency, evidence quality, retries and host memory |
| Early adoption | 10 | 10,000 | 10 | 390.6 MiB | 60 | Uneven queue use, provider limits, dashboard fan-out and pool waits |
| Growth | 100 | 100,000 | 50 | 3.81 GiB | 300 | Hot indexes, table maintenance, budget locks, backlog age and synchronized retries |
| Commercial SaaS | 1,000 | 1,000,000 | 100 | 38.15 GiB | 600 | Large-tenant interference, report cost, connection limits, restore time and provider quotas |

A million leads at the baseline imply about 57.2 GiB including the allowance, before independent backup storage. Retention can dominate this estimate. For example, 2,000 extra audit or event records per day at 1 KiB each add roughly 176 MiB over 90 days before indexes. Track bytes per lead, oldest evidence, daily growth, index size, dead tuples, WAL rate, available disk and recovery time. Cap excerpts and expire records according to approved retention policy.

## Keeping work bounded

- **Queries.** Start with the [workspace-first indexes](DATABASE_DESIGN.md). For a lead list, use a stable ordering such as `(created_at DESC, id DESC)` and a matching index after workspace and any equality filters. Use the last tuple as the next boundary, with an opaque cursor bound to workspace, sort and filter. Reauthorize every page. Start at 50 rows, cap at 100. Use an as-of boundary or materialized selection for a consistent export. Avoid deep offsets and per-row queries.
- **Shared work.** Index pending jobs by due time and workspace and active jobs by lease expiry with partial indexes. Bound scans and claims. Keep only the required scheduling metadata visible to the dispatcher. Inspect query plans using realistic skew and actual RLS roles. Batch or precompute scoped dashboard totals if per-workspace queries dominate. Recheck permissions when serving cached aggregates.
- **Connections.** Sum each process count times its maximum pool size including overflow. Leave capacity for migrations, maintenance, incident response and provider-reserved slots. For example, with 60 usable connections and 12 reserved, two API processes capped at 6 each, a dispatcher capped at 2 and ten single-connection workers have a maximum of 24 against a budget of 48. Recalculate before adding replicas. Never multiply a default pool by 100 workers without a budget. Create worker connections after fork, use short transactions, bound checkout time and release connections before provider waits. Use transaction-local scope even with an external pooler.
- **Workers.** Start with one RQ process per active job slot and measure resident memory. Apply shared workspace and provider limits across replicas. Use fair selection, small pages and bounded fan-out. Preserve capacity for safety events. Throttle new discovery when backlog exceeds a safe processing window. Scaling workers cannot clear a provider bottleneck.
- **Provider ceilings.** Apply both request and token limits at account and workspace levels. For example, 120 requests/min and 120,000 tokens/min with 2,400 tokens per job allow at most 50 such jobs/min before retries and spending caps. At 10 seconds per call, nine active slots can already saturate this allowance. Respect provider retry hints and spread restarts. Treat free credits as a budget with an expiry. Keep email quotas distinct and never increase authorized volume automatically.

## Proposed measurements

Use synthetic data and simulated latencies in an isolated environment. Start small and advance only when the workload matters. For each scenario, run balanced data and a skewed variant with one workspace generating 60% of queued jobs. Exercise list and detail reads, concurrent updates, discovery bursts, repeated imports and review screens during provider slowdown. Use a five-minute warm-up, a 20-minute steady window, a short double-rate burst and a drain period. Repeat three times. Record payload sizes, software revision, machine sizes, concurrency, throughput, p50/p95/p99 latency, error rates and time to drain. Compare small-tenant queue waits with and without the hot tenant. Verify zero unauthorized records, duplicate effects or budget overruns throughout.

Treat these initial thresholds as investigation triggers. Require repeatable results across two comparable windows before a capacity change. Investigate any safety failure immediately.

| Signal | First response | Consider additional infrastructure only if the problem persists |
| --- | --- | --- |
| Lead list p95 over 400 ms with API CPU over 75% | Inspect traces, query plans and response size. Remove avoidable work. | Add a stateless API replica if database and provider headroom are sufficient. |
| Oldest eligible ordinary job over 60 s and slots over 80% busy | Separate provider waits and rate-limited jobs from runnable backlog. Check fairness. | Add worker slots gradually within memory, connection and provider budgets. Move workers to a second host and share private Redis when the first host is constrained. |
| Checkout p95 over 100 ms or connections above 80% of budget | Shorten transactions, remove leaks and reduce pool sizes. | Measure a transaction pooler with isolation tests, or resize PostgreSQL. |
| Database CPU over 75% with reporting taking over half of query time | Tune indexes, avoid repeated scans and use scoped summaries. | Evaluate a read replica for lag-tolerant analytics. Keep permissions, budgets, suppression and delivery on the primary. |
| Redis memory over 70% of its bound, evictions or recurring queue outages | Bound result retention, disable unsafe eviction and test ledger recovery. | Isolate or resize Redis when verified contention or availability warrants the cost. |
| Less than 30 days of disk runway or recovery rehearsal misses the approved target | Review retention, backlog and backup throughput. | Increase storage or improve recovery capacity before admitting more load. |
| Provider throttles above 1% of attempts | Reduce concurrency, batch permitted work and tighten cache reuse. | Seek founder approval for higher quota only after demonstrating demand and unit economics. |

Keep the modular monolith through these experiments. A customer count alone provides no reason to introduce microservices, Kubernetes, Kafka, sharding or a dedicated vector database. Revisit a component only after documenting a measured shortfall, a less expensive alternative, cost, failure impact and rollback plan in the [decision log](DECISION_LOG.md).
