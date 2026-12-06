import { createHash } from "node:crypto";

export const BATTERY_NAME = "10_POINT_S_TIER_OMEGA_ADMIN_BATTERY";
export const DEVICE_TIER = "P1_TIER_1";
export const REQUIRED_COLUMNS = Object.freeze([
  "office",
  "state_or_territory",
  "asset_id",
  "device_id",
  "site",
  "model",
  "serial_hash",
  "hardware_class",
  "firmware_hash",
  "secure_boot_state",
  "tee_attestation_age",
  "last_calibration_date",
  "operation_score",
  "malfunction_category",
  "compromised_confidence",
  "exceeded_max_ceiling_metrics",
  "forensic_deep_dive_20",
  "audit_status",
  "evidence_hash",
  "battery",
  "designed_score",
  "device_tier"
]);

export const METRIC_CATALOG = Object.freeze([
  "DC rail accuracy / load regulation",
  "Ripple and noise (mVpp)",
  "Transient load response",
  "PDN / decoupling impedance vs frequency",
  "Ground bounce / return path",
  "Clock jitter / phase noise",
  "Signal eye / rise-time margin",
  "Crosstalk NEXT/FEXT / bit-error rate",
  "Impedance / reflection / TDR",
  "Connector / contact resistance / insertion loss",
  "Battery / supercap ESR / capacity",
  "Thermal imaging / hotspot / delta-T",
  "Thermal / power cycling",
  "EMI emissions / susceptibility",
  "ESD / transient immunity",
  "PCB / solder integrity",
  "Semiconductor curve trace / leakage",
  "ADC / DAC linearity",
  "Sensor calibration / drift / Allan deviation",
  "Secure-element / measured-boot interface"
]);

export const VULN_AUDIT_MAPPINGS = Object.freeze([
  { finding: "VULN-01 DOM / log injection", battery_points: [10], metric_ids: ["EE-08", "EE-10"], focus: "Telemetry integrity and connector/contact evidence" },
  { finding: "VULN-03 TOCTOU race", battery_points: [4, 6], metric_ids: ["EE-03", "EE-06"], focus: "Transient response and clock stability" },
  { finding: "VULN-04 resource exhaustion", battery_points: [5, 10], metric_ids: ["EE-12"], focus: "Thermal hotspot and derating evidence" },
  { finding: "VULN-05 TEE attestation", battery_points: [1, 10], metric_ids: ["EE-20", "EE-01"], focus: "Measured-boot interface and rail integrity" },
  { finding: "VULN-06 sensor / oracle integrity", battery_points: [9], metric_ids: ["EE-19"], focus: "Calibration, drift, and Allan deviation" }
]);

export const BATTERY_POINTS = Object.freeze([
  "Identity and chain of custody",
  "DC power-rail accuracy",
  "Ripple, noise, and transients",
  "Clock, timing, and jitter",
  "Thermal integrity",
  "EMI / EMC / ESD immunity",
  "Signal integrity",
  "Memory and storage integrity",
  "Sensor / actuator calibration",
  "Defensive firmware and telemetry integrity"
]);

export const FIELD_OFFICES = Object.freeze([
  ["Albany", "NY"], ["Albuquerque", "NM"], ["Anchorage", "AK"], ["Atlanta", "GA"],
  ["Baltimore", "MD"], ["Birmingham", "AL"], ["Boston", "MA"], ["Buffalo", "NY"],
  ["Charlotte", "NC"], ["Chicago", "IL"], ["Cincinnati", "OH"], ["Cleveland", "OH"],
  ["Columbia", "SC"], ["Dallas", "TX"], ["Denver", "CO"], ["Detroit", "MI"],
  ["El Paso", "TX"], ["Honolulu", "HI"], ["Houston", "TX"], ["Indianapolis", "IN"],
  ["Jackson", "MS"], ["Jacksonville", "FL"], ["Kansas City", "MO"], ["Knoxville", "TN"],
  ["Las Vegas", "NV"], ["Little Rock", "AR"], ["Los Angeles", "CA"], ["Louisville", "KY"],
  ["Memphis", "TN"], ["Miami", "FL"], ["Milwaukee", "WI"], ["Minneapolis", "MN"],
  ["Mobile", "AL"], ["New Haven", "CT"], ["New Orleans", "LA"], ["New York", "NY"],
  ["Newark", "NJ"], ["Norfolk", "VA"], ["Oklahoma City", "OK"], ["Omaha", "NE"],
  ["Philadelphia", "PA"], ["Phoenix", "AZ"], ["Pittsburgh", "PA"], ["Portland", "OR"],
  ["Richmond", "VA"], ["Sacramento", "CA"], ["Salt Lake City", "UT"], ["San Antonio", "TX"],
  ["San Diego", "CA"], ["San Francisco", "CA"], ["San Juan", "PR"], ["Seattle", "WA"],
  ["Springfield", "IL"], ["St. Louis", "MO"], ["Tampa", "FL"], ["Wichita", "KS"]
].map(([office, state_or_territory]) => Object.freeze({ office, state_or_territory })));

