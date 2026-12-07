import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";
import {
  DOSSIER_VERSION,
  PROTOCOL,
  VECTORS,
  addendumFor,
  dossierEntry,
  unitsFor,
  vectorFor,
} from "../lib/omega/dossier.mjs";
import { anomalies } from "../lib/omega/anomalies.mjs";

export const config = { runtime: "nodejs" };

/* Addendum dossiers in the supplied exercise format.
 *
 * The body is the declared narrative: vectors, materials, signals and
 * directives, all labelled exercise content. Each response carries its own
 * `live` gate block so this tab is self-contained and shares no client state
 * with the live anomaly tab. No per-office measurement exists; the gate is the
 * same source queue every recipient receives.
 */

const LIVE_NOTE =
  "Only the live gate block is measured. Every material, signal, intercept and directive line comes from the supplied exercise narrative, is unvalidated, and is not a finding about any office, device or person.";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const pad = (value) => String(value).padStart(2, "0");

function stamp(date) {
  return `${pad(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/* The reporting window that contains `now`: a live 12-hour UTC block. */
function windowFor(now) {
  const date = new Date(now);
  const early = date.getUTCHours() < 12;
  return `${stamp(date)} ${early ? "0000Z" : "1200Z"} \u2013 ${stamp(date)} ${early ? "1200Z" : "2400Z"}`;
}

function declaredBlock(office, vector, units) {
  return {
    vector: { code: vector.code, label: vector.label },
    audited_units: units,
    protocol: PROTOCOL,
    declared_passes: 0,
    declared_failures: units,
    verdict: "ZERO PASSED \u2014 DECLARED P1 TIER-1",
    sections: [
      { key: "A", title: "Materials science & substrate", points: vector.materials },
      { key: "B", title: "Signal integrity", points: vector.signal },
      { key: "C", title: "Exfiltration mechanics", points: vector.exfil },
      { key: "D", title: "Firmware & hardware kill-switch", points: vector.firmware },
    ],
    impact: [
      `Declared intercept geometry: ${vector.range}.`,
      `Declared receiver: ${vector.receiver}.`,
      "Declared supply-chain assessment: the narrative places the modification at fabrication, before assembly.",
      "No part of this assessment was performed by this desk and no site was contacted.",
    ],
    directives: [
      ...vector.exercise,
      "Real: clear the sealed advisory above by its KEV due date; the gate re-runs every 3 s tick.",
    ],
  };
}

function indexRow(entry) {
  const { office, scope } = entry;
  const vector = vectorFor(office);
  return {
    office_id: office.id,
    scope,
    station: office.station,
    region: office.region,
    addendum: addendumFor(office, scope),
    vector_code: vector.code,
    vector_label: vector.label,
    audited_units: unitsFor(office),
  };
}

function staticDossier(id, now = Date.now()) {
  const entry = dossierEntry(id);
  if (!entry) return null;
  const { office, scope } = entry;
  const vector = vectorFor(office);
  const units = unitsFor(office);
  const isIntl = scope === "INTERNATIONAL";
  const label = isIntl ? `INTERNATIONAL POST ${office.index + 1}` : `FIELD OFFICE ${office.index + 1}`;
  const callsign = isIntl ? `${office.city.toUpperCase()} LEGAT` : `${office.city.toUpperCase()} STATION`;
  const route = isIntl ? `LEGAT-${office.index + 1}` : `DO-STATION-${office.index + 1}`;
  const addendum = addendumFor(office, scope);
  const dataAsOf = stamp(new Date(now));

  return {
    dossier_version: DOSSIER_VERSION,
    scope,
    office_id: office.id,
    station: office.station,
    region: office.region,
    country: office.country ?? null,
    vector_count: VECTORS.length,
    header: {
      addendum,
      classification: "EXERCISE//DECLARED-NARRATIVE",
      distribution: `IR / CI / OCIO / ${route} (EYES ONLY \u2014 declared exercise routing)`,
      priority: "P1 (CRITICAL) \u2014 declared",
      window: windowFor(now),
      subject: `ADDENDUM ${addendum} \u2014 ${label} (${office.id}) "${callsign}" \u2014 DECLARED EXERCISE DOSSIER \u2014 DATA AS OF ${dataAsOf}`,
      data_as_of: dataAsOf,
      marking_note:
        "The classification, routing and priority lines are the exercise narrative's own labels. This page is public and carries no government classification; no office was contacted.",
      format_note:
        "Section order follows the supplied addenda. The live gate is measured on this tick; the declared half is exercise narrative and is labelled as such.",
    },
    declared: declaredBlock(office, vector, units),
    note: LIVE_NOTE,
  };
}

async function liveGate() {
  try {
    const snapshot = await anomalies();
    return {
      mode: snapshot.mode,
      generated_at: snapshot.generated_at,
      seq: snapshot.seq,
      tick_ms: snapshot.tick_ms,
      fingerprint: snapshot.fingerprint,
      source: snapshot.source,
      summary: snapshot.summary,
      coverage: {
        domestic: snapshot.coverage.domestic,
        international: snapshot.coverage.international,
        total: snapshot.coverage.total,
        basis: snapshot.coverage.basis,
        note: snapshot.coverage.note,
      },
    };
  } catch (error) {
    return { error: "LIVE_GATE_UNAVAILABLE", detail: String(error?.message ?? error) };
  }
}

/* dossierEntry() resolves one id; the full index walks the public directory in
 * the same order so the walk does not depend on the mesh snapshot. */
function dossierEntryIndex(scope) {
  const rows = [];
  for (let index = 0; index < 56; index += 1) {
    const id = `FO-${pad(index + 1)}`;
    const entry = dossierEntry(id);
    if (entry && (scope === "ALL" || scope === entry.scope)) rows.push(indexRow(entry));
  }
  for (let index = 0; index < 63; index += 1) {
    const id = `LG-${pad(index + 1)}`;
    const entry = dossierEntry(id);
    if (entry && (scope === "ALL" || scope === entry.scope)) rows.push(indexRow(entry));
  }
  return rows;
}

export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);

  const url = new URL(request.url, "http://localhost");
  const office = (url.searchParams.get("office") ?? "").trim().toUpperCase();

  try {
    if (office) {
      const payload = staticDossier(office);
      if (!payload) {
        return sendJson(response, 404, {
          error: "ADDENDUM_NOT_FOUND",
          detail: `No directory entry matches ${office}. The index is at /api/dossier.`,
        });
      }
      return sendJson(response, 200, { ...payload, live: await liveGate() });
    }

    const requested = (url.searchParams.get("scope") ?? "ALL").toUpperCase();
    const scope = ["DOMESTIC", "INTERNATIONAL"].includes(requested) ? requested : "ALL";
    const offices = dossierEntryIndex(scope);

    return sendJson(response, 200, {
      dossier_version: DOSSIER_VERSION,
      generated_at: new Date().toISOString(),
      scope,
      count: offices.length,
      vector_count: VECTORS.length,
      protocol: PROTOCOL,
      note:
        "Addendum numbers and vectors are the supplied exercise narrative. The live gate is measured separately from CISA KEV and FIRST EPSS; no office was contacted and no per-office measurement exists.",
      offices,
      live: await liveGate(),
    });
  } catch (error) {
    return sendJson(response, 500, {
      error: "DOSSIER_FAILED",
      detail: String(error?.message ?? error),
    });
  }
}
