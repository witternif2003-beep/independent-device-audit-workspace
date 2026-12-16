/* ---------------------------------------------------------------- */
/* 10 — Undetected Georgia State Consumer Violations                  */
/* Three glass lanes, all 159 counties, live authority checks.        */
/* ---------------------------------------------------------------- */

VIEW_LABEL.consumer = "UNDETECTED GEORGIA STATE CONSUMER VIOLATIONS";

const GC_AUTOLOAD_MS = 3000;
const GC_BATCH = 25;
const GC_LANES = ["DETECTED", "UNDETECTED", "ABSENCE"];
const GC_LANE_META = {
  DETECTED: {
    label: "DETECTED",
    title: "DETECTED — LOGGED PUBLIC RECORD",
    note: "Named enforcement, recall or warning record. A recall is not automatically an FBPA violation.",
    empty: "No detected record is loaded yet in this lane. Continue the stream or raise the batch.",
  },
  UNDETECTED: {
    label: "UNDETECTED",
    title: "UNDETECTED — SOURCE-REPORTED OMISSIONS + NO RECALL / NO SOURCE",
    note: "Official AG Consumer Protection Division releases omitted from the prior snapshot, plus failures to report and outbreaks without a recall. Applied to all 159 counties and all active state entities as an exposure watch. No automatic penalty.",
    empty: "This lane starts after the first 159 county records have loaded. Continue the stream; the lane will fill without a ceiling.",
  },
  ABSENCE: {
    label: "ABSENCES",
    title: "ABSENCE — NO PUBLIC RECORD EXISTS",
    note: "An explicit data gap. It is not a finding that no violation occurred.",
    empty: "This lane starts after the detected and undetected lanes have walked the counties. Continue the stream to load the absence schedule.",
  },
};

state.consumer = state.consumer ?? {
  rows: [],
  batch: 0,
  countyTotal: 159,
  lane: "DETECTED",
  paused: false,
  seq: null,
  query: "",
  selected: null,
  cache: new Map(),
  loading: false,
  dossierLoading: false,
  started: false,
  timer: null,
  date: null,
  live: null,
  population: null,
  statutes: null,
  penalties: null,
  absenceRows: null,
  jurisdiction: null,
  unreported: null,
  entityUniverse: null,
  contaminants: null,
  contaminantSelected: null,
  contaminantSelectedRow: null,
  contaminantVisible: 25,
  contaminantBatch: 1,
};
if (!state.consumer.cache) state.consumer.cache = new Map();

function gcText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function gcPad(value, width) {
  return String(value).padStart(width, "0");
}

function gcSerial(id) {
  const match = String(id ?? "").toUpperCase().match(/^GC-(\d+)$/);
  return match ? Number(match[1]) : null;
}

function gcFromLocation() {
  return gcSerial(new URLSearchParams(window.location.search).get("gcv"));
}

function gcPermalink(id) {
  const url = new URL(window.location.href);
  url.hash = "consumer";
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.delete("household");
  url.searchParams.delete("undercover");
  url.searchParams.delete("state");
  url.searchParams.set("gcv", id);
  return url.toString();
}

function gcStatus(message) {
  gcText("gc-share-status", message);
}

function gcViewVisible() {
  const view = $("view-consumer");
  return Boolean(view) && !view.hidden && !document.hidden;
}

function gcRowHay(row) {
  return `${row.anomaly_id} ${row.county} ${row.seat} ${row.entity_label} ${row.place} ${row.lane} ${row.category} ${row.term} ${row.source} ${row.statute} ${row.status} ${row.scope} ${row.date} ${row.unreported ? "source-reported authority omission" : ""} ${row.source_kind ?? ""} ${row.authority_release ?? ""}`.toLowerCase();
}

function gcFilter(rows) {
  const query = state.consumer.query.trim().toLowerCase();
  const lane = state.consumer.lane;
  return rows.filter((row) => {
    if (row.lane !== lane) return false;
    return !query || gcRowHay(row).includes(query);
  });
}

function gcRowHtml(row) {
  const selected = state.consumer.selected === row.anomaly_id;
  const badge = row.unreported
    ? `<span class="badge is-open">SOURCE-REPORTED — PRIOR OMISSION</span>`
    : row.live_match
      ? `<span class="badge is-clear">LIVE FEED MATCH</span>`
      : row.lane === "DETECTED"
        ? `<span class="badge is-open">LOGGED REFERENCE</span>`
        : row.lane === "UNDETECTED"
          ? `<span class="badge is-open">NO RECALL / SOURCE</span>`
          : `<span class="badge is-overdue">ABSENCE</span>`;
  return `<button class="gf-index-row gc-row gc-row-${esc(row.lane)}${selected ? " is-selected" : ""}" type="button" data-gc-row="${esc(row.anomaly_id)}" aria-pressed="${selected}">
    <span class="gir-id">${esc(row.anomaly_id)}</span>
    <span class="gir-county"><span class="gf-sector gf-sector-consumer">CP</span> ${esc(row.county)} Co. &middot; ${esc(row.scope)}</span>
    <span class="gir-term">${esc(row.entity_label)} &mdash; ${esc(row.category)}</span>
    <span class="gir-meta">${esc(row.place)} &middot; ${esc(row.date)} &middot; ${esc(row.statute)} &middot; ${esc(row.absences)} absences</span>
    <span class="gir-live">${badge}<code>${esc(row.cve ?? "\u2014")}</code><b>${esc(row.score ?? "\u2014")}</b></span>
  </button>`;
}

function gcLaneRowsHtml(lane) {
  const meta = GC_LANE_META[lane];
  const rows = state.consumer.rows.filter((row) => row.lane === lane);
  const query = state.consumer.query.trim().toLowerCase();
  const visible = query ? rows.filter((row) => gcRowHay(row).includes(query)) : rows;
  const header = `<div class="gc-lane-head gc-lane-head-${esc(lane)}">
    <div><span class="mono-label">GLASS LANE · ${esc(meta.label)}</span><b>${esc(meta.title)}</b></div>
    <span>${rows.length} loaded &middot; ${visible.length} shown</span>
  </div>
  <p class="gc-lane-note">${esc(meta.note)}</p>`;
  if (!rows.length) {
    return `${header}<div class="chain-empty">${esc(meta.empty)}</div>`;
  }
  if (!visible.length) {
    return `${header}<div class="chain-empty">No record matches this filter in the ${esc(meta.label)} lane.</div>`;
  }
  return `${header}<div class="gc-lane-rows">${visible.map(gcRowHtml).join("")}</div>`;
}

function gcRenderLanes() {
  const target = $("gc-index");
  if (!target) return;
  target.innerHTML = GC_LANES.map((lane) => `<section class="gc-lane gc-lane-${esc(lane)}${state.consumer.lane === lane ? " is-active" : ""}" data-gc-lane-panel="${esc(lane)}" ${state.consumer.lane === lane ? "" : "hidden"}>
    <div class="gc-lane-inner">${gcLaneRowsHtml(lane)}</div>
  </section>`).join("");
}