export class AuditInputError extends Error {
  constructor(message, issues = []) {
    super(message);
    this.name = "AuditInputError";
    this.issues = issues;
  }
}

export function sha256(value) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(String(value), "utf8");
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

export function canonicalize(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value === undefined ? null : value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(",")}]`;
  }
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`).join(",")}}`;
}

function hashObject(value) {
  return sha256(canonicalize(value));
}

function parseCsvMatrix(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (inQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      inQuotes = true;
    } else if (character === '"') {
      throw new AuditInputError("CSV contains an unexpected quote in an unquoted field.");
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      field = "";
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
    } else {
      field += character;
    }
  }

  if (inQuotes) throw new AuditInputError("CSV contains an unterminated quoted field.");
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((value) => value.length > 0)) rows.push(row);
  }
  return rows;
}

export function parseCsv(text) {
  const matrix = parseCsvMatrix(text.replace(/^\uFEFF/, ""));
  if (matrix.length < 2) throw new AuditInputError("CSV must contain a header and at least one data row.");

  const headers = matrix[0].map((header) => header.trim());
  const emptyHeaders = headers.some((header) => !header);
  const duplicates = headers.filter((header, index) => headers.indexOf(header) !== index);
  const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
  if (emptyHeaders || duplicates.length || missing.length) {
    const detail = [
      missing.length ? `Missing required columns: ${missing.join(", ")}` : "",
      duplicates.length ? `Duplicate columns: ${[...new Set(duplicates)].join(", ")}` : "",
      emptyHeaders ? "Headers cannot be empty." : ""
    ].filter(Boolean).join(" ");
    throw new AuditInputError(detail);
  }

  const issues = [];
  const records = [];
  for (let index = 1; index < matrix.length; index += 1) {
    const values = matrix[index];
    if (values.length !== headers.length) {
      issues.push(`CSV row ${index + 1} has ${values.length} values; expected ${headers.length}.`);
      continue;
    }
    records.push(Object.fromEntries(headers.map((header, column) => [header, values[column]])));
  }
  if (issues.length) throw new AuditInputError("CSV row widths do not match the header.", issues.slice(0, 50));
  return records;
}

export function parseAuditInput(text, format) {
  if (format === "csv") return { rows: parseCsv(text), standards_profile: null };
  if (format !== "json") throw new AuditInputError("Only CSV and JSON audit exports are supported.");

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new AuditInputError("JSON could not be parsed.");
  }
  const records = Array.isArray(parsed)
    ? parsed
    : parsed && Array.isArray(parsed.devices)
      ? parsed.devices
      : parsed && Array.isArray(parsed.records)
        ? parsed.records
        : parsed && Array.isArray(parsed.audits)
          ? parsed.audits
          : null;
  if (!records) throw new AuditInputError("JSON must be an array or contain a devices, records, or audits array.");
  const standards_profile = Array.isArray(parsed) ? null : parsed.standards_profile ?? null;
  if (standards_profile !== null && (!standards_profile || typeof standards_profile !== "object" || Array.isArray(standards_profile))) {
    throw new AuditInputError("standards_profile must be a JSON object.");
  }
  return { rows: records, standards_profile };
}

function normalizeRange(range, label) {
  if (!range || typeof range !== "object" || Array.isArray(range)) throw new Error(`${label} must be an object.`);
  const min = range.min === null || range.min === undefined ? null : Number(range.min);
  const max = range.max === null || range.max === undefined ? null : Number(range.max);
  if (min === null && max === null) throw new Error(`${label} must define min, max, or both.`);
  if ((min !== null && !Number.isFinite(min)) || (max !== null && !Number.isFinite(max)) || (min !== null && max !== null && min > max)) {
    throw new Error(`${label} has invalid numeric bounds.`);
  }
  return { min, max };
}

export function validateStandardsProfile(profile) {
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) throw new Error("Standards profile must be an object.");
  const profile_id = requiredText(profile, "profile_id");
  const profile_version = requiredText(profile, "profile_version");
  const hardware_class = requiredText(profile, "hardware_class");
  if (hardware_class === "*") throw new Error("Standards profiles must target one explicit hardware_class; wildcard profiles are not accepted.");

  if (!Array.isArray(profile.standards) || !profile.standards.length) throw new Error("Standards profile must list at least one standards source.");
  const standards = profile.standards.map((standard) => {
    if (!standard || typeof standard !== "object" || Array.isArray(standard)) throw new Error("Each standards source must be an object.");
    const standard_id = requiredText(standard, "standard_id");
    const revision = requiredText(standard, "revision");
    const authority = requiredText(standard, "authority");
    if (!["OEM", "IEC", "IEEE", "MIL-STD", "CISPR", "FCC", "NIST", "FIPS", "OTHER"].includes(authority.toUpperCase())) {
      throw new Error(`${standard_id}@${revision} authority is not a supported category.`);
    }
    const source_ref = requiredText(standard, "source_ref");
    const standard_ref = `${standard_id}@${revision}`;
    const source_url = standard.source_url === null || standard.source_url === undefined || standard.source_url === ""
      ? ""
      : String(standard.source_url).trim();
    if (source_url) {
      let parsedUrl;
      try {
        parsedUrl = new URL(source_url);
      } catch {
        throw new Error(`${standard_ref} source_url must be a valid HTTPS URL.`);
      }
      if (parsedUrl.protocol !== "https:") throw new Error(`${standard_ref} source_url must use HTTPS.`);
    }
    const source_sha256 = standard.source_sha256 ? validSha256(standard.source_sha256, `${standard_ref}.source_sha256`) : "";
    return { standard_id, revision, authority: authority.toUpperCase(), source_ref, source_url, source_sha256, standard_ref };
  });
  const standardRefs = new Set(standards.map((standard) => standard.standard_ref));
  if (standardRefs.size !== standards.length) throw new Error("Standards profile contains duplicate standard_id/revision references.");

  if (!Array.isArray(profile.metrics) || profile.metrics.length !== 20) {
    throw new Error("Standards profile must define all 20 metrics in EE-01 through EE-20 order.");
  }
  const metrics = profile.metrics.map((metric, index) => {
    if (!metric || typeof metric !== "object" || Array.isArray(metric)) throw new Error(`Standards metric ${index + 1} must be an object.`);
    const expectedId = `EE-${String(index + 1).padStart(2, "0")}`;
    const metric_id = requiredText(metric, "metric_id").toUpperCase();
    if (metric_id !== expectedId) throw new Error(`Expected ${expectedId} in standards profile position ${index + 1}.`);
    const severity = requiredText(metric, "severity").toLowerCase();
    if (!["critical", "noncritical"].includes(severity)) throw new Error(`${metric_id} severity must be critical or noncritical.`);
    const weight = numeric(metric, "weight", { min: 0.000001, max: 1000 });
    if (!Array.isArray(metric.checks) || !metric.checks.length) throw new Error(`${metric_id} must define one or more measurement checks.`);
    const checks = metric.checks.map((check, checkIndex) => {
      if (!check || typeof check !== "object" || Array.isArray(check)) throw new Error(`${metric_id} check ${checkIndex + 1} must be an object.`);
      const measurement_path = requiredText(check, "measurement_path");
      if (!/^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)*$/.test(measurement_path)) {
        throw new Error(`${metric_id} measurement_path contains unsupported characters.`);
      }
      if (measurement_path.split(".").some((segment) => ["__proto__", "constructor", "prototype"].includes(segment))) {
        throw new Error(`${metric_id} measurement_path contains a forbidden property name.`);
      }
      const unit = requiredText(check, "unit");
      const standard_ref = requiredText(check, "standard_ref");
      if (!standardRefs.has(standard_ref)) throw new Error(`${metric_id} refers to an undeclared standard ${standard_ref}.`);
      const pass_range = normalizeRange(check.pass_range, `${metric_id} pass_range`);
      const marginal_range = normalizeRange(check.marginal_range, `${metric_id} marginal_range`);
      if (pass_range.min !== null && marginal_range.min !== null && marginal_range.min > pass_range.min) {
        throw new Error(`${metric_id} marginal minimum must include the pass range.`);
      }
      if (pass_range.max !== null && marginal_range.max !== null && marginal_range.max < pass_range.max) {
        throw new Error(`${metric_id} marginal maximum must include the pass range.`);
      }
      return { measurement_path, unit, standard_ref, pass_range, marginal_range };
    });
    return { metric_id, severity, weight, checks };
  });

  const normalized = { profile_id, profile_version, hardware_class, standards, metrics };
  return { ...normalized, profile_sha256: hashObject(normalized) };
}

function readMeasurementPath(measured, measurementPath, metricId) {
  let current = measured;
  for (const segment of measurementPath.split(".")) {
    if (!current || typeof current !== "object" || !Object.hasOwn(current, segment)) {
      throw new Error(`${metricId} is missing measured.${measurementPath} required by the standards profile.`);
    }
    current = current[segment];
  }
  const value = Number(current);
  if (current === null || current === undefined || String(current).trim() === "" || !Number.isFinite(value)) {
    throw new Error(`${metricId} measured.${measurementPath} must be a finite number.`);
  }
  return value;
}

function withinRange(value, range) {
  return (range.min === null || value >= range.min) && (range.max === null || value <= range.max);
}

function applyStandardsProfile(metrics, hardwareClass, profile) {
  if (!profile) return { metrics, profile_metadata: null };
  if (hardwareClass.trim().toLowerCase() !== profile.hardware_class.trim().toLowerCase()) {
    throw new Error(`Standards profile targets '${profile.hardware_class}', but row hardware_class is '${hardwareClass}'.`);
  }
  const rules = new Map(profile.metrics.map((metric) => [metric.metric_id, metric]));
  const evaluated = metrics.map((metric) => {
    const rule = rules.get(metric.metric_id);
    const source_status = metric.status;
    const measurement_evaluations = rule.checks.map((check) => {
      const value = readMeasurementPath(metric.measured, check.measurement_path, metric.metric_id);
      const status = withinRange(value, check.pass_range)
        ? "pass"
        : withinRange(value, check.marginal_range)
          ? "marginal"
          : "fail";
      return { ...check, measured_value: value, status };
    });
    const status = measurement_evaluations.some((check) => check.status === "fail")
      ? "fail"
      : measurement_evaluations.some((check) => check.status === "marginal")
        ? "marginal"
        : "pass";
    return {
      ...metric,
      source_status,
      status,
      severity: rule.severity,
      weight: rule.weight,
      weight_source: `profile ${profile.profile_id}@${profile.profile_version}`,
      standards_profile_id: profile.profile_id,
      standards_profile_version: profile.profile_version,
      measurement_evaluations
    };
  });
  return {
    metrics: evaluated,
    profile_metadata: {
      profile_id: profile.profile_id,
      profile_version: profile.profile_version,
      hardware_class: profile.hardware_class,
      profile_sha256: profile.profile_sha256
    }
  };
}

function requiredText(row, key) {
  const value = row[key];
  if (value === null || value === undefined || String(value).trim() === "") {
    throw new Error(`Required field '${key}' is empty.`);
  }
  return String(value).trim();
}

function numeric(row, key, { min = -Infinity, max = Infinity } = {}) {
  const value = row[key];
  if (value === null || value === undefined || String(value).trim() === "") {
    throw new Error(`Required numeric field '${key}' is empty.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`Field '${key}' must be a number from ${min} to ${max}.`);
  }
  return parsed;
}

