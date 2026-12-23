/** Batch and dossier entry points for the Georgia finance register. */
import {
  pad4,
  pad2,
  MONTHS,
  MONTHS_FULL,
  usd,
  pct,
  utcDay,
  stamp,
  dateLine,
  atTime,
  batchReport,
  byteOf,
  streamFor,
  countyCodeOf,
  sectorFor,
  STREETS,
  EMPLOYERS,
  MERCHANTS,
  CHAINS,
  POSITIONS,
  FORENSIC_STEPS,
  CHARGES,
  GF_VERSION,
  GF_BATCH_SIZE,
  GF_FIRST,
  GF_COUNTY_TOTAL,
  GF_PRACTICE_FAMILIES,
  GF_PRACTICES_PER_FAMILY,
  GF_PRACTICE_COUNT,
  GF_NO_CEILING,
} from "./gf-model.mjs";
import { financeOf, financeFor, metricValues, evidenceFor, metricsFor } from "./gf-ledger.mjs";
import { georgiaFinanceRecord } from "./gf-record.mjs";
import {
  GF_SECTORS,
  GF_SECTOR_TOTAL,
  GF_UNIVERSE,
  GF_CLASSIFICATION,
  GF_NOTE,
  COUNTY_OFFICES,
  LAW_UNITS,
  precinctsFor,
  EDUCATION,
  AIRPORTS,
  STATE_ASSETS,
  CONTRACTOR_TYPES,
  COUNTY_BY_NAME,
  SECTOR_LABELS,
  CATEGORY_FRAMING,
  SECTOR_CHARGES,
  SECTOR_REVIEWS,
} from "./georgia-finance-universe.mjs";
import {
  GF_SOURCES,
  SOURCE_INDEX,
  METRICS,
  GF_METRIC_COUNT,
  GF_PRACTICES,
} from "./georgia-finance-standards.mjs";
import { GEORGIA_COUNTIES } from "./georgia-counties.mjs";
import { mesh } from "./offices.mjs";

export * from "./gf-model.mjs";
export * from "./georgia-finance-universe.mjs";
export * from "./georgia-finance-standards.mjs";
export { georgiaFinanceRecord };

export function georgiaFinanceRow(record, node) {
  return {
    serial: record.serial,
    anomaly_id: record.id,
    county: record.county,
    seat: record.seat,
    sector: record.sector.key,
    sector_label: record.sector.label,
    entity: record.entity.id,
    entity_label: record.entity.name,
    entity_kind: record.entity.kind,
    household: record.entity.id,
    household_label: record.entity.name,
    category: record.category,
    term: record.term,
    status: record.status,
    metrics: record.metrics.count,
    observed: record.metrics.observed,
    top_category: record.metrics.rows.find((row) => row.status === "OBSERVED")?.category ?? "REPORTING",
    risk: record.category,
    net_worth: record.balance_sheet.net_worth,
    unreported_income: record.income_statement.rows[5].value,
    suspicious_total: record.suspicious_transactions.reduce((sum, item) => sum + item.amount, 0),
    practices: record.practice_summary.total,
    budget: record.entity.budget,
    materiality: record.entity.materiality,
    batch: record.batch,
    state: node ? node.state : null,
    cve: node ? node.packet.cve_id : null,
    score: node ? node.score : null,
    band: node ? node.band : null,
    date: record.date,
  };
}

