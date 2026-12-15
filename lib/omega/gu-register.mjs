/** Batch and dossier entry points for the Georgia undercover register. */
import { GEORGIA_COUNTIES } from "./georgia-counties.mjs";
import { mesh } from "./offices.mjs";
import {
  GU_VERSION, GU_BATCH_SIZE, GU_FIRST, GU_INDICATOR_COUNT, GU_PRACTICE_COUNT,
  GU_CLASSIFICATION, GU_NOTE, GU_SOURCES,
} from "./gu-model.mjs";
import { georgiaUndercoverRecord, pad4, stamp, dateLine, batchReport } from "./georgia-undercover.mjs";

export function georgiaUndercoverRow(record, node) {
  return {
    serial: record.serial,
    anomaly_id: record.id,
    county: record.county,
    seat: record.seat,
    sector: record.sector.key,
    sector_label: record.sector.label,
    entity: record.entity.id,
    entity_label: record.entity.name,
    officer_id: record.officer.id,
    officer_callsign: record.officer.callsign,
    current_location: record.officer.current_location,
    auxiliary_count: record.auxiliary.length,
    category: record.category,
    term: record.term,
    status: record.status,
    risk: record.category,
    metrics: record.metrics.count,
    observed: record.metrics.observed,
    top_category: record.category,
    categories: [...new Set(record.metrics.rows.filter((r) => r.status === "OBSERVED").map((r) => r.category))],
    funds_total: record.funds.total,
    flagged_total: record.funds.flagged_total,
    practices: record.practice_summary.total,
    batch: record.batch,
    state: node ? node.state : null,
    cve: node ? node.packet.cve_id : null,
    score: node ? node.score : null,
    band: node ? node.band : null,
    date: record.date,
  };
}

export async function georgiaUndercoverBatch(batch = 1, now = Date.now()) {
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  const first = GU_FIRST + (index - 1) * GU_BATCH_SIZE;
  const snapshot = await mesh(now);
  const anomalies = [];
  for (let offset = 0; offset < GU_BATCH_SIZE; offset += 1) {
    const record = georgiaUndercoverRecord(first + offset, now);
    anomalies.push(georgiaUndercoverRow(record, snapshot.nodes[offset % snapshot.nodes.length]));
  }
  return {
    undercover_version: GU_VERSION,
    scope: "DECLARED_GEORGIA_UNDERCOVER_REGISTER",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    tick_ms: snapshot.transport.tick_ms,
    profile_basis: snapshot.profile_basis,
    report_date: dateLine(now),
    batch: index,
    batch_size: GU_BATCH_SIZE,
    batch_total: null,
    first,
    last: first + anomalies.length - 1,
    next_serial: first + anomalies.length,
    count: anomalies.length,
    county_total: GEORGIA_COUNTIES.length,
    sectors_covered: 1,
    household_category: "AFRICAN AMERICAN HOUSEHOLD",
    source_ceiling: null,
    no_ceiling: true,
    metrics_per_dossier: GU_INDICATOR_COUNT,
    practices_per_dossier: GU_PRACTICE_COUNT,
    detail_fields_per_dossier: 312,
    stream: `CONTINUOUS — NO CEILING · 25 RECORDS PER BATCH · ${GEORGIA_COUNTIES.length} COUNTIES · 25 INDICATORS · ${GU_PRACTICE_COUNT} CONTROLS`,
    marking: { classification: GU_CLASSIFICATION },
    note: GU_NOTE,
    sources: GU_SOURCES.map(({ id, short, title, version, url }) => ({ id, short, title, version, url })),
    jurisdiction: {
      authority: "Georgia Bureau of Investigation (public authority reference)",
      counties: GEORGIA_COUNTIES.map(([name, seat]) => ({ name, seat })),
    },
    anomalies,
  };
}

export async function georgiaUndercoverDossier(serial, now = Date.now()) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GU_FIRST) return null;
  const record = georgiaUndercoverRecord(number, now);
  const snapshot = await mesh(now);
  const node = snapshot.nodes[(number - 1) % snapshot.nodes.length];
  if (!node) return null;
  const batch = batchReport(number);
  const dataAsOf = stamp(new Date(now));
  return {
    undercover_version: GU_VERSION,
    scope: "DECLARED_GEORGIA_UNDERCOVER_REGISTER",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    anomaly_id: record.id,
    profile_basis: snapshot.profile_basis,
    sector: record.sector,
    header: {
      addendum: pad4(number),
      report: `GEORGIA UNDERCOVER OPERATIONS ANOMALY REPORT — ${dateLine(now).toUpperCase()}`,
      batch_line: `BATCH ${batch.index} · ANOMALIES ${batch.first}–${batch.last} · NO CEILING · ${GEORGIA_COUNTIES.length} COUNTIES · 25 INDICATORS · ${GU_PRACTICE_COUNT} CONTROLS`,
      subject: `GEORGIA STATE UNDERCOVER OPERATIONS — ALL 159 COUNTIES — DEEP DIVE 1:1 ANOMALY ${pad4(number)} [${record.status}] — ${record.sector.short}: ${record.entity.id} (${record.county.toUpperCase()} COUNTY) — TERM: ${record.term.toUpperCase()} — DATA AS OF ${dataAsOf}`,
      data_as_of: dataAsOf,
      declared_marking: GU_CLASSIFICATION,
      marking_note: "Declared exercise marking. This page is public, every officer, auxiliary, household and value is synthetic, and no GBI, FBI, NSA, county or state agency was queried.",
      distribution: `UC / GBI-REF / UC-${pad4(number)} (EYES ONLY — declared exercise routing)`,
      priority: "P1 (CRITICAL) — declared",
      window: `${stamp(new Date(now))} 0000Z – ${stamp(new Date(now))} 2400Z`,
      detail_scale: "10,000% detail — over 312 undercover fields per anomaly, against a four-field summary",
    },
    detection: {
      source: "CISA Known Exploited Vulnerabilities catalog, measured this tick",
      advisory: node.packet.cve_id,
      vendor: node.packet.vendor,
      product: node.packet.product,
      detected_at: record.occurred_at,
      basis: "The advisory is authoritative and live. The officer, auxiliary, household, locations, transactions and indicator observations are declared exercise records, not a finding about any person, officer, agency, county or address.",
    },
    live: {
      state: node.state,
      cve: node.packet.cve_id,
      vendor: node.packet.vendor,
      product: node.packet.product,
      date_added: node.packet.date_added,
      due_date: node.packet.due_date,
      status: node.disposition ? node.disposition.status : null,
      epss: node.disposition ? node.disposition.epss : null,
      days_remaining: node.disposition ? node.disposition.days_remaining : null,
      score: node.score,
      band: node.band,
      digest: node.packet.evidence_digest,
      fec: { ok: node.checks.fec, injected: node.checks.fec_injected, corrected: node.checks.fec_corrected, frame_bytes: node.checks.fec_frame_bytes },
      seal: node.seal,
      measured_at: snapshot.generated_at,
      tick_ms: snapshot.transport.tick_ms,
    },
    record,
    sources: GU_SOURCES,
    note: GU_NOTE,
  };
}
