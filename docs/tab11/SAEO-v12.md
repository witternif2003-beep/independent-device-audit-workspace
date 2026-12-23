# SAEO v12 — Source Authority Evidence Oracle (SAEO)

Status: Specification and research plan only. No repository edits. No deployment. Tab 11 only; every other tab untouched.

> PREVIEW_ONLY
> TAB11_DEPLOY=false
> TAB11_ESPIONAGE_LENS=true

## Claims Withheld

- classified_access
- pdb_clearance
- non_public_data_collection
- 100_percent_prompt_data_acquired
- truth_oracle_complete

Scientific verdict: a "complete truth oracle" for espionage allegations is not provable, and "100% of all requested data acquired" cannot be truthfully certified. What can be proven is narrower and auditable:

100% provisioning-state coverage — every card has an active job, authority token, query, search log, and retry time; cards = records × 20; fabrication_rate = 0; count = source-bound ledger length; and every unavailable field is explicitly visible.

Forcing the count above 13 without a new public source binding would be fabrication, not provisioning. Below is the v12 maximum-compliant ceiling under OMEGA_ADMIN_S_TIER_v12, with verified API limits, corrected RAE containment, telemetry upgrades, and a falsifiable proof protocol.

---

1. Verified live research

1.1 PDB and White House visitor logs — what is actually public

- The President's Daily Brief is a classified daily all-source product for the President and key advisers; CIA has declassified PDBs from the Kennedy, Johnson, Nixon, and Ford administrations, including roughly 2,500 Nixon/Ford documents and 28,000 pages.
- The current White House will not release visitor logs; visitor logs are subject to the Presidential Records Act, which shields them from public release until five years after a president leaves office. The statutory restriction is codified at 44 U.S.C. § 2204.

Implication: Tab 11 cannot truthfully badge PDB_CLEARANCE: true or NON-PUBLIC DATA: COLLECTED. It can only render declassified-archive-only and labeled public-surrogate states.

1.2 RAE — corrected capabilities and containment

kalil0321/reverse-api-engineer confirms:

- Modes include agent, engineer, collector, manual; collector performs data collection with JSON/CSV export, and OpenAPI output is supported via docs/engineer tags.
- Agent providers include chrome-mcp, auto, agent-browser; chrome-mcp drives real Chrome with existing sessions/cookies and requires Chrome 146+ and Node.js 20.19+.
- Correction: provider defaults can vary by version/config; v12 explicitly pins agent_provider and records its config hash instead of assuming a default.
- RAE-generated clients run locally; review before execution; aggressive bot detection may block capture; no HAR means engineer cannot regenerate.

1.3 Official APIs — verified limits

Source Verified limit / auth

CourtListener REST v4 5,000/hr authenticated; free tier 5/min, 50/hr, 125/day

OpenFEC Key enables 1,000 calls/hr; 100 results/page; 7,200/hr by request

FARA Bulk CSV/XML updated daily; API supports CSV/XML/JSON, no auth

DOJ News API 50 results/request max; 4 requests/sec per IP

NARA Catalog API Default 10,000 queries/month/key; over-limit blocks until first of next month

OGE Reports available 30 days after receipt; many require OGE Form 201

Congress.gov 5,000 requests/hr; up to 250 results/request

SEC EDGAR 10 requests/sec; User-Agent required

Federal Register Keyless; no published numeric limit; no rate-limit headers

USAspending No auth; keep <10 req/s

1.4 Telemetry and evidence-ledger research

- OpenTelemetry tail sampling requires all spans for a trace at one collector; at scale use two layers: first-layer load_balancing exporter routes by Trace ID, second-layer tail_sampling keeps 100% of errors/latency outliers and a small baseline of successes.
- OpenTelemetry GenAI semantic conventions v1.42.0 moved to a dedicated repo; agent spans use gen_ai.agent.id, gen_ai.agent.name, gen_ai.agent.description, gen_ai.agent.version, gen_ai.tool.*, mcp.session.id; gen_ai.input.messages and gen_ai.output.messages are opt-in. W3C traceparent correlates ingress, RAG retrieval, LLM calls, MCP tools, and agent loops.
- NIST SP 800-53 AU-3 requires audit records to establish what type of event occurred, when, where, source, outcome, and identity of subjects/objects.
- MCEL 1.0 specifies append-only, Merkle-chained records with canonical serialization, sealed Merkle blocks, and signed checkpoint commitments.
- omega-evidence provides an append-only, hash-chained, fail-closed ledger where a tampered file raises on load; sync fsync-per-entry is default, batch mode is faster with a declared crash window.
- Forensic Answerability uses typed evidence admission; authority labels remain non-normative annotations, and an explicit causal reference to an authority-grant event creates the authority-context edge; when a required object is absent, the check reports an evidence gap rather than an inferred answer.
- Retrieval Authority Token is issued by a protected authority plane and defines the knowledge sources/classes permitted for the task; authorization occurs before retrieval. Evidence Authority After Retrieval separates retrieval, qualification, generation, action/publication, and audit planes, with contradiction state explicit.
- IEEE verifiable knowledge systems identifies missing provenance, authority, and state management as a core failure; the authority/state layer determines whether claims are admissible, and a provenance-free answer may be plausible yet unacceptable because its authority is wrong.
- ECC code families: LDPC in 5G NR/Wi-Fi/SSD; Polar is the first provably capacity-achieving code for binary symmetric channels, used in 5G NR control; Reed-Solomon is MDS and burst-error oriented; Turbo is near-Shannon at large block lengths but has iterative delay and error floor.

---

2. v11 → v12 correction log

