/* ---------------------------------------------------------------- */
/* Operation specifics: Georgia finance register                     */
/* One entity per county and sector, 25 indicators, 175 controls.    */
/* ---------------------------------------------------------------- */

VIEW_LABEL.treasury = "ESPIONAGE TREASURY";

state.finance = state.finance ?? {
  rows: [],
  batch: 0,
  countyTotal: 159,
  sectorTotal: 7,
  sector: "ALL",
  universe: null,
  category: "ALL",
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

const GF_AUTOLOAD_MS = 3000;
const GF_BATCH = 25;
const GF_EMPTY =
  "Select any record in the register to open its finance dossier. Every dossier belongs to one Georgia county and one sector — household, county government, law enforcement, education, state assets, airport or contractor. It is dated on the present day and carries the full balance sheet, every income and tax line, all monetary and crypto transactions, every investment position, every purchase tied to each address, all 25 indicators with authoritative sources and measured deviations, the 175 applied controls, and the live detection gate measured on this tick.";

function gfText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function gfPad(value, width) {
  return String(value).padStart(width, "0");
}

function gfSerial(id) {
  const serial = Number(String(id ?? "").toUpperCase().replace(/^GF-/, ""));
  return Number.isInteger(serial) && serial >= 1 ? serial : null;
}

function gfFromLocation() {
  return gfSerial(new URLSearchParams(window.location.search).get("household"));
}

function gfPermalink(id) {
  const url = new URL(window.location.href);
  url.hash = "treasury";
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set("household", id);
  return url.toString();
}

function gfStatus(message) {
  gfText("gf-share-status", message);
}

function money(value) {
  return `$${Math.round(Number(value) || 0).toLocaleString("en-US")}`;
}

function gfTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "\u2014" : date.toISOString().slice(11, 19);
}

/* ---------------------------------------------------------------- */
/* Register                                                          */
/* ---------------------------------------------------------------- */