function gcAppendRows(rows) {
  const target = $("gc-index");
  if (!target) return;
  const query = state.consumer.query.trim().toLowerCase();
  for (const lane of GC_LANES) {
    const panel = target.querySelector(`[data-gc-lane-panel="${lane}"] .gc-lane-inner`);
    if (!panel) continue;
    const laneRows = state.consumer.rows.filter((row) => row.lane === lane);
    const arriving = rows.filter((row) => row.lane === lane);
    const shown = query ? laneRows.filter((row) => gcRowHay(row).includes(query)).length : laneRows.length;
    const headCount = panel.querySelector(".gc-lane-head > span");
    if (headCount) headCount.textContent = `${laneRows.length} loaded · ${shown} shown`;
    if (query) {
      panel.innerHTML = gcLaneRowsHtml(lane);
      continue;
    }
    if (!arriving.length) continue;
    const box = panel.querySelector(".gc-lane-rows");
    if (box) {
      box.insertAdjacentHTML("beforeend", arriving.map((row) => gcRowHtml(row).replace('class="gf-index-row', 'class="gf-index-row gc-new')).join(""));
    } else {
      panel.innerHTML = gcLaneRowsHtml(lane);
    }
  }
}

function gcRenderMetrics() {
  const rows = state.consumer.rows;
  const counts = { DETECTED: 0, UNDETECTED: 0, ABSENCE: 0 };
  for (const row of rows) counts[row.lane] = (counts[row.lane] ?? 0) + 1;
  gcText("gc-count", rows.length);
  gcText("gc-detected-count", counts.DETECTED);
  gcText("gc-gap-count", counts.UNDETECTED + counts.ABSENCE);
  gcText("gc-counties", new Set(rows.map((row) => row.county)).size);
  gcText("gc-lane-detected", counts.DETECTED);
  gcText("gc-lane-undetected", counts.UNDETECTED);
  gcText("gc-lane-absence", counts.ABSENCE);
  const filtered = gcFilter(rows);
  gcText("gc-filter-count", `${filtered.length} / ${rows.length}`);
  const exportButton = $("gc-batch-export");
  if (exportButton) exportButton.disabled = rows.length === 0;
  gcText(
    "gc-stream",
    state.consumer.batch
      ? `${state.consumer.paused ? "PAUSED" : "CONTINUOUS"} \u00b7 ${rows.length} LOADED \u00b7 NO CEILING \u00b7 SEQ ${state.consumer.seq ?? "\u2014"}`
      : "AWAITING REGISTER",
  );
  const view = $("view-consumer");
  if (view) {
    view.classList.toggle("gc-paused", state.consumer.paused);
    view.classList.toggle("gc-idle", !state.consumer.batch);
  }
  if (state.consumer.batch) {
    gcText("gc-report-date", state.consumer.date ?? "TODAY");
    gcText("gc-report-batch", `CONTINUOUS \u00b7 NO CEILING \u00b7 BATCH ${gcPad(state.consumer.batch, 2)}`);
  }
  const counties = new Set(rows.map((row) => row.county)).size;
  gcText(
    "gc-coverage",
    `${counties} of ${state.consumer.countyTotal} counties loaded \u00b7 detected ${counts.DETECTED} \u00b7 undetected ${counts.UNDETECTED} \u00b7 absences ${counts.ABSENCE} \u00b7 ${state.consumer.unreported?.length ?? 0} source-reported authority releases omitted from prior snapshot \u00b7 ${state.consumer.contaminants?.counts?.detected ?? 0} detected contaminants \u00b7 ${state.consumer.contaminants?.counts?.undetected ?? 0} undetected contaminants applied to all 159 counties and all active state entities \u00b7 3 separate glass lanes \u00b7 no ceiling`,
  );
}

function gcRenderLaneChrome() {
  for (const button of document.querySelectorAll("#gc-lanes [data-gc-lane]")) {
    const on = button.dataset.gcLane === state.consumer.lane;
    button.classList.toggle("is-active", on);
    button.setAttribute("aria-pressed", String(on));
  }
  const note = {
    DETECTED: "DETECTED: a named business or event appears in a public enforcement, recall or warning record. A recall is not automatically an FBPA violation. A county exposure watch record does not claim the business is in that county unless the scope says LOCAL.",
    UNDETECTED: "UNDETECTED: official AG Consumer Protection Division releases omitted from the prior snapshot, plus documented failures to report or respond and outbreaks without a recall. Source-reported authority releases are applied to all 159 counties and all 1,490,658 active state entities as an exposure watch. These records are not findings of a violation against an unnamed business.",
    ABSENCE: "ABSENCES: no public dataset exists for this county and question. An absence is not proof that no violation occurred. It marks a limit of the public record.",
  };
  gcText("gc-glass-note", note[state.consumer.lane]);
  for (const panel of document.querySelectorAll("#gc-index [data-gc-lane-panel]")) {
    const on = panel.dataset.gcLanePanel === state.consumer.lane;
    panel.hidden = !on;
    panel.classList.toggle("is-active", on);
  }
}

function gcSelectLane(lane) {
  if (!GC_LANES.includes(lane)) return;
  state.consumer.lane = lane;
  gcRenderLaneChrome();
  gcRenderMetrics();
}

function gcRenderLive() {
  const target = $("gc-live-sources");
  if (!target) return;
  const live = state.consumer.live;
  if (!live) return;
  gcText("gc-live-period", live.all_live ? `ALL ${live.live_count}/${live.source_total} LIVE` : `${live.live_count}/${live.source_total} LIVE`);
  gcText("gc-live-tag", live.all_live ? "LIVE SOURCES" : `${live.live_count}/${live.source_total} LIVE`);
  gcText(
    "gc-live-check",
    live.all_live
      ? `LIVE SOURCE CHECK \u00b7 ${live.live_count}/${live.source_total} OFFICIAL PAGES RESPONDED \u00b7 ${live.checked_at.slice(11, 19)} UTC`
      : `PARTIAL SOURCE CHECK \u00b7 ${live.live_count}/${live.source_total} OFFICIAL PAGES RESPONDED \u00b7 ${live.checked_at.slice(11, 19)} UTC`,
  );
  target.innerHTML = live.sources.map((source) => `<article class="gc-source-card ${source.ok ? "is-live" : "is-down"}">
    <header>
      <span class="badge ${source.ok ? "is-clear" : "is-overdue"}">${source.ok ? "LIVE" : "UNREACHABLE"}</span>
      <b>${esc(source.short)}</b>
      <span class="gc-source-count">${esc(source.item_count)} items</span>
    </header>
    <p><strong>${esc(source.agency)}</strong></p>
    <p>${esc(source.title || source.role)}</p>
    <div class="gc-source-meta"><span>HTTP ${esc(source.http_status || "ERR")}</span><span>${esc(source.checked_at.slice(11, 19))} UTC</span><a href="${esc(source.url)}" target="_blank" rel="noopener">Open official page</a></div>
    ${source.ok && source.latest?.length ? `<ul class="gc-source-list">${source.latest.slice(0, 6).map((item) => `<li>${esc(item.date || "LIVE")} \u2014 ${esc(item.title)}</li>`).join("")}</ul>` : `<p class="gc-source-error">${esc(source.error || "No page items were returned.")}</p>`}
  </article>`).join("");
}