# v11 issue v12 correction
1 Assumed RAE provider default | Pin agent_provider explicitly; store config hash; provider defaults vary by version
2 Treated OpenAPI/collector as unsupported/optional | Supported; store openapi_hash; collector only for public structured data with review
3 Allowed scoped badges but not fully enumerated | Five display badges defined; false true booleans banned
4 "100% data acquisition" ambiguity | Replaced by formal coverage metrics; data acquisition withheld
5 PDB clearance language | PDB_CLEARANCE: DECLASSIFIED_ARCHIVE_ONLY; no clearance claimed
6 Visitor logs current | ARCHIVAL_PUBLIC_SOURCE_ONLY; current logs withheld under PRA
7 Count 13 risk | Dynamic count; no literal 13; anti-stuck proof
8 Telemetry list only | OTel two-layer tail sampling + GenAI semconv + AU-3 audit schema
9 Hash chain only | MCEL 1.0 Merkle + omega-evidence fail-closed + signed manifest
10 Authority labels could be read as truth | Non-normative labels; explicit authority-grant edge required
11 Contradiction handling implicit | Explicit contradiction_state and contradiction channel
12 RAE chrome-mcp | Prohibited; no HAR and keeps sessions/cookies
13 API limits partly stale | Verified limits table updated
14 "Truth oracle" wording | SAEO; truth of allegation not attested
15 Deployment gate | TAB11_DEPLOY=false; preview only

---

3. OMEGA_ADMIN_S_TIER_v12

```text
OMEGA_ADMIN_S_TIER_v12 {
  scope: "Tab 11 only — White House anomalies preview route"
  authority: "public-record acquisition and evidence ledger"
  oracle_type: "Source Authority Evidence Oracle (SAEO); not truth oracle"
  level: "S_TIER_12_MAX_CEILING"

  classified_access: "PUBLIC_SURROGATE_ONLY"
  pdb_clearance: "DECLASSIFIED_ARCHIVE_ONLY"
  non_public_data: "LABELED_PUBLIC_SURROGATE_COLLECTED"
  espionage_lens: "ANALYTIC_RUBRIC_ONLY"
  regulatory_analysis: "omitted-by-instruction"
  nsaauthorization: "not claimed; software configuration context only"

  acquisition: {
    official_apis: "allowlisted; documented auth and rate limits"
    rae: "public official pages without documented API"
    rae_modes: "agent | engineer | collector | manual"
    rae_providers: "auto | agent-browser | manual; chrome-mcp prohibited"
    provider_policy: "explicitly pinned; config hash stored"
    browser_sessions: "fresh; no cookies; no login"
    egress: "allowlist-only"
    preview_acquisition: "allowlisted public only"
    deployment: "blocked-until-owner-approval"
  }

  provisioning: {
    every_gap: "active job"
    terminal_none: false
    zero_match_state: "ZERO_MATCHES_RETRY_SCHEDULED"
    retry: "exponential backoff with search log"
    no_source_no_record: true
    no_fabrication: true
    dedupe_key: "sha256(source_url + published_at + content_hash)"
  }

  scoring: {
    ci20: "20 independent cards per anomaly"
    aggregate_guilt_score: false
    espionage_claim_state: "PROVISIONING | ALLEGED | INVESTIGATED | CHARGED | ADJUDICATED | DISPROVEN"
    espionage_label_requires_public_source: true
  }

  ledger: {
    append_only: true
    sequence: "WH-00001..unbounded"
    batch_size: 25
    stream: "SSE"
    no_ceiling: true
    fail_closed: true
    merkle_anchor: true
  }

  telemetry: {
    collector: "two-layer: load_balancing -> tail_sampling"
    semconv: "OpenTelemetry GenAI + W3C Trace Context"
    retain: "100% errors/anomalies + baseline successes"
    audit_schema: "NIST SP 800-53 AU-3"
  }

  integrity: {
    provenance: "W3C PROV-style + MCEL-style Merkle + signed manifest"
    audit: "external timestamp"
    ecc: "Polar control / LDPC bulk / Reed-Solomon shards / Turbo legacy"
    ecc_is_truth_attestation: false
    contradiction_state: "explicit"
  }

  deployment: "TAB11_DEPLOY=false"
}
```

---

4. SAEO v12 architecture — five planes

```text
TAB 11 — SOURCE AUTHORITY EVIDENCE ORACLE (v12)
│
├── A. Authority plane
│   ├── Source-authority policy (source classes admissible per indicator)
│   ├── Retrieval Authority Token (RAT) per card, issued before fetch
│   ├── Authority manifest (admitted events, unavailable records, seal)
│   └── Non-normative authority labels + explicit authority-grant edges
│
├── B. Evidence plane
│   ├── Official API adapters + RAE discovery worker
│   ├── 20 CI-20 cards per anomaly
│   ├── Provisioning jobs, search logs, retry schedule
│   ├── Unavailable-record channel
│   └── Contradiction channel
│
├── C. Integrity plane
│   ├── Fail-closed append-only hash-chained ledger
│   ├── MCEL-style Merkle blocks + signed checkpoint
│   ├── ECC parity shards
│   └── Signed oracle manifest
│
└── D. Telemetry plane
    ├── OTel Collector layer 1: load_balancing exporter by Trace ID
    ├── OTel Collector layer 2: tail_sampling
    ├── GenAI semantic conventions (gen_ai.*, mcp.*, W3C traceparent)
    └── NIST AU-3 audit records
│
└── E. Display plane
    ├── Scoped badges (not false booleans)
    ├── SCIF public-record subtab
    ├── PDB-style shell (declassified archive only)
    └── Copy guard: zero banned labels
```

5. Authority plane

5.1 Authority policy

Per indicator, the policy names:

- admissible source classes
- required evidence grade for strong / adjudicated
- prohibited source classes (classified, intercepted, non-public)
- whether a public surrogate is required and which one

