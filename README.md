# Independent Device Audit Workspace

An offline-first, full-stack prototype for validating authorized P1 / Tier-1 hardware audit exports and producing per-device, per-office, deployment, and provenance reports.

This is not an FBI or NSA system, is not affiliated with any government agency, and does not connect to the referenced public deployment. It contains no real asset data or findings. The latest user-supplied office scaffold contains 56 labels, includes San Juan, and excludes Washington, D.C.; that list is not independently verified against an official directory.

No verifiable "NSA admin protocol industry standard" was identified. This app does not claim to implement one or to be a certified forensic or evidence system.

## Target Monorepo Architecture

A detailed architecture specification for a production Turborepo monorepo (`/integrity-system`) separating the read-only dashboard UI, Fastify ingress gateway, stream processor, and Gimbl admin control plane is documented in [docs/target-monorepo-architecture.md](docs/target-monorepo-architecture.md).

## Public-Source Boundary

Public procurement notices and vendor case studies are not deployed-asset inventories. The official SAM.gov `Mobile Biometric Application RFI 01302025` is a Sources Sought notice describing requested Android/Windows biometric application capabilities, not an award or proof of deployed devices: <https://sam.gov/opp/fb8dd66f92b74f1ca59bafd1e18d4676/view>.

Paragon Micro's case-study page says it delivered 18,240 assets to 75 CONUS locations. That is a vendor-authored delivery claim and does not provide a device-level model/serial register: <https://www.paragonmicro.us/past-performance/>. No public procurement claims are preloaded into the audit database. Model names, quantities, contracts, or locations appear only if they are included in an imported source record, and are displayed as source-reported values.

The source-page material and the narrative IMU/ZURI values are not treated as evidence. No per-device values are present until a valid authorized export is imported.

## Run Locally

Requires Node.js 20 or newer. The web app has no third-party runtime dependencies. Python 3 is required only for the standalone transformer and Python tests.

```sh
npm start
npm test
```

Open `http://localhost:3000`. The local data store is written to `data/audit-store.json` with restrictive file permissions. Set `PORT`, `HOST`, `AUDIT_DATA_FILE`, `MAX_TEE_ATTESTATION_AGE`, or `CRITICAL_FAIL_COUNT` to override defaults. TEE freshness defaults to 30 days; the external critical-failure count defaults to zero.

The application has no user authentication, MFA, role-based access control, trusted timestamp service, external notarization, managed database, or encryption-at-rest configuration. Authorization is self-attested and is not validated. Do not upload classified, controlled, or sensitive operational data. Do not expose the server publicly or deploy it as a production evidence system without a security and records-management design.

## Deployment Gate

The local server is a standalone Node HTTP process that writes to a local JSON file. That file is not durable on Vercel serverless functions, and the local import API is not authenticated. `npm run build` uses Vite to produce static assets for a separate read-only Vercel adapter: reports contain the empty scaffold, while imports and live event streams are rejected. The full import workflow remains local. A writable production deployment needs authenticated access, durable protected storage, backup/retention policy, and a serverless-compatible persistence layer.

## Import Contract

The API accepts a CSV with a header row or a JSON array. JSON may also wrap the array under `devices`, `records`, or `audits`, and may include an optional `standards_profile` object. The device JSON Schema is available at `/schema.json`; the profile schema is available at `/standards-profile.schema.json`.

All 22 base fields are required:

`office`, `state_or_territory`, `asset_id`, `device_id`, `site`, `model`, `serial_hash`, `hardware_class`, `firmware_hash`, `secure_boot_state`, `tee_attestation_age`, `last_calibration_date`, `operation_score`, `malfunction_category`, `compromised_confidence`, `exceeded_max_ceiling_metrics`, `forensic_deep_dive_20`, `audit_status`, `evidence_hash`, `battery`, `designed_score`, `device_tier`.

The app retains only rows matching all scope filters: `device_tier=P1_TIER_1`, `battery=10_POINT_S_TIER_OMEGA_ADMIN_BATTERY`, and `designed_score=100`. It rejects a whole batch if any in-scope row fails validation. Exact duplicate source files and duplicate office/asset/device identities within a batch are rejected.

Each accepted row must contain exactly 20 ordered metric objects (`EE-01` through `EE-20`). Each metric requires `metric_name`, `measured` object, `limit` object, `status`, and a full `sha256:<64 hex characters>` evidence-hash field. Optional metric fields include `severity`, `weight`, `confidence_pct`, `uncertainty`, and `suspected_cause`. An omitted weight defaults to 1.0. Device and metric hash syntax is checked; referenced evidence bytes are not uploaded or independently hashed.

An optional JSON `standards_profile` makes evaluation protocol-specific for one exact `hardware_class`. It must identify standards by ID and revision with a source reference, and define measurement paths, units, pass/marginal ranges, severity, and weights for all 20 metrics. The server validates the profile, evaluates its ranges against the imported `measured` values, retains source metric statuses separately, and records the profile plus its hash in the import chain. It does not fetch or authenticate standards documents. No default numeric ceilings are supplied. Without a profile, the app uses source-provided metric statuses and limits.

