import test from "node:test";
import assert from "node:assert/strict";

import { fecRoundTrip, rsRoundTrip, frameEncode, frameDecode } from "../lib/omega/fec.mjs";
import { validateEvidence } from "../lib/omega/schema.mjs";
import { snapshot, verifyChain, ingest, gatewaySignature, rejectCodeFor } from "../lib/omega/ledger.mjs";
import { authorize, auditLog } from "../lib/omega/admin.mjs";
import { pqcHandshake, keyInfo, signSeal, verifySeal } from "../lib/omega/pqc.mjs";

const digest = new Uint8Array(32).fill(7);

test("LDPC frame survives bursts inside its capacity", () => {
  for (const bits of [1, 2, 3, 4]) {
    const result = fecRoundTrip(digest, bits, 99);
    assert.equal(result.ok, true, `expected recovery at ${bits} bit errors`);
    assert.equal(result.payload_matches, true);
  }
});

test("LDPC frame refuses a burst beyond capacity", () => {
  const result = fecRoundTrip(digest, 120, 99);
  assert.equal(result.ok, false);
  assert.equal(result.payload_matches, false);
});

test("a clean frame decodes with no corrections", () => {
  const decoded = frameDecode(frameEncode(digest));
  assert.equal(decoded.converged, true);
  assert.equal(decoded.corrected_bits, 0);
  assert.deepEqual([...decoded.payload], [...digest]);
});

test("Cauchy RS(8+4) rebuilds a segment with four erased shards", () => {
  const payload = Buffer.from("omega canonical evidence segment ".repeat(40));
  const result = rsRoundTrip(payload, 4);
  assert.equal(result.ok, true);
  assert.equal(result.parity_shards, 4);
});

test("RS recovery fails when the shard count falls below the data threshold", () => {
  const payload = Buffer.from("omega canonical evidence segment ".repeat(8));
  const result = rsRoundTrip(payload, 5);
  assert.equal(result.ok, false);
});

const validPacket = {
  schema_version: "omega.evidence/2",
  record_id: "123e4567-e89b-42d3-a456-426614174000",
  source_authority: "AUTH-CISA-KEV",
  catalog_version: "2026.12.04",
  catalog_released: "2026-12-04T18:49:17.5459Z",
  cve_id: "CVE-2021-44228",
  vendor: "Apache",
  product: "Log4j",
  hardware_class: "SERVER",
  date_added: "2021-12-10",
  due_date: "2021-12-24",
  ransomware_use: "Known",
  forensic_triage: "Yes",
  cwes: ["CWE-502"],
  advisory_title: "Apache Log4j remote code execution",
  evidence_digest: "a".repeat(64),
};

test("strict schema accepts a complete packet", () => {
  assert.equal(validateEvidence(validPacket).ok, true);
});

test("strict schema rejects unknown and missing fields", () => {
  const extra = validateEvidence({ ...validPacket, sneaked: true });
  assert.equal(extra.ok, false);
  assert.ok(extra.errors.some((error) => error.includes("unexpected field")));

  const missing = { ...validPacket };
  delete missing.forensic_triage;
  const result = validateEvidence(missing);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes("forensic_triage")));
});

test("gateway signature is bound to the canonical packet", () => {
  const signature = gatewaySignature(validPacket);
  const tampered = { ...validPacket, product: "Log4j-other" };
  assert.notEqual(gatewaySignature(tampered), signature);
});

test("the write gateway refuses everything without a provisioned secret", () => {
  const result = ingest({ payload: validPacket, signature: "00" });
  assert.equal(result.status, 503);
  assert.equal(result.body.error, "GATEWAY_NOT_PROVISIONED");
});

test("ML-DSA seals verify and reject a modified digest", () => {
  const digestHex = "b".repeat(64);
  const signature = signSeal(digestHex);
  assert.equal(signature.standard, "FIPS 204");
  assert.equal(signature.signature_bytes, 3309);
  assert.equal(verifySeal(digestHex, signature.signature), true);
  assert.equal(verifySeal("c".repeat(64), signature.signature), false);
});

test("ML-KEM-768 handshake round trips with a 1,088-byte ciphertext", () => {
  const handshake = pqcHandshake();
  assert.equal(handshake.roundtrip_ok, true);
  assert.equal(handshake.ciphertext_bytes, 1088);
  assert.equal(keyInfo().kem.shared_secret_bytes, 32);
});

test("live snapshot renders only fully validated packets", async () => {
  const current = await snapshot();
  assert.ok(current.records.length > 0);
  assert.equal(current.integrity.rendered, current.integrity.validated);
  assert.equal(current.integrity.score, 100);
  for (const record of current.records) {
    assert.equal(record.checks.schema, true);
    assert.equal(record.checks.hmac, true);
    assert.equal(record.checks.fec, true);
  }
});

test("quarantine entries carry an executed refusal proof", async () => {
  const current = await snapshot();
  assert.ok(current.quarantine.length > 0);
  const proved = current.quarantine.filter((item) => item.proof);
  assert.ok(proved.length > 0);
  for (const item of proved) assert.equal(item.proof.accepted, false);
});

test("the epoch chain rebuilds and every signature verifies", () => {
  const result = verifyChain();
  assert.equal(result.chain_intact, true);
  assert.equal(result.ok, true);
  assert.ok(result.signatures_verified > 0);
});

test("deterministic probe rules drive acceptance", () => {
  assert.equal(rejectCodeFor(24), null);
  assert.equal(rejectCodeFor(23), "UNAUTHORIZED_SOURCE");
  assert.equal(rejectCodeFor(17), "SCHEMA_VALIDATION_FAILED");
  assert.equal(rejectCodeFor(11), "FEC_DECODE_FAILURE");
});

test("control plane refuses sealed-path mutation and enforces dual control", () => {
  const user = { id: "auditor.01", mfa_verified: true };

  const worm = authorize({ action: "DELETE_SEALED_SEGMENT", user, context: { second_approver_id: "reviewer.02" } });
  assert.equal(worm.status, 403);
  assert.equal(worm.body.error, "OMEGA_WORM_VIOLATION");

  const solo = authorize({ action: "UPDATE_INGESTION_SCHEMA", user, context: {} });
  assert.equal(solo.body.error, "OMEGA_DUAL_CONTROL_VIOLATION");

  const selfApprove = authorize({ action: "UPDATE_INGESTION_SCHEMA", user, context: { second_approver_id: "auditor.01" } });
  assert.equal(selfApprove.body.error, "OMEGA_DUAL_CONTROL_VIOLATION");

  const dual = authorize({ action: "UPDATE_INGESTION_SCHEMA", user, context: { second_approver_id: "reviewer.02" } });
  assert.equal(dual.status, 200);
  assert.equal(dual.body.audit_signature_verified, true);
});

test("control plane requires MFA", () => {
  const result = authorize({ action: "READ_LEDGER", user: { id: "auditor.01", mfa_verified: false } });
  assert.equal(result.body.error, "MFA_REQUIRED");
});

test("the audit log is hash chained", () => {
  const log = auditLog();
  assert.ok(log.length > 2);
  assert.notEqual(log[0].seal, log[1].seal);
});