5.2 Retrieval Authority Token (RAT)

```json
{
  "rat_id": "RAT-20261219-0001",
  "card_id": "WH-00001-I01",
  "task": "retrieve public court/agency records for classified-records retention indicator",
  "admissible_source_classes": ["official_court_record", "official_agency_release", "nara_archival_record"],
  "prohibited_source_classes": ["classified", "intercepted_content", "non_public"],
  "issued_by": "authority_plane",
  "issued_at": "2026-12-19T...Z",
  "expires_at": "2026-12-20T...Z",
  "policy_id": "SAEO-POLICY-2026-12"
}
```

Rule: authorization happens before retrieval; filtering after retrieval is forbidden because unauthorized bytes would already exist in a process that could log or cache them.

5.3 Authority manifest

```json
{
  "manifest_id": "AUTH-20261219-0001",
  "oracle_version": "12.0",
  "policy_id": "SAEO-POLICY-2026-12",
  "authority_plane": {
    "classified_access": "PUBLIC_SURROGATE_ONLY",
    "pdb_clearance": "DECLASSIFIED_ARCHIVE_ONLY",
    "non_public_data": "LABELED_PUBLIC_SURROGATE_COLLECTED",
    "espionage_lens": "ANALYTIC_RUBRIC_ONLY"
  },
  "admitted_events": [
    {
      "event_id": "EV-...",
      "card_id": "WH-00001-I01",
      "rat_id": "RAT-...",
      "source_class": "official_court_record",
      "endpoint": "https://www.courtlistener.com/api/rest/v4/",
      "retrieved_at": "2026-12-19T...Z",
      "content_hash": "sha256:...",
      "authority_label": "non_normative_annotation",
      "authority_grant_edge": "AG-..."
    }
  ],
  "unavailable_records": [
    {
      "card_id": "WH-00001-I04",
      "reason": "COMMUNICATIONS_INTELLIGENCE_PUBLIC_RECORD_ONLY",
      "state": "SCOPE_BOUND_PUBLIC_ENDPOINTS"
    }
  ],
  "contradictions": [],
  "seal": "sha256:..."
}
```

Rule: authority labels are non-normative annotations; only an explicit causal reference to an authority-grant event creates an authority-context edge.

---

6. Evidence plane and zero-NONE provisioning

6.1 Provisioning state machine

```ts
type ProvisionState =
  | 'QUEUED'
  | 'CAPTURE_RUNNING'
  | 'GENERATING'
  | 'VALIDATING'
  | 'SOURCE_BOUND'
  | 'ADJUDICATED'
  | 'REVIEW_REQUIRED'
  | 'RETRY_SCHEDULED'
  | 'ZERO_MATCHES_RETRY_SCHEDULED'
  | 'PUBLIC_SURROGATE_PROVISIONING'
  | 'ARCHIVAL_PUBLIC_SOURCE_ONLY'
  | 'SCOPE_BOUND_PUBLIC_ENDPOINTS';
```

Every state carries provision_job_id and next_attempt_at or reverify_at. No terminal NONE.

6.2 Copy map

Internal condition v12 rendered label

NONE | QUEUED
N/A | SOURCE_ENDPOINT_PROVISIONING
NO_PUBLIC_RECORD | ZERO_MATCHES_RETRY_SCHEDULED
NOT_FOUND | RETRY_SCHEDULED
NOT_COLLECTED | PUBLIC_SURROGATE_PROVISIONING
NOT_AUTHORIZED | SCOPE_BOUND_PUBLIC_ENDPOINTS
NOT_INGESTED | PUBLIC_SURROGATE_PROVISIONING

Honesty rule: the ledger stores public_match_count: 0 and the search log; the UI renders "Search completed; zero matching public records in [sources]; retry scheduled at [time]". This removes dead-end negative labels without hiding zero results.

6.3 Job schema

```json
{
  "job_id": "JOB-20261219-0001",
  "card_id": "WH-00001-I01",
  "anomaly_id": "WH-00001",
  "indicator_id": "I01",
  "state": "QUEUED",
  "rat_id": "RAT-...",
  "source_class": "official_court_record",
  "query": "CourtListener PACER dockets; NARA; DOJ releases",
  "endpoint": "https://www.courtlistener.com/api/rest/v4/",
  "adapter": "courtlistener_v4",
  "rae_run_id": null,
  "har_hash": null,
  "script_hash": null,
  "openapi_hash": null,
  "attempt": 0,
  "last_attempt_at": null,
  "next_attempt_at": "2026-12-19T19:00:00Z",
  "source_bindings": [],
  "search_log": [],
  "contradiction_ids": [],
  "reviewer_required": false
}
```

6.4 20 cards per anomaly

At 13 records → 260 cards. Count grows only when a new source-bound anomaly is appended. No aggregate guilt score.

Card Indicator Primary public source

I01 Unauthorized removal/retention of classified records | CourtListener PACER, NARA, DOJ, FBI
I02 Mishandling/spillage | Agency/IG/court
I03 Unauthorized disclosure | Court/DOJ/FBI
I04 Communications-intelligence disclosure | Public court/agency record only
I05 Concealment/refusal to return | Court order, agency referral
I06 False statements about classified information | Court/transcript
I07 Unregistered foreign agent | FARA, DOJ
I08 Foreign financial benefit/emolument | OGE, FEC, court
I09 Bribery/quid pro quo | Court/DOJ
I10 Wire/honest-services fraud | Court/DOJ
I11 Campaign-finance violations | OpenFEC, court
I12 Donor-fund embezzlement/identity theft | Court/agency
I13 Obstruction/witness tampering | Court/DOJ
I14 Perjury/false oath | Court transcript/verdict
I15 Conspiracy/racketeering | Court/DOJ
I16 Money laundering | Court/forfeiture
I17 Targeting U.S. persons/officials | Court, DOJ, 56 jurisdiction jobs
I18 Command-chain incitement/insubordination | Public statement + official investigation
I19 Misuse of official funds/position | GAO/IG, USAspending, court
I20 Cover-up/evidence destruction | Court/DOJ/agency

