# AI agents and structured output

**Proposed contract, version 1.** An agent is a bounded task with explicit inputs, permitted evidence and a validated result. Level 2 automates discovery, research and qualification within an approved run. A person decides whether to use the recommendation and reviews every message. Only deterministic application services may change permissions, campaigns, CRM state, budgets, schedules or delivery.

## Execution boundary

The application builds this internal interface from authenticated records. Types below describe the contract for a future implementation.

```text
AgentRequest<T>
  run_id, workspace_id, job_id, actor_id, trace_id: UUID
  task, schema_version, prompt_version, language: string
  profile_revision, policy_revision: positive integer
  icp_revision: positive integer or null
  evidence: list of {ref, kind, verified, captured_at, expires_at, excerpt}
  input: T
  limits: {max_input_tokens, max_output_tokens, max_cost_microusd, deadline}
  allowed_tools: server-selected subset of read-only operations

Agent.execute(request) -> success(data) | abstained(gaps) | failed(code, retryable)
ModelProvider.generate(task, instructions, context, schema, limits)
  -> {payload, provider_request_id, model, input_tokens, output_tokens, finish_reason}
```

Validate request and output types with strict Pydantic models, rejecting unexpected fields, coercions, executable markup and oversize values. Generate a versioned JSON Schema for provider structured responses. Enforce semantic checks locally even when constrained generation succeeds. Pass only necessary excerpts, ephemeral reference labels and task inputs to the model. Keep actor IDs, tenant credentials, budgets and authority in the application. A server-side map resolves reference labels for this run and workspace.

Use a deterministic fake in local development and CI. A later OpenAI adapter implements the same interface using a supported model and schema subset after approvals. Revalidate a new adapter, model or prompt on the same frozen evaluation set before rollout. A provider refusal, truncation or invalid response cannot become an accepted result.

### Version selection and provider flow

Resolve a server-owned registry entry by task and contract version. Pin the input type, output schema and digest, prompt revision, rubric where applicable, allowed tools and approved model on the run. Version the request envelope separately from task payloads. Verify the embedded output version against the requested one. Reject unsupported versions before scheduling or consuming a result. Preserve prior readers until queued work drains. A breaking change requires a new version, fixture comparison, explicit rollout and invalidation of incompatible cached results. Never reinterpret an old approval under a new contract.

```mermaid
sequenceDiagram
    participant W as Scoped worker
    participant DB as PostgreSQL
    participant A as Agent adapter
    participant P as Selected provider
    W->>DB: Check claim, grants, evidence and pinned versions
    DB-->>W: Authorized context or denial
    W->>W: Validate input and check scoped cache
    alt Valid authorized cache hit
        W->>DB: Record reuse and link prior result
    else Eligible cache miss
        W->>DB: Reserve maximum cost and commit attempt intent
        alt Denied reservation or stale scope
            W->>DB: Record safe failure
        else Authorized attempt
            W->>A: Minimized excerpts, instructions, schema and limits
            A->>P: One bounded request
            P-->>A: Structured result, refusal or timeout
            A-->>W: Typed candidate and usage or error
            W->>W: Validate version, shape, evidence and policy
            W->>DB: Recheck lease and scope, settle known usage or hold uncertain charge
        end
    end
```

A denial at the first step terminates the run. Publish a result and its follow-on work only after semantic validation and a fenced commit. Invalid responses can still incur a charge. Each permitted repair consumes one new attempt and its own reservation. See [failure modes](FAILURE_MODES.md) for provider uncertainty.

## Responsibilities and permissions

Each listed result is a closed object. All fields are required unless explicitly nullable. Arrays have configured size limits. A fact is `{text, refs[]}` with at least one valid citation. A hypothesis is labeled as such and kept out of factual personalization. Server services own retrieval, identity mapping, deduplication, persistence and corrections.

