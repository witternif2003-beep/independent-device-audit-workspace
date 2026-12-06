/**
 * Field-office mesh: 56 nodes, one gate.
 *
 * Authority facts are real (CISA KEV advisories, FIRST EPSS scores). The
 * per-office platform profile is a declared synthetic exercise profile; no FBI
 * system is contacted and nothing here is a Bureau finding.
 *
 * Each node seals one advisory fact per tick: SHA-256 packet digest -> LDPC
 * frame round trip -> ML-DSA-65 seal. A node whose frame fails decoding renders
 * as quarantined with its executed proof and is never scored.
 */
import { catalog, replaySet, severityFor, statusFor, epssFor } from "./kev.mjs";
import { fecRoundTrip } from "./fec.mjs";
import { verifySeal } from "./pqc.mjs";
import { h256, canonical, hexToBytes } from "./util.mjs";
import { TICK_MS, currentSeq } from "./ledger.mjs";
import {
  MESH_VERSION,
  OFFICES,
  officeCount,
  offices,
  advisoryFor,
  packetFor,
  isImpaired,
  sealFor,
  declaredMatch,
  scoreFor,
} from "./mesh-directory.mjs";

export { MESH_VERSION, officeCount, offices };

const caches = new Map();

/* One gate, any directory: the domestic mesh and the international post mesh
 * run the same node loop over their own list and cache separately. */
export async function mesh(now = Date.now(), list = OFFICES) {
  const key = list[0]?.id ?? "empty";
  const cache = caches.get(key) ?? { seq: -1, at: 0, value: null };
  caches.set(key, cache);
  const seq = currentSeq(now);
  if (cache.value && cache.seq === seq && now - cache.at < TICK_MS) return cache.value;

  const today = new Date(now).toISOString().slice(0, 10);
  const entries = replaySet();
  const epss = await epssFor(entries.map((entry) => entry.cveID).slice(0, 100));

  const nodes = [];
  const quarantine = [];
  let corrected = 0;

  for (const office of list) {
    const packet = packetFor(office, seq);
    const digest = h256(canonical(packet));
    const impaired = isImpaired(office, seq);
    const fec = fecRoundTrip(hexToBytes(digest), impaired ? 120 : 2, seq + office.index);
    const seal = sealFor(digest);
    const signatureOk = verifySeal(digest, seal.signature);
    corrected += fec.corrected_bits;

    const entry = advisoryFor(office, seq);
    const row = epss.map.get(entry.cveID);
    const epssValue = row ? row.epss : null;
    const isMatch = declaredMatch(office, entry);

    const base = {
      office_id: office.id,
      station: office.station,
      city: office.city,
      state: office.state,
      region: office.region,
      seq,
      profile: office.profile,
      packet,
      seal: { alg: seal.alg, signature_prefix: seal.signature.slice(0, 44), signature_bytes: seal.signature_bytes },
      checks: {
        schema: true,
        fec: fec.ok,
        fec_family: fec.family,
        fec_injected: fec.injected_bit_errors,
        fec_corrected: fec.corrected_bits,
        fec_frame_bytes: fec.frame_bytes,
        signature: signatureOk,
      },
    };

    if (!fec.ok || !signatureOk) {
      quarantine.push({
        office_id: office.id,
        station: office.station,
        seq,
        code: fec.ok ? "SEAL_VERIFY_FAILED" : "FEC_DECODE_FAILURE",
        detail: fec.ok
          ? "ML-DSA-65 verification refused the node seal."
          : `A ${fec.injected_bit_errors}-bit burst exceeded the decoder capacity; the digest did not survive.`,
        proof: {
          check: fec.family,
          injected_bit_errors: fec.injected_bit_errors,
          corrected_bits: fec.corrected_bits,
          residual_errors: fec.residual_errors,
          payload_matches: fec.payload_matches,
          accepted: false,
        },
        simulated_impairment: impaired,
      });
      nodes.push({ ...base, state: "QUARANTINED", disposition: null, score: null, band: null });
      continue;
    }

    const status = statusFor(
      { dueDate: entry.dueDate, knownRansomwareCampaignUse: entry.knownRansomwareCampaignUse, forensicTriage: entry.forensicTriage },
      epssValue,
      today,
    );
    const severity = severityFor(
      { knownRansomwareCampaignUse: entry.knownRansomwareCampaignUse, forensicTriage: entry.forensicTriage },
      epssValue,
    );
    const { score, band } = scoreFor({
      status,
      ransomware: entry.knownRansomwareCampaignUse,
      epss: epssValue,
      matched: isMatch,
    });

    nodes.push({
      ...base,
      state: "SEALED",
      disposition: {
        status,
        severity,
        epss: epssValue,
        epss_percentile: row ? row.percentile : null,
        epss_date: row ? row.date : null,
        days_remaining: Math.round(
          (new Date(`${entry.dueDate}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86400000,
        ),
        declared_exposure: isMatch ? "DECLARED_MATCH" : "NO_DECLARED_MATCH",
        advisory_title: entry.vulnerabilityName.slice(0, 200),
      },
      score,
      band,
    });
  }

  const sealed = nodes.filter((node) => node.state === "SEALED");
  const regions = [...new Set(list.map((office) => office.region))].map((region) => {
    const group = nodes.filter((node) => node.region === region);
    const scored = group.filter((node) => node.score !== null);
    return {
      region,
      offices: group.length,
      sealed: scored.length,
      quarantined: group.length - scored.length,
      mean_score: scored.length ? Math.round(scored.reduce((sum, node) => sum + node.score, 0) / scored.length) : null,
      overdue: group.filter((node) => node.disposition?.status === "OVERDUE").length,
    };
  });

  const value = {
    generated_at: new Date(now).toISOString(),
    mesh_version: MESH_VERSION,
    profile_basis: "SYNTHETIC_EXERCISE_PROFILE",
    disclaimer:
      "Office names are public. Advisories and EPSS scores are real authority data. The per-office platform profile is a declared synthetic exercise profile; no FBI system was contacted and nothing here is a Bureau finding.",
    authority: {
      publisher: catalog().publisher,
      catalog_version: catalog().version,
      catalog_released: catalog().released,
      catalog_count: catalog().count,
      replay_window: entries.length,
      epss: { ok: epss.ok, error: epss.error, scored: epss.map.size },
    },
    transport: {
      tick_ms: TICK_MS,
      seq,
      frames: nodes.length,
      bits_corrected: corrected,
      simulated_impairments: quarantine.length,
      fec_family: "LDPC(512,256,sparse-6,7) / hard-decision bit-flip",
      seal_alg: "ML-DSA-65 (FIPS 204)",
      signatures_verified: sealed.length,
    },
    rollup: {
      offices: nodes.length,
      sealed: sealed.length,
      quarantined: quarantine.length,
      overdue: sealed.filter((node) => node.disposition.status === "OVERDUE").length,
      ransomware_linked: sealed.filter((node) => node.packet.ransomware_use === "Known").length,
      declared_exposure: sealed.filter((node) => node.disposition.declared_exposure === "DECLARED_MATCH").length,
      mean_score: sealed.length ? Math.round(sealed.reduce((sum, node) => sum + node.score, 0) / sealed.length) : null,
      lowest: sealed
        .slice()
        .sort((a, b) => a.score - b.score)
        .slice(0, 4)
        .map((node) => ({ office_id: node.office_id, station: node.station, score: node.score, band: node.band })),
      regions: regions.sort((a, b) => a.region.localeCompare(b.region)),
    },
    nodes,
    quarantine,
  };

  cache.seq = seq;
  cache.at = now;
  cache.value = value;
  return value;
}