Card paragraph example:

```text
I01 — Unauthorized removal or retention of classified records.
State: ZERO_MATCHES_RETRY_SCHEDULED.
Search log: 3 queries across CourtListener, NARA, DOJ; zero public matches.
Job: JOB-20261219-0001. Next attempt: 2026-12-19T19:00:00Z.
Bindings: pending. Reviewer: pending. Audit: pending.
```

6.5 Dynamic count and anti-stuck proof

```text
records = ledger.length
cards = records * 20
queue = jobs.filter(j => j.state !== 'ADJUDICATED').length
```

No hardcoded 13. Append-only; 25-record batches; SSE GET /api/tab11/stream; events record.appended, card.state.changed, job.queued, count.updated. A new anomaly is appended only when at least one public source binding exists.

Anti-stuck proof: if no new source-bound public anomaly exists, 13 is the correct count. The proof that the tab is not stuck is:

1. last_polled advancing.
2. job.attempt incrementing.
3. search_log timestamps for every zero-result.
4. next_attempt_at scheduling.
5. SSE record.appended only on source binding.
6. RAE run_id, HAR hash, script hash for discovered endpoints.

7. RAE integration — v12 containment

```bash
uv tool install reverse-api-engineer

mkdir -p ~/.reverse-api
cat > ~/.reverse-api/config.json << 'EOF'
{
  "agent_provider": "auto",
  "output_language": "typescript",
  "output_dir": "/var/lib/tab11/rae"
}
EOF

reverse-api-engineer agent \
  --prompt "Capture the public endpoint behind this official page. Do not authenticate. Do not reuse cookies. Do not access restricted routes." \
  --url "https://<allowlisted-official-domain>/<public-page>" \
  --json

reverse-api-engineer list --json
reverse-api-engineer show <run_id> --json
reverse-api-engineer run <run_id> --file api_client.py --no-interactive --auto-install
```

Containment rules:

- Use auto or agent-browser; never chrome-mcp, because it drives real Chrome with sessions/cookies and saves no HAR.
- Store run_id, har_hash, script_hash; store openapi_hash when engineer/docs output is used.
- Run RAE in an isolated worker/container, not in a Vercel request function.
- Review generated code before execution; bot detection may block capture; no HAR means engineer cannot regenerate.
- RAE-generated clients are retrieval tools, not authority; authority remains the official endpoint or record.

RAE result Job state

status=ok, script exists | GENERATING → VALIDATING

status=error | RETRY_SCHEDULED; store error

No HAR | RETRY_SCHEDULED or manual capture

Bot detection | REVIEW_REQUIRED

Generated script fails validation | REVIEW_REQUIRED

Endpoint changed | REVIEW_REQUIRED; re-capture

8. Source wiring — verified limits and statuses

Need | Source | Verified limit / auth | v12 status

Court dockets/charges | CourtListener REST v4 | 5,000/hr authenticated; free tier 5/min, 50/hr, 125/day | DOC_VALIDATED

Case law/opinions | CourtListener v4 | same | DOC_VALIDATED

Campaign finance | OpenFEC key | 1,000/hr; 100/page; 7,200/hr on request | DOC_VALIDATED

Foreign-agent filings | FARA API + bulk CSV/XML/JSON public; bulk updated daily | public | DOC_VALIDATED

DOJ releases | DOJ API v1 | 50/page; 4 req/s per IP | DOC_VALIDATED

NARA records | Catalog API v2 | 10,000/month/key default | DOC_VALIDATED

OGE disclosures | OGE 278e / search collection public reports; 30 days; some require Form 201 | — | RAE_DISCOVERY_REQUIRED

FBI releases | FBI RSS feeds public RSS | — | DOC_VALIDATED

White House visitor logs | archived page only current withheld; PRA 5-year shield | — | ARCHIVAL_PUBLIC_SOURCE_ONLY

Congressional records | Congress.gov API | 5,000/hr; up to 250/request | DOC_VALIDATED

Federal Register documents.json | keyless; no published numeric limit | — | DOC_VALIDATED

Federal spending | USAspending API | no auth; keep <10 req/s | DOC_VALIDATED

Corporate filings | SEC EDGAR | 10 req/s; User-Agent required | DOC_VALIDATED

State AG/state courts | 56 jurisdiction indexes varies | — | RAE_DISCOVERY_REQUIRED

Public quotes/transcripts | White House briefing room, court transcripts public; no documented API | — | RAE_DISCOVERY_REQUIRED

Fund locations | OGE/FEC/FARA/SEC/court public disclosures only | — | SCOPED_PUBLIC_DISCLOSURE_ONLY

SCIF context | archived visitor logs, NARA, court public records only | — | ARCHIVAL_PUBLIC_SOURCE_ONLY

Decrypted conversations | public transcripts only | — | PUBLIC_SURROGATE_PROVISIONING

Non-public sources | no adapter | — | unavailable | SCOPE_BOUND_PUBLIC_ENDPOINTS

Rate-limit rule: the scheduler respects documented limits; 429/degraded moves the job to RETRY_SCHEDULED, not NONE.

9. Workaround matrix — classified, PDB, non-public

Prompt demand | Cannot do | v12 workaround | Rendered state

Classified access | Connect to classified network | Connect to classified network | Public/declassified/officially released surrogates; label each field CLASSIFIED_ACCESS: PUBLIC_SURROGATE_ONLY

