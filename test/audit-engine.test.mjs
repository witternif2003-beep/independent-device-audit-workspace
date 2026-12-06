import test from "node:test";
import assert from "node:assert/strict";
import {
  BATTERY_NAME,
  DEVICE_TIER,
  FIELD_OFFICES,
  METRIC_CATALOG,
  REQUIRED_COLUMNS,
  buildReport,
  createChainedEvent,
  normalizeAuditRow,
  parseAuditInput,
  parseCsv,
  sealRecord,
  validateStandardsProfile,
  verifyIntegrity
} from "../lib/audit-engine.mjs";

const evidenceHash = `sha256:${"a".repeat(64)}`;

function validRow() {
  return {
    office: "Albany",
    state_or_territory: "NY",
    asset_id: "ASSET-TEST-01",
    device_id: "DEVICE-TEST-01",
    site: "North Yard, Unit 4",
    model: "Example Model",
    serial_hash: evidenceHash,
    hardware_class: "CONTROL UNIT",
    firmware_hash: evidenceHash,
    secure_boot_state: "VALID",
    tee_attestation_age: 10,
    last_calibration_date: "2026-01-15",
    operation_score: 100,
    malfunction_category: "NONE REPORTED",
    compromised_confidence: 0,
    exceeded_max_ceiling_metrics: [],
    forensic_deep_dive_20: METRIC_CATALOG.map((metric_name, index) => ({
      metric_id: `EE-${String(index + 1).padStart(2, "0")}`,
      metric_name,
      measured: { value: 1 },
      limit: { source: "Test fixture only", max_ceiling: 2 },
      uncertainty: 0.01,
      status: "pass",
      evidence_hash: evidenceHash,
      suspected_cause: null,
      confidence_pct: 90,
      severity: "noncritical"
    })),
    audit_status: "PASS_100",
    evidence_hash: evidenceHash,
    battery: BATTERY_NAME,
    designed_score: 100,
    device_tier: DEVICE_TIER
  };
}

function csvCell(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return `"${text.replaceAll('"', '""')}"`;
}

test("CSV parser preserves commas, quotes, and embedded newlines", () => {
  const row = validRow();
  row.site = "North Yard, Unit 4\nBuilding \"B\"";
  const csv = [
    REQUIRED_COLUMNS.join(","),
    REQUIRED_COLUMNS.map((column) => csvCell(row[column])).join(",")
  ].join("\r\n");

  const [parsed] = parseCsv(csv);
  assert.equal(parsed.site, row.site);
  assert.equal(JSON.parse(parsed.forensic_deep_dive_20).length, 20);
});

test("JSON import accepts a records envelope", () => {
  const parsed = parseAuditInput(JSON.stringify({ records: [validRow()] }), "json");
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].device_id, "DEVICE-TEST-01");
});

test("protocol profile derives metric status from measured values and retains source status", () => {
  const profile = validateStandardsProfile({
    profile_id: "OEM-FIXTURE",
    profile_version: "1.0",
    hardware_class: "CONTROL UNIT",
    standards: [{
      standard_id: "OEM-DS",
      revision: "A",
      authority: "OEM",
      source_ref: "Test fixture section 1",
      source_url: "https://example.com/oem-datasheet"
    }],
    metrics: METRIC_CATALOG.map((_, index) => ({
      metric_id: `EE-${String(index + 1).padStart(2, "0")}`,
      severity: index === 0 ? "critical" : "noncritical",
      weight: index === 0 ? 2 : 1,
      checks: [{
        measurement_path: "value",
        unit: "fixture-unit",
        standard_ref: "OEM-DS@A",
        pass_range: { min: 0, max: 1.5 },
        marginal_range: { min: 0, max: 2 }
      }]
    }))
  });
  const row = validRow();
  row.forensic_deep_dive_20[0].status = "fail";
  const normalized = normalizeAuditRow(row, 30, 0, profile);

  assert.equal(normalized.forensic_deep_dive_20[0].status, "pass");
  assert.equal(normalized.forensic_deep_dive_20[0].source_status, "fail");
  assert.equal(normalized.metric_status_mismatch, true);
  assert.equal(normalized.needs_review, true);
  assert.equal(normalized.standards_profile.profile_sha256, profile.profile_sha256);
});

