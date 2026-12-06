import importlib.util
import unittest
from pathlib import Path


MODULE_PATH = Path(__file__).resolve().parents[1] / "transform_p1_audit.py"
SPEC = importlib.util.spec_from_file_location("transform_p1_audit", MODULE_PATH)
transformer = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(transformer)

EVIDENCE_HASH = "sha256:" + "c" * 64


def valid_row():
    return {
        "office": "Albany",
        "state_or_territory": "NY",
        "asset_id": "TEST-ASSET",
        "device_id": "TEST-DEVICE",
        "site": "Synthetic test site",
        "model": "Test model",
        "serial_hash": EVIDENCE_HASH,
        "hardware_class": "TEST FIXTURE",
        "firmware_hash": EVIDENCE_HASH,
        "secure_boot_state": "VALID",
        "tee_attestation_age": "10",
        "last_calibration_date": "2026-02-01",
        "operation_score": "100",
        "malfunction_category": "TEST ONLY",
        "compromised_confidence": "0",
        "exceeded_max_ceiling_metrics": "[]",
        "forensic_deep_dive_20": [
            {
                "metric_id": f"EE-{index:02d}",
                "metric_name": f"Metric {index}",
                "measured": {"value": 1},
                "limit": {"source": "Fixture", "max_ceiling": 2},
                "status": "pass",
                "evidence_hash": EVIDENCE_HASH,
                "severity": "noncritical"
            }
            for index in range(1, 21)
        ],
        "audit_status": "PASS_100",
        "evidence_hash": EVIDENCE_HASH,
        "battery": transformer.BATTERY_NAME,
        "designed_score": "100",
        "device_tier": transformer.DEVICE_TIER
    }


class TransformerTests(unittest.TestCase):
    def valid_profile(self):
        return transformer.validate_standards_profile({
            "profile_id": "TEST-OEM-PROFILE",
            "profile_version": "1.0",
            "hardware_class": "TEST FIXTURE",
            "standards": [{
                "standard_id": "OEM-TEST",
                "revision": "A",
                "authority": "OEM",
                "source_ref": "Synthetic test fixture"
            }],
            "metrics": [
                {
                    "metric_id": f"EE-{index:02d}",
                    "severity": "noncritical",
                    "weight": 1,
                    "checks": [{
                        "measurement_path": "value",
                        "unit": "fixture-unit",
                        "standard_ref": "OEM-TEST@A",
                        "pass_range": {"min": 0, "max": 2},
                        "marginal_range": {"min": 0, "max": 3}
                    }]
                }
                for index in range(1, 21)
            ]
        })

    def test_status_and_weighted_index(self):
        record = valid_row()
        record["forensic_deep_dive_20"][0].update({"status": "fail", "weight": 9})
        record["compromised_confidence"] = "82"
        normalized = transformer.normalize_row(record, 30, 0)
        self.assertEqual(normalized["audit_status"], "DEGRADED")
        self.assertEqual(normalized["weighted_anomaly_score"], 32.143)
        self.assertEqual(normalized["confidence_band"], "DEGRADED")
        self.assertEqual(normalized["source_confidence_band"], "HIGH_REQUIRES_CORROBORATION")

    def test_protocol_profile_applies_numeric_limits_and_preserves_source_status(self):
        record = valid_row()
        record["forensic_deep_dive_20"][0]["status"] = "fail"
        normalized = transformer.normalize_row(record, 30, 0, self.valid_profile())
        metric = normalized["forensic_deep_dive_20"][0]
        self.assertEqual(metric["status"], "pass")
        self.assertEqual(metric["source_status"], "fail")
        self.assertTrue(normalized["metric_status_mismatch"])
        self.assertTrue(normalized["needs_review"])
        self.assertEqual(normalized["standards_profile"]["profile_id"], "TEST-OEM-PROFILE")

    def test_stale_tee_fails_and_offices_are_56(self):
        record = valid_row()
        record["tee_attestation_age"] = "31"
        normalized = transformer.normalize_row(record, 30, 0)
        self.assertEqual(normalized["audit_status"], "FAIL")
        self.assertEqual(len(transformer.OFFICES), 56)
        self.assertNotIn(("Washington", "DC"), transformer.OFFICES)
        self.assertIn(("San Juan", "PR"), transformer.OFFICES)


if __name__ == "__main__":
    unittest.main()