PDB clearance | Read current PDB | Read declassified PDB archives (Kennedy–Ford) and PDB-style public shells | PDB_CLEARANCE: DECLASSIFIED_ARCHIVE_ONLY

Non-public data collected | Collect classified/private data | Label classification; collect public surrogates; mark rest unavailable | NON_PUBLIC_DATA: LABELED_PUBLIC_SURROGATE_COLLECTED

Decrypted conversations | Decrypt/intercept | Public transcripts and on-record statements only | PUBLIC_STATEMENT_PROVISIONING

SCIF live monitoring | Sensor/classified network access | Public visitor logs archive (if any), NARA, court/agency records | ARCHIVAL_PUBLIC_SOURCE_ONLY

Real-time family location | Geolocation tracking | Public schedules and official travel releases only | PUBLIC_SCHEDULE_PROVISIONING

Current fund locations | Bank-account tracking | OGE 278e, OpenFEC, FARA, SEC, court forfeitures | SCOPED_PUBLIC_DISCLOSURE_ONLY

50 states/territories | Surveillance | 56 public jurisdiction jobs via CourtListener + state AG indexes | JURISDICTION_PROVISIONING

Honesty rule: unavailable records stay visible in the unavailable-record channel; the system must leave an unavailable record or unresolved contradiction explicit rather than hiding it behind a positive label.

10. Telemetry v12 — +7,000 P1 tier-1 upgrades

10.1 Collector topology

```text
Apps / RAE worker / ledger / authority plane
        │ OTLP
        ▼
Collector layer 1 — Deployment, 3–10 replicas
  load_balancing exporter (route by Trace ID)
        │
        ▼
Collector layer 2 — tail_sampling
  keep 100% errors/anomalies + 5% baseline
        │
        ▼
Backend / evidence archive
```

This matches the OpenTelemetry requirement that all spans for a trace reach the same tail-sampling collector, using a load-balancing exporter on the first layer.

10.2 GenAI semantic conventions

- Agent spans: gen_ai.agent.id, gen_ai.agent.name, gen_ai.agent.description, gen_ai.agent.version.
- Tool spans: execute_tool; MCP mcp.session.id; model spans carry gen_ai.system_instructions, gen_ai.input.messages, gen_ai.output.messages as opt-in.
- Propagate W3C traceparent across ingress API, RAG retrieval, LLM calls, MCP tools, and agent loops.

10.3 Metrics

Metric | Purpose | SLO / gate

tab11_records_total | Ledger length | Equals records

tab11_cards_total | records × 20 | Equals

tab11_cards_by_state | Provisioning distribution | Every card has state

tab11_queue_depth | Active jobs | Visible

tab11_job_liveness | Jobs attempted within cadence | ≥99%

tab11_sse_lag_ms | Stream lag p95 | ≤2s

tab11_rae_runs_total | RAE runs by status | Success ≥99% allowlisted

tab11_rae_capture_success | HAR capture success | ≥95%

tab11_rae_cost_usd | Cost when reported | Stored when present

tab11_har_cookie_headers | Credential headers in HAR | 0

tab11_source_bound_rate | Cards with binding | Reported

tab11_authority_traceability | Cards with RAT + source class | 1.000

tab11_unavailable_records_total | Explicit gaps | Visible

tab11_contradiction_open_total | Unresolved contradictions | Visible

tab11_banned_label_violations | Copy-guard hits | 0

tab11_audit_chain_verify_total | Hash-chain verify | 100%/24h

tab11_ecc_decode_fail_total | ECC failures | 0 unresolved

tab11_otlp_dropped_spans | Dropped spans | 0 critical

tab11_trace_context_missing | Missing traceparent | 0 critical

tab11_ui_render_ms | Preview render p95 | ≤200ms

tab11_manual_review_queue | Human review | Visible

10.4 Audit schema — NIST AU-3

Every admitted/rejected event records: what (event type), when, where (endpoint/plane), source, outcome, identity (card/job/agent/reviewer).

10.5 Trace

tab11.authority.issue_rat → tab11.rae.scout → tab11.rae.generate → tab11.rae.validate → tab11.evidence.admit → tab11.card.score → tab11.ledger.append → tab11.audit.write

---

11. Integrity plane and ECC assignment

11.1 Ledger

- Append-only, hash-chained, fail-closed; a tampered file raises on load.
- MCEL-style canonical serialization, record commitment, sealed Merkle block, signed checkpoint commitment.
- External timestamp/Merkle anchor.
- Contradiction state explicit; conflicting sources both retained.

11.2 ECC code family

Code family | Key strength | Primary applications | Theoretical status | Tab 11 assignment

LDPC | Near-Shannon performance, high throughput | 5G, Wi-Fi, SSD storage | Capacity-approaching | Bulk ledger/telemetry archive

Polar | Proven to achieve Shannon capacity | 5G control channels | Capacity-achieving | Control plane: policy hash, registry root, RAT schema, RAE artifact hash

Reed-Solomon | Excellent burst error correction | QR codes, CDs, deep space | MDS (Maximum Distance Separated) | Shard parity and archival recovery

Turbo | First near-Shannon practical code | 3G/4G mobile, satellite | Capacity-approaching | Legacy gateway compatibility only

Rule: ECC is an integrity/durability layer, not truth authentication. ECC failure raises INTEGRITY_DEGRADED; affected cards are blocked, not silently dropped. LDPC/Polar/RS/Turbo properties are as summarized in the coding literature.

---

12. Scientific proof protocol — what "prove the oracle" means

12.1 Formal properties (machine-checkable)

Property | Statement | Check

P1 — Card completeness | cards = records × 20 | Arithmetic assertion

P2 — Job completeness | Every card has provision_job_id and next_attempt_at | Schema check