test("derived status is PASS_100 only when all 20 points and trust checks pass", () => {
  const pass = normalizeAuditRow(validRow());
  assert.equal(pass.audit_status, "PASS_100");
  assert.equal(pass.weighted_anomaly_score, 0);

  const marginal = validRow();
  marginal.forensic_deep_dive_20[2].status = "marginal";
  assert.equal(normalizeAuditRow(marginal).audit_status, "DEGRADED");
  assert.equal(normalizeAuditRow(marginal).weighted_anomaly_score, 2.5);

  const unclassifiedFail = validRow();
  unclassifiedFail.forensic_deep_dive_20[0].status = "fail";
  assert.equal(normalizeAuditRow(unclassifiedFail).audit_status, "DEGRADED");

  const criticalFail = validRow();
  criticalFail.forensic_deep_dive_20[0].status = "fail";
  criticalFail.forensic_deep_dive_20[0].severity = "critical";
  assert.equal(normalizeAuditRow(criticalFail).audit_status, "FAIL");

  const staleTee = validRow();
  staleTee.tee_attestation_age = 31;
  assert.equal(normalizeAuditRow(staleTee).audit_status, "FAIL");

  const attestationMismatch = validRow();
  attestationMismatch.tee_attestation_state = "MISMATCH";
  assert.equal(normalizeAuditRow(attestationMismatch).audit_status, "FAIL");
});

test("metric weights are applied without replacing the source-reported confidence", () => {
  const record = validRow();
  record.forensic_deep_dive_20[0].status = "fail";
  record.forensic_deep_dive_20[0].weight = 9;
  record.compromised_confidence = 82;
  const normalized = normalizeAuditRow(record);

  assert.equal(normalized.weighted_anomaly_score, 32.143);
  assert.equal(normalized.confidence_band, "DEGRADED");
  assert.equal(normalized.compromised_confidence, 82);
  assert.equal(normalized.source_confidence_band, "HIGH_REQUIRES_CORROBORATION");
});

test("strict metric and evidence-hash validation rejects incomplete records", () => {
  const tooFewMetrics = validRow();
  tooFewMetrics.forensic_deep_dive_20.pop();
  assert.throws(() => normalizeAuditRow(tooFewMetrics), /exactly 20/);

  const badEvidence = validRow();
  badEvidence.forensic_deep_dive_20[4].evidence_hash = "sha256:...";
  assert.throws(() => normalizeAuditRow(badEvidence), /full sha256/);
});

test("hash chain and record links detect later modification", () => {
  const record = sealRecord({
    ...normalizeAuditRow(validRow()),
    import_id: "import-test-1",
    imported_at: "2026-02-01T00:00:00.000Z",
    source_file_sha256: evidenceHash
  });
  const event = createChainedEvent({
    import_id: "import-test-1",
    received_at: "2026-02-01T00:00:00.000Z",
    record_hashes: [record.record_sha256]
  }, "GENESIS");
  const store = { schema_version: 1, imports: [event], records: [record] };

  assert.equal(verifyIntegrity(store).valid, true);
  store.records[0].operation_score = 99;
  assert.equal(verifyIntegrity(store).valid, false);
});

test("office report keeps unpopulated user-supplied labels explicitly empty", () => {
  assert.equal(FIELD_OFFICES.length, 56);
  const report = buildReport({ schema_version: 1, imports: [], records: [] });
  assert.equal(report.offices.length, 56);
  assert.equal(report.offices.every((office) => office.status === "NO DATA"), true);
  assert.equal(report.summary.distinct_devices, 0);
});