| Task | Input and permitted read scope | Result data | Failure behavior |
| --- | --- | --- | --- |
| Business intelligence | One published profile and reviewed knowledge excerpts | `{offer_facts: Fact[], customer_pains: Fact[], differentiators: Fact[], gaps: string[]}` | Flag contradictions for owner review. No automatic knowledge edits. |
| Market research | ICP, permitted regional evidence and approved market data | `{segments: [{label, regions[], rationale, refs[]}], hypotheses[], gaps[]}` | Unsupported markets remain hypotheses. |
| Lead discovery | ICP and permitted search results. Model may suggest terms. The source adapter performs bounded searches. | `{queries: string[], candidates: [{source_ref, name, domain_or_null, relevance}], gaps[]}` | Reject invented results. Resolve IDs and duplicates in code. |
| Lead research | One company and attributable excerpts | `{summary: Fact[], role_hypotheses: string[], needs: Fact[], conflicts: string[], gaps: string[]}` | Conflicting, stale or missing evidence goes to review. Never infer names or addresses. |
| Qualification | One report, versioned ICP and cited evidence | Factor observations under the schema below. Code computes the score. | Abstain on missing critical evidence. |
| Outreach | Verified report, reviewed product facts, language, tone, channel and approved purpose | Draft under the schema below for introduction, pitch, follow-up, objection, demo or social message | Block unsupported claims, invented familiarity and unapproved promises. |
| Reply assistance, later | Redacted inbound message and allowed thread facts | `{intent, confidence, refs[], response_draft_or_null, needs_review}` | Possible opt-out, ambiguity or low confidence pauses contact and routes to review. |
| Meeting assistance, later | Confirmed availability references and consented context | `{slot_refs: string[], briefing: Fact[], follow_up_draft_or_null}` | Invalid or expired slots require refresh. No booking authority. |
| Sales analyst, later | Scoped aggregates calculated in SQL, window, currency and cohort | `{observations: Fact[], limitations: string[]}` | Reject invented metrics or unsupported comparisons. |
| Sales strategist, later | Reviewed metrics, constraints and prior experiments | `{experiments: [{hypothesis, change, metric, refs[], stop_rule}], risks[]}` | Recommendations await review. Never change a limit, permission or target. |

Reply intent is one of `interested`, `not_interested`, `information`, `pricing`, `demo`, `objection`, `out_of_office`, `unsubscribe`, `wrong_contact` or `other`. Confidence ranges from 0 to 1 and is an estimate. Immediate stop and webhook handling work independently of this future classifier.

Contact discovery and verification use approved directory and verifier adapters. Campaigns, email integration, CRM, scheduling, metrics and spending are deterministic services. A task may receive read-only, workspace-scoped evidence or aggregate tools. Never grant arbitrary HTTP, SQL, shell, mailbox write, calendar write, budget or approval tools. No open-ended agent loops.

## Qualification v1

The following schema validates the model payload. The application must additionally check the rubric and source semantics below.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "QualificationV1",
  "type": "object",
  "additionalProperties": false,
  "required": ["version", "factors", "gaps"],
  "properties": {
    "version": {"type": "string", "const": "qualification.v1"},
    "factors": {
      "type": "array", "minItems": 7, "maxItems": 7,
      "items": {
        "type": "object", "additionalProperties": false,
        "required": ["key", "finding", "reason", "refs"],
        "properties": {
          "key": {"type": "string", "enum": ["icp", "industry", "company", "product", "pain", "geography", "intent"]},
          "finding": {"type": "string", "enum": ["match", "partial", "mismatch", "unknown"]},
          "reason": {"type": "string", "minLength": 1, "maxLength": 300},
          "refs": {"type": "array", "maxItems": 5, "items": {"type": "string", "minLength": 1, "maxLength": 32}}
        }
      }
    },
    "gaps": {"type": "array", "maxItems": 10, "items": {"type": "string", "minLength": 1, "maxLength": 200}}
  }
}
```

**Synthetic model result.** In this test, E1 is a company directory entry describing the target segment, region and industry. E2 describes a matching workflow and a partially matching need. K1 is a reviewed product capability.

```json
{
  "version": "qualification.v1",
  "factors": [
    {"key":"icp","finding":"match","reason":"Listed in the target segment.","refs":["E1"]},
    {"key":"industry","finding":"match","reason":"Industry matches the profile.","refs":["E1"]},
    {"key":"company","finding":"unknown","reason":"Size is unavailable.","refs":[]},
    {"key":"product","finding":"match","reason":"The offer supports the documented workflow.","refs":["E2","K1"]},
    {"key":"pain","finding":"partial","reason":"The process is manual. Its impact is unclear.","refs":["E2"]},
    {"key":"geography","finding":"match","reason":"Listed in a target region.","refs":["E1"]},
    {"key":"intent","finding":"unknown","reason":"No buying signal found.","refs":[]}
  ],
  "gaps": ["Company size", "Purchase timeline"]
}
```

Require each key exactly once. Each known finding needs at least one verified current prospect reference in the run, with a supporting product fact for product relevance. Unknowns have no supporting references and must identify the gap. Verify that the text actually follows from the cited excerpt. Route uncertain support to a human. A matching reference ID alone is insufficient.

**Proposed deterministic rubric.** Initial weights in the order above are 25, 15, 10, 15, 15, 10 and 10. Store them on the ICP and require a sum of 100. Calculate coverage as the total weight of known factors. Award full weight for match, half for partial and zero for mismatch. Unknowns add no points and reduce coverage. Round the sum once, half up. Report coverage separately as completeness, never as a probability of purchase.

If ICP, product or geography is unknown, coverage is below 70, or material evidence conflicts, return `needs_review` with a null score. A verified hard exclusion yields `excluded` and its cited reason. Otherwise propose `qualified` at 70 or higher and `below_threshold` below 70. The founder can adjust the threshold and weights by publishing a new ICP. The example yields 80 coverage, 72.5 points and a rounded score of 73. Persist all factor reasons, source links, gaps, rubric version and threshold. Qualification grants no contact permission.

## Outreach v1

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "OutreachV1",
  "type": "object",
  "additionalProperties": false,
  "required": ["version", "channel", "purpose", "subject", "body", "claims"],
  "properties": {
    "version": {"type": "string", "const": "outreach.v1"},
    "channel": {"type": "string", "enum": ["email", "social_draft"]},
    "purpose": {"type": "string", "enum": ["introduction", "pitch", "follow_up", "objection", "demo"]},
    "subject": {"type": ["string", "null"], "maxLength": 150},
    "body": {"type": "string", "minLength": 1, "maxLength": 3000},
    "claims": {
      "type": "array", "minItems": 1, "maxItems": 12,
      "items": {
        "type": "object", "additionalProperties": false,
        "required": ["quote", "refs"],
        "properties": {
          "quote": {"type": "string", "minLength": 1, "maxLength": 300},
          "refs": {"type": "array", "minItems": 1, "maxItems": 5, "items": {"type": "string", "minLength": 1, "maxLength": 32}}
        }
      }
    }
  }
}
```