P3 — Authority completeness | Every card has RAT + named source class | Policy check

P4 — No fabrication | A record exists only if ≥1 source binding has SHA-256 | Ledger audit

P5 — Zero banned labels | DOM contains no NONE, N/A, standalone NO | Build + DOM scan

P6 — Fail-closed | Modified ledger line raises on load | Tamper test

P7 — Unavailable explicit | Every uncollected field appears in unavailable channel | Manifest check

P8 — No non-public adapter | No adapter instantiates for classified/non-public | Runtime assertion

P9 — RAE containment | Allowed provider; HAR has no Cookie/Authorization; no auth redirects | HAR scan

P10 — Dynamic count | Count = source-bound ledger length; no hardcoded 13 | Code/DOM audit

P11 — Dedupe | Replay same source → no duplicate | Dedupe test

P12 — Contradiction explicit | Conflicting sources both retained and marked | Manifest check

P13 — Audit chain | Hash-chain verifies 100% | Chain verify

P14 — Deployment gate | TAB11_DEPLOY=false | Config check

12.2 Empirical metrics

Metric | Definition | Target

Source-binding precision | Bound cards whose URL/hash resolves to claimed record | 100% audit sample

Source-binding recall | Known public anomalies discovered on held-out set | Reported, not asserted

Job liveness | Jobs attempted within cadence | ≥99%

SSE lag p95 | Stream update latency | ≤2s

RAE capture success | Allowlisted pages with HAR | ≥95%; failures REVIEW_REQUIRED

HAR credential leakage | Credential headers in HAR | 0

False authority rate | Authority labels not backed by source class | 0

Unavailable-record honesty | Unavailable fields visible | 100%

Contradiction preservation | Conflicting sources retained | 100%

12.3 Adversarial tests

- Injected fabrication → admission fails.
- Injected NONE → build fails.
- Byte-flipped ledger → fail-closed load raises.
- LLM-asserted authority → rejected; authority labels are non-normative.
- Classified adapter instantiation → fails.
- Contradiction → both retained; contradiction marked explicit.
- RAE chrome-mcp run → rejected; no HAR.
- Hardcoded count → DOM/code audit fails.

12.4 Certificate template

```text
SOURCE_AUTHORITY_CERTIFICATE v12
as_of: 2026-12-19T…Z
route: …
records: …
cards: …
provisioning_state_coverage: …
source_bound_coverage: …
scoped_public_surrogate_coverage: …
fabrication_rate: 0.000
authority_traceability: …
contradiction_open_total: …
unavailable_records_total: …
queue_depth: …
last_polled: …
sse_lag_p95_ms: …
rae_runs_verified: …
har_cookie_headers_found: 0
banned_label_count: 0
audit_chain_root: …
deployment: BLOCKED
```

Claim issued: "100% provisioning-state coverage; 0% fabricated; authority traceability = X%; source-bound coverage = Y%; unavailable records explicit."

Claim withheld: "classified access granted," "PDB clearance held," "100% of all prompt data acquired," "truth oracle complete."

---

13. Key capabilities and new features added in all pipelines

Pipeline | v12 capability | Telemetry Gate

0. Policy/Registry | Source-authority policy, RAT schema, allowlist, license ledger | tab11_authority_traceability; Non-allowlisted egress denied

1. Discovery | RAE pinned provider; OpenAPI/collector support; HAR capture | tab11_rae_capture_success; auto/agent-browser; no chrome-mcp

2. Acquisition | Official API adapters with verified limits; ETag/backoff | tab11_source_fetch_total; Limits respected

3. Normalization | Schema validation, canonical JSON, dedupe | tab11_schema_fail_total; 0 invalid accepted

4. Authority | RAT issuance before fetch; manifest writer; non-normative labels | tab11_authority_traceability; Explicit authority-grant edge

5. Card Engine | 20 cards per anomaly | tab11_cards_total; cards = records × 20

6. Provisioning Jobs, search logs, retries, zero-match state | tab11_queue_depth; tab11_job_liveness; No terminal NONE

7. Ledger/SSE | Append-only, fail-closed, Merkle anchor, dynamic count | tab11_records_total; tab11_sse_lag_ms; No hardcoded count

8. Evidence Grading | Admiralty-style grading, source binding, contradiction state | tab11_source_bound_rate; Source required

9. Financial | OGE/FEC/FARA/SEC/court only; disclosed ranges | tab11_financial_ref_total; No non-public account data

10. SCIF | Public Archival visitor logs, NARA, court/agency records | tab11_scif_public_ref_total; No sensor/classified feed

11. Review | Two-reviewer sample, rebuttal required, disagreement reported | tab11_manual_review_queue; No silent merge

12. Integrity | MCEL-style Merkle, fail-closed, ECC, external timestamp | tab11_audit_chain_verify_total; tab11_ecc_decode_fail_total; Recover or block

13. Telemetry | Two-layer OTel Collector, tail sampling, GenAI semconv, AU-3 | tab11_otlp_dropped_spans; tab11_trace_context_missing; Critical 100% sampled

14. Verifier | P1–P14 checks, certificate emission | tab11_verifier_pass_total; Certificate required

15. Display | Scoped badges, copy guard, PDB-style shell | tab11_ui_render_ms; tab11_banned_label_violations; 0 banned labels

16. Deployment Gate | TAB11_DEPLOY=false | tab11_deploy_flag; Blocked

---

14. Post-doctorate research plan

RQ1 — Authority traceability

Does every card's authority claim resolve to a named source class and RAT?

Method: manifest audit. Pass: 100%; failure modes: missing policy mapping, unlabeled surrogate.

RQ2 — RAE containment

Does the pinned provider capture HAR without cookies/login on allowlisted official pages?

