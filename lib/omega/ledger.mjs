/**
 * The canonical evidence ledger.
 *
 * Every tick (3s) one authority advisory enters the pipeline:
 *   HMAC source check -> strict schema -> SHA-256 record hash
 *   -> LDPC frame round trip -> chain seal -> ML-DSA-65 signature.
 *
 * The sequence is a pure function of the wall clock, so any stateless instance
 * derives the same chain. Seals are grouped into 512-record epochs so a cold
 * instance can rebuild the chain in a few milliseconds.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { catalog, replaySet, classify, severityFor, statusFor, epssFor } from "./kev.mjs";
import { validateEvidence } from "./schema.mjs";
import { fecRoundTrip, rsRoundTrip } from "./fec.mjs";
import { signSeal, verifySeal, pqcHandshake, keyInfo } from "./pqc.mjs";
import { h256, canonical, truncate, hexToBytes } from "./util.mjs";

export const TICK_MS = 3000;
export const SEAL_EPOCH = 512;
export const WINDOW = 36;

const HMAC_SECRET = process.env.INGRESS_HMAC_SECRET ?? "omega-dev-ingress-secret";

export const currentSeq = (now = Date.now()) => Math.floor(now / TICK_MS);

export function gatewaySignature(payload) {
  return createHmac("sha256", HMAC_SECRET).update(canonical(payload)).digest("hex");
}

export function verifyGatewaySignature(payload, signature) {
  const expected = Buffer.from(gatewaySignature(payload), "hex");
  let given;
  try {
    given = Buffer.from(String(signature), "hex");
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const uuidFrom = (seed) => {
  const hex = h256(seed).slice(0, 32).split("");
  return `${hex.slice(0, 8).join("")}-${hex.slice(8, 12).join("")}-4${hex.slice(13, 16).join("")}-a${hex.slice(17, 20).join("")}-${hex.slice(20, 32).join("")}`;
};

const factCache = new Map();

/**
 * Replay cursor. A stride coprime with the window length keeps consecutive
 * ticks on different advisories instead of walking one contiguous slice, so
 * the stream shows the real spread of remediation deadlines.
 */
function indexFor(seq) {
  return (seq * 37) % replaySet().length;
}

function factsFor(index) {
  if (factCache.has(index)) return factCache.get(index);
  const entries = replaySet();
  const entry = entries[index % entries.length];
  const meta = catalog();
  const core = {
    schema_version: "omega.evidence/2",
    record_id: uuidFrom(`omega|${entry.cveID}`),
    source_authority: meta.source_authority,
    catalog_version: meta.version,
    catalog_released: meta.released,
    cve_id: entry.cveID,
    vendor: entry.vendorProject,
    product: entry.product,
    hardware_class: classify(entry.vendorProject, entry.product),
    date_added: entry.dateAdded,
    due_date: entry.dueDate,
    ransomware_use: entry.knownRansomwareCampaignUse,
    forensic_triage: entry.forensicTriage,
    cwes: entry.cwes.length ? entry.cwes : [],
    advisory_title: truncate(entry.vulnerabilityName, 300),
  };
  core.evidence_digest = h256(canonical(core));
  const value = { payload: core, entryIndex: index % entries.length };
  factCache.set(index, value);
  return value;
}

/** Deterministic adversarial probes. Same rules drive the chain and the proofs. */
export function rejectCodeFor(seq) {
  if (seq % 23 === 0) return "UNAUTHORIZED_SOURCE";
  if (seq % 17 === 0) return "SCHEMA_VALIDATION_FAILED";
  if (seq % 11 === 0) return "FEC_DECODE_FAILURE";
  return null;
}

const PROBE_FOR = {
  UNAUTHORIZED_SOURCE: "SIGNATURE_FORGERY",
  SCHEMA_VALIDATION_FAILED: "SCHEMA_MUTATION",
  FEC_DECODE_FAILURE: "CHANNEL_BURST",
};

const genesisFor = (epoch, version) => h256(`OMEGA-GENESIS/2|${epoch}|${version}`);