function validSha256(value, label) {
  const text = requiredText({ [label]: value }, label);
  if (!/^sha256:[a-f0-9]{64}$/i.test(text)) {
    throw new Error(`Field '${label}' must be a full sha256:<64 hex characters> value.`);
  }
  return text.toLowerCase();
}

function parseMetrics(value) {
  let metrics = value;
  if (typeof metrics === "string") {
    try {
      metrics = JSON.parse(metrics);
    } catch {
      throw new Error("Field 'forensic_deep_dive_20' must be valid JSON.");
    }
  }
  if (!Array.isArray(metrics) || metrics.length !== 20) {
    throw new Error("Field 'forensic_deep_dive_20' must contain exactly 20 metric objects.");
  }

  const seen = new Set();
  return metrics.map((metric, index) => {
    if (!metric || typeof metric !== "object" || Array.isArray(metric)) {
      throw new Error(`Forensic metric ${index + 1} must be an object.`);
    }
    const metricId = requiredText(metric, "metric_id").toUpperCase();
    const expectedId = `EE-${String(index + 1).padStart(2, "0")}`;
    if (metricId !== expectedId || seen.has(metricId)) {
      throw new Error(`Forensic metrics must appear once each in order EE-01 through EE-20; expected ${expectedId}.`);
    }
    seen.add(metricId);

    const status = requiredText(metric, "status").toLowerCase();
    if (!["pass", "marginal", "fail"].includes(status)) {
      throw new Error(`${metricId} status must be pass, marginal, or fail.`);
    }
    const measured = metric.measured;
    const limit = metric.limit;
    if (!measured || typeof measured !== "object" || Array.isArray(measured)) {
      throw new Error(`${metricId} measured must be an object.`);
    }
    if (!limit || typeof limit !== "object" || Array.isArray(limit)) {
      throw new Error(`${metricId} limit must be an object.`);
    }
    const severityValue = metric.severity ?? (metric.critical === true ? "critical" : metric.critical === false ? "noncritical" : "unclassified");
    const severity = String(severityValue).toLowerCase();
    if (!["critical", "noncritical", "unclassified"].includes(severity)) {
      throw new Error(`${metricId} severity must be critical, noncritical, or unclassified.`);
    }
    const confidence = metric.confidence_pct === null || metric.confidence_pct === undefined || metric.confidence_pct === ""
      ? null
      : Number(metric.confidence_pct);
    if (confidence !== null && (!Number.isFinite(confidence) || confidence < 0 || confidence > 100)) {
      throw new Error(`${metricId} confidence_pct must be from 0 to 100 or null.`);
    }
    const hasExplicitWeight = metric.weight !== null && metric.weight !== undefined && metric.weight !== "";
    const weight = hasExplicitWeight ? Number(metric.weight) : 1;
    if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) {
      throw new Error(`${metricId} weight must be greater than 0 and no more than 1000.`);
    }

    return {
      metric_id: metricId,
      metric_name: requiredText(metric, "metric_name"),
      measured,
      limit,
      uncertainty: metric.uncertainty ?? null,
      status,
      evidence_hash: validSha256(metric.evidence_hash, `${metricId}.evidence_hash`),
      suspected_cause: metric.suspected_cause ?? null,
      confidence_pct: confidence,
      severity,
      weight,
      weight_source: hasExplicitWeight ? "source" : "equal-weight default"
    };
  });
}