function filteredFinance() {
  const query = state.finance.query.trim().toLowerCase();
  const bySector = state.finance.sector === "ALL"
    ? state.finance.rows
    : state.finance.rows.filter((row) => row.sector === state.finance.sector);
  const typed = state.finance.category === "ALL"
    ? bySector
    : bySector.filter((row) => row.top_category === state.finance.category);
  if (!query) return typed;
  return typed.filter((row) =>
    `${row.anomaly_id} ${row.county} ${row.seat} ${row.sector} ${row.sector_label} ${row.entity} ${row.entity_label} ${row.entity_kind} ${row.household} ${row.household_label} ${row.term} ${row.top_category} ${row.risk} ${row.cve ?? ""} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
}

function gfRowHtml(row) {
  const selected = state.finance.selected === row.anomaly_id;
  const quarantined = row.state === "QUARANTINED";
  const badge = quarantined
    ? `<span class="badge is-overdue">QUARANTINED</span>`
    : `<span class="badge is-clear">${esc(row.state ?? "AWAITING")}</span>`;
  const sectorClass = `gf-sector-${String(row.sector ?? "HOUSEHOLD").toLowerCase()}`;
  return `<button class="gf-index-row${selected ? " is-selected" : ""}" type="button" data-household-row="${esc(row.anomaly_id)}" aria-pressed="${selected}">
    <span class="gir-id">${esc(row.anomaly_id)}</span>
    <span class="gir-county"><span class="gf-sector ${sectorClass}">${esc(row.sector ?? "HOUSEHOLD")}</span> ${esc(row.county)} Co. &middot; ${esc(row.top_category ?? "FINANCE")}</span>
    <span class="gir-term">${esc(row.entity_label ?? row.household_label)} &mdash; net position ${esc(money(row.net_worth))}</span>
    <span class="gir-meta">${esc(row.seat)} &middot; ${esc(row.observed)}/25 observed &middot; ${esc(money(row.unreported_income))} unreported &middot; ${esc(money(row.suspicious_total))} flagged</span>
    <span class="gir-live">${badge}<code>${esc(quarantined ? "frame refused" : row.cve ?? "\u2014")}</code>${quarantined ? "" : ` <b>${esc(row.score ?? "\u2014")}</b>`}</span>
  </button>`;
}

function renderGfMetrics() {
  const rows = state.finance.rows;
  gfText("gf-count", rows.length);
  gfText("gf-batches", state.finance.batch);
  gfText("gf-counties", new Set(rows.map((row) => row.county)).size);
  gfText("gf-practices", rows.length ? 175 : 0);
  const exportButton = $("gf-batch-export");
  if (exportButton) exportButton.disabled = rows.length === 0;
  gfText("gf-filter-count", `${filteredFinance().length} / ${rows.length}`);
  gfText(
    "gf-stream",
    state.finance.batch
      ? `${state.finance.paused ? "PAUSED" : "CONTINUOUS"} \u00b7 ${rows.length} LOADED \u00b7 NO CEILING \u00b7 SEQ ${state.finance.seq ?? "\u2014"}`
      : "AWAITING REGISTER",
  );
  if (state.finance.batch) {
    gfText("gf-report-date", state.finance.date ?? "TODAY");
    gfText("gf-report-batch", `CONTINUOUS \u00b7 NO CEILING \u00b7 BATCH ${gfPad(state.finance.batch, 2)}`);
  }
  const seen = new Set(rows.map((row) => row.county)).size;
  const sectors = new Set(rows.map((row) => row.sector)).size;
  gfText(
    "gf-coverage",
    `${seen} of ${state.finance.countyTotal} counties loaded \u00b7 ${sectors} of ${state.finance.sectorTotal} sectors \u00b7 household, county government, law enforcement, education, state asset, airport and contractor anomalies \u00b7 25 indicators and 175 controls per dossier`,
  );
}

function renderGfUniverse() {
  const target = $("gf-universe");
  if (!target) return;
  const universe = state.finance.universe;
  if (!universe) return;
  const sectorCards = (universe.sectors ?? []).map((sector) => `<article class="gf-universe-card">
    <header>
      <span class="gf-sector gf-sector-${esc(String(sector.key).toLowerCase())}">${esc(sector.key)}</span>
      <b>${esc(sector.label)}</b>
      <strong>${sector.total === null ? "NO CEILING" : esc(sector.total.toLocaleString("en-US"))}</strong>
    </header>
    <p>${esc(sector.note)}</p>
    <span class="gf-universe-oversight">${esc(sector.oversight)}</span>
  </article>`).join("");
  const list = (title, items) => `<details class="gf-universe-list">
    <summary><b>${esc(title)}</b><span>${esc(items.length)} listed</span></summary>
    <ul class="dossier-list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
  </details>`;
  target.innerHTML = `<div class="gf-universe-grid">${sectorCards}</div>
  <div class="gf-universe-lists">
    ${list("County government offices and elected officials", universe.government_offices ?? [])}
    ${list("Law-enforcement units and sheriff precincts", universe.law_units ?? [])}
    ${list("Institutions of higher learning", (universe.education ?? []).map((item) => `${item.name} \u2014 ${item.city} (${item.county} County) \u00b7 ${item.system}`))}
    ${list("State asset entities", (universe.assets ?? []).map((item) => `${item.name} \u2014 ${item.city} (${item.county} County)`))}
    ${list("Airports", (universe.airports ?? []).map((item) => `${item.name} \u2014 ${item.city} (${item.county} County)`))}
    ${list("State contractor categories", universe.contractor_types ?? [])}
  </div>`;
}

function renderGfIndex() {
  const target = $("gf-index");
  if (!target) return;
  const rows = filteredFinance();
  target.innerHTML = rows.length
    ? rows.map(gfRowHtml).join("")
    : `<div class="chain-empty">No household matches this filter.</div>`;
  renderGfMetrics();
}

function appendGfRows(rows) {
  const target = $("gf-index");
  if (!target) return;
  if (state.finance.query.trim() || !rows.length) {
    renderGfIndex();
    return;
  }
  const fresh = rows.map(gfRowHtml).join("");
  if (!state.finance.rows.length || target.querySelector(".chain-empty")) target.innerHTML = fresh;
  else target.insertAdjacentHTML("beforeend", fresh);
  renderGfMetrics();
}

async function loadGfBatch(batch) {
  if (state.finance.loading) return;
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  state.finance.loading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let payload = null;
  try {
    const response = await fetch(`/api/georgia-finance?batch=${index}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    gfText("gf-stream", `SOURCE UNREACHABLE \u00b7 ${String(error.message).toUpperCase()}`);
  } finally {
    clearTimeout(timeout);
    state.finance.loading = false;
  }
  if (!payload || !Array.isArray(payload.anomalies)) return;
  const seen = new Set(state.finance.rows.map((row) => row.anomaly_id));
  const added = payload.anomalies.filter((row) => !seen.has(row.anomaly_id));
  state.finance.rows = [...state.finance.rows, ...added];
  state.finance.batch = Math.max(state.finance.batch, index);
  state.finance.countyTotal = payload.county_total ?? state.finance.countyTotal;
  state.finance.sectorTotal = payload.sector_total ?? state.finance.sectorTotal;
  state.finance.universe = payload.universe ?? state.finance.universe;
  state.finance.seq = payload.seq;
  state.finance.date = payload.report_date;
  const pageY = window.scrollY;
  const indexNode = $("gf-index");
  const listTop = indexNode ? indexNode.scrollTop : 0;
  appendGfRows(added);
  renderGfUniverse();
  if (indexNode && indexNode.scrollTop !== listTop) indexNode.scrollTop = listTop;
  if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo(0, pageY);
}

/* ---------------------------------------------------------------- */
/* Dossier                                                           */
/* ---------------------------------------------------------------- */

async function loadGfDossier(id, force = false) {
  if (!id || state.finance.dossierLoading) return;
  const cached = state.finance.cache.get(id);
  if (!force && cached && cached.seq === state.finance.seq) {
    renderGfDossier();
    return;
  }
  state.finance.dossierLoading = true;
  const target = $("gf-dossier");
  if (!cached && target) target.innerHTML = `<div class="chain-empty">Assembling the finance dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/georgia-finance?id=${encodeURIComponent(id)}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.finance.cache.set(id, payload);
    if (state.finance.selected === id) {
      state.finance.seq = payload.seq;
      renderGfDossier();
    }
  } catch (error) {
    if (target && !cached) target.innerHTML = `<div class="chain-empty">Finance dossier unavailable: ${esc(error.message)}</div>`;
  } finally {
    state.finance.dossierLoading = false;
  }
}