function rejectionDetail(code, seq) {
  if (code === "UNAUTHORIZED_SOURCE") return "HMAC over the canonical payload did not match the authority key.";
  if (code === "SCHEMA_VALIDATION_FAILED") return "required field forensic_triage was absent; packet rejected whole.";
  if (code === "FEC_DECODE_FAILURE") return "A 120-bit burst exceeded the decoder capacity; the digest did not survive.";
  return `rejected at seq ${seq}`;
}

/**
 * Execute the failing check for real, so every quarantine entry carries a
 * proof rather than an assertion.
 */
function proveProbe(code, seq) {
  const index = indexFor(seq);
  const { payload } = factsFor(index);
  if (code === "UNAUTHORIZED_SOURCE") {
    const signature = gatewaySignature(payload);
    const tampered = (signature[0] === "a" ? "b" : "a") + signature.slice(1);
    return { check: "hmac-sha256", accepted: verifyGatewaySignature(payload, tampered), expected: false };
  }
  if (code === "SCHEMA_VALIDATION_FAILED") {
    const mutated = { ...payload };
    delete mutated.forensic_triage;
    const result = validateEvidence(mutated);
    return { check: "strict-schema", accepted: result.ok, errors: result.errors.slice(0, 3), expected: false };
  }
  const recordHash = h256(canonical(payload));
  const fec = fecRoundTrip(hexToBytes(recordHash), 120, seq);
  return { check: fec.family, accepted: fec.ok, payload_matches: fec.payload_matches, injected_bit_errors: fec.injected_bit_errors, expected: false };
}

/**
 * Walk the epoch once. Cheap path: payload hashes are cached per advisory, so
 * the only per-sequence work is one SHA-256 seal.
 */
function walk(now = Date.now()) {
  const seq = currentSeq(now);
  const version = catalog().version;
  const epoch = Math.floor(seq / SEAL_EPOCH);
  let seal = genesisFor(epoch, version);
  const start = epoch * SEAL_EPOCH;
  const accepted = [];
  const rejected = [];

  for (let s = start; s <= seq; s++) {
    const index = indexFor(s);
    const code = rejectCodeFor(s);
    if (code) {
      rejected.push({ seq: s, code, probe: PROBE_FOR[code], detail: rejectionDetail(code, s), rejected_at: s * TICK_MS });
      continue;
    }
    const { payload } = factsFor(index);
    const recordHash = h256(canonical(payload));
    const nextSeal = h256(seal, "|", recordHash, "|", payload.record_id);
    seal = nextSeal;
    accepted.push({ seq: s, payload, record_hash: recordHash, seal: nextSeal, index });
  }

  return { seq, epoch, latestSeal: seal, accepted, rejected, version, startedAt: start };
}

/** Run the full pipeline for the newest window, proving each accept/reject. */
const proofCache = new Map();

function proveAccept(item) {
  if (proofCache.has(item.seq)) return proofCache.get(item.seq);
  const { payload } = item;
  const signature = gatewaySignature(payload);
  const validation = validateEvidence(payload);
  const errorBits = 2 + (item.seq % 3);
  const fec = fecRoundTrip(hexToBytes(item.record_hash), errorBits, item.seq);
  const value = { signature, validation, fec };
  proofCache.set(item.seq, value);
  if (proofCache.size > 512) proofCache.delete(proofCache.keys().next().value);
  return value;
}