export async function georgiaFinanceBatch(batch = 1, now = Date.now()) {
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  const first = GF_FIRST + (index - 1) * GF_BATCH_SIZE;
  const snapshot = await mesh(now);
  const anomalies = [];
  for (let offset = 0; offset < GF_BATCH_SIZE; offset += 1) {
    const record = georgiaFinanceRecord(first + offset);
    anomalies.push(georgiaFinanceRow(record, snapshot.nodes[offset % snapshot.nodes.length]));
  }
  return {
    finance_version: GF_VERSION,
    scope: "DECLARED_GEORGIA_FINANCE_REGISTER",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    tick_ms: snapshot.transport.tick_ms,
    profile_basis: snapshot.profile_basis,
    report_date: dateLine(now),
    batch: index,
    batch_size: GF_BATCH_SIZE,
    batch_total: null,
    first,
    last: first + anomalies.length - 1,
    next_serial: first + anomalies.length,
    count: anomalies.length,
    county_total: GF_COUNTY_TOTAL,
    sector_total: GF_SECTOR_TOTAL,
    sectors_covered: new Set(anomalies.map((row) => row.sector)).size,
    household_category: "AFRICAN AMERICAN HOUSEHOLD",
    source_ceiling: null,
    no_ceiling: true,
    metrics_per_dossier: GF_METRIC_COUNT,
    practices_per_dossier: GF_PRACTICE_COUNT,
    detail_fields_per_dossier: 465,
    stream: `CONTINUOUS — NO CEILING · 25 RECORDS PER BATCH · ${GF_COUNTY_TOTAL} COUNTIES · ${GF_SECTOR_TOTAL} SECTORS`,
    marking: { classification: GF_CLASSIFICATION },
    note: GF_NOTE,
    universe: GF_UNIVERSE,
    sources: GF_SOURCES.map(({ id, short, title, version, url }) => ({ id, short, title, version, url })),
    anomalies,
  };
}

export async function georgiaFinanceDossier(serial, now = Date.now()) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GF_FIRST) return null;
  const record = georgiaFinanceRecord(number);
  const snapshot = await mesh(now);
  const node = snapshot.nodes[(number - 1) % snapshot.nodes.length];
  if (!node) return null;
  const batch = batchReport(number);
  const dataAsOf = stamp(new Date(now));

  return {
    finance_version: GF_VERSION,
    scope: "DECLARED_GEORGIA_FINANCE_REGISTER",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    anomaly_id: record.id,
    profile_basis: snapshot.profile_basis,
    sector: record.sector,
    universe: GF_UNIVERSE,
    header: {
      addendum: pad4(number),
      report: `GEORGIA FINANCE ANOMALY REPORT — ${dateLine(now).toUpperCase()}`,
      batch_line: `BATCH ${batch.index} · ANOMALIES ${batch.first}–${batch.last} · NO CEILING · ${GF_COUNTY_TOTAL} COUNTIES · ${GF_SECTOR_TOTAL} SECTORS · ${GF_PRACTICE_COUNT} CONTROLS`,
      subject: `GEORGIA US TREASURY ANOMALY REPORT — ${dateLine(now).toUpperCase()} [BATCH ${batch.index}, ANOMALIES ${batch.first}–${batch.last}] — ANOMALY ${pad4(number)} [${record.status}] — ${record.sector.short}: ${record.entity.id} (${record.county.toUpperCase()} COUNTY) — TERM: ${record.term.toUpperCase()} — DATA AS OF ${dataAsOf}`,
      data_as_of: dataAsOf,
      declared_marking: GF_CLASSIFICATION,
      marking_note:
        "Declared exercise marking. This page is public, every entity and value is synthetic, and no bank, exchange, broker, assessor, county, state agency or tax authority was queried.",
      distribution: `FIN / CI / OCIO / GF-${pad4(number)} (EYES ONLY — declared exercise routing)`,
      priority: "P1 (CRITICAL) — declared",
      window: `${stamp(new Date(now))} 0000Z – ${stamp(new Date(now))} 2400Z`,
      detail_scale: "10,000% detail — over 465 finance fields per anomaly, against a four-field summary",
    },
    detection: {
      source: "CISA Known Exploited Vulnerabilities catalog, measured this tick",
      advisory: node.packet.cve_id,
      vendor: node.packet.vendor,
      product: node.packet.product,
      detected_at: record.occurred_at,
      basis:
        "The advisory is authoritative and live. The entity, its balance sheet, transactions and the indicator observations are declared exercise records, not a finding about any person, bank, county, agency, campus, airport or contractor.",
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
      fec: {
        ok: node.checks.fec,
        injected: node.checks.fec_injected,
        corrected: node.checks.fec_corrected,
        frame_bytes: node.checks.fec_frame_bytes,
      },
      seal: node.seal,
      measured_at: snapshot.generated_at,
      tick_ms: snapshot.transport.tick_ms,
    },
    record,
    sources: GF_SOURCES,
    note: GF_NOTE,
  };
}

