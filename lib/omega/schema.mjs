/**
 * Fail-closed contract for a sealed authority evidence packet.
 *
 * Only immutable authority facts are sealed. Disposition (status, severity,
 * EPSS) is derived at read time and never enters the hash, so the chain stays
 * deterministic across days and instances.
 *
 * Unknown keys are rejected, every field is required, enums are closed.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CVE = /^CVE-\d{4}-\d{4,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const CWE = /^CWE-\d{1,4}$/;

export const EVIDENCE_FIELDS = {
  schema_version: (v) => v === "omega.evidence/2",
  record_id: (v) => typeof v === "string" && UUID.test(v),
  source_authority: (v) => typeof v === "string" && /^AUTH-[A-Z0-9-]{2,40}$/.test(v),
  catalog_version: (v) => typeof v === "string" && v.length > 0 && v.length <= 40,
  catalog_released: (v) => typeof v === "string" && v.length > 0 && v.length <= 40,
  cve_id: (v) => typeof v === "string" && CVE.test(v),
  vendor: (v) => typeof v === "string" && v.length > 0 && v.length <= 120,
  product: (v) => typeof v === "string" && v.length > 0 && v.length <= 160,
  hardware_class: (v) => ["SERVER", "ENDPOINT", "NETWORK", "IOT"].includes(v),
  date_added: (v) => typeof v === "string" && DATE.test(v),
  due_date: (v) => typeof v === "string" && DATE.test(v),
  ransomware_use: (v) => ["Known", "Unknown", "No"].includes(v),
  forensic_triage: (v) => ["Yes", "No"].includes(v),
  cwes: (v) => Array.isArray(v) && v.length <= 8 && v.every((c) => typeof c === "string" && CWE.test(c)),
  advisory_title: (v) => typeof v === "string" && v.length > 0 && v.length <= 300,
  evidence_digest: (v) => typeof v === "string" && HEX64.test(v),
};

export const MAX_EVIDENCE_BYTES = 16 * 1024;

export function validateEvidence(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: ["payload must be an object"] };
  }
  for (const key of Object.keys(input)) {
    if (!(key in EVIDENCE_FIELDS)) errors.push(`unexpected field: ${key}`);
  }
  for (const [key, check] of Object.entries(EVIDENCE_FIELDS)) {
    if (!(key in input)) {
      errors.push(`missing field: ${key}`);
      continue;
    }
    let valid = false;
    try {
      valid = check(input[key]);
    } catch {
      valid = false;
    }
    if (!valid) errors.push(`invalid field: ${key}`);
  }
  const size = JSON.stringify(input).length;
  if (size > MAX_EVIDENCE_BYTES) errors.push(`payload exceeds ${MAX_EVIDENCE_BYTES} bytes`);
  return { ok: errors.length === 0, errors, bytes: size };
}