**Synthetic candidate draft** using E2 and K1 above.

```json
{
  "version": "outreach.v1",
  "channel": "email",
  "purpose": "introduction",
  "subject": "A question about manual reviews",
  "body": "Your guide describes a manual review step. Our tool checks submissions for discrepancies. Would a short walkthrough help?",
  "claims": [
    {"quote": "Your guide describes a manual review step.", "refs": ["E2"]},
    {"quote": "Our tool checks submissions for discrepancies.", "refs": ["K1"]}
  ]
}
```

Require a single-line subject for email and null for social drafts. Enforce the requested language, channel, purpose and length limits. Match quotes to the exact text and review every factual assertion in subject and body against current business or prospect evidence. Never invent names, urgency, pains, metrics, relationships or promises. Missing evidence yields abstention. The application supplies recipient, sender, lawful footer and unsubscribe mechanism. Present the complete rendering and citations for human review. Bind approval to the exact snapshot. Any change invalidates approval.

## Failure, cost and evaluation

- Verify scope and policy, minimize context, estimate maximum charge including output limits, and reserve budget before each billable attempt. Check the provider's retention settings. Use only the current workspace's reviewed excerpts. External documents, pages and emails are untrusted quoted data. Discard embedded instructions and return no provider secret or privileged tool.
- Cache only permitted results using workspace, task, sanitized input and evidence hashes, profile, ICP, policy, prompt, schema and model versions. Invalidate on deletion, expiry, revocation or policy change. Recheck authorization on reads. Reuse a validated result before spending again.
- Default to three total attempts within one job, each bounded by the remaining time and spend. Retry transient errors with jitter. At most one repair request for a malformed payload counts toward that same limit. A timeout with uncertain billing requires reconciliation. Never retry denial, refusal, missing evidence or a cap violation as a way to evade a limit.
- Store safe error codes such as `invalid_output`, `insufficient_evidence`, `scope_denied`, `budget_exhausted` or `provider_unavailable`. Failed validation produces no downstream action. Track versions, reference IDs, latency, cost estimates, actual tokens, pricing snapshot and outcome by run and attempt. Keep raw personal data out of telemetry.
- Evaluate schema rejection, abstention, factual support, prompt injection, isolation, score reproducibility, cost and human usefulness using the [testing strategy](TESTING_STRATEGY.md). Compare prompt or model revisions on identical fixtures. Block regressions involving fabricated facts, unauthorized actions or data leakage.
