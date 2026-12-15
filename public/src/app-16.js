/* ---------------------------------------------------------------- */
/* Operation specifics: Georgia undercover operations register       */
/* One exercise household per county, 25 indicators, 175 controls.   */
/* ---------------------------------------------------------------- */

VIEW_LABEL.undercover = "UNDERCOVER OPERATIONS";

state.undercover = state.undercover ?? {
  rows: [],
  batch: 0,
  countyTotal: 159,
  category: "ALL",
  sources: null,
  jurisdiction: null,
  paused: false,
  seq: null,
  query: "",
  selected: null,
  cache: new Map(),
  loading: false,
  dossierLoading: false,
  started: false,
  timer: null,
};

const UC_AUTOLOAD_MS = 3000;
const UC_BATCH = 25;
const UC_EMPTY =
  "Select any record in the register to open its undercover dossier. Every dossier belongs to one Georgia county and one African American household exercise record, is dated on the present day, and carries the undercover officer addendum dossier, the auxiliary undercover support identities with their locations, missions and linked addresses, the cover vehicles, all monetary transactions, all 25 indicators with authoritative sources and measured deviations, the 175 applied controls, and the live detection gate measured on this tick.";

function ucText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function ucPad(value, width) {
  return String(value).padStart(width, "0");
}

function ucSerial(id) {
  const serial = Number(String(id ?? "").toUpperCase().replace(/^UC-/, ""));
  return Number.isInteger(serial) && serial >= 1 ? serial : null;
}

function ucFromLocation() {
  const raw = new URLSearchParams(window.location.search).get("undercover");
  return ucSerial(raw);
}

function ucPermalink(id) {
  const url = new URL(window.location.href);
  url.hash = "undercover";
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.delete("household");
  url.searchParams.set("undercover", id);
  return url.toString();
}

function ucStatus(message) {
  ucText("uc-share-status", message);
}

function ucTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "\u2014" : date.toISOString().slice(11, 19);
}

/* ---------------------------------------------------------------- */
/* Register                                                          */
/* ---------------------------------------------------------------- */