Optional deployment/provenance fields include `deployment_status`, `contract_id`, `awardee`, `quantity_deployed`, `standards_basis`, and `procurement_source_url`. Only records explicitly marked `deployment_status=DEPLOYED` appear in the deployment register. Missing deployment state is `UNKNOWN`. Procurement fields remain source-reported claims and are not checked against SAM.gov, USAspending, or another external service. Exact building/room fields are not collected or displayed.

## Status and Confidence Semantics

- `PASS_100`: source operation score is 100, secure boot is `VALID`, TEE age is at or below the configured threshold, and all 20 imported metric statuses are `pass`.
- `FAIL`: secure boot is not `VALID`, TEE age is stale, optional TEE state is invalid/mismatched/revoked, an explicitly critical metric fails, or `CRITICAL_FAIL_COUNT` is nonzero.
- `DEGRADED`: other records that do not meet `PASS_100` and do not meet a `FAIL` condition.
- The derived status is calculated by this application and compared with the source `audit_status`; both values and any mismatch are retained.
- `weighted_anomaly_score` is `100 x sum(weight_i x status_i) / sum(weight_i)`, where pass is 0, marginal is 0.5, and fail is 1. A missing weight defaults to 1.0. The score is a screening index, not a probability or industry standard.
- Weighted score bands are `<5 LOW`, `5 to <40 DEGRADED`, `40 to 80 SUSPECT`, and `>80 CORROBORATION_REQUIRED`.
- `compromised_confidence` is kept as a separate source-reported value and used for sorting. Its `>=80` band is labeled `HIGH_REQUIRES_CORROBORATION`; no band establishes compromise.

The application does not independently derive electrical limits from generic standards. Actual thresholds, uncertainty, and criticality must be selected for the specific device from applicable OEM documentation and standards by a qualified auditor. The imported `operation_score` is not recalculated from ten independent battery-result objects because those ten point-level results are not part of the required base schema.

## Deployment View

The deployment register counts only imported rows explicitly marked `DEPLOYED`. It groups those rows by office and hardware class and displays optional contract provenance. It does not infer that an award or RFI resulted in delivery, that a model is currently in service, or that a device is P1/Tier-1. Room-level physical locations are intentionally excluded. Per-office and per-device fields remain empty until an authorized export supplies them.

The app maps generic hardware classes to relevant EE metrics, but does not seed named FBI hardware models or quantities. The office list is a reporting scaffold supplied in the request, not evidence that assets are present at those locations.

## Transformer

`transform_p1_audit.py` is the standard-library unattended CSV transformer. It filters P1/Tier-1 rows using the exact battery and designed-score fields, validates the 20 metric objects and evidence-hash syntax, recalculates status, sorts exceptions by source-reported confidence, and writes:

- `p1_tier1_devices_not_100_sorted.json`
- `p1_tier1_per_office_summary.json` with the 56 supplied office labels

Run with `python3 transform_p1_audit.py`. Override `P1_AUDIT_INPUT`, `P1_AUDIT_OUT_DEVICES`, `P1_AUDIT_OUT_OFFICES`, `MAX_TEE_ATTESTATION_AGE`, and `CRITICAL_FAIL_COUNT` as needed. Set `P1_AUDIT_STANDARDS_PROFILE` to a JSON profile file to derive metric statuses from its hardware-class limits; otherwise, source metric statuses are retained. It creates no sample records and exits without generating outputs if the source CSV or supplied profile is invalid.

## Provenance

For each accepted import, the server calculates a SHA-256 digest over the uploaded file bytes, hashes each normalized record, and appends an event linked to the previous event hash. The report rechecks event links and record hashes before allowing exports. The authorization reference and scope note are self-attested metadata.

This local hash chain is tamper-evident only relative to a preserved copy of its prior state. It does not establish source authenticity, authorization, physical device identity, measurement correctness, trusted time, or non-repudiation. A production evidence system needs independently controlled identities, signed source records, secure time, immutable storage, external hash anchoring, and documented chain-of-custody procedures.

## Endpoints

- `GET /api/health` reports mode and configured local limitations.
- `GET /api/events` streams aggregate notifications only when a validated local import commits; it does not collect device telemetry or replay a live sensor feed.
- `GET /api/report` returns latest device snapshots, the 56 office scaffold, explicit deployment records, and integrity status.
- `POST /api/import` accepts a raw CSV or JSON file body plus authorization-reference headers; it is same-origin and requires an explicit self-attestation header.
- `GET /api/export?kind=devices` downloads the not-100 JSON report.
- `GET /api/export?kind=devices-csv` downloads the not-100 CSV report.
- `GET /api/export?kind=offices` downloads per-office summaries.
- `GET /api/export?kind=deployments` downloads only explicitly deployed records.
- `GET /api/export?kind=deployed-not-100` downloads only explicitly deployed exception records.
- `GET /api/export?kind=deployment-coverage` downloads office/class deployment summaries.
- `GET /api/export?kind=report` downloads the complete report.

No network scanning, exploit execution, live telemetry collection, public-source enrichment, room-level location enumeration, or government-data connection is implemented.