function parseExceededMetrics(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (value !== null && value !== undefined && typeof value !== "string") {
    throw new Error("Field 'exceeded_max_ceiling_metrics' must be a string or array.");
  }
  const text = String(value ?? "").trim();
  if (!text) return [];
  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
    } catch {
      throw new Error("Field 'exceeded_max_ceiling_metrics' contains invalid JSON.");
    }
  }
  return text.split(/[;,|]/).map((item) => item.trim()).filter(Boolean);
}

function sourceConfidenceBand(value) {
  if (value < 5) return "LOW";
  if (value < 40) return "DEGRADED";
  if (value < 80) return "SUSPECT";
  return "HIGH_REQUIRES_CORROBORATION";
}

export function deriveAuditStatus({
  operation_score,
  secure_boot_state,
  tee_attestation_age,
  tee_attestation_state = "UNKNOWN",
  metrics,
  critical_fail_count = 0
}, maxTeeAge = 30, externalCriticalFailCount = 0) {
  const criticalFailures = metrics.filter((metric) => metric.status === "fail" && metric.severity === "critical").length
    + critical_fail_count
    + externalCriticalFailCount;
  const invalidTee = ["INVALID", "MISMATCH", "REVOKED", "FAIL"].includes(tee_attestation_state);
  if (secure_boot_state !== "VALID" || tee_attestation_age > maxTeeAge || invalidTee || criticalFailures > 0) return "FAIL";
  if (operation_score === 100 && metrics.every((metric) => metric.status === "pass")) return "PASS_100";
  return "DEGRADED";
}

