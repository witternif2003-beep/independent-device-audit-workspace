#!/usr/bin/env python3
"""Transform a written-authorized P1/Tier-1 audit CSV into local reports.

The script does not scan devices, verify authorization, or establish that source
measurements are true. All confidence values are retained as source claims.
"""

import csv
import hashlib
import json
import os
import re
import tempfile
from collections import defaultdict
from pathlib import Path


INPUT = Path(os.environ.get("P1_AUDIT_INPUT", "p1_tier1_device_audit.csv"))
OUT_DEVICES = Path(os.environ.get("P1_AUDIT_OUT_DEVICES", "p1_tier1_devices_not_100_sorted.json"))
OUT_OFFICES = Path(os.environ.get("P1_AUDIT_OUT_OFFICES", "p1_tier1_per_office_summary.json"))
STANDARDS_PROFILE_PATH = os.environ.get("P1_AUDIT_STANDARDS_PROFILE", "").strip()
MAX_TEE_AGE = float(os.environ.get("MAX_TEE_ATTESTATION_AGE", "30"))
CRITICAL_FAIL_COUNT = int(os.environ.get("CRITICAL_FAIL_COUNT", "0"))

BATTERY_NAME = "10_POINT_S_TIER_OMEGA_ADMIN_BATTERY"
DEVICE_TIER = "P1_TIER_1"
REQUIRED = [
    "office", "state_or_territory", "asset_id", "device_id", "site", "model",
    "serial_hash", "hardware_class", "firmware_hash", "secure_boot_state",
    "tee_attestation_age", "last_calibration_date", "operation_score",
    "malfunction_category", "compromised_confidence",
    "exceeded_max_ceiling_metrics", "forensic_deep_dive_20",
    "audit_status", "evidence_hash", "battery", "designed_score", "device_tier"
]
OFFICES = [
    ("Albany", "NY"), ("Albuquerque", "NM"), ("Anchorage", "AK"), ("Atlanta", "GA"),
    ("Baltimore", "MD"), ("Birmingham", "AL"), ("Boston", "MA"), ("Buffalo", "NY"),
    ("Charlotte", "NC"), ("Chicago", "IL"), ("Cincinnati", "OH"), ("Cleveland", "OH"),
    ("Columbia", "SC"), ("Dallas", "TX"), ("Denver", "CO"), ("Detroit", "MI"),
    ("El Paso", "TX"), ("Honolulu", "HI"), ("Houston", "TX"), ("Indianapolis", "IN"),
    ("Jackson", "MS"), ("Jacksonville", "FL"), ("Kansas City", "MO"), ("Knoxville", "TN"),
    ("Las Vegas", "NV"), ("Little Rock", "AR"), ("Los Angeles", "CA"), ("Louisville", "KY"),
    ("Memphis", "TN"), ("Miami", "FL"), ("Milwaukee", "WI"), ("Minneapolis", "MN"),
    ("Mobile", "AL"), ("New Haven", "CT"), ("New Orleans", "LA"), ("New York", "NY"),
    ("Newark", "NJ"), ("Norfolk", "VA"), ("Oklahoma City", "OK"), ("Omaha", "NE"),
    ("Philadelphia", "PA"), ("Phoenix", "AZ"), ("Pittsburgh", "PA"), ("Portland", "OR"),
    ("Richmond", "VA"), ("Sacramento", "CA"), ("Salt Lake City", "UT"), ("San Antonio", "TX"),
    ("San Diego", "CA"), ("San Francisco", "CA"), ("San Juan", "PR"), ("Seattle", "WA"),
    ("Springfield", "IL"), ("St. Louis", "MO"), ("Tampa", "FL"), ("Wichita", "KS")
]
HASH_RE = re.compile(r"^sha256:[a-fA-F0-9]{64}$")
STATUS_WEIGHT = {"pass": 0.0, "marginal": 0.5, "fail": 1.0}


