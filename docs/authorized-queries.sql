-- Read-only reference queries for an owner-controlled audit database.
-- These do not authenticate the authorization record or verify source data.
-- Do not execute against systems outside an approved asset-owner scope.

WITH authorized_scope AS (
    SELECT office, authorization_id
    FROM authorized_offices
    WHERE authorization_id IS NOT NULL
      AND authorization_status = 'APPROVED'
), scoped AS (
    SELECT
        a.asset_id,
        a.device_id,
        a.office,
        a.state_or_territory,
        a.site,
        a.hardware_class,
        a.model,
        a.serial_hash,
        a.firmware_hash,
        a.secure_boot_state,
        a.tee_attestation_age,
        a.last_calibration_date,
        a.operation_score,
        a.malfunction_category,
        a.compromised_confidence AS source_reported_confidence,
        a.exceeded_max_ceiling_metrics,
        a.forensic_deep_dive_20,
        a.audit_status AS source_audit_status,
        a.evidence_hash,
        a.deployment_status,
        a.contract_id
    FROM p1_tier1_device_audit AS a
    JOIN authorized_scope AS s ON s.office = a.office
    WHERE a.device_tier = 'P1_TIER_1'
      AND a.battery = '10_POINT_S_TIER_OMEGA_ADMIN_BATTERY'
      AND a.designed_score = 100
      AND a.deployment_status = 'DEPLOYED'
), scored AS (
    SELECT
        s.*,
        CASE
            WHEN secure_boot_state <> 'VALID'
              OR tee_attestation_age > :max_tee_attestation_age
              OR :critical_fail_count > 0
              OR EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements(COALESCE(forensic_deep_dive_20::jsonb, '[]'::jsonb)) AS metrics(metric)
                    WHERE lower(metric->>'status') = 'fail'
                      AND lower(COALESCE(metric->>'severity', 'unclassified')) = 'critical'
                 )
                THEN 'FAIL'
            WHEN operation_score = 100
             AND secure_boot_state = 'VALID'
             AND tee_attestation_age <= :max_tee_attestation_age
             AND NOT EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements(COALESCE(forensic_deep_dive_20::jsonb, '[]'::jsonb)) AS metrics(metric)
                    WHERE lower(metric->>'status') <> 'pass'
                 )
                THEN 'PASS_100'
            ELSE 'DEGRADED'
        END AS derived_status
    FROM scoped AS s
)
SELECT
    device_id,
    asset_id,
    office,
    state_or_territory,
    site,
    hardware_class,
    model,
    serial_hash,
    firmware_hash,
    operation_score AS operation_score_0_100,
    malfunction_category,
    source_reported_confidence AS compromised_confidence_0_100_source,
    exceeded_max_ceiling_metrics,
    forensic_deep_dive_20 AS forensic_deep_dive_20_per_device,
    derived_status AS audit_status,
    source_audit_status,
    evidence_hash,
    contract_id
FROM scored
WHERE operation_score < 100
   OR derived_status <> 'PASS_100'
   OR source_audit_status <> derived_status
ORDER BY office, source_reported_confidence DESC, device_id;


-- Office summary. Confidence bands below are bins of the imported source field,
-- not proof that a device is compromised.
WITH authorized_scope AS (
    SELECT office, authorization_id
    FROM authorized_offices
    WHERE authorization_id IS NOT NULL
      AND authorization_status = 'APPROVED'
), scoped AS (
    SELECT a.*
    FROM p1_tier1_device_audit AS a
    JOIN authorized_scope AS s ON s.office = a.office
    WHERE a.device_tier = 'P1_TIER_1'
      AND a.battery = '10_POINT_S_TIER_OMEGA_ADMIN_BATTERY'
      AND a.designed_score = 100
      AND a.deployment_status = 'DEPLOYED'
      AND (a.operation_score < 100 OR a.audit_status <> 'PASS_100')
)
SELECT
    office,
    state_or_territory,
    COUNT(*) AS devices_not_100,
    SUM(CASE WHEN compromised_confidence >= 80 THEN 1 ELSE 0 END) AS source_confidence_80plus_corroboration_required,
    SUM(CASE WHEN compromised_confidence >= 40 AND compromised_confidence < 80 THEN 1 ELSE 0 END) AS source_confidence_40_to_79_99,
    SUM(CASE WHEN compromised_confidence >= 5 AND compromised_confidence < 40 THEN 1 ELSE 0 END) AS source_confidence_5_to_39_99,
    SUM(CASE WHEN compromised_confidence < 5 THEN 1 ELSE 0 END) AS source_confidence_under_5,
    SUM(CASE WHEN secure_boot_state <> 'VALID' THEN 1 ELSE 0 END) AS secure_boot_fail_count,
    MAX(compromised_confidence) AS max_source_reported_confidence,
    MIN(operation_score) AS min_operation_score,
    ARRAY_AGG(DISTINCT hardware_class) AS hardware_classes_present
FROM scoped
GROUP BY office, state_or_territory
ORDER BY max_source_reported_confidence DESC;