export function normalizeAuditRow(row, maxTeeAge = 30, externalCriticalFailCount = 0, standardsProfile = null) {
  if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Each audit row must be an object.");

  const device_tier = requiredText(row, "device_tier");
  const battery = requiredText(row, "battery");
  const designed_score = numeric(row, "designed_score", { min: 0, max: 100 });
  const hardware_class = requiredText(row, "hardware_class");
  const operation_score = numeric(row, "operation_score", { min: 0, max: 100 });
  const compromised_confidence = numeric(row, "compromised_confidence", { min: 0, max: 100 });
  const tee_attestation_age = numeric(row, "tee_attestation_age", { min: 0, max: 1_000_000 });
  const secure_boot_state = requiredText(row, "secure_boot_state").toUpperCase();
  const tee_attestation_state = String(row.tee_attestation_state ?? "UNKNOWN").trim().toUpperCase() || "UNKNOWN";
  if (!["VALID", "INVALID", "MISMATCH", "REVOKED", "FAIL", "UNKNOWN"].includes(tee_attestation_state)) {
    throw new Error("Field 'tee_attestation_state' must be VALID, INVALID, MISMATCH, REVOKED, FAIL, or UNKNOWN.");
  }
  const critical_fail_count = row.critical_fail_count === null || row.critical_fail_count === undefined || row.critical_fail_count === ""
    ? 0
    : numeric(row, "critical_fail_count", { min: 0, max: 1000 });
  if (!Number.isInteger(critical_fail_count)) throw new Error("Field 'critical_fail_count' must be an integer.");
  const last_calibration_date = requiredText(row, "last_calibration_date");
  if (!Number.isFinite(Date.parse(last_calibration_date))) {
    throw new Error("Field 'last_calibration_date' must be a parseable date.");
  }

  const parsedMetrics = parseMetrics(row.forensic_deep_dive_20);
  const { metrics, profile_metadata } = applyStandardsProfile(parsedMetrics, hardware_class, standardsProfile);
  const derivedCriticalFailCount = metrics.filter((metric) => metric.status === "fail" && metric.severity === "critical").length
    + critical_fail_count
    + externalCriticalFailCount;
  const audit = {
    operation_score,
    secure_boot_state,
    tee_attestation_age,
    tee_attestation_state,
    metrics,
    critical_fail_count
  };
  const audit_status = deriveAuditStatus(audit, maxTeeAge, externalCriticalFailCount);
  const source_audit_status = requiredText(row, "audit_status").toUpperCase();
  const metric_status_mismatch = metrics.some((metric) => metric.source_status !== undefined && metric.source_status !== metric.status);
  const statusWeight = { pass: 0, marginal: 0.5, fail: 1 };
  const weightTotal = metrics.reduce((sum, metric) => sum + metric.weight, 0);
  const weighted_anomaly_score = Math.round((metrics.reduce((sum, metric) => sum + metric.weight * statusWeight[metric.status], 0) / weightTotal) * 100 * 1000) / 1000;
  const confidence_band = weighted_anomaly_score < 5
    ? "LOW"
    : weighted_anomaly_score < 40
      ? "DEGRADED"
      : weighted_anomaly_score <= 80
        ? "SUSPECT"
        : "CORROBORATION_REQUIRED";
  const source_confidence_band = sourceConfidenceBand(compromised_confidence);

  const deployment_status = String(row.deployment_status ?? "UNKNOWN").trim().toUpperCase() || "UNKNOWN";
  if (!["DEPLOYED", "IN_STORAGE", "DECOMMISSIONED", "UNKNOWN"].includes(deployment_status)) {
    throw new Error("Field 'deployment_status' must be DEPLOYED, IN_STORAGE, DECOMMISSIONED, or UNKNOWN.");
  }
  const quantityValue = row.quantity_deployed === null || row.quantity_deployed === undefined || row.quantity_deployed === ""
    ? null
    : numeric(row, "quantity_deployed", { min: 0, max: 1_000_000 });
  if (quantityValue !== null && !Number.isInteger(quantityValue)) throw new Error("Field 'quantity_deployed' must be an integer.");

  return {
    office: requiredText(row, "office"),
    state_or_territory: requiredText(row, "state_or_territory"),
    asset_id: requiredText(row, "asset_id"),
    device_id: requiredText(row, "device_id"),
    site: requiredText(row, "site"),
    model: requiredText(row, "model"),
    serial_hash: requiredText(row, "serial_hash"),
    hardware_class,
    firmware_hash: requiredText(row, "firmware_hash"),
    secure_boot_state,
    tee_attestation_state,
    tee_attestation_age,
    last_calibration_date,
    operation_score,
    malfunction_category: requiredText(row, "malfunction_category"),
    compromised_confidence,
    exceeded_max_ceiling_metrics: parseExceededMetrics(row.exceeded_max_ceiling_metrics),
    forensic_deep_dive_20: metrics,
    audit_status,
    source_audit_status,
    status_mismatch: source_audit_status !== audit_status,
    metric_status_mismatch,
    evidence_hash: validSha256(row.evidence_hash, "evidence_hash"),
    battery,
    designed_score,
    device_tier,
    weighted_anomaly_score,
    confidence_band,
    source_confidence_band,
    standards_profile: profile_metadata,
    critical_fail_count: derivedCriticalFailCount,
    deployment_status,
    contract_id: row.contract_id === null || row.contract_id === undefined ? "" : String(row.contract_id).trim(),
    awardee: row.awardee === null || row.awardee === undefined ? "" : String(row.awardee).trim(),
    quantity_deployed: quantityValue,
    standards_basis: row.standards_basis === null || row.standards_basis === undefined ? "" : String(row.standards_basis).trim(),
    procurement_source_url: row.procurement_source_url === null || row.procurement_source_url === undefined ? "" : String(row.procurement_source_url).trim(),
    needs_review: operation_score < 100 || audit_status !== "PASS_100" || source_audit_status !== audit_status || metric_status_mismatch
  };
}