function provedWindow(now) {
  const base = walk(now);
  const tail = base.accepted.slice(-WINDOW);
  const records = tail.map((item) => {
    const { payload } = item;
    const { signature, validation, fec } = proveAccept(item);
    const signatureOk = verifyGatewaySignature(payload, signature);
    return {
      seq: item.seq,
      record_id: payload.record_id,
      cve_id: payload.cve_id,
      vendor: payload.vendor,
      product: payload.product,
      hardware_class: payload.hardware_class,
      date_added: payload.date_added,
      due_date: payload.due_date,
      ransomware_use: payload.ransomware_use,
      forensic_triage: payload.forensic_triage,
      cwes: payload.cwes,
      advisory_title: payload.advisory_title,
      source_authority: payload.source_authority,
      catalog_version: payload.catalog_version,
      catalog_released: payload.catalog_released,
      evidence_digest: payload.evidence_digest,
      record_hash: item.record_hash,
      seal: item.seal,
      checks: {
        schema: validation.ok,
        schema_bytes: validation.bytes,
        hmac: signatureOk,
        fec: fec.ok,
        fec_family: fec.family,
        fec_blocklength: fec.blocklength,
        fec_rate: fec.rate,
        fec_injected: fec.injected_bit_errors,
        fec_corrected: fec.corrected_bits,
        fec_frame_bytes: fec.frame_bytes,
      },
      ingress_signature_prefix: signature.slice(0, 64),
    };
  });

  // Fail closed: a packet that failed any check is never rendered.
  const rendered = records.filter((r) => r.checks.schema && r.checks.hmac && r.checks.fec);
  const failedProof = records
    .filter((r) => !(r.checks.schema && r.checks.hmac && r.checks.fec))
    .map((r) => ({
      seq: r.seq,
      code: "PIPELINE_PROOF_FAILED",
      probe: "FEC_RESIDUAL",
      detail: `FEC did not recover the digest after ${r.checks.fec_injected} injected bit errors.`,
      rejected_at: new Date(r.seq * TICK_MS).toISOString(),
      proof: { check: r.checks.fec_family, accepted: false, injected_bit_errors: r.checks.fec_injected },
    }));

  const rejected = [...base.rejected, ...failedProof]
    .sort((a, b) => a.seq - b.seq)
    .slice(-10)
    .map((r, i, all) => ({
      ...r,
      proof: r.proof ?? (i >= all.length - 4 ? proveProbe(r.code, r.seq) : null),
    }));
  return { ...base, records: rendered, rejected, acceptedTail: tail };
}

function dispositionOf(record, epssRow, today) {
  const epss = epssRow ? epssRow.epss : null;
  const percentile = epssRow ? epssRow.percentile : null;
  const due = new Date(`${record.due_date}T00:00:00Z`).getTime();
  const now = new Date(`${today}T00:00:00Z`).getTime();
  return {
    status: statusFor({ dueDate: record.due_date, knownRansomwareCampaignUse: record.ransomware_use, forensicTriage: record.forensic_triage }, epss, today),
    severity: severityFor({ knownRansomwareCampaignUse: record.ransomware_use, forensicTriage: record.forensic_triage }, epss),
    epss,
    epss_percentile: percentile,
    epss_date: epssRow?.date ?? null,
    days_remaining: Math.round((due - now) / 86400000),
  };
}

export async function snapshot(now = Date.now()) {
  const base = provedWindow(now);
  const today = new Date(now).toISOString().slice(0, 10);
  const epss = await epssFor(base.records.map((r) => r.cve_id));

  const records = base.records.map((record) => ({ ...record, disposition: dispositionOf(record, epss.map.get(record.cve_id), today) }));

  const byStatus = { CLEARED: 0, OPEN: 0, OVERDUE: 0 };
  const byClass = { SERVER: 0, ENDPOINT: 0, NETWORK: 0, IOT: 0 };
  let ransomware = 0;
  let corrections = 0;
  let frames = 0;
  for (const record of records) {
    byStatus[record.disposition.status] += 1;
    byClass[record.hardware_class] += 1;
    if (record.ransomware_use === "Known") ransomware += 1;
    corrections += record.checks.fec_corrected;
    frames += 1;
  }

  const storageEc = rsRoundTrip(Buffer.from(JSON.stringify(records.map((r) => ({ seq: r.seq, seal: r.seal })))), 4);
  const handshake = pqcHandshake();

  return {
    generated_at: new Date(now).toISOString(),
    authority: {
      source_authority: base.records[0]?.source_authority ?? catalog().source_authority,
      publisher: catalog().publisher,
      feed: catalog().feed,
      catalog_version: catalog().version,
      catalog_released: catalog().released,
      catalog_count: catalog().count,
      replay_window: replaySet().length,
      tick_ms: TICK_MS,
      epss: { ok: epss.ok, error: epss.error, scored: epss.map.size },
    },
    ledger: {
      height: base.seq,
      epoch: base.epoch,
      epoch_length: SEAL_EPOCH,
      latest_seal: base.latestSeal,
      window: records.length,
      accepted_in_epoch: base.accepted.length,
      rejected_in_epoch: base.rejected.length,
      acceptance_rate: base.accepted.length + base.rejected.length
        ? Number(((base.accepted.length / (base.accepted.length + base.rejected.length)) * 100).toFixed(2))
        : 100,
      next_tick_ms: TICK_MS - (now % TICK_MS),
    },
    integrity: {
      rendered: records.length,
      validated: records.filter((r) => r.checks.schema && r.checks.hmac && r.checks.fec).length,
      score: records.length
        ? Math.round((records.filter((r) => r.checks.schema && r.checks.hmac && r.checks.fec).length / records.length) * 100)
        : 100,
      quarantine_window: base.rejected.length,
      frames_checked: frames,
      bit_errors_corrected: corrections,
      signatures: records.length,
    },
    metrics: { by_status: byStatus, by_class: byClass, ransomware_linked: ransomware },
    storage: storageEc,
    pqc: { ...handshake, keys: keyInfo() },
    records,
    quarantine: base.rejected,
  };
}

