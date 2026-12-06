/**
 * OMEGA control plane (policy-as-code).
 *
 * Every admin action is authorised here, then appended to a hash-chained,
 * ML-DSA-signed audit log. Sealed paths are never mutable through this plane,
 * so a delete/overwrite request is refused before it can reach storage.
 */
import { h256 } from "./util.mjs";
import { signSeal, verifySeal } from "./pqc.mjs";

export const ACTIONS = {
  READ_LEDGER: { dualControl: false, sealed: false, description: "Read the canonical ledger window." },
  EXPORT_REPORT: { dualControl: false, sealed: false, description: "Export the evidence report." },
  UPDATE_INGESTION_SCHEMA: { dualControl: true, sealed: false, description: "Change the strict evidence contract." },
  ROTATE_SEAL_KEY: { dualControl: true, sealed: false, description: "Rotate the ML-DSA seal key." },
  DELETE_SEALED_SEGMENT: { dualControl: true, sealed: true, description: "Delete a sealed WORM segment." },
  OVERWRITE_SEALED_SEGMENT: { dualControl: true, sealed: true, description: "Rewrite a sealed WORM segment." },
};

let auditChain = [{ seq: 0, seal: h256("OMEGA-AUDIT-GENESIS/1"), entry: { event: "GENESIS" } }];

export function auditLog() {
  return auditChain.map(({ seq, seal, entry }) => ({ seq, seal, ...entry }));
}

function appendAudit(entry) {
  const previous = auditChain[auditChain.length - 1];
  const seq = previous.seq + 1;
  const seal = h256(previous.seal, "|", h256(JSON.stringify(entry)));
  const signature = signSeal(seal);
  const row = {
    seq,
    seal,
    entry: {
      ...entry,
      seal_signature: signature.signature,
      seal_signature_alg: signature.alg,
      seal_signature_verified: verifySeal(seal, signature.signature),
    },
  };
  auditChain = [...auditChain, row];
  if (auditChain.length > 60) auditChain = [auditChain[0], ...auditChain.slice(-59)];
  return row;
}

export function policy() {
  return {
    protocol: "OMEGA/1",
    standards: ["NIST SP 800-53 AU-9", "21 CFR Part 11", "NIST SP 800-207A"],
    actions: Object.entries(ACTIONS).map(([name, spec]) => ({ name, ...spec })),
    rules: [
      "MFA-verified principal required for every write action.",
      "Mutating actions require a second approver whose id differs from the requester.",
      "Sealed paths are immutable; delete/overwrite is refused at the policy layer.",
      "Every decision, allowed or refused, is appended to the signed audit chain.",
    ],
    worm: {
      application_layer: "WORMViolationError on any sealed-path mutation",
      storage_layer: "S3 Object Lock COMPLIANCE (infra/terraform) — declared, not applied here",
      os_layer: "0o400 sealed segments on the Kubernetes profile — declared, not applied here",
    },
  };
}

export function authorize(request) {
  const action = String(request?.action ?? "");
  const user = request?.user ?? {};
  const context = request?.context ?? {};
  const spec = ACTIONS[action];
  const base = { action, actor: user.id ?? "anonymous", at: new Date().toISOString() };

  const deny = (code, detail) => {
    const row = appendAudit({ ...base, outcome: "REFUSED", code, detail, context });
    return { status: 403, body: { error: code, detail, audit_seq: row.seq, audit_seal: row.seal } };
  };

  if (!spec) {
    const row = appendAudit({ ...base, outcome: "REFUSED", code: "UNKNOWN_ACTION" });
    return { status: 400, body: { error: "UNKNOWN_ACTION", audit_seq: row.seq } };
  }
  if (!user.id || user.mfa_verified !== true) return deny("MFA_REQUIRED", "Principal must present a valid, MFA-verified identity.");
  if (spec.sealed) return deny("OMEGA_WORM_VIOLATION", "Sealed segments are immutable. The request never reached storage.");

  if (spec.dualControl) {
    const approver = context.second_approver_id;
    if (!approver) return deny("OMEGA_DUAL_CONTROL_VIOLATION", "A second approver is required for this action.");
    if (approver === user.id) return deny("OMEGA_DUAL_CONTROL_VIOLATION", "The approver cannot be the requester.");
  }

  const row = appendAudit({ ...base, outcome: "AUTHORIZED", context: spec.dualControl ? context : {} });
  return {
    status: 200,
    body: {
      status: "AUTHORIZED",
      action,
      dual_control: spec.dualControl,
      audit_seq: row.seq,
      audit_seal: row.seal,
      audit_signature_verified: row.entry.seal_signature_verified,
      applied: false,
      note: "Policy decision recorded. No infrastructure change is executed by this endpoint.",
    },
  };
}