export function sealRecord(record) {
  return { ...record, record_sha256: hashObject(record) };
}

export function createChainedEvent(event, previousHash) {
  const unsigned = { ...event, previous_hash: previousHash };
  return { ...unsigned, chain_hash: hashObject(unsigned) };
}

export function verifyIntegrity(store) {
  if (!store || !Array.isArray(store.imports) || !Array.isArray(store.records)) {
    return { valid: false, checked_imports: 0, checked_records: 0, head_hash: null, reason: "Store shape is invalid." };
  }

  let previousHash = "GENESIS";
  for (const event of store.imports) {
    if (!event || typeof event !== "object") {
      return { valid: false, checked_imports: 0, checked_records: 0, head_hash: previousHash, reason: "Import event is invalid." };
    }
    const { chain_hash, ...unsigned } = event;
    if (event.previous_hash !== previousHash || chain_hash !== hashObject(unsigned)) {
      return { valid: false, checked_imports: 0, checked_records: 0, head_hash: previousHash, reason: "Import hash chain does not verify." };
    }
    previousHash = chain_hash;
  }

  const importIds = new Set(store.imports.map((event) => event.import_id));
  const seenRecordHashes = new Set();
  for (const record of store.records) {
    if (!record || typeof record !== "object") {
      return { valid: false, checked_imports: store.imports.length, checked_records: seenRecordHashes.size, head_hash: previousHash, reason: "Audit record is invalid." };
    }
    const { record_sha256, ...unsigned } = record;
    if (record_sha256 !== hashObject(unsigned) || !importIds.has(record.import_id)) {
      return { valid: false, checked_imports: store.imports.length, checked_records: seenRecordHashes.size, head_hash: previousHash, reason: "Audit record hash or import link does not verify." };
    }
    seenRecordHashes.add(record_sha256);
  }

  for (const event of store.imports) {
    if (!Array.isArray(event.record_hashes) || event.record_hashes.some((hash) => !seenRecordHashes.has(hash))) {
      return { valid: false, checked_imports: store.imports.length, checked_records: seenRecordHashes.size, head_hash: previousHash, reason: "Import event record references do not verify." };
    }
  }

  return {
    valid: true,
    checked_imports: store.imports.length,
    checked_records: store.records.length,
    head_hash: previousHash,
    reason: "Local hash chain and record links verify; source authenticity is not established by hashing alone."
  };
}