function gcRenderPopulation() {
  const target = $("gc-population");
  if (!target) return;
  const pop = state.consumer.population;
  if (!pop) return;
  const countyRows = Object.entries(pop.county_establishments).map(([name, row]) => [name, row]);
  const table = `<div class="dossier-table-wrap"><table class="dossier-table gc-pop-table">
    <thead><tr><th><b>COUNTY</b></th><th><b>ESTABLISHMENTS</b></th><th><b>PERIOD</b></th><th><b>STATUS</b></th><th><b>CORRECTION / NOTE</b></th></tr></thead>
    <tbody>${countyRows.map(([name, row]) => `<tr><td><b>${esc(name)}</b></td><td><b>${esc(row.value.toLocaleString("en-US"))}</b></td><td>${esc(row.period)}</td><td><span class="badge ${row.status === "CONFIRMED" ? "is-clear" : "is-open"}">${esc(row.status)}</span></td><td>${esc(row.note)}</td></tr>`).join("")}</tbody>
  </table></div>`;
  target.innerHTML = `<div class="gc-pop-grid">
    <article class="gc-pop-card"><span class="mono-label">TOTAL ESTABLISHMENTS &middot; MARCH 2026</span><strong>${esc(pop.establishments.value.toLocaleString("en-US"))}</strong><p><b>+${esc(pop.establishments.change_pct)}% annual increase</b> &middot; ${esc(pop.establishments.source)}</p><em class="badge is-clear">${esc(pop.establishments.status)}</em></article>
    <article class="gc-pop-card"><span class="mono-label">ACTIVE ENTITIES &middot; DEC 9, 2026</span><strong>${esc(pop.entities.value.toLocaleString("en-US"))}</strong><p><b>${esc(pop.entities.llcs.toLocaleString("en-US"))} LLCs</b> &middot; ${esc(pop.entities.source)}</p><em class="badge is-clear">${esc(pop.entities.status)}</em></article>
    <article class="gc-pop-card is-absent"><span class="mono-label">COUNTY MEDIAN</span><strong>536</strong><p><b>UNVERIFIED estimate.</b> ${esc(pop.median.note)}</p><em class="badge is-overdue">${esc(pop.median.status)}</em></article>
  </div>
  ${table}
  <p class="dossier-foot"><b>COVERAGE ABSENCE:</b> ${esc(pop.coverage_gap)}</p>`;
}

function gcRenderAbsences() {
  const target = $("gc-absences");
  if (!target) return;
  const rows = state.consumer.absenceRows;
  if (!rows) return;
  target.innerHTML = `<div class="gc-absence-grid">${rows.map((item, index) => `<article class="gc-absence-card ${item.status === "ABSENT" ? "is-absent" : "is-unverified"}">
    <header><span class="gc-absence-num">${String(index + 1).padStart(2, "0")}</span><span class="badge ${item.status === "ABSENT" ? "is-overdue" : "is-open"}">${esc(item.status)}</span></header>
    <b>${esc(item.title)}</b><p>${esc(item.note)}</p>
  </article>`).join("")}</div>`;
}