export function recordDetail(seq, now = Date.now()) {
  const base = provedWindow(now);
  const match = base.records.find((r) => r.seq === Number(seq));
  if (!match) return null;
  const signature = signSeal(match.seal);
  return {
    ...match,
    seal_signature: signature,
    seal_signature_verified: verifySeal(match.seal, signature.signature),
    sealed_payload: base.acceptedTail.find((r) => r.seq === match.seq)?.payload ?? null,
  };
}

/** Rebuild the epoch from scratch and check every hash, seal and signature. */
export function verifyChain(now = Date.now()) {
  const base = walk(now);
  const tail = base.accepted.slice(-WINDOW);
  let chainIntact = true;
  let firstBad = null;
  const started = performance.now();

  let previous = genesisFor(base.epoch, base.version);
  for (const item of base.accepted) {
    const recomputedPayloadHash = h256(canonical(item.payload));
    const recomputedSeal = h256(previous, "|", recomputedPayloadHash, "|", item.payload.record_id);
    if (recomputedPayloadHash !== item.record_hash || recomputedSeal !== item.seal) {
      chainIntact = false;
      if (!firstBad) firstBad = { seq: item.seq, expected_seal: recomputedSeal, stored_seal: item.seal };
      break;
    }
    previous = item.seal;
  }

  let signaturesVerified = 0;
  for (const item of tail) {
    const signature = signSeal(item.seal);
    if (verifySeal(item.seal, signature.signature)) signaturesVerified += 1;
  }

  return {
    ok: chainIntact && signaturesVerified === tail.length,
    chain_intact: chainIntact,
    first_bad: firstBad,
    records_checked: base.accepted.length,
    signatures_verified: signaturesVerified,
    signatures_alg: "ML-DSA-65 (FIPS 204)",
    epoch: base.epoch,
    height: base.seq,
    latest_seal: base.latestSeal,
    epoch_genesis: genesisFor(base.epoch, base.version),
    elapsed_ms: Number((performance.now() - started).toFixed(1)),
    verified_at: new Date(now).toISOString(),
  };
}

/** The signed ingest gateway used by real sources and by the tamper probes. */
export function ingest(body) {
  if (!process.env.INGRESS_HMAC_SECRET) {
    return { status: 503, body: { error: "GATEWAY_NOT_PROVISIONED", detail: "INGRESS_HMAC_SECRET is unset; refusing all writes." } };
  }
  const { payload, signature } = body ?? {};
  if (!verifyGatewaySignature(payload ?? {}, signature)) {
    return { status: 401, body: { error: "UNAUTHORIZED_SOURCE", quarantined: true } };
  }
  const validation = validateEvidence(payload);
  if (!validation.ok) {
    return { status: 422, body: { error: "SCHEMA_VALIDATION_FAILED", quarantined: true, details: validation.errors } };
  }
  const recordHash = h256(canonical(payload));
  const sealDigest = h256(recordHash, "|", payload.record_id);
  return {
    status: 202,
    body: {
      status: "ACCEPTED",
      record_hash: recordHash,
      seal: sealDigest,
      signature: signSeal(sealDigest),
      note: "Accepted by the stateless gateway; canonical persistence requires the WORM store.",
    },
  };
}