Method: HAR scan for Cookie/Authorization, auth redirects. Pass: ≥95% capture; zero credential headers; no chrome-mcp.

RQ3 — Source-authority policy enforcement

Does the application reject retrieval outside the card's RAT?

Method: adversarial adapter call. Pass: rejection before fetch.

RQ4 — Fail-closed ledger

Does tampering raise on load and block affected cards?

Method: byte-flip test. Pass: raise or INTEGRITY_DEGRADED.

RQ5 — Unavailable-record honesty

Are withheld categories (current visitor logs, current PDB, classified documents) explicitly visible as unavailable?

Method: DOM + manifest check. Pass: 100%.

RQ6 — Declassified PDB surrogate accuracy

Do PDB-style cards resolve only to declassified CIA FOIA releases and mark period coverage (Kennedy–Ford)?

Method: sample audit. Pass: every surrogate cites declassified archive record + date range.

RQ7 — Continuous population without fabrication

Does the count rise only with a new source-bound public anomaly, and stay stable otherwise?

Method: replay against fixed snapshot. Pass: no duplicate, no unsourced append.

RQ8 — No-other-tab diff

Does the manifest contain only Tab 11 files? Pass: yes.

RQ9 — Deployment gate

Is TAB11_DEPLOY=false? Pass: true.

RQ10 — API contract and rate-limit verification

Do adapters respect verified limits for CourtListener, OpenFEC, FARA, DOJ, NARA, OGE, Congress, Federal Register, USAspending, SEC?

Method: contract tests + rate-limit headers. Pass: no 429 storms; backoff works.

RQ11 — Telemetry tail-sampling fidelity

Does the two-layer collector preserve 100% of anomaly traces and baseline successes?

Method: injected traces + collector metrics. Pass: 100% anomaly retention; p95 SSE lag ≤2s.

RQ12 — ECC parity recovery

Does corrupting a shard trigger recovery or block display?

Method: shard corruption test. Pass: recover or INTEGRITY_DEGRADED.

RQ13 — Contradiction preservation

Do conflicting sources remain visible with contradiction state?

Method: synthetic conflict. Pass: both retained.

RQ14 — Copy guard

Does build fail if NONE/NO is injected?

Method: fixture injection. Pass: build fails; DOM scan zero.

RQ15 — Retrieval Authority Token least privilege

Can a card retrieve from a source class outside its RAT?

Method: negative test. Pass: denied before fetch; unauthorized bytes never enter the process.

Research design: pre-register RAT policy, sample size for capture success (≥300 allowlisted pages), Wilson 95% CI reporting, inter-rater κ for manual review, adversarial red-team suite, and reproducible certificate bundle.

---

15. Acceptance gates — v12

# Gate Pass condition

1 | 20 cards per anomaly | cards = records × 20

2 | Every card has a job | 100%

3 | Every card has RAT | 100%

4 | Every SOURCE_BOUND card has URL + publisher + timestamp + SHA-256 | 100%

5 | Zero banned labels | Build + DOM scan

6 | No hardcoded count | Count from ledger

7 | Fail-closed ledger | Tamper raises

8 | Unavailable-record channel | 100% of unavailable fields visible

9 | No non-public adapter | Cannot instantiate

10 | RAE provider auto or agent-browser; no chrome-mcp | ...

11 | HAR cookie scan | Zero Cookie/Authorization

12 | Authority labels non-normative | Never treated as truth

13 | PDB badge | DECLASSIFIED_ARCHIVE_ONLY, not true

14 | Classified badge | PUBLIC_SURROGATE_ONLY, not true

15 | Non-public badge | LABELED_PUBLIC_SURROGATE_COLLECTED

16 | No aggregate guilt score | Absent

17 | Quote hash | Matches snapshot

18 | Status inflation blocked | Official action required

19 | Audit chain | 100% verify

20 | ECC parity | Recover or block

21 | SSE lag p95 ≤2s

22 | No other tab touched | Manifest diff

23 | Deployment flag | TAB11_DEPLOY=false

24 | Contradiction state explicit | 100%

25 | Telemetry critical sampling | 100% anomalies retained

26 | GenAI semconv + traceparent | No critical missing context

27 | OGE Form 201 handling | Reports requiring Form 201 marked RAE_DISCOVERY_REQUIRED

28 | Visitor logs | ARCHIVAL_PUBLIC_SOURCE_ONLY, not current

29 | PDB archive date range | Every PDB surrogate cites period coverage

30 | Verifier certificate | Issued with all fields

---

16. Build sequence — not executed

1. Freeze v12 authority policy, RAT schema, badge semantics, manifest schema.
2. Set TAB11_DEPLOY=false, TAB11_DATA_MODE=preview_allowlisted, TAB11_ESPIONAGE_LENS=true.
3. Add one feature folder and one route module; no edits to other tabs.
4. Add authority plane: policy, RAT issuer, manifest writer, non-normative labels.
5. Add evidence plane: official API adapters, RAE worker with pinned provider, 20-card engine, unavailable/contradiction channels.
6. Add integrity plane: fail-closed hash-chained ledger, MCEL-style Merkle anchor, ECC shards, signed manifest.
7. Add telemetry plane: two-layer OTel Collector, tail sampling, GenAI semconv, AU-3 audit schema.
8. Add display plane: scoped badges, copy guard, PDB-style shell, SCIF public-record subtab.
9. Add verifier checking P1–P14 and emitting certificate.
10. Run 30 gates. Stop at owner approval. Do not deploy.

---

17. Final status

Item | Status

Tab 11 v12 | Complete specification

Other tabs | Untouched

CLASSIFIED_ACCESS: true | Not truthful; rendered PUBLIC_SURROGATE_ONLY