function filteredUndercover() {
  const query = state.undercover.query.trim().toLowerCase();
  const typed = state.undercover.category === "ALL"
    ? state.undercover.rows
    : state.undercover.rows.filter((row) => (row.categories ?? [row.category]).includes(state.undercover.category));
  if (!query) return typed;
  return typed.filter((row) =>
    `${row.anomaly_id} ${row.county} ${row.seat} ${row.entity} ${row.entity_label} ${row.officer_id} ${row.officer_callsign} ${row.current_location} ${row.term} ${row.category} ${row.risk} ${(row.categories ?? []).join(" ")} ${row.cve ?? ""} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
}

function ucRowHtml(row) {
  const selected = state.undercover.selected === row.anomaly_id;
  const quarantined = row.state === "QUARANTINED";
  const badge = quarantined
    ? `<span class="badge is-overdue">QUARANTINED</span>`
    : `<span class="badge is-clear">${esc(row.state ?? "AWAITING")}</span>`;
  return `<button class="gf-index-row${selected ? " is-selected" : ""}" type="button" data-undercover-row="${esc(row.anomaly_id)}" aria-pressed="${selected}">
    <span class="gir-id">${esc(row.anomaly_id)}</span>
    <span class="gir-county"><span class="gf-sector gf-sector-undercover">UC</span> ${esc(row.county)} Co. &middot; ${esc(row.top_category ?? "OVERSIGHT")}</span>
    <span class="gir-term">${esc(row.entity_label)} &mdash; officer ${esc(row.officer_callsign)} &middot; ${esc(row.auxiliary_count)} aux</span>
    <span class="gir-meta">${esc(row.seat)} &middot; ${esc(row.observed)}/25 observed &middot; ${esc(money(row.funds_total))} funds &middot; ${esc(money(row.flagged_total))} flagged</span>
    <span class="gir-live">${badge}<code>${esc(quarantined ? "frame refused" : row.cve ?? "\u2014")}</code>${quarantined ? "" : ` <b>${esc(row.score ?? "\u2014")}</b>`}</span>
  </button>`;
}

function renderUcMetrics() {
  const rows = state.undercover.rows;
  ucText("uc-count", rows.length);
  ucText("uc-batches", state.undercover.batch);
  ucText("uc-counties", new Set(rows.map((row) => row.county)).size);
  ucText("uc-practices", rows.length ? 175 : 0);
  const exportButton = $("uc-batch-export");
  if (exportButton) exportButton.disabled = rows.length === 0;
  ucText("uc-filter-count", `${filteredUndercover().length} / ${rows.length}`);
  ucText(
    "uc-stream",
    state.undercover.batch
      ? `${state.undercover.paused ? "PAUSED" : "CONTINUOUS"} \u00b7 ${rows.length} LOADED \u00b7 NO CEILING \u00b7 SEQ ${state.undercover.seq ?? "\u2014"}`
      : "AWAITING REGISTER",
  );
  const view = $("view-undercover");
  if (view) {
    view.classList.toggle("uc-paused", state.undercover.paused);
    view.classList.toggle("uc-idle", !state.undercover.batch);
  }
  if (state.undercover.batch) {
    ucText("uc-report-date", state.undercover.date ?? "TODAY");
    ucText("uc-report-batch", `CONTINUOUS \u00b7 NO CEILING \u00b7 BATCH ${ucPad(state.undercover.batch, 2)}`);
  }
  const seen = new Set(rows.map((row) => row.county)).size;
  ucText(
    "uc-coverage",
    `${seen} of ${state.undercover.countyTotal} counties loaded \u00b7 African American household undercover operations \u00b7 25 indicators and 175 controls per dossier \u00b7 no ceiling`,
  );
}

function renderUcUniverse() {
  const target = $("uc-universe");
  if (!target) return;
  const sources = state.undercover.sources;
  const jurisdiction = state.undercover.jurisdiction;
  if (!sources && !jurisdiction) return;
  const sourceCards = (sources ?? []).map((source) => `<article class="gf-universe-card">
    <header>
      <span class="gf-sector gf-sector-undercover">${esc(source.id)}</span>
      <b>${esc(source.short)}</b>
      <strong>${esc(source.version ?? "STANDARD")}</strong>
    </header>
    <p>${esc(source.title)}</p>
    <span class="gf-universe-oversight">${esc(source.url)}</span>
  </article>`).join("");
  const counties = (jurisdiction?.counties ?? []).map((county) => `${county.name} County \u2014 ${county.seat}`);
  const list = (title, items) => `<details class="gf-universe-list">
    <summary><b>${esc(title)}</b><span>${esc(items.length)} listed</span></summary>
    <ul class="dossier-list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
  </details>`;
  target.innerHTML = `<div class="gf-universe-grid">${sourceCards}</div>
  <div class="gf-universe-lists">
    ${list("All 159 Georgia counties and their seats", counties)}
  </div>`;
}

function renderUcSources() {
  const target = $("uc-sources");
  if (!target) return;
  const sources = state.undercover.sources;
  if (!sources) return;
  target.innerHTML = sources.map((source) =>
    `<a href="${esc(source.url)}" target="_blank" rel="noopener"><b>${esc(source.short)}</b><span>${esc(source.title)}</span></a>`,
  ).join("");
}

function renderUcIndex() {
  const target = $("uc-index");
  if (!target) return;
  const rows = filteredUndercover();
  target.innerHTML = rows.length
    ? rows.map(ucRowHtml).join("")
    : `<div class="chain-empty">No record matches this filter.</div>`;
  renderUcMetrics();
}

function appendUcRows(rows) {
  const target = $("uc-index");
  if (!target) return;
  if (state.undercover.query.trim() || !rows.length) {
    renderUcIndex();
    return;
  }
  const fresh = rows.map(ucRowHtml).join("");
  if (!state.undercover.rows.length || target.querySelector(".chain-empty")) {
    target.innerHTML = fresh;
  } else {
    const arriving = fresh.replace(/class="gf-index-row/g, 'class="gf-index-row uc-new"');
    target.insertAdjacentHTML("beforeend", arriving);
  }
  renderUcMetrics();
}

async function loadUcBatch(batch) {
  if (state.undercover.loading) return;
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  state.undercover.loading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let payload = null;
  try {
    const response = await fetch(`/api/georgia-undercover?batch=${index}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    ucText("uc-stream", `SOURCE UNREACHABLE \u00b7 ${String(error.message).toUpperCase()}`);
  } finally {
    clearTimeout(timeout);
    state.undercover.loading = false;
  }
  if (!payload || !Array.isArray(payload.anomalies)) return;
  const seen = new Set(state.undercover.rows.map((row) => row.anomaly_id));
  const added = payload.anomalies.filter((row) => !seen.has(row.anomaly_id));
  state.undercover.rows = [...state.undercover.rows, ...added];
  state.undercover.batch = Math.max(state.undercover.batch, index);
  state.undercover.countyTotal = payload.county_total ?? state.undercover.countyTotal;
  state.undercover.sources = payload.sources ?? state.undercover.sources;
  state.undercover.jurisdiction = payload.jurisdiction ?? state.undercover.jurisdiction;
  state.undercover.seq = payload.seq;
  state.undercover.date = payload.report_date;
  const pageY = window.scrollY;
  const indexNode = $("uc-index");
  const listTop = indexNode ? indexNode.scrollTop : 0;
  appendUcRows(added);
  renderUcUniverse();
  renderUcSources();
  if (indexNode && indexNode.scrollTop !== listTop) indexNode.scrollTop = listTop;
  if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo(0, pageY);
}

/* ---------------------------------------------------------------- */
/* Dossier                                                           */
/* ---------------------------------------------------------------- */

async function loadUcDossier(id, force = false) {
  if (!id || state.undercover.dossierLoading) return;
  const cached = state.undercover.cache.get(id);
  if (!force && cached && cached.seq === state.undercover.seq) {
    renderUcDossier();
    return;
  }
  state.undercover.dossierLoading = true;
  const target = $("uc-dossier");
  if (!cached && target) target.innerHTML = `<div class="chain-empty">Assembling the undercover dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/georgia-undercover?id=${encodeURIComponent(id)}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.undercover.cache.set(id, payload);
    if (state.undercover.selected === id) {
      state.undercover.seq = payload.seq;
      renderUcDossier();
    }
  } catch (error) {
    if (target && !cached) target.innerHTML = `<div class="chain-empty">Undercover dossier unavailable: ${esc(error.message)}</div>`;
  } finally {
    state.undercover.dossierLoading = false;
  }
}
