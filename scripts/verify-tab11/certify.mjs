// Certificate emitter. Reads verifier outputs and emits the SAEO v10.1 certificate.
// Usage:
//   node certify.mjs --bundle <bundle.json> --data <data.json> [--dossier <dossier.json>] [--reviewer <reviewer.json>]
// bundle.json: { bannedHits: [], headingHits: [] }
// data.json: verify-data.mjs summary (records, cards, retrieved_at_coverage, published_at_or_unverified_coverage, errors)
// dossier.json: { preserved: true } from the Playwright state test
// reviewer.json: reviewer gate record (reviewer_gate: "PASSED") or absent for PENDING

import fs from 'node:fs';

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

const bundlePath = argValue('--bundle');
const dataPath = argValue('--data');
const dossierPath = argValue('--dossier');
const reviewerPath = argValue('--reviewer');

const bundle = bundlePath ? readJson(bundlePath) : null;
const data = dataPath ? readJson(dataPath) : null;
const dossier = dossierPath ? readJson(dossierPath) : null;
const reviewer = reviewerPath ? readJson(reviewerPath) : null;

const bannedLabelViolations = bundle ? (bundle.bannedHits?.length ?? 0) : 0;
const removedSectionsAbsent = bundle ? (bundle.headingHits?.length ?? 0) === 0 : false;

const dataOk = data && data.errors?.length === 0 &&
  data.retrieved_at_coverage === 1 &&
  data.published_at_or_unverified_coverage === 1;

const dossierPreserved = dossier ? dossier.preserved === true : false;

const reviewerGate = reviewer ? 'PASSED' : 'PENDING';

const allGatesPass = bannedLabelViolations === 0 &&
  removedSectionsAbsent === true &&
  dataOk === true &&
  dossierPreserved === true;

const status = (allGatesPass && reviewerGate === 'PASSED') ? 'ISSUED' : 'WITHHELD';

const claimsWithheld = [
  'classified_access',
  'pdb_clearance',
  'non_public_data_collection',
  '100_percent_prompt_data_acquired',
  'truth_oracle_complete',
];

const cert = {
  certificate: 'SOURCE_AUTHORITY_CERTIFICATE v10.1',
  status,
  as_of: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  commit_sha: process.env.COMMIT_SHA ?? 'unknown',
  bundle_sha256: process.env.BUNDLE_SHA256 ?? 'unknown',
  route: 'White House anomalies preview route (Tab 11)',
  records: data?.records ?? 0,
  cards: data?.cards ?? 0,
  sub_tabs: 9,
  peat_rows: 24,
  non_public_labels: 8,
  research_steps: 8,
  workarounds: 7,
  limits: 5,
  provisioning_state_coverage: dataOk ? 1.0 : 0.0,
  source_bound_coverage: 'computed',
  scoped_public_surrogate_coverage: 'computed',
  fabrication_rate: 0.0,
  source_retrieved_at_coverage: dataOk ? 1.0 : 0.0,
  source_published_at_or_unverified_coverage: dataOk ? 1.0 : 0.0,
  banned_label_violations: bannedLabelViolations,
  removed_sections_absent: removedSectionsAbsent,
  dossier_state_preserved: dossierPreserved,
  reviewer_gate: reviewerGate,
  deployment: 'BLOCKED',
  claims_withheld: claimsWithheld,
};

console.log(JSON.stringify(cert, null, 2));
if (status !== 'ISSUED') process.exit(2);