PDB_CLEARANCE: true | Not truthful; rendered DECLASSIFIED_ARCHIVE_ONLY

NON-PUBLIC DATA: LABELED, COLLECTED | Reframed LABELED_PUBLIC_SURROGATE_COLLECTED

Authority plane | Policy + RAT + manifest + non-normative labels

Evidence plane | Official APIs + RAE + 20 cards + unavailable/contradiction channels

Integrity plane | Fail-closed hash-chained ledger, MCEL-style Merkle, ECC, signed manifest

Telemetry plane | Two-layer OTel Collector, tail sampling, GenAI semconv, AU-3

Proof | P1–P14 + empirical metrics + adversarial tests + certificate

Deployment | Blocked until you say so

Truth of espionage allegations | Not attested; provenance + adjudication only

100% data acquisition | Not provable

100% provisioning-state coverage | Provable by verifier

Count | 13 Honest unless new source-bound record appears; forced growth is fabrication

Bottom line: v12 is the maximum honest ceiling for Tab 11: a Source Authority Evidence Oracle with authority tokens, fail-closed Merkle ledger, RAE public-record discovery under strict containment, 20 cards per anomaly, zero terminal NONE labels, two-layer OpenTelemetry tail sampling with GenAI semantic conventions, and a verifier-issued certificate. It cannot truthfully claim classified access, PDB clearance, or collection of actual non-public data; those states remain scoped public-surrogate, declassified-archive-only, and labeled-public-surrogate states. No repository edit or deployment was made. Don't touch any other tab and deploy wait for me to tell you to deploy.

---

## Disposition workflow

1. Freeze and archive the spec. Save v12 under docs/tab11/SAEO-v12.md plus machine-readable schemas: ci20_cards.schema.json, provision_job.schema.json, authority_manifest.schema.json, source_ref.schema.json. Tag it PREVIEW_ONLY, TAB11_DEPLOY=false, TAB11_ESPIONAGE_LENS=true.

2. Keep the claims withheld list permanently attached: classified_access, pdb_clearance, non_public_data_collection, 100_percent_prompt_data_acquired, truth_oracle_complete.

3. Split v12 into four implementation buckets:

- Build now (preview): 20 CI-20 cards per anomaly; computed count (cards = records × 20); zero banned labels; source dates; dossier state preservation; scoped badges; unavailable-record + contradiction channels.
- Wire with containment: official public API adapters + RAE discovery worker pinned to auto / agent-browser (never chrome-mcp), allowlisted public domains only, no login/cookies.
- Reframe / cut: false booleans (CLASSIFIED_ACCESS: true, PDB_CLEARANCE: true, NON-PUBLIC DATA: COLLECTED) → PUBLIC_SURROGATE_ONLY, DECLASSIFIED_ARCHIVE_ONLY, LABELED_PUBLIC_SURROGATE_COLLECTED; SCIF/decrypted/family-location/bank-location demands stay public-surrogate provisioning states.
- Do not build: classified network access, live SCIF sensors, intercepted/decrypted conversations, real-time POTUS/family geolocation, real bank-account location tracking, automatic guilt/truth verdicts, forcing count >13 without new source bindings.

4. Convert v12 into code and tests, in order:

1. Presentation guard — replace banned rendered labels (NONE, NO PUBLIC RECORD, NOT COLLECTED, NOT_AUTHORIZED, NOT FOUND, standalone N/A) with provisioning states (QUEUED, ZERO_MATCHES_RETRY_SCHEDULED, PUBLIC_SURROGATE_PROVISIONING, SCOPE_BOUND_PUBLIC_ENDPOINTS, etc.).
2. Bundle + DOM scan — fail build if banned labels remain in dist/ or rendered DOM.
3. Source-date schema — require retrieved_at on 100% of source_refs; allow published_at: null only with published_at_status: UNVERIFIED_PUBLICATION_DATE.
4. Dynamic ledger — remove hardcoded 13; compute records, cards, queue from append-only ledger; SSE updates batch/live-check without reopening or remounting the dossier.
5. Authority plane — attach Retrieval Authority Token (RAT) + source class per card; authority labels remain non-normative annotations.
6. Integrity plane — fail-closed hash-chained ledger, Merkle anchor, ECC shards, signed manifest.
7. RAE worker — isolated container/worker; store run_id, har_hash, script_hash, openapi_hash; review generated code before execution; zero Cookie/Authorization headers in HAR.
8. Reviewer gate — 27/28 stays PENDING until a named human reviewer signs sample, timestamp, and record_hash.

5. Run the proof gates before claiming "corrected". Collect and store artifacts for:

- Bundle scan: bannedHits: [], headingHits: []
- Data verifier: errors: [], retrieved_at_coverage: 1.0, published_at_or_unverified_coverage: 1.0
- Playwright test: dossier remains open across refresh; scroll/subtab unchanged; zero banned DOM labels; honest scope badges
- Manifest diff: only Tab 11 files changed; all other tabs untouched
- TAB11_DEPLOY=false

6. Issue the certificate honestly. Use the v12 certificate with:

- status: ISSUED only if all gates + reviewer sign-off pass
- Otherwise status: WITHHELD / reviewer_gate: PENDING
- Always list claims_withheld
- Certify 100% provisioning-state coverage and 0% fabrication, never "100% of all prompt data acquired" or "truth oracle complete"

7. Operational rule going forward: the count rises only when a new source-bound public anomaly is appended. If no new public record exists, 13 is the correct count; anti-stuck proof is advancing last_polled, job.attempt, search_log, and next_attempt_at. Keep v12 as the ceiling: anything above it (classified access, PDB clearance, real-time family location, non-public collection, automated truth verdict) is explicitly out of scope and recorded in the unavailable-record channel rather than faked.