def parse_number(value, label, minimum=None, maximum=None):
    if value is None or str(value).strip() == "":
        raise ValueError(f"{label} is required")
    try:
        number = float(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{label} must be numeric") from exc
    if not (number == number and abs(number) != float("inf")):
        raise ValueError(f"{label} must be finite")
    if minimum is not None and number < minimum:
        raise ValueError(f"{label} must be at least {minimum}")
    if maximum is not None and number > maximum:
        raise ValueError(f"{label} must be no more than {maximum}")
    return number


def canonical_number(value, label, minimum=None, maximum=None):
    number = parse_number(value, label, minimum, maximum)
    return int(number) if number.is_integer() else number


def parse_hash(value, label):
    text = str(value or "").strip()
    if not HASH_RE.fullmatch(text):
        raise ValueError(f"{label} must be a full sha256:<64 hex characters> value")
    return text.lower()


def parse_metrics(value):
    try:
        metrics = json.loads(value) if isinstance(value, str) else value
    except json.JSONDecodeError as exc:
        raise ValueError("forensic_deep_dive_20 must be valid JSON") from exc
    if not isinstance(metrics, list) or len(metrics) != 20:
        raise ValueError("forensic_deep_dive_20 must contain exactly 20 metrics")

    normalized = []
    for index, metric in enumerate(metrics, start=1):
        expected_id = f"EE-{index:02d}"
        if not isinstance(metric, dict) or str(metric.get("metric_id", "")).upper() != expected_id:
            raise ValueError(f"expected metric {expected_id} in position {index}")
        status = str(metric.get("status", "")).lower()
        if status not in STATUS_WEIGHT:
            raise ValueError(f"{expected_id} status must be pass, marginal, or fail")
        if not isinstance(metric.get("measured"), dict) or not isinstance(metric.get("limit"), dict):
            raise ValueError(f"{expected_id} measured and limit must be objects")
        default_severity = "critical" if metric.get("critical") is True else "noncritical" if metric.get("critical") is False else "unclassified"
        severity = str(metric.get("severity", default_severity)).lower()
        if severity not in {"critical", "noncritical", "unclassified"}:
            raise ValueError(f"{expected_id} severity is invalid")
        metric_name = str(metric.get("metric_name", "")).strip()
        if not metric_name:
            raise ValueError(f"{expected_id} metric_name is required")
        has_weight = metric.get("weight") not in (None, "")
        weight = parse_number(metric.get("weight", 1), f"{expected_id} weight", 0.000001, 1000)
        confidence = metric.get("confidence_pct")
        if confidence not in (None, ""):
            confidence = parse_number(confidence, f"{expected_id} confidence_pct", 0, 100)
        normalized.append({
            "metric_id": expected_id,
            "metric_name": metric_name,
            "measured": metric["measured"],
            "limit": metric["limit"],
            "uncertainty": metric.get("uncertainty"),
            "status": status,
            "evidence_hash": parse_hash(metric.get("evidence_hash"), f"{expected_id} evidence_hash"),
            "suspected_cause": metric.get("suspected_cause"),
            "confidence_pct": confidence,
            "severity": severity,
            "weight": weight,
            "weight_source": "source" if has_weight else "equal-weight default"
        })
    return normalized


def parse_range(value, label):
    if not isinstance(value, dict):
        raise ValueError(f"{label} must be an object")
    minimum = None if value.get("min") is None else canonical_number(value["min"], f"{label}.min")
    maximum = None if value.get("max") is None else canonical_number(value["max"], f"{label}.max")
    if minimum is None and maximum is None:
        raise ValueError(f"{label} must define min, max, or both")
    if minimum is not None and maximum is not None and minimum > maximum:
        raise ValueError(f"{label} has invalid bounds")
    return {"min": minimum, "max": maximum}


def validate_standards_profile(profile):
    if not isinstance(profile, dict):
        raise ValueError("standards profile must be an object")
    for key in ("profile_id", "profile_version", "hardware_class"):
        if not str(profile.get(key, "")).strip():
            raise ValueError(f"standards profile {key} is required")
    normalized_class = str(profile["hardware_class"]).strip()
    if normalized_class == "*":
        raise ValueError("wildcard hardware-class profiles are not accepted")
    authorities = {"OEM", "IEC", "IEEE", "MIL-STD", "CISPR", "FCC", "NIST", "FIPS", "OTHER"}
    standards = profile.get("standards")
    if not isinstance(standards, list) or not standards:
        raise ValueError("standards profile must list at least one standard source")
    normalized_standards = []
    for standard in standards:
        if not isinstance(standard, dict):
            raise ValueError("each standards source must be an object")
        standard_id = str(standard.get("standard_id", "")).strip()
        revision = str(standard.get("revision", "")).strip()
        authority = str(standard.get("authority", "")).strip().upper()
        source_ref = str(standard.get("source_ref", "")).strip()
        if not standard_id or not revision or not source_ref or authority not in authorities:
            raise ValueError("each standard requires standard_id, revision, authority, and source_ref")
        source_url = str(standard.get("source_url", "")).strip()
        if source_url and not source_url.startswith("https://"):
            raise ValueError(f"{standard_id}@{revision} source_url must use HTTPS")
        source_hash = str(standard.get("source_sha256", "")).strip()
        if source_hash and not HASH_RE.fullmatch(source_hash):
            raise ValueError(f"{standard_id}@{revision} source_sha256 is invalid")
        normalized_standards.append({
            "standard_id": standard_id,
            "revision": revision,
            "authority": authority,
            "source_ref": source_ref,
            "source_url": source_url,
            "source_sha256": source_hash.lower(),
            "standard_ref": f"{standard_id}@{revision}"
        })
    standard_refs = {standard["standard_ref"] for standard in normalized_standards}
    if len(standard_refs) != len(normalized_standards):
        raise ValueError("standards profile contains duplicate standard references")

    source_metrics = profile.get("metrics")
    if not isinstance(source_metrics, list) or len(source_metrics) != 20:
        raise ValueError("standards profile must contain all 20 metrics in order")
    normalized_metrics = []
    for index, metric in enumerate(source_metrics, start=1):
        metric_id = f"EE-{index:02d}"
        if not isinstance(metric, dict) or str(metric.get("metric_id", "")).upper() != metric_id:
            raise ValueError(f"expected {metric_id} at profile position {index}")
        severity = str(metric.get("severity", "")).lower()
        if severity not in {"critical", "noncritical"}:
            raise ValueError(f"{metric_id} severity must be critical or noncritical")
        weight = canonical_number(metric.get("weight"), f"{metric_id} weight", 0.000001, 1000)
        source_checks = metric.get("checks")
        if not isinstance(source_checks, list) or not source_checks:
            raise ValueError(f"{metric_id} must define one or more checks")
        checks = []
        for check in source_checks:
            if not isinstance(check, dict):
                raise ValueError(f"{metric_id} check must be an object")
            measurement_path = str(check.get("measurement_path", "")).strip()
            parts = measurement_path.split(".")
            if not measurement_path or any(not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", part) for part in parts):
                raise ValueError(f"{metric_id} measurement_path is invalid")
            if any(part in {"__proto__", "constructor", "prototype"} for part in parts):
                raise ValueError(f"{metric_id} measurement_path contains a forbidden property")
            unit = str(check.get("unit", "")).strip()
            standard_ref = str(check.get("standard_ref", "")).strip()
            if not unit or standard_ref not in standard_refs:
                raise ValueError(f"{metric_id} check needs a unit and declared standard_ref")
            pass_range = parse_range(check.get("pass_range"), f"{metric_id} pass_range")
            marginal_range = parse_range(check.get("marginal_range"), f"{metric_id} marginal_range")
            if pass_range["min"] is not None and marginal_range["min"] is not None and marginal_range["min"] > pass_range["min"]:
                raise ValueError(f"{metric_id} marginal minimum must contain the pass range")
            if pass_range["max"] is not None and marginal_range["max"] is not None and marginal_range["max"] < pass_range["max"]:
                raise ValueError(f"{metric_id} marginal maximum must contain the pass range")
            checks.append({
                "measurement_path": measurement_path,
                "unit": unit,
                "standard_ref": standard_ref,
                "pass_range": pass_range,
                "marginal_range": marginal_range
            })
        normalized_metrics.append({"metric_id": metric_id, "severity": severity, "weight": weight, "checks": checks})

    normalized = {
        "profile_id": str(profile["profile_id"]).strip(),
        "profile_version": str(profile["profile_version"]).strip(),
        "hardware_class": normalized_class,
        "standards": normalized_standards,
        "metrics": normalized_metrics
    }
    canonical = json.dumps(normalized, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    normalized["profile_sha256"] = "sha256:" + hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    return normalized


def apply_standards_profile(metrics, hardware_class, profile):
    if profile is None:
        return metrics, None
    if str(hardware_class).strip().lower() != profile["hardware_class"].lower():
        raise ValueError(f"profile hardware_class {profile['hardware_class']} does not match {hardware_class}")
    rules = {metric["metric_id"]: metric for metric in profile["metrics"]}
    evaluated = []
    for metric in metrics:
        rule = rules[metric["metric_id"]]
        checks = []
        for check in rule["checks"]:
            measured = metric["measured"]
            for part in check["measurement_path"].split("."):
                if not isinstance(measured, dict) or part not in measured:
                    raise ValueError(f"{metric['metric_id']} missing measured.{check['measurement_path']}")
                measured = measured[part]
            value = parse_number(measured, f"{metric['metric_id']} measured.{check['measurement_path']}")
            in_pass = (check["pass_range"]["min"] is None or value >= check["pass_range"]["min"])
            in_pass = in_pass and (check["pass_range"]["max"] is None or value <= check["pass_range"]["max"])
            in_marginal = (check["marginal_range"]["min"] is None or value >= check["marginal_range"]["min"])
            in_marginal = in_marginal and (check["marginal_range"]["max"] is None or value <= check["marginal_range"]["max"])
            check_status = "pass" if in_pass else "marginal" if in_marginal else "fail"
            checks.append({**check, "measured_value": value, "status": check_status})
        status = "fail" if any(check["status"] == "fail" for check in checks) else "marginal" if any(check["status"] == "marginal" for check in checks) else "pass"
        evaluated.append({
            **metric,
            "source_status": metric["status"],
            "status": status,
            "severity": rule["severity"],
            "weight": rule["weight"],
            "weight_source": f"profile {profile['profile_id']}@{profile['profile_version']}",
            "standards_profile_id": profile["profile_id"],
            "standards_profile_version": profile["profile_version"],
            "measurement_evaluations": checks
        })
    metadata = {key: profile[key] for key in ("profile_id", "profile_version", "hardware_class", "profile_sha256")}
    return evaluated, metadata


def derived_status(record, metrics, max_tee_age, external_critical_fail_count):
    critical_count = external_critical_fail_count + int(parse_number(record.get("critical_fail_count", 0), "critical_fail_count", 0, 1000))
    critical_count += sum(1 for metric in metrics if metric["status"] == "fail" and metric["severity"] == "critical")
    boot = str(record.get("secure_boot_state", "")).strip().upper()
    tee_state = str(record.get("tee_attestation_state", "UNKNOWN")).strip().upper() or "UNKNOWN"
    if tee_state not in {"VALID", "INVALID", "MISMATCH", "REVOKED", "FAIL", "UNKNOWN"}:
        raise ValueError("tee_attestation_state is invalid")
    tee_age = parse_number(record.get("tee_attestation_age"), "tee_attestation_age", 0, 1_000_000)
    if boot != "VALID" or tee_age > max_tee_age or tee_state in {"INVALID", "MISMATCH", "REVOKED", "FAIL"} or critical_count > 0:
        return "FAIL", critical_count, tee_age, tee_state
    score = parse_number(record.get("operation_score"), "operation_score", 0, 100)
    if score == 100 and all(metric["status"] == "pass" for metric in metrics):
        return "PASS_100", critical_count, tee_age, tee_state
    return "DEGRADED", critical_count, tee_age, tee_state


def confidence_band(value):
    if value < 5:
        return "LOW"
    if value < 40:
        return "DEGRADED"
    if value <= 80:
        return "SUSPECT"
    return "CORROBORATION_REQUIRED"


def source_confidence_band(value):
    if value < 5:
        return "LOW"
    if value < 40:
        return "DEGRADED"
    if value < 80:
        return "SUSPECT"
    return "HIGH_REQUIRES_CORROBORATION"


def weighted_score(metrics):
    total_weight = sum(metric["weight"] for metric in metrics)
    if total_weight <= 0:
        raise ValueError("total metric weight must be greater than zero")
    return round(100 * sum(metric["weight"] * STATUS_WEIGHT[metric["status"]] for metric in metrics) / total_weight, 3)


def normalize_row(row, max_tee_age, external_critical_fail_count, standards_profile=None):
    record = dict(row)
    for key in REQUIRED:
        if key not in record:
            raise ValueError(f"missing required field {key}")
    for key in ("office", "state_or_territory", "asset_id", "device_id", "site", "model", "serial_hash",
                "hardware_class", "firmware_hash", "secure_boot_state", "last_calibration_date",
                "malfunction_category", "audit_status", "battery", "device_tier"):
        if not str(record.get(key, "")).strip():
            raise ValueError(f"{key} is required")

    record["operation_score"] = parse_number(record["operation_score"], "operation_score", 0, 100)
    record["designed_score"] = parse_number(record["designed_score"], "designed_score", 0, 100)
    record["compromised_confidence"] = parse_number(record["compromised_confidence"], "compromised_confidence", 0, 100)
    record["secure_boot_state"] = str(record["secure_boot_state"]).strip().upper()
    record["battery"] = str(record["battery"]).strip()
    record["device_tier"] = str(record["device_tier"]).strip()
    if not str(record.get("last_calibration_date", "")).strip():
        raise ValueError("last_calibration_date is required")

    metrics = parse_metrics(record["forensic_deep_dive_20"])
    metrics, profile_metadata = apply_standards_profile(metrics, record["hardware_class"], standards_profile)
    status, critical_count, tee_age, tee_state = derived_status(record, metrics, max_tee_age, external_critical_fail_count)
    computed_score = weighted_score(metrics)
    operation_score = record["operation_score"]
    source_confidence = record["compromised_confidence"]
    source_status = str(record.get("audit_status", "")).strip().upper()
    if not source_status:
        raise ValueError("audit_status is required as a source-reported value")
    metric_status_mismatch = any(metric.get("source_status") is not None and metric["source_status"] != metric["status"] for metric in metrics)
    deployment_status = str(record.get("deployment_status", "UNKNOWN")).strip().upper() or "UNKNOWN"
    if deployment_status not in {"DEPLOYED", "IN_STORAGE", "DECOMMISSIONED", "UNKNOWN"}:
        raise ValueError("deployment_status must be DEPLOYED, IN_STORAGE, DECOMMISSIONED, or UNKNOWN")
    quantity = record.get("quantity_deployed")
    if quantity in (None, ""):
        quantity = None
    else:
        quantity_number = parse_number(quantity, "quantity_deployed", 0, 1_000_000)
        if not quantity_number.is_integer():
            raise ValueError("quantity_deployed must be an integer")
        quantity = int(quantity_number)

    record.update({
        "secure_boot_state": record["secure_boot_state"],
        "tee_attestation_state": tee_state,
        "tee_attestation_age": tee_age,
        "operation_score": operation_score,
        "compromised_confidence": source_confidence,
        "forensic_deep_dive_20": metrics,
        "exceeded_max_ceiling_metrics": parse_exceeded(record.get("exceeded_max_ceiling_metrics")),
        "source_audit_status": source_status,
        "audit_status": status,
        "status_mismatch": source_status != status,
        "metric_status_mismatch": metric_status_mismatch,
        "critical_fail_count": critical_count,
        "weighted_anomaly_score": computed_score,
        "confidence_band": confidence_band(computed_score),
        "source_confidence_band": source_confidence_band(source_confidence),
        "standards_profile": profile_metadata,
        "deployment_status": deployment_status,
        "contract_id": str(record.get("contract_id", "")).strip(),
        "awardee": str(record.get("awardee", "")).strip(),
        "quantity_deployed": quantity,
        "standards_basis": str(record.get("standards_basis", "")).strip(),
        "procurement_source_url": str(record.get("procurement_source_url", "")).strip(),
        "evidence_hash": parse_hash(record["evidence_hash"], "evidence_hash"),
        "needs_review": operation_score < 100 or status != "PASS_100" or source_status != status or metric_status_mismatch
    })
    return record


def parse_exceeded(value):
    if value is None or str(value).strip() == "":
        return []
    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]
    text = str(value).strip()
    if text.startswith("["):
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError as exc:
            raise ValueError("exceeded_max_ceiling_metrics contains invalid JSON") from exc
        if not isinstance(parsed, list):
            raise ValueError("exceeded_max_ceiling_metrics JSON must be an array")
        return [str(item).strip() for item in parsed if str(item).strip()]
    return [item.strip() for item in re.split(r"[;,|]", text) if item.strip()]


def in_scope(row):
    tier = str(row.get("device_tier", "")).strip()
    battery = str(row.get("battery", "")).strip()
    if tier != DEVICE_TIER or battery != BATTERY_NAME:
        return False
    designed_score = parse_number(row.get("designed_score"), "designed_score", 0, 100)
    return designed_score == 100


def office_report(all_records, exceptions):
    all_by_office = defaultdict(list)
    exceptions_by_office = defaultdict(list)
    for record in all_records:
        all_by_office[record["office"]].append(record)
    for record in exceptions:
        exceptions_by_office[record["office"]].append(record)

    report = []
    known = {office for office, _ in OFFICES}
    for office, state in OFFICES:
        rows = all_by_office.get(office, [])
        failed = exceptions_by_office.get(office, [])
        deployed = [record for record in rows if record["deployment_status"] == "DEPLOYED"]
        deployed_failed = [record for record in failed if record["deployment_status"] == "DEPLOYED"]
        conf = [record["compromised_confidence"] for record in failed]
        deployed_conf = [record["compromised_confidence"] for record in deployed_failed]
        report.append({
            "office": office,
            "state_or_territory": state,
            "devices_audited": len(rows),
            "devices_not_100": len(failed),
            "source_confidence_80plus_corroboration_required": sum(value >= 80 for value in conf),
            "source_confidence_40_to_79_99": sum(40 <= value < 80 for value in conf),
            "source_confidence_5_to_39_99": sum(5 <= value < 40 for value in conf),
            "source_confidence_under_5": sum(value < 5 for value in conf),
            "secure_boot_fail_count": sum(record["secure_boot_state"] != "VALID" for record in failed),
            "max_reported_confidence": max(conf) if conf else None,
            "min_operation_score": min((record["operation_score"] for record in failed), default=None),
            "max_tee_attestation_age_days": max((record["tee_attestation_age"] for record in failed), default=None),
            "hardware_classes_present": sorted({record["hardware_class"] for record in failed}),
            "deployed_devices": len(deployed),
            "deployed_devices_not_100": len(deployed_failed),
            "deployed_source_confidence_80plus_corroboration_required": sum(value >= 80 for value in deployed_conf),
            "deployed_source_confidence_40_to_79_99": sum(40 <= value < 80 for value in deployed_conf),
            "deployed_source_confidence_5_to_39_99": sum(5 <= value < 40 for value in deployed_conf),
            "deployed_source_confidence_under_5": sum(value < 5 for value in deployed_conf),
            "deployed_secure_boot_fail_count": sum(record["secure_boot_state"] != "VALID" for record in deployed_failed),
            "deployed_max_reported_confidence": max(deployed_conf) if deployed_conf else None,
            "status": "NO DATA" if not rows else "HAS EXCEPTIONS" if failed else "AUDITED - NO EXCEPTIONS",
            "device_ids": [record["device_id"] for record in failed]
        })

    extras = sorted({record["office"] for record in all_records if record["office"] not in known})
    for office in extras:
        rows = all_by_office[office]
        failed = exceptions_by_office.get(office, [])
        deployed = [record for record in rows if record["deployment_status"] == "DEPLOYED"]
        deployed_failed = [record for record in failed if record["deployment_status"] == "DEPLOYED"]
        conf = [record["compromised_confidence"] for record in failed]
        deployed_conf = [record["compromised_confidence"] for record in deployed_failed]
        report.append({
            "office": office,
            "state_or_territory": rows[0].get("state_or_territory"),
            "devices_audited": len(rows),
            "devices_not_100": len(failed),
            "source_confidence_80plus_corroboration_required": sum(value >= 80 for value in conf),
            "source_confidence_40_to_79_99": sum(40 <= value < 80 for value in conf),
            "source_confidence_5_to_39_99": sum(5 <= value < 40 for value in conf),
            "source_confidence_under_5": sum(value < 5 for value in conf),
            "secure_boot_fail_count": sum(record["secure_boot_state"] != "VALID" for record in failed),
            "max_reported_confidence": max(conf) if conf else None,
            "min_operation_score": min((record["operation_score"] for record in failed), default=None),
            "max_tee_attestation_age_days": max((record["tee_attestation_age"] for record in failed), default=None),
            "hardware_classes_present": sorted({record["hardware_class"] for record in failed}),
            "deployed_devices": len(deployed),
            "deployed_devices_not_100": len(deployed_failed),
            "deployed_source_confidence_80plus_corroboration_required": sum(value >= 80 for value in deployed_conf),
            "deployed_source_confidence_40_to_79_99": sum(40 <= value < 80 for value in deployed_conf),
            "deployed_source_confidence_5_to_39_99": sum(5 <= value < 40 for value in deployed_conf),
            "deployed_source_confidence_under_5": sum(value < 5 for value in deployed_conf),
            "deployed_secure_boot_fail_count": sum(record["secure_boot_state"] != "VALID" for record in deployed_failed),
            "deployed_max_reported_confidence": max(deployed_conf) if deployed_conf else None,
            "status": "HAS EXCEPTIONS" if failed else "AUDITED - NO EXCEPTIONS",
            "device_ids": [record["device_id"] for record in failed]
        })

    return sorted(report, key=lambda row: (row["max_reported_confidence"] is None, -(row["max_reported_confidence"] or 0), row["office"]))


def atomic_json(path, payload):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary_name = None
    try:
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as handle:
            temporary_name = handle.name
            json.dump(payload, handle, indent=2, ensure_ascii=True)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary_name, path)
    finally:
        if temporary_name and os.path.exists(temporary_name):
            os.unlink(temporary_name)


def main():
    if not INPUT.is_file():
        raise SystemExit(f"Place an authorized export at ./{INPUT}")
    if not (MAX_TEE_AGE >= 0 and MAX_TEE_AGE < float("inf")):
        raise SystemExit("MAX_TEE_ATTESTATION_AGE must be a finite non-negative number")
    if CRITICAL_FAIL_COUNT < 0:
        raise SystemExit("CRITICAL_FAIL_COUNT must be non-negative")

    standards_profile = None
    if STANDARDS_PROFILE_PATH:
        profile_path = Path(STANDARDS_PROFILE_PATH)
        try:
            standards_profile = validate_standards_profile(json.loads(profile_path.read_text(encoding="utf-8")))
        except (OSError, UnicodeError, json.JSONDecodeError, ValueError) as exc:
            raise SystemExit(f"Standards profile could not be loaded: {exc}") from exc

    source_hash = hashlib.sha256(INPUT.read_bytes()).hexdigest()
    try:
        with INPUT.open("r", newline="", encoding="utf-8-sig") as source:
            reader = csv.DictReader(source)
            if reader.fieldnames is None:
                raise ValueError("CSV is missing a header row")
            missing = [column for column in REQUIRED if column not in reader.fieldnames]
            if missing:
                raise ValueError(f"Missing required columns: {missing}")

            scoped = []
            issues = []
            ignored_out_of_scope = 0
            for line_number, row in enumerate(reader, start=2):
                try:
                    if not in_scope(row):
                        ignored_out_of_scope += 1
                        continue
                    record = normalize_row(row, MAX_TEE_AGE, CRITICAL_FAIL_COUNT, standards_profile)
                    scoped.append(record)
                except ValueError as exc:
                    issues.append(f"row {line_number}: {exc}")
            if issues:
                raise ValueError("Input rejected atomically:\n" + "\n".join(issues[:50]))
    except (OSError, UnicodeError, csv.Error, ValueError) as exc:
        raise SystemExit(str(exc)) from exc

    identities = set()
    for record in scoped:
        identity = (record["office"].strip().lower(), record["asset_id"], record["device_id"])
        if identity in identities:
            raise SystemExit("Input rejected: duplicate office / asset_id / device_id in export")
        identities.add(identity)

    exceptions = [record for record in scoped if record["needs_review"]]
    exceptions.sort(key=lambda record: (-record["compromised_confidence"], record["office"], record["device_id"]))
    offices = office_report(scoped, exceptions)
    atomic_json(OUT_DEVICES, exceptions)
    atomic_json(OUT_OFFICES, offices)

    print(f"Source SHA-256: sha256:{source_hash}")
    print(f"Imported scope rows: {len(scoped)}")
    print(f"Out-of-scope rows ignored: {ignored_out_of_scope}")
    print(f"Devices requiring review: {len(exceptions)}")
    print(f"TEE max age: {MAX_TEE_AGE:g} days; external critical fail count: {CRITICAL_FAIL_COUNT}")
    print(f"Standards profile: {standards_profile['profile_id']}@{standards_profile['profile_version']}" if standards_profile else "Standards profile: none; source metric statuses retained")
    print(f"Wrote {OUT_DEVICES} ({len(exceptions)} devices)")
    print(f"Wrote {OUT_OFFICES} ({len(offices)} office labels)")


if __name__ == "__main__":
    main()