function gcRenderStatutes() {
  const target = $("gc-statutes");
  if (!target) return;
  const statutes = state.consumer.statutes;
  if (!statutes) return;
  target.innerHTML = `<div class="gc-statute-grid">${statutes.map((statute) => `<details class="gc-statute-card">
    <summary><span class="gc-statute-id">${esc(statute.id)}</span><b>${esc(statute.name)}</b><span>${esc(statute.citation)}</span></summary>
    <div class="gc-statute-body">
      <p><b>AUTHORITY:</b> ${esc(statute.authority)}</p>
      <p><b>STANDARD:</b> ${esc(statute.standard)}</p>
      <h5>PROHIBITIONS / REQUIREMENTS</h5>
      <ul class="dossier-list">${statute.provisions.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
      <h5>PENALTIES / REMEDIES</h5>
      <ul class="dossier-list">${statute.penalties.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
    </div>
  </details>`).join("")}</div>`;
}

function gcRenderPenalties() {
  const target = $("gc-penalties");
  if (!target) return;
  const rows = state.consumer.penalties;
  if (!rows) return;
  target.innerHTML = `<div class="dossier-table-wrap"><table class="dossier-table gc-penalty-table">
    <thead><tr><th><b>PENALTY / DOCKET</b></th><th><b>TERM</b></th><th><b>STATUS</b></th></tr></thead>
    <tbody>${rows.map(([label, term, status]) => `<tr><td><b>${esc(label)}</b></td><td>${esc(term)}</td><td><span class="badge ${/UNVERIFIED|ABSENT|SEPARATE|CORRECTED/.test(status) ? "is-open" : "is-clear"}">${esc(status)}</span></td></tr>`).join("")}</tbody>
  </table></div>
  <p class="dossier-foot">${esc(GC_ENFORCEMENT_NOTE_FALLBACK)}</p>`;
}

const GC_ENFORCEMENT_NOTE_FALLBACK =
  "The Attorney General's Consumer Protection Division enforces the Fair Business Practices Act and related statutes. A recall is a product-safety action. A consumer-protection violation is a legal finding. Public records rarely link the two, and no automatic penalty follows a recall.";

function gcRenderUnreported() {
  const target = $("gc-unreported");
  if (!target) return;
  const rows = state.consumer.unreported;
  if (!rows) return;
  const universe = state.consumer.entityUniverse;
  const liveCount = rows.filter((row) => row.live_confirmed).length;
  const enforcementCount = rows.filter((row) => row.kind === "ENFORCEMENT").length;
  gcText("gc-unreported-period", `${liveCount}/${rows.length} LIVE CONFIRMED`);
  target.innerHTML = `<div class="gc-unrep-summary">
    <article><span class="mono-label">SOURCE-REPORTED RELEASES</span><strong>${rows.length}</strong><p>Official AG CPD releases in the live feed that were omitted from the prior 64-item snapshot. ${enforcementCount} are enforcement matters with exact release terms; the rest are alerts, investigations or recaps.</p><em class="badge is-open">SOURCE AUTHORITY</em></article>
    <article><span class="mono-label">COUNTIES APPLIED</span><strong>${universe?.counties ?? 159} / 159</strong><p>Every Georgia county gets the same exposure watch. No county-specific violation count is published.</p><em class="badge is-open">EXPOSURE WATCH</em></article>
    <article><span class="mono-label">ACTIVE STATE ENTITIES</span><strong>${Number(universe?.active_entities ?? 1490658).toLocaleString("en-US")}</strong><p>All active Georgia state entities as of ${esc(universe?.as_of ?? "December 9, 2026")}, including ${Number(universe?.llcs ?? 1157808).toLocaleString("en-US")} LLCs. This is not a count of violations.</p><em class="badge is-overdue">LIMIT</em></article>
  </div>
  <div class="gc-unrep-grid">${rows.map((row) => `<article class="gc-unrep-card ${row.live_confirmed ? "is-live" : "is-reference"}">
    <header><span class="gc-unrep-ref">${esc(row.ref)}</span><span class="badge is-open">${esc(row.kind ?? "ENFORCEMENT")}</span><span class="badge ${row.live_confirmed ? "is-clear" : "is-open"}">${row.live_confirmed ? "LIVE — AG FEED CONFIRMED" : "REFERENCE — FEED WINDOW UNREACHABLE"}</span><span class="gc-unrep-date">${esc(row.date)}</span></header>
    <b>${esc(row.source_title)}</b>
    <p><b>TYPE:</b> ${esc(row.type)}</p>
    <p><b>ISSUE:</b> ${esc(row.issue)}</p>
    <p><b>EXACT RELEASE TERMS:</b> ${esc(row.terms ?? row.action)}</p>
    <div class="gc-unrep-meta"><span><b>COUNTIES:</b> 159 / 159</span><span><b>STATE ENTITIES:</b> ${Number(universe?.active_entities ?? 1490658).toLocaleString("en-US")}</span><span><b>PENALTY / TERM:</b> ${esc(row.money)}</span></div>
    <p class="gc-unrep-absence"><b>ABSENCE:</b> ${esc(row.absence)}</p>
    <a href="${esc(row.url)}" target="_blank" rel="noopener">Open official AG release \u2197</a>
  </article>`).join("")}</div>
  <p class="dossier-foot"><b>APPLICATION RULE:</b> ${esc(universe?.limit ?? "Applied as an exposure watch. No county allocation, county violation count or entity-level count is published.")}</p>`;
}

function gcContamAsOf(value) {
  if (!value) return "PENDING";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

function gcContaminantStatus() {
  const data = state.consumer.contaminants;
  if (!data?.counts) return;
  const time = data.updated_at ? ` \u00b7 ${gcContamAsOf(data.updated_at)}` : "";
  gcText("gc-contaminant-period", `${data.counts.detected} DETECTED \u00b7 ${data.counts.undetected} UNDETECTED \u00b7 ${data.counts.detected_live ?? 0} LIVE${time}`);
  const asOf = $("gc-contam-dossier-asof");
  if (asOf) asOf.textContent = gcContamAsOf(data.updated_at);
  const current = $("gc-contam-dossier-current");
  if (current) current.textContent = data.best_practices?.current_date ?? data.updated_at?.slice(0, 10) ?? "CURRENT";
}

function gcContaminantSig(data) {
  if (!data) return "";
  return JSON.stringify([
    data.counts,
    (data.detected ?? []).map((row) => [row.ref, row.class_id, row.entity, row.live, (row.matched_hazards ?? []).map((item) => item.id)]),
    (data.undetected ?? []).map((row) => [row.ref, row.class_id, row.issue, (row.matched_hazards ?? []).map((item) => item.id)]),
  ]);
}

function gcUnreportedSig(rows) {
  if (!rows) return "";
  return JSON.stringify(rows.map((row) => [row.ref, row.kind, row.live_confirmed, row.source_title]));
}

function gcLiveSig(live) {
  if (!live) return "";
  return JSON.stringify([live.checked_at, (live.sources ?? []).map((source) => [source.id, source.ok, source.item_count, source.http_status])]);
}

function gcContamKey(row) {
  if (row.url) return `U|${row.url}|${row.class_id}|${String(row.entity ?? row.subject ?? "").slice(0, 80)}`;
  return `R|${row.ref}|${row.class_id}`;
}

function gcFindContaminant(data, key) {
  if (!data || !key) return null;
  return [...(data.detected ?? []), ...(data.undetected ?? [])].find((row) => gcContamKey(row) === key) ?? null;
}

function gcPracticeCards(practices) {
  return `<div class="gc-practice-grid">${(practices ?? []).map((p) => `<article class="gc-practice">
    <header><span class="gc-practice-id">${esc(p.id)}</span><span class="badge is-open">${esc(p.authority)}</span></header>
    <b>${esc(p.title)}</b>
    <p><b>STANDARD:</b> ${esc(p.standard)}</p>
    <p><b>PRACTICE:</b> ${esc(p.detail)}</p>
    <p><b>VERIFY:</b> ${esc(p.verification)}</p>
    <p><b>RECORD:</b> ${esc(p.record)}</p>
  </article>`).join("")}</div>`;
}

function gcContaminantDossierHtml(row, data) {
  const lib = data?.best_practices?.classes?.[row.class_id];
  if (!lib) return `<div class="chain-empty">The ${esc(row.class_id)} best-practice library is pending for this live batch.</div>`;
  const matched = (row.matched_hazards ?? []).map((item) => lib.hazards.find((hazard) => hazard.id === item.id) ?? { id: item.id, name: item.name, practices: [] });
  const matchedIds = new Set(matched.map((item) => item.id));
  const otherHazards = (lib.hazards ?? []).filter((hazard) => !matchedIds.has(hazard.id));
  const refs = (lib.references ?? []).map((ref) => `<li><b>${esc(ref.authority)}</b> — <a href="${esc(ref.url)}" target="_blank" rel="noopener">${esc(ref.standard)}</a></li>`).join("");
  const authorities = (lib.authorities ?? []).map((line) => `<li>${esc(line)}</li>`).join("");
  const triggers = (lib.recall_triggers ?? []).map((line) => `<li>${esc(line)}</li>`).join("");
  const steps = (lib.investigative_steps ?? []).map((line) => `<li>${esc(line)}</li>`).join("");
  const limits = (lib.limits ?? []).map((line) => `<li>${esc(line)}</li>`).join("");
  const subject = row.entity ?? row.subject ?? row.ref;
  const status = row.live ? `LIVE ${row.live_source || "SOURCE"}` : String(row.ref ?? "").startsWith("UC-") ? "UNDETECTED SOURCE GAP" : "DETECTED REFERENCE";
  const matchedChips = matched.length
    ? matched.map((item) => `<span class="badge is-clear">${esc(item.name)}</span>`).join(" ")
    : `<span class="badge is-open">NO HAZARD KEYWORD MATCH — APPLY CLASS CONTROLS</span>`;
  const matchedHtml = matched.length
    ? matched.map((hazard) => `<h5>HAZARD-SPECIFIC BEST PRACTICES — ${esc(hazard.name)}</h5>${gcPracticeCards(hazard.practices)}`).join("")
    : `<p class="dossier-p">No hazard-specific keyword matched this live title. Apply the class-wide controls below and verify the hazard with a qualified safety authority before release.</p>`;
  const otherHtml = otherHazards.length
    ? `<details class="gc-contam-all-hazards"><summary>OTHER ${esc(lib.label)} HAZARD FAMILIES — ${otherHazards.length} FAMILIES, ${otherHazards.reduce((n, h) => n + (h.practices?.length ?? 0), 0)} MORE SOURCE-AUTHORITY PRACTICES</summary>${otherHazards.map((hazard) => `<h5>${esc(hazard.name)}</h5>${gcPracticeCards(hazard.practices)}`).join("")}</details>`
    : "";
  const asOf = gcContamAsOf(data.updated_at ?? data.best_practices?.updated_at);
  const currentDate = data.best_practices?.current_date ?? data.updated_at?.slice(0, 10) ?? "CURRENT";
  return `<article class="gc-contam-dossier-body gc-contam-${esc(row.class_id)}">
    <div class="gc-contam-dossier-head">
      <div><span class="mono-label">FULL ADDENDUM DOSSIER &middot; BIOLOGICAL &middot; CHEMICAL &middot; NUCLEAR SPECIFIC</span><h4>${esc(lib.title)}</h4>
      <p class="gc-contam-dossier-asof"><b>DATA AS OF</b> <span id="gc-contam-dossier-asof">${esc(asOf)}</span> &middot; <b>CURRENT DATE</b> <span id="gc-contam-dossier-current">${esc(currentDate)}</span> &middot; LIVE SOURCE AUTHORITY REFRESH</p></div>
      <button class="text-action" type="button" data-gc-contam-close>Close dossier &times;</button>
    </div>
    <div class="gc-contam-dossier-meta">
      <p><b>REF:</b> ${esc(row.ref)} &middot; <b>CLASS:</b> ${esc(row.class_label)} &middot; <b>STATUS:</b> ${esc(status)}</p>
      <p><b>SUBJECT / ANOMALY:</b> ${esc(subject)}</p>
      <p><b>COUNTY / COVERAGE:</b> ${esc(row.county || "All 159 counties")} &middot; <b>SOURCE DATE:</b> ${esc(row.date || "Live window")}</p>
      <p><b>RECORD TYPE:</b> ${esc(row.type)}</p>
      <p><b>CONTAMINANT / ISSUE:</b> ${esc(row.issue)}</p>
      ${row.action ? `<p><b>ACTION / OUTCOME:</b> ${esc(row.action)}</p>` : ""}
      ${row.absence ? `<p><b>ABSENCE:</b> ${esc(row.absence)}</p>` : ""}
      <p><b>SOURCE:</b> ${esc(row.source)}${row.url ? ` &middot; <a href="${esc(row.url)}" target="_blank" rel="noopener">Open official source \u2197</a>` : ""}</p>
    </div>
    <div class="gc-contam-dossier-matches"><b>MATCHED HAZARD / CONTAMINANT:</b> ${matchedChips}</div>
    <h5>SOURCE AUTHORITY &amp; OFFICIAL STANDARDS</h5>
    <ul class="dossier-list">${authorities}</ul>
    <ul class="dossier-list gc-contam-refs">${refs}</ul>
    <p class="dossier-p"><b>SCOPE:</b> ${esc(lib.scope)}</p>
    <p class="dossier-p">${esc(data.best_practices?.source_note ?? "")}</p>
    <h5>ALL INDUSTRY STANDARD BEST PRACTICES FROM SOURCE AUTHORITY &mdash; CLASS-WIDE PREVENTIVE CONTROLS</h5>
    ${gcPracticeCards(lib.common)}
    ${matchedHtml}
    ${otherHtml}
    <h5>RECALL / ESCALATION TRIGGERS</h5>
    <ul class="dossier-list">${triggers}</ul>
    <h5>INVESTIGATION / VERIFICATION STEPS</h5>
    <ol class="dossier-list dossier-ordered">${steps}</ol>
    <h5>LIMITS</h5>
    <ul class="dossier-list">${limits}</ul>
  </article>`;
}

function gcRenderContaminants() {
  const target = $("gc-contaminants");
  if (!target) return;
  const data = state.consumer.contaminants;
  if (!data) return;
  const counts = data.counts;
  gcContaminantStatus();
  const classCards = data.classes.map((item) => `<article class="gc-contam-class gc-contam-${esc(item.id)}">
    <header><span class="gc-contam-chip gc-strobe">${esc(item.label)}</span><span class="badge is-open">DETECTED ${esc(item.counts.detected)} \u00b7 UNDETECTED ${esc(item.counts.undetected)}</span></header>
    <b>${esc(item.label)} CONTAMINANTS</b>
    <p><b>EXAMPLES:</b> ${esc(item.examples)}</p>
    <p><b>AUTHORITY:</b> ${esc(item.authority)}</p>
    <p><b>DETECTED RULE:</b> ${esc(item.detected_rule)}</p>
    <p><b>UNDETECTED RULE:</b> ${esc(item.undetected_rule)}</p>
  </article>`).join("");
  const selectedKey = state.consumer.contaminantSelected;
  if (selectedKey) {
    const selectedRow = gcFindContaminant(data, selectedKey);
    if (selectedRow) state.consumer.contaminantSelectedRow = selectedRow;
  }
  const allStreamRows = [
    ...data.undetected.map((row) => ({ row, kind: "undetected" })),
    ...data.detected.map((row) => ({ row, kind: "detected" })),
  ];
  const streamTotal = allStreamRows.length;
  const batchSize = Math.max(1, Number(data.batch_size) || 25);
  const visibleCount = Math.min(streamTotal, Math.max(batchSize, Number(state.consumer.contaminantVisible) || batchSize));
  state.consumer.contaminantVisible = visibleCount;
  state.consumer.contaminantBatch = Math.max(1, Math.ceil(visibleCount / batchSize));
  const visibleRows = allStreamRows.slice(0, visibleCount);
  const visibleDetected = visibleRows.filter((entry) => entry.kind === "detected").map((entry) => entry.row);
  const visibleUndetected = visibleRows.filter((entry) => entry.kind === "undetected").map((entry) => entry.row);
  const detectedCards = visibleDetected.map((row) => {
    const key = gcContamKey(row);
    const selected = key === selectedKey;
    return `<article class="gc-contam-record gc-contam-${esc(row.class_id)} gc-clickable${selected ? " is-selected" : ""}" role="button" tabindex="0" data-gc-contam="${esc(key)}" aria-pressed="${selected}" aria-label="Open full addendum dossier for ${esc(row.entity)}">
    <header><span class="gc-contam-chip gc-strobe">${esc(row.class_label)}</span><span class="gc-contam-ref">${esc(row.ref)}</span><span class="badge ${row.live ? "is-clear" : "is-open"}">${row.live ? `LIVE ${esc(row.live_source || "SOURCE")}` : "DETECTED REFERENCE"}</span></header>
    <b>${esc(row.entity)}</b>
    <p><b>COUNTY:</b> ${esc(row.county)} &middot; <b>DATE:</b> ${esc(row.date)}</p>
    <p><b>TYPE:</b> ${esc(row.type)}</p>
    <p><b>CONTAMINANT / ISSUE:</b> ${esc(row.issue)}</p>
    <p><b>ACTION:</b> ${esc(row.action)}</p>
    <p class="gc-contam-source"><b>SOURCE:</b> ${esc(row.source)}${row.url ? ` &middot; <a href="${esc(row.url)}" target="_blank" rel="noopener">Open source</a>` : ""}</p>
    <span class="gc-contam-open">OPEN FULL ADDENDUM DOSSIER &middot; SOURCE AUTHORITY BEST PRACTICES &rarr;</span>
  </article>`;
  }).join("");
  const undetectedCards = visibleUndetected.map((row) => {
    const key = gcContamKey(row);
    const selected = key === selectedKey;
    return `<article class="gc-contam-record gc-contam-${esc(row.class_id)} is-undetected gc-clickable${selected ? " is-selected" : ""}" role="button" tabindex="0" data-gc-contam="${esc(key)}" aria-pressed="${selected}" aria-label="Open full addendum dossier for ${esc(row.subject ?? row.entity)}">
    <header><span class="gc-contam-chip gc-strobe">${esc(row.class_label)}</span><span class="gc-contam-ref">${esc(row.ref)}</span><span class="badge is-overdue">UNDETECTED / ABSENCE</span></header>
    <b>${esc(row.subject ?? row.entity)}</b>
    <p><b>COUNTY:</b> ${esc(row.county || "All 159 counties")} &middot; <b>DATE:</b> ${esc(row.date)}</p>
    <p><b>TYPE:</b> ${esc(row.type)}</p>
    <p><b>ISSUE:</b> ${esc(row.issue)}</p>
    <p><b>ABSENCE:</b> ${esc(row.absence)}</p>
    <p class="gc-contam-source"><b>SOURCE:</b> ${esc(row.source)}</p>
    <span class="gc-contam-open">OPEN FULL ADDENDUM DOSSIER &middot; SOURCE AUTHORITY BEST PRACTICES &rarr;</span>
  </article>`;
  }).join("");
  const liveBreakdown = `${counts.detected_live_gda ?? 0} GDA \u00b7 ${counts.detected_live_fda ?? 0} FDA \u00b7 ${counts.detected_live_nrc ?? 0} NRC`;
  const updated = data.updated_at ? `Last live refresh ${esc(data.updated_at.slice(11, 19))} UTC from GDA, FDA and NRC source feeds.` : "Live source refresh pending.";
  target.innerHTML = `<div class="gc-contam-summary">
    <article><span class="mono-label">DETECTED CONTAMINANTS</span><strong>${esc(counts.detected)}</strong><p>Public recall and warning records in the reference snapshot and live GDA, FDA and NRC feeds (${esc(liveBreakdown)}).</p><em class="badge is-open">DETECTED</em></article>
    <article><span class="mono-label">UNDETECTED CONTAMINANTS</span><strong>${esc(counts.undetected)}</strong><p>Explicit source gaps. An absence is not proof that no contamination occurred.</p><em class="badge is-overdue">UNDETECTED</em></article>
    <article><span class="mono-label">COUNTIES APPLIED</span><strong>${esc(data.counties)} / 159</strong><p>Every Georgia county receives the same contaminant exposure watch.</p><em class="badge is-open">EXPOSURE WATCH</em></article>
    <article><span class="mono-label">ACTIVE STATE ENTITIES</span><strong>${esc(Number(data.entity_universe?.active_entities ?? 1490658).toLocaleString("en-US"))}</strong><p>All active Georgia state entities. This is not a count of contaminated entities.</p><em class="badge is-overdue">LIMIT</em></article>
  </div>
  <div id="gc-contam-dossier" class="gc-contam-dossier" aria-live="polite"></div>
  <div class="gc-contam-stream">
    <span><b>NBC ADDENDUM DOSSIER STREAM:</b> BATCH ${esc(state.consumer.contaminantBatch)} &middot; ${esc(batchSize)} PER BATCH &middot; NO CEILING &middot; SHOWING ${esc(visibleCount)} OF ${esc(streamTotal)} ANOMALIES</span>
    <button class="text-action" type="button" data-gc-contam-next ${visibleCount >= streamTotal ? "disabled" : ""}>${visibleCount >= streamTotal ? "ALL CURRENT ANOMALIES LOADED" : `LOAD NEXT ${esc(batchSize)}`}</button>
  </div>
  <div class="gc-contam-classes">${classCards}</div>
  <h5 class="gc-contam-heading">DETECTED CONTAMINANTS &mdash; ${esc(visibleDetected.length)} OF ${esc(data.detected.length)} PUBLIC RECORDS</h5>
  <div class="gc-contam-grid">${detectedCards}</div>
  <h5 class="gc-contam-heading">UNDETECTED CONTAMINANTS &mdash; ${esc(visibleUndetected.length)} OF ${esc(data.undetected.length)} SOURCE GAPS</h5>
  <div class="gc-contam-grid">${undetectedCards}</div>
  <p class="dossier-foot"><b>LIVE REFRESH:</b> ${updated}</p>
  <p class="dossier-foot"><b>APPLICATION RULE:</b> ${esc(data.application_rule)}</p>
  <ul class="dossier-list">${data.limits.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>`;
  gcFillContaminantDossier(data);
}

function gcFillContaminantDossier(data) {
  const slot = $("gc-contam-dossier");
  if (!slot) return;
  const key = state.consumer.contaminantSelected;
  const row = key ? (gcFindContaminant(data, key) ?? state.consumer.contaminantSelectedRow) : null;
  if (!row) {
    slot.innerHTML = `<div class="gc-contam-dossier-empty"><span class="mono-label">FULL ADDENDUM DOSSIER &middot; BIOLOGICAL &middot; CHEMICAL &middot; NUCLEAR SPECIFIC</span><b>Click any contaminant anomaly below to open its full addendum dossier</b><p>Each detected or undetected biological, chemical or nuclear anomaly opens its own source-authority dossier with all industry standard best practices, matched hazard controls, verification steps, recordkeeping duties, recall triggers and official standards. Data refreshes from live GDA, FDA and NRC feeds on every batch as of the current date.</p></div>`;
    return;
  }
  slot.innerHTML = gcContaminantDossierHtml(row, data);
}

function gcSelectContaminant(key) {
  state.consumer.contaminantSelected = key;
  const data = state.consumer.contaminants;
  const row = data ? gcFindContaminant(data, key) : null;
  state.consumer.contaminantSelectedRow = row;
  for (const card of document.querySelectorAll("#gc-contaminants [data-gc-contam]")) {
    const on = card.dataset.gcContam === key;
    card.classList.toggle("is-selected", on);
    card.setAttribute("aria-pressed", String(on));
  }
  gcFillContaminantDossier(data);
  $("gc-contam-dossier")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function gcClearContaminant() {
  state.consumer.contaminantSelected = null;
  state.consumer.contaminantSelectedRow = null;
  for (const card of document.querySelectorAll("#gc-contaminants [data-gc-contam]")) {
    card.classList.remove("is-selected");
    card.setAttribute("aria-pressed", "false");
  }
  gcFillContaminantDossier(state.consumer.contaminants);
}

function gcLoadNextContaminants() {
  const data = state.consumer.contaminants;
  if (!data) return;
  const total = (data.detected?.length ?? 0) + (data.undetected?.length ?? 0);
  const batchSize = Math.max(1, Number(data.batch_size) || 25);
  state.consumer.contaminantVisible = Math.min(total, Math.max(batchSize, Number(state.consumer.contaminantVisible) || batchSize) + batchSize);
  gcRenderContaminants();
}

async function gcLoadBatch(batchIndex) {
  if (state.consumer.loading) return;
  const index = Math.max(1, Math.floor(Number(batchIndex ?? state.consumer.batch + 1) || 1));
  state.consumer.loading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  let payload = null;
  try {
    const response = await fetch(`/api/georgia-consumer?batch=${index}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    gcText("gc-stream", `SOURCE UNREACHABLE \u00b7 ${String(error.message).toUpperCase()}`);
  } finally {
    clearTimeout(timeout);
    state.consumer.loading = false;
  }
  if (!payload || !Array.isArray(payload.anomalies)) return;
  const seen = new Set(state.consumer.rows.map((row) => row.anomaly_id));
  const added = payload.anomalies.filter((row) => !seen.has(row.anomaly_id));
  const firstLoad = !state.consumer.rows.length;
  const hadLive = Boolean(state.consumer.live);
  const hadPopulation = Boolean(state.consumer.population);
  const hadUnreported = Boolean(state.consumer.unreported);
  const hadContaminants = Boolean(state.consumer.contaminants);
  const oldLiveSig = gcLiveSig(state.consumer.live);
  const oldUnreportedSig = gcUnreportedSig(state.consumer.unreported);
  const oldContaminantSig = gcContaminantSig(state.consumer.contaminants);
  const oldContamVisible = state.consumer.contaminantVisible;
  state.consumer.rows = [...state.consumer.rows, ...added];
  state.consumer.batch = Math.max(state.consumer.batch, index);
  state.consumer.countyTotal = payload.county_total ?? state.consumer.countyTotal;
  state.consumer.seq = payload.seq;
  state.consumer.date = payload.report_date;
  state.consumer.live = payload.live_sources ?? state.consumer.live;
  state.consumer.population = payload.population ?? state.consumer.population;
  state.consumer.penalties = payload.penalties ?? state.consumer.penalties;
  state.consumer.statutes = payload.statutes ?? state.consumer.statutes;
  state.consumer.jurisdiction = payload.jurisdiction ?? state.consumer.jurisdiction;
  state.consumer.unreported = payload.unreported_authority ?? state.consumer.unreported;
  state.consumer.entityUniverse = payload.entity_universe ?? state.consumer.entityUniverse;
  state.consumer.contaminants = payload.contaminants ?? state.consumer.contaminants;
  const contamTotal = (state.consumer.contaminants?.detected?.length ?? 0) + (state.consumer.contaminants?.undetected?.length ?? 0);
  if (contamTotal) {
    const contamBatchSize = Math.max(1, Number(state.consumer.contaminants?.batch_size) || 25);
    if (!hadContaminants) state.consumer.contaminantVisible = Math.min(contamBatchSize, contamTotal);
    else state.consumer.contaminantVisible = Math.min(contamTotal, Math.max(contamBatchSize, Number(state.consumer.contaminantVisible) || contamBatchSize) + contamBatchSize);
    state.consumer.contaminantBatch = Math.max(1, Math.ceil(state.consumer.contaminantVisible / contamBatchSize));
  }
  state.consumer.absenceRows = state.consumer.absenceRows ?? payload.absences ?? null;
  if (state.consumer.absenceRows === null && payload.absences) state.consumer.absenceRows = payload.absences;
  const pageY = window.scrollY;
  const indexNode = $("gc-index");
  const listTop = indexNode ? indexNode.scrollTop : 0;
  if (firstLoad) gcRenderLanes();
  else gcAppendRows(added);
  gcRenderMetrics();
  if (!hadLive || oldLiveSig !== gcLiveSig(state.consumer.live)) gcRenderLive();
  else if (state.consumer.live) {
    const live = state.consumer.live;
    gcText("gc-live-tag", live.all_live ? "LIVE SOURCES" : `${live.live_count}/${live.source_total} LIVE`);
    gcText("gc-live-period", live.all_live ? `ALL ${live.live_count}/${live.source_total} LIVE` : `${live.live_count}/${live.source_total} LIVE`);
    gcText("gc-live-check", live.all_live ? `LIVE SOURCE CHECK \u00b7 ${live.live_count}/${live.source_total} OFFICIAL PAGES RESPONDED \u00b7 ${live.checked_at.slice(11, 19)} UTC` : `PARTIAL SOURCE CHECK \u00b7 ${live.live_count}/${live.source_total} OFFICIAL PAGES RESPONDED \u00b7 ${live.checked_at.slice(11, 19)} UTC`);
  }
  if (!hadPopulation) {
    gcRenderPopulation();
    gcRenderAbsences();
    gcRenderStatutes();
    gcRenderPenalties();
  }
  if (!hadUnreported || oldUnreportedSig !== gcUnreportedSig(state.consumer.unreported)) gcRenderUnreported();
  if (!hadContaminants || oldContaminantSig !== gcContaminantSig(state.consumer.contaminants) || oldContamVisible !== state.consumer.contaminantVisible) gcRenderContaminants();
  else gcContaminantStatus();
  if (indexNode && indexNode.scrollTop !== listTop) indexNode.scrollTop = listTop;
  if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo(0, pageY);
}

/* ---------------------------------------------------------------- */
/* Dossier                                                           */
/* ---------------------------------------------------------------- */

async function gcLoadDossier(id, force = false, reveal = false) {
  if (!id || state.consumer.dossierLoading) return;
  const cached = state.consumer.cache.get(id);
  if (!force && cached) {
    gcRenderDossier(reveal);
    return;
  }
  state.consumer.dossierLoading = true;
  const target = $("gc-dossier");
  if (!cached && target) target.innerHTML = `<div class="chain-empty">Assembling the source-bounded dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/georgia-consumer?id=${encodeURIComponent(id)}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.consumer.cache.set(id, payload);
    if (state.consumer.selected === id) {
      state.consumer.seq = payload.seq;
      gcRenderDossier(reveal);
    }
  } catch (error) {
    if (target && !cached) target.innerHTML = `<div class="chain-empty">Dossier unavailable: ${esc(error.message)}</div>`;
  } finally {
    state.consumer.dossierLoading = false;
  }
}

function gcRenderDossier(reveal = false) {
  const target = $("gc-dossier");
  if (!target) return;
  const id = state.consumer.selected;
  if (!id) {
    target.innerHTML = `<div class="chain-empty" id="gc-dossier-empty">Select any record in the register to open its full dossier. Every dossier belongs to one Georgia county and one lane, is dated today, and carries the live authority check, the public-record brief, bold metric rows with values and absences, the full statutory ledger, the penalty matrix, the exact limits of the record, section 8: the source-reported authority addendum with exact release terms and section 9: the biological, chemical and nuclear contaminant addendum applied to all 159 counties and all active state entities.</div>`;
    gcText("gc-period", "NO RECORD SELECTED");
    return;
  }
  const payload = state.consumer.cache.get(id);
  if (!payload) return;
  gcText("gc-period", `${payload.anomaly_id} \u00b7 ${payload.record.lane} \u00b7 SEQ ${payload.seq}`);
  paint(target, gcDossierHtml(payload));
  if (reveal && window.matchMedia("(max-width: 900px)").matches) {
    $("gc-dossier-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function gcSelect(id) {
  const serial = gcSerial(id);
  if (!serial) return;
  const normalized = `GC-${gcPad(serial, 4)}`;
  state.consumer.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.delete("household");
  url.searchParams.delete("undercover");
  url.searchParams.delete("state");
  url.searchParams.set("gcv", normalized);
  url.hash = "consumer";
  window.history.replaceState(null, "", url);
  const share = $("gc-share");
  const input = $("gc-permalink");
  if (share) share.hidden = false;
  if (input) input.value = gcPermalink(normalized);
  gcStatus("");
  const pageY = window.scrollY;
  gcRenderLanes();
  if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo(0, pageY);
  gcLoadDossier(normalized, true, true);
}

/* ---------------------------------------------------------------- */
/* Permalink, export and stream plumbing                             */
/* ---------------------------------------------------------------- */

async function gcCopyPermalink() {
  const id = state.consumer.selected;
  const input = $("gc-permalink");
  if (!id || !input) return;
  const value = input.value || gcPermalink(id);
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      copied = true;
    }
  } catch {
    copied = false;
  }
  if (!copied) {
    input.focus();
    input.select();
    input.scrollLeft = 0;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
  }
  gcStatus(copied ? "Permalink copied \u2014 opening it selects this record." : "The browser blocked the copy; the permalink above is selected, copy it from there.");
}

function gcExportBatch() {
  const rows = state.consumer.rows;
  if (!rows.length) {
    gcStatus("The register has not loaded yet; nothing to export.");
    return;
  }
  try {
    const payload = {
      format: "omega.georgia.consumer.batch/1",
      exported_at: new Date().toISOString(),
      report_date: state.consumer.date ?? null,
      batch: state.consumer.batch,
      source_ceiling: null,
      no_ceiling: true,
      county_total: state.consumer.countyTotal,
      loaded: rows.length,
      source: new URL("/api/georgia-consumer?batch=1", window.location.origin).toString(),
      live_sources: state.consumer.live ?? null,
      population: state.consumer.population ?? null,
      unreported_authority: state.consumer.unreported ?? null,
      entity_universe: state.consumer.entityUniverse ?? null,
      contaminants: state.consumer.contaminants ?? null,
      note: "Source-bounded public record ledger. Live source checks cover the official Attorney General releases page, the GDA recalls page, FDA recall feeds and NRC event notifications. The contaminant watch refreshes from those live GDA, FDA and NRC feeds on each batch. Source-reported authority releases are official AG CPD releases omitted from the prior snapshot, applied to all 159 counties and all active state entities as an exposure watch. The reference snapshot is not a complete business register and does not allege a violation by an unnamed business.",
      records: rows,
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-georgia-consumer-batch-${state.consumer.batch}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    gcStatus(`Exported batch ${state.consumer.batch} \u2014 ${rows.length} records.`);
  } catch (error) {
    gcStatus(`Batch export failed: ${error.message}.`);
  }
}

function gcExportDossier() {
  const id = state.consumer.selected;
  const payload = id ? state.consumer.cache.get(id) : null;
  if (!payload) {
    gcStatus("The dossier is still assembling; try again once it has rendered.");
    return;
  }
  try {
    const file = JSON.parse(JSON.stringify(payload));
    file.export = {
      format: "omega.georgia.consumer.export/1",
      exported_at: new Date().toISOString(),
      permalink: gcPermalink(id),
      source: new URL(`/api/georgia-consumer?id=${encodeURIComponent(id)}`, window.location.origin).toString(),
      separation: {
        live: "Official Georgia Attorney General, Georgia Department of Agriculture, FDA and NRC pages fetched on this request; CISA KEV gate measured this tick.",
        reference: "Public-record reference snapshot dated December 16, 2026. Not a complete business register.",
        absences: "Explicit missing-data list. An absence is not a finding that no violation occurred.",
      },
    };
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-${id}-georgia-consumer-${payload.record.lane.toLowerCase()}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    gcStatus(`Exported ${id} \u2014 live checks, reference snapshot and absences stay separate in the file.`);
  } catch (error) {
    gcStatus(`Export failed: ${error.message}.`);
  }
}

function gcSchedule(delay = GC_AUTOLOAD_MS) {
  clearTimeout(state.consumer.timer);
  state.consumer.timer = null;
  if (!state.consumer.started || state.consumer.paused || !gcViewVisible()) return;
  state.consumer.timer = setTimeout(async () => {
    state.consumer.timer = null;
    if (!gcViewVisible() || state.consumer.paused) return;
    if (state.consumer.loading) {
      gcSchedule(450);
      return;
    }
    await gcLoadBatch(state.consumer.batch + 1);
    gcSchedule();
  }, delay);
}

function gcStart() {
  if (state.consumer.started) {
    gcSchedule();
    return;
  }
  state.consumer.started = true;
  const pending = gcFromLocation();
  const batch = pending ? Math.ceil(pending / GC_BATCH) : Math.max(1, state.consumer.batch);
  if (!state.consumer.rows.length) {
    gcLoadBatch(batch).then(() => {
      if (state.consumer.selected) gcLoadDossier(state.consumer.selected);
    });
  } else if (state.consumer.selected) {
    gcLoadDossier(state.consumer.selected);
  }
  gcSchedule();
}

function gcStop() {
  clearTimeout(state.consumer.timer);
  state.consumer.timer = null;
}

function gcTogglePause() {
  state.consumer.paused = !state.consumer.paused;
  const button = $("gc-pause");
  if (button) {
    button.textContent = state.consumer.paused ? "Resume stream" : "Pause stream";
    button.setAttribute("aria-pressed", String(state.consumer.paused));
  }
  if (state.consumer.paused) {
    gcStop();
    gcStatus("Stream paused. The register and the open dossier stay put until you resume.");
  } else {
    gcStatus("Stream resumed; the next batch appends into its lane without moving the page.");
    gcSchedule();
  }
  gcRenderMetrics();
}

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-gc-contam-close]")) {
    gcClearContaminant();
    return;
  }
  if (event.target.closest("[data-gc-contam-next]")) {
    gcLoadNextContaminants();
    return;
  }
  const contamCard = event.target.closest("[data-gc-contam]");
  if (contamCard) {
    if (event.target.closest("a")) return;
    gcSelectContaminant(contamCard.dataset.gcContam);
    return;
  }
  const laneTab = event.target.closest("[data-gc-lane]");
  if (laneTab && laneTab.closest("#gc-lanes")) {
    gcSelectLane(laneTab.dataset.gcLane);
    return;
  }
  const row = event.target.closest("[data-gc-row]");
  if (row) {
    gcSelect(row.dataset.gcRow);
    return;
  }
  const jump = event.target.closest("[data-gc-jump]");
  if (jump) {
    const section = document.getElementById(jump.dataset.gcJump);
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (event.target.closest("#gc-top")) {
    $("view-consumer")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (event.target.closest("#gc-copy")) {
    gcCopyPermalink();
    return;
  }
  if (event.target.closest("#gc-export")) {
    gcExportDossier();
    return;
  }
  if (event.target.closest("#gc-batch-export")) {
    gcExportBatch();
    return;
  }
  if (event.target.closest("#gc-pause")) {
    gcTogglePause();
    return;
  }
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    if (viewButton.dataset.view === "consumer") gcStart();
    else gcStop();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target?.closest?.("[data-gc-contam]");
  if (!card || event.target.closest("a")) return;
  event.preventDefault();
  gcSelectContaminant(card.dataset.gcContam);
});

$("gc-search")?.addEventListener("input", (event) => {
  state.consumer.query = event.target.value;
  gcRenderLanes();
  gcRenderMetrics();
});

$("gc-permalink")?.addEventListener("focus", (event) => {
  event.target.select();
  event.target.scrollLeft = 0;
});

document.addEventListener("visibilitychange", () => {
  if (gcViewVisible()) gcSchedule();
  else gcStop();
});

const pendingGc = gcFromLocation();
if (pendingGc) {
  if (window.location.hash !== "#consumer") {
    if (typeof switchView === "function") switchView("consumer");
    else window.location.hash = "consumer";
  }
  state.consumer.selected = `GC-${gcPad(pendingGc, 4)}`;
  const share = $("gc-share");
  const input = $("gc-permalink");
  if (share) share.hidden = false;
  if (input) input.value = gcPermalink(state.consumer.selected);
}

if (window.location.hash === "#consumer") {
  if (typeof switchView === "function") switchView("consumer");
  gcStart();
} else if (pendingGc) {
  gcStart();
}
