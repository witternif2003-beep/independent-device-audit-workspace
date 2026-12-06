# Protocol-Specific Research and Data Completeness Plan

## Scope

This is an application-level evidence workflow, not an official FBI, NSA, or government protocol. No global prompt or agency authority is changed. The live Vercel site is read-only; it does not collect telemetry or populate assets from public web pages.

Device-level inventory and findings may be populated only from a complete export supplied by an authorized asset owner or auditor. Public procurement information can establish that a requirement or award exists, but does not establish that a particular device was delivered, remains deployed, or is present at a named site.

## Source Hierarchy

1. Authorized asset inventory: owner-controlled CMDB / asset-management export with written scope approval. This is the source for device ID, asset ID, deployment state, office, site, model, serial hash, and procurement linkage.
2. Device trust records: OEM serial and firmware provenance, measured-boot / TEE evidence, signed firmware manifests, and secure-element records.
3. Electrical and physical measurements: calibrated instrument output, instrument make/model and calibration certificate, test procedure, environmental conditions, units, uncertainty, and hashed raw artifact.
4. Acceptance limits: the exact applicable OEM document or named standards-body publication, including identifier, revision/date, clause/table, unit, and test conditions. Do not substitute a generic limit for an OEM-specific requirement.
5. Procurement context: official SAM.gov / USAspending contract and opportunity records. Store the record type (RFI, sources sought, IDIQ, task order, award, or delivery evidence) and source reference. Keep vendor case studies labeled as vendor claims.
6. Narrative, incident prose, or unreferenced technical claims: leads for human review only. They are not accepted as measurements, compromise findings, or deployed-device records.

"Imperial source authority" is not a verifiable standards authority. Use OEM documentation and applicable IEC, IEEE, MIL-STD, CISPR/FCC, NIST, or FIPS publications with precise revisions and clauses.

## Field-to-Source Map

| Data group | Source of record | Validation rule |
| --- | --- | --- |
| Device identity and location | Authorized asset export | Required fields; location is not inferred from a contract or a public office list |
| Firmware, secure boot, TEE | Signed OEM / platform attestation records | Preserve source hash, age, algorithm, and verification result |
| Operation score | Authorized device audit | Kept as source-reported; this app does not reconstruct ten missing battery observations |
| EE-01 through EE-20 | Calibrated test artifacts | Numeric reading, unit, limit, uncertainty, method, timestamp, and evidence hash |
| Standards profile | Authorized auditor's profile file | Exact document ID/revision/clause, hardware-class match, numeric pass/marginal bands, severity, and weight |
| Procurement provenance | Official award / task-order / delivery record | Procurement is linked to a device only through an owner-provided contract ID; award alone does not prove deployment |
| Compromise confidence | Authorized source record | Preserved and labeled source-reported; not treated as a probability or automatic compromise finding |

## Standards Profile Workflow

The device export may include `standards_profile` in its JSON envelope. A profile targets one exact hardware class and defines all 20 metrics. Each metric has one or more measurement paths, units, pass and marginal ranges, a positive weight, criticality, and a reference to a declared standard source. A standard source includes an ID, revision, authority, clause/document reference, and optional HTTPS URL and SHA-256.

When a profile is present, the engine checks numeric `measured` values against its ranges and records the profile ID, revision, profile hash, source status, and each measurement comparison. Values outside the marginal range become `fail`; values inside the marginal but outside the pass range become `marginal`. Without a profile, the application retains the imported metric statuses. It never fetches a standard automatically, guesses a limit, or equates a source label with independent verification.

## Completeness and Missing Values

Missing data must not be silently omitted to make a report appear complete. The 56 supplied office labels remain in the report; each with no accepted audit row is `NO DATA`. Optional deployment state is `UNKNOWN` until explicitly supplied. An absent standard profile means source statuses are retained. Invalid required fields reject the batch atomically. Out-of-scope rows are counted separately.

Do not transform `NO DATA`, `UNKNOWN`, `NOT APPLICABLE`, or `PENDING REVIEW` into a pass, a zero score, or an inferred finding. Distinguish those states in exports and preserve the reason for each unresolved field.

## Import and Review Sequence

1. Obtain written authorization for the asset owner, sites, hardware scope, permitted collection, retention, and reporting audience.
2. Export the authorized audit population and keep the original file and referenced measurement artifacts in approved storage.
3. Calculate and preserve source-file hashes; validate the base schema and the optional exact-class standards profile.
4. Reconcile IDs and procurement links against owner records. Do not infer deployed counts or locations from an RFI, IDIQ ceiling, vendor case study, or generic equipment list.
5. Review computed status, source-status mismatch, metric-level anomalies, uncertainty, and confidence bands with a qualified auditor.
6. Import the validated batch, verify the local event chain, and export the device and office reports for a second-person review.
7. Preserve an independently controlled copy of the source hash and report manifest. The local JSON hash chain is not external notarization or a trusted timestamp.

## Public-Source Examples and Limits

- The SAM.gov Mobile Biometric Application RFI is a Sources Sought / market-research notice describing a requested capability, not proof of an awarded or deployed hardware population: <https://sam.gov/opp/fb8dd66f92b74f1ca59bafd1e18d4676/view>.
- Paragon Micro's FBI emergency-technology page is a vendor-authored case study. It may be recorded as vendor-reported delivery context, but it is not a device-level model/serial inventory: <https://www.paragonmicro.us/past-performance/>.
- The public STEAL vehicle listing is an IDIQ / contract-vehicle record. A contract vehicle or ceiling is not proof that particular devices were delivered to a specific field office: <https://govtribe.com/award/federal-vehicle/fbi-strategic-tactical-equipment-and-logistics-steal>.

These references are not loaded into the device register. No field-office device IDs, hardware models, quantities, firmware hashes, room locations, scores, or compromise findings are seeded from them.

## Deployment Boundary

The Vercel deployment is a read-only preview with an empty report. Its import and event endpoints are disabled. The local full-stack server is a development prototype without authentication or managed persistence; it must not be used for classified, controlled, or production incident data.