function normalizedOfficeKey(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function latestSnapshots(records) {
  const latest = new Map();
  for (const record of records) {
    const key = `${normalizedOfficeKey(record.office)}|${record.asset_id}|${record.device_id}`;
    const current = latest.get(key);
    if (!current || record.imported_at > current.imported_at) latest.set(key, record);
  }
  return [...latest.values()];
}

function byConfidence(left, right) {
  return right.compromised_confidence - left.compromised_confidence
    || left.office.localeCompare(right.office)
    || left.device_id.localeCompare(right.device_id);
}

export function buildReport(store) {
  const integrity = verifyIntegrity(store);
  const devices = latestSnapshots(store.records).sort(byConfidence);
  const devices_not_100 = devices.filter((device) => device.needs_review);
  const deployed_devices = devices.filter((device) => device.deployment_status === "DEPLOYED")
    .sort((left, right) => left.office.localeCompare(right.office)
      || left.hardware_class.localeCompare(right.hardware_class)
      || left.device_id.localeCompare(right.device_id));
  const deployed_devices_not_100 = deployed_devices.filter((device) => device.needs_review)
    .sort(byConfidence);
  const knownOffices = new Map(FIELD_OFFICES.map((entry) => [normalizedOfficeKey(entry.office), entry]));
  const grouped = new Map();
  const otherGrouped = new Map();
  const deploymentGroups = new Map();

  for (const device of devices) {
    const key = normalizedOfficeKey(device.office);
    const target = knownOffices.has(key) ? grouped : otherGrouped;
    if (!target.has(key)) target.set(key, []);
    target.get(key).push(device);

    if (device.deployment_status === "DEPLOYED") {
      const deploymentKey = `${key}|${device.hardware_class}`;
      if (!deploymentGroups.has(deploymentKey)) deploymentGroups.set(deploymentKey, []);
      deploymentGroups.get(deploymentKey).push(device);
    }
  }

  const summarizeOffice = (office, state_or_territory, rows) => {
    const exceptions = rows.filter((device) => device.needs_review);
    const confidence = (predicate) => exceptions.filter((device) => predicate(device.compromised_confidence)).length;
    const deployed = rows.filter((device) => device.deployment_status === "DEPLOYED");
    const deployedExceptions = deployed.filter((device) => device.needs_review);
    const deployedConfidence = (predicate) => deployedExceptions.filter((device) => predicate(device.compromised_confidence)).length;
    return {
      office,
      state_or_territory,
      devices_audited: rows.length,
      devices_not_100: exceptions.length,
      source_confidence_80plus_corroboration_required: confidence((value) => value >= 80),
      suspect_count: confidence((value) => value >= 40 && value < 80),
      degraded_count: confidence((value) => value >= 5 && value < 40),
      pass_marginal_count: confidence((value) => value < 5),
      secure_boot_fail_count: exceptions.filter((device) => device.secure_boot_state !== "VALID").length,
      max_reported_confidence: exceptions.length ? Math.max(...exceptions.map((device) => device.compromised_confidence)) : null,
      min_operation_score: exceptions.length ? Math.min(...exceptions.map((device) => device.operation_score)) : null,
      max_tee_attestation_age_days: exceptions.length ? Math.max(...exceptions.map((device) => device.tee_attestation_age)) : null,
      hardware_classes_present: [...new Set(exceptions.map((device) => device.hardware_class))].sort(),
      deployed_devices: deployed.length,
      deployed_devices_not_100: deployedExceptions.length,
      deployed_source_confidence_80plus_corroboration_required: deployedConfidence((value) => value >= 80),
      deployed_source_confidence_40_to_79_99: deployedConfidence((value) => value >= 40 && value < 80),
      deployed_source_confidence_5_to_39_99: deployedConfidence((value) => value >= 5 && value < 40),
      deployed_source_confidence_under_5: deployedConfidence((value) => value < 5),
      deployed_secure_boot_fail_count: deployedExceptions.filter((device) => device.secure_boot_state !== "VALID").length,
      deployed_max_reported_confidence: deployedExceptions.length ? Math.max(...deployedExceptions.map((device) => device.compromised_confidence)) : null,
      deployed_min_operation_score: deployedExceptions.length ? Math.min(...deployedExceptions.map((device) => device.operation_score)) : null,
      status: rows.length ? (exceptions.length ? "HAS EXCEPTIONS" : "AUDITED - NO EXCEPTIONS") : "NO DATA",
      device_ids: exceptions.map((device) => device.device_id)
    };
  };

  const offices = FIELD_OFFICES.map(({ office, state_or_territory }) => summarizeOffice(
    office,
    state_or_territory,
    grouped.get(normalizedOfficeKey(office)) ?? []
  ));
  const other_offices = [...otherGrouped.values()]
    .map((rows) => summarizeOffice(rows[0].office, rows[0].state_or_territory, rows))
    .sort((left, right) => (right.max_reported_confidence ?? -1) - (left.max_reported_confidence ?? -1));
  const deployment_by_office_class = [...deploymentGroups.values()]
    .map((rows) => {
      const exceptionRows = rows.filter((device) => device.needs_review);
      const exceptionConfidence = exceptionRows.map((device) => device.compromised_confidence);
      return {
        office: rows[0].office,
        state_or_territory: rows[0].state_or_territory,
        hardware_class: rows[0].hardware_class,
        devices_deployed: rows.length,
        not_100_count: exceptionRows.length,
        source_confidence_80plus_corroboration_required: exceptionConfidence.filter((value) => value >= 80).length,
        source_confidence_40_to_79_99: exceptionConfidence.filter((value) => value >= 40 && value < 80).length,
        source_confidence_5_to_39_99: exceptionConfidence.filter((value) => value >= 5 && value < 40).length,
        source_confidence_under_5: exceptionConfidence.filter((value) => value < 5).length,
        secure_boot_fail_count: exceptionRows.filter((device) => device.secure_boot_state !== "VALID").length,
        max_reported_confidence: exceptionRows.length ? Math.max(...exceptionConfidence) : null,
        min_operation_score: exceptionRows.length ? Math.min(...exceptionRows.map((device) => device.operation_score)) : null,
        max_tee_attestation_age_days: exceptionRows.length ? Math.max(...exceptionRows.map((device) => device.tee_attestation_age)) : null,
        distinct_models: new Set(rows.map((device) => device.model)).size,
        models: [...new Set(rows.map((device) => device.model))].sort()
      };
    })
    .sort((left, right) => (right.max_reported_confidence ?? -1) - (left.max_reported_confidence ?? -1));

  return {
    generated_at: new Date().toISOString(),
    coverage_source: "56 office labels supplied in the latest request; not independently verified against an official directory.",
    scope: "Imported P1_TIER_1 records matching the 10-point battery label and designed_score 100; source scores and metric statuses are validated, not recalculated from raw hardware measurements. No live collection.",
    confidence_note: "compromised_confidence is source-reported; weighted_anomaly_score is computed from the 20 metric statuses. Neither alone establishes compromise.",
    integrity,
    summary: {
      distinct_devices: devices.length,
      audit_records: store.records.length,
      devices_not_100: devices_not_100.length,
      deployed_device_records: deployed_devices.length,
      deployed_devices_not_100: deployed_devices_not_100.length,
      devices_with_unknown_deployment: devices.filter((device) => device.deployment_status === "UNKNOWN").length,
      deployed_offices_with_data: new Set(deployed_devices.map((device) => normalizedOfficeKey(device.office))).size,
      fail_count: devices.filter((device) => device.audit_status === "FAIL").length,
      degraded_count: devices.filter((device) => device.audit_status === "DEGRADED").length,
      pass_100_count: devices.filter((device) => device.audit_status === "PASS_100").length,
      office_labels_with_data: offices.filter((office) => office.devices_audited > 0).length,
      import_count: store.imports.length,
      standards_profile_imports: store.imports.filter((event) => Boolean(event.standards_profile)).length,
      highest_source_reported_confidence: devices.length ? Math.max(...devices.map((device) => device.compromised_confidence)) : null
    },
    devices,
    devices_not_100,
    deployed_devices,
    deployed_devices_not_100,
    deployment_by_office_class,
    offices,
    other_offices,
    imports: [...store.imports].reverse()
  };
}
