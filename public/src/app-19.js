/* ---------------------------------------------------------------- */
/* State sub-tabs for tab 09                                         */
/* Alabama, Tennessee, North Carolina, South Carolina, Texas,        */
/* Florida: the full declared-exercise pipeline per state, kept      */
/* separate from Georgia with its own ucs- IDs and API calls.        */
/* ---------------------------------------------------------------- */

const UCS_NAMES = {
  GA: "Georgia",
  AL: "Alabama",
  TN: "Tennessee",
  NC: "North Carolina",
  SC: "South Carolina",
  TX: "Texas",
  FL: "Florida",
};

const UCS_META = {
  AL: { agency: "Alabama State Bureau of Investigation (SBI)", parent: "Alabama Law Enforcement Agency (ALEA)", short: "Alabama SBI" },
  TN: { agency: "Tennessee Bureau of Investigation (TBI)", parent: "State of Tennessee", short: "TBI" },
  NC: { agency: "North Carolina State Bureau of Investigation (NCSBI)", parent: "North Carolina Department of Justice", short: "NCSBI" },
  SC: { agency: "South Carolina Law Enforcement Division (SLED)", parent: "State of South Carolina", short: "SLED" },
  TX: { agency: "Texas Rangers, Texas Department of Public Safety (TxDPS)", parent: "State of Texas", short: "Texas DPS" },
  FL: { agency: "Florida Department of Law Enforcement (FDLE)", parent: "State of Florida", short: "FDLE" },
};

const UCS_AUTOLOAD_MS = 3000;
const UCS_BATCH = 25;
const UCS_EMPTY =
  "Select any record in the state register to open its addendum dossier. Every dossier belongs to one county and one African American household exercise record, is dated on the present day, and carries the undercover officer addendum dossier, the auxiliary support identities, the cover vehicles, all monetary transactions, all 25 indicators and the 175 applied controls.";

state.ucStates = state.ucStates ?? { active: "GA", regs: new Map(), timer: null };
if (!state.ucStates.regs) state.ucStates.regs = new Map();

function ucsReg(code) {
  if (!state.ucStates.regs.has(code)) {
    state.ucStates.regs.set(code, {
      code,
      name: UCS_NAMES[code],
      rows: [],
      batch: 0,
      countyTotal: 0,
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
      date: null,
      meta: null,
    });
  }
  return state.ucStates.regs.get(code);
}

function ucsActiveReg() {
  return state.ucStates.active && state.ucStates.active !== "GA" ? ucsReg(state.ucStates.active) : null;
}

function ucsText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function ucsPad(value, width) {
  return String(value).padStart(width, "0");
}

function ucsMakeId(code, serial) {
  return `UC-${code}-${ucsPad(serial, 4)}`;
}

function ucsSerial(id, code) {
  const match = String(id ?? "").toUpperCase().match(new RegExp(`^UC-${code}-(\\d+)$`));
  return match ? Number(match[1]) : null;
}

function ucsStatus(message) {
  ucsText("ucs-share-status", message);
}

function ucsTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "\u2014" : date.toISOString().slice(11, 19);
}

function ucsStateFromLocation() {
  const raw = (new URLSearchParams(window.location.search).get("state") ?? "").toUpperCase();
  return UCS_NAMES[raw] && raw !== "GA" ? raw : null;
}

function ucsPermalink(code, id) {
  const url = new URL(window.location.href);
  url.hash = "undercover";
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.delete("household");
  url.searchParams.set("state", code);
  url.searchParams.set("undercover", id);
  return url.toString();
}

function ucsSetUrl(code) {
  const url = new URL(window.location.href);
  const current = url.searchParams.get("undercover") ?? "";
  if (code && code !== "GA") url.searchParams.set("state", code);
  else url.searchParams.delete("state");
  if (current && code !== "GA" && !current.startsWith(`UC-${code}-`)) url.searchParams.delete("undercover");
  if (current && code === "GA" && /^UC-[A-Z]{2}-/.test(current)) url.searchParams.delete("undercover");
  url.hash = "undercover";
  window.history.replaceState(null, "", url);
}

/* ---------------------------------------------------------------- */
/* Static state text                                                 */
/* ---------------------------------------------------------------- */

function ucsApplyState(reg) {
  const name = reg.name;
  const code = reg.code;
  const meta = reg.meta ?? UCS_META[code];
  const agency = meta.agency ?? `${name} state authority`;
  const short = meta.short ?? meta.authority_short ?? "state";
  ucsText("ucs-ops-title", `${code} STATE UNDERCOVER OPERATIONS ANOMALY REPORT`);
  ucsText("ucs-ops-line", `All ${reg.countyTotal || "state"} counties \u00b7 African American households \u00b7 25 undercover indicators \u00b7 175 controls \u00b7 no ceiling`);
  ucsText("ucs-title", `${name} undercover. Every county. Every anomaly.`);
  ucsText(
    "ucs-intro",
    `A state addendum register for ${name}, wired the same way as the Georgia tab and kept separate from both it and every other tab. It walks every ${name} county with an African American household exercise record in each county, then repeats with a new case and no ceiling. Each record carries the undercover officer addendum dossier (identifier, role, cover type, current location and check-in), the auxiliary undercover support identities with their locations and mission details, every address linked to a mission, the cover vehicles, all monetary transactions, all 25 undercover-operations indicators with authority, threshold, baseline, observed value and deviation at 10,000% detail, and all 175 applied controls in seven families. That is a 700% practice uplift over a 25-control baseline. ${agency} (${meta.parent}) is the named state authority. The values are declared exercise narrative dated to today, and no web links are shown on state dossiers.`,
  );
  ucsText(
    "ucs-banner-text",
    `Every household, officer identifier, callsign, handler, current location, auxiliary support identity, address, vehicle, mission, transaction and indicator value in the ${name} register is declared exercise narrative dated to today. No ${short} or federal agency was queried, and no real officer, auxiliary, household or address is described. The ${name} counties, county seats, indicator definitions, control practices and the named authority are public; the observations are not. Only the live detection gate is measured.`,
  );
  ucsText("ucs-counties-caption", `Of ${reg.countyTotal || "state"} ${name} counties`);
  ucsText("ucs-register-eyebrow", `01 / ${name.toUpperCase()} UNDERCOVER REGISTER \u00b7 CONTINUOUS`);
  ucsText(
    "ucs-register-note",
    `Batch 1 is 0001\u20130025 and each new batch appends 25 more while this state sub-tab is open. The register walks all ${reg.countyTotal || "state"} ${name} counties in order and then repeats with a new exercise household and a new case. Rows append without moving your page, and Pause stream stops the append so you can read. The report date is resolved from the server clock each time a batch is fetched.`,
  );
  ucsText(
    "ucs-universe-note",
    `The register covers every ${name} county with an African American household exercise record. The oversight column names ${agency}, the state authority whose rules are applied; the authority names and indicator definitions are public, the observations are declared. No web links are shown.`,
  );
  ucsText(
    "ucs-disclaimer",
    `County names and county seats are public reference data. The authority names, indicator definitions and control practices are published standards. The households, officer identifiers, callsigns, handlers, current locations, auxiliary support identities, missions, addresses, vehicles, transactions and indicator observations are synthetic exercise records for ${name}. This desk is not operated by, endorsed by or affiliated with the ${agency}, any other state agency or any federal agency.`,
  );
}

/* ---------------------------------------------------------------- */
/* Register                                                          */
/* ---------------------------------------------------------------- */

function ucsFilter(reg) {
  const query = reg.query.trim().toLowerCase();
  const typed = reg.category === "ALL"
    ? reg.rows
    : reg.rows.filter((row) => (row.categories ?? [row.category]).includes(reg.category));
  if (!query) return typed;
  return typed.filter((row) =>
    `${row.anomaly_id} ${row.county} ${row.seat} ${row.entity} ${row.entity_label} ${row.officer_id} ${row.officer_callsign} ${row.current_location} ${row.term} ${row.category} ${row.risk} ${(row.categories ?? []).join(" ")} ${row.cve ?? ""} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
}

function ucsRowHtml(row, reg) {
  const selected = reg.selected === row.anomaly_id;
  const quarantined = row.state === "QUARANTINED";
  const badge = quarantined
    ? `<span class="badge is-overdue">QUARANTINED</span>`
    : `<span class="badge is-clear">${esc(row.state ?? "AWAITING")}</span>`;
  return `<button class="gf-index-row${selected ? " is-selected" : ""}" type="button" data-ucs-row="${esc(row.anomaly_id)}" aria-pressed="${selected}">
    <span class="gir-id">${esc(row.anomaly_id)}</span>
    <span class="gir-county"><span class="gf-sector gf-sector-undercover">UC</span> ${esc(row.county)} Co. &middot; ${esc(row.top_category ?? "OVERSIGHT")}</span>
    <span class="gir-term">${esc(row.entity_label)} &mdash; officer ${esc(row.officer_callsign)} &middot; ${esc(row.auxiliary_count)} aux</span>
    <span class="gir-meta">${esc(row.seat)} &middot; ${esc(row.observed)}/25 observed &middot; ${esc(money(row.funds_total))} funds &middot; ${esc(money(row.flagged_total))} flagged</span>
    <span class="gir-live">${badge}<code>${esc(quarantined ? "frame refused" : row.cve ?? "\u2014")}</code>${quarantined ? "" : ` <b>${esc(row.score ?? "\u2014")}</b>`}</span>
  </button>`;
}

function ucsRenderMetrics(reg) {
  const rows = reg.rows;
  ucsText("ucs-count", rows.length);
  ucsText("ucs-batches", reg.batch);
  ucsText("ucs-counties", new Set(rows.map((row) => row.county)).size);
  ucsText("ucs-practices", rows.length ? 175 : 0);
  const exportButton = $("ucs-batch-export");
  if (exportButton) exportButton.disabled = rows.length === 0;
  ucsText("ucs-filter-count", `${ucsFilter(reg).length} / ${rows.length}`);
  ucsText(
    "ucs-stream",
    reg.batch
      ? `${reg.paused ? "PAUSED" : "CONTINUOUS"} \u00b7 ${rows.length} LOADED \u00b7 NO CEILING \u00b7 SEQ ${reg.seq ?? "\u2014"}`
      : "AWAITING REGISTER",
  );
  const view = $("view-undercover");
  if (view) {
    view.classList.toggle("ucs-paused", reg.paused);
    view.classList.toggle("ucs-idle", !reg.batch);
  }
  if (reg.batch) {
    ucsText("ucs-report-date", reg.date ?? "TODAY");
    ucsText("ucs-report-batch", `CONTINUOUS \u00b7 NO CEILING \u00b7 BATCH ${ucsPad(reg.batch, 2)}`);
  }
  const seen = new Set(rows.map((row) => row.county)).size;
  ucsText(
    "ucs-coverage",
    `${seen} of ${reg.countyTotal || "state"} counties loaded \u00b7 African American household undercover operations \u00b7 25 indicators and 175 controls per dossier \u00b7 no ceiling`,
  );
}

function ucsRenderUniverse(reg) {
  const target = $("ucs-universe");
  if (!target) return;
  const sources = reg.sources;
  const jurisdiction = reg.jurisdiction;
  if (!sources && !jurisdiction) return;
  const sourceCards = (sources ?? []).map((source) => `<article class="gf-universe-card">
    <header>
      <span class="gf-sector gf-sector-undercover">${esc(source.id)}</span>
      <b>${esc(source.short)}</b>
      <strong>${esc(source.version ?? "STANDARD")}</strong>
    </header>
    <p>${esc(source.title)}</p>
    <span class="gf-universe-oversight">${esc(source.version ?? "STANDARD")}</span>
  </article>`).join("");
  const counties = (jurisdiction?.counties ?? []).map((county) => `${county.name} County \u2014 ${county.seat}`);
  const list = (title, items) => `<details class="gf-universe-list">
    <summary><b>${esc(title)}</b><span>${esc(items.length)} listed</span></summary>
    <ul class="dossier-list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
  </details>`;
  target.innerHTML = `<div class="gf-universe-grid">${sourceCards}</div>
  <div class="gf-universe-lists">
    ${list(`All ${reg.countyTotal} ${reg.name} counties and their seats`, counties)}
  </div>`;
}

function ucsRenderSources(reg) {
  const target = $("ucs-sources");
  if (!target) return;
  const sources = reg.sources;
  if (!sources) return;
  target.innerHTML = sources.map((source) =>
    `<div class="uc-source-plain"><b>${esc(source.short)}</b><span>${esc(source.title)}</span></div>`,
  ).join("");
}

function ucsRenderIndex(reg) {
  const target = $("ucs-index");
  if (!target) return;
  const rows = ucsFilter(reg);
  target.innerHTML = rows.length
    ? rows.map((row) => ucsRowHtml(row, reg)).join("")
    : `<div class="chain-empty">No record matches this filter.</div>`;
  ucsRenderMetrics(reg);
}

function ucsAppendRows(reg, rows) {
  const target = $("ucs-index");
  if (!target) return;
  if (reg.query.trim() || !rows.length) {
    ucsRenderIndex(reg);
    return;
  }
  const fresh = rows.map((row) => ucsRowHtml(row, reg)).join("");
  if (!reg.rows.length || target.querySelector(".chain-empty")) {
    target.innerHTML = fresh;
  } else {
    const arriving = fresh.replace(/class="gf-index-row/g, 'class="gf-index-row uc-new"');
    target.insertAdjacentHTML("beforeend", arriving);
  }
  ucsRenderMetrics(reg);
}

async function ucsLoadBatch(reg, batchIndex) {
  if (reg.loading) return;
  const index = Math.max(1, Math.floor(Number(batchIndex ?? reg.batch + 1) || 1));
  reg.loading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let payload = null;
  try {
    const response = await fetch(`/api/state-undercover?state=${encodeURIComponent(reg.code)}&batch=${index}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    if (state.ucStates.active === reg.code) ucsText("ucs-stream", `SOURCE UNREACHABLE \u00b7 ${String(error.message).toUpperCase()}`);
  } finally {
    clearTimeout(timeout);
    reg.loading = false;
  }
  if (!payload || !Array.isArray(payload.anomalies)) return;
  if (!payload.state || payload.state.code !== reg.code) return;
  const seen = new Set(reg.rows.map((row) => row.anomaly_id));
  const added = payload.anomalies.filter((row) => !seen.has(row.anomaly_id));
  const hadCoverage = Boolean(reg.sources && reg.jurisdiction);
  reg.rows = [...reg.rows, ...added];
  reg.batch = Math.max(reg.batch, index);
  reg.countyTotal = payload.county_total ?? reg.countyTotal;
  reg.meta = payload.state ?? reg.meta;
  reg.sources = payload.sources ?? reg.sources;
  reg.jurisdiction = payload.jurisdiction ?? reg.jurisdiction;
  reg.seq = payload.seq;
  reg.date = payload.report_date;
  if (state.ucStates.active !== reg.code) return;
  ucsApplyState(reg);
  const pageY = window.scrollY;
  const indexNode = $("ucs-index");
  const listTop = indexNode ? indexNode.scrollTop : 0;
  ucsAppendRows(reg, added);
  if (!hadCoverage) {
    ucsRenderUniverse(reg);
    ucsRenderSources(reg);
  }
  if (indexNode && indexNode.scrollTop !== listTop) indexNode.scrollTop = listTop;
  if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo(0, pageY);
}

/* ---------------------------------------------------------------- */
/* Dossier                                                           */
/* ---------------------------------------------------------------- */

async function ucsLoadDossier(reg, id, force = false, reveal = false) {
  if (!id || reg.dossierLoading) return;
  const cached = reg.cache.get(id);
  if (!force && cached) {
    ucsRenderDossier(reg, reveal);
    return;
  }
  reg.dossierLoading = true;
  const target = $("ucs-dossier");
  if (!cached && target) target.innerHTML = `<div class="chain-empty">Assembling the ${esc(reg.name)} undercover dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/state-undercover?state=${encodeURIComponent(reg.code)}&id=${encodeURIComponent(id)}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    reg.cache.set(id, payload);
    if (reg.selected === id && state.ucStates.active === reg.code) {
      reg.seq = payload.seq;
      ucsRenderDossier(reg, reveal);
    }
  } catch (error) {
    if (target && !cached) target.innerHTML = `<div class="chain-empty">Undercover dossier unavailable: ${esc(error.message)}</div>`;
  } finally {
    reg.dossierLoading = false;
  }
}

function ucsRenderDossier(reg, reveal = false) {
  const target = $("ucs-dossier");
  if (!target) return;
  const id = reg.selected;
  if (!id) {
    target.innerHTML = `<div class="chain-empty">${UCS_EMPTY}</div>`;
    return;
  }
  const payload = reg.cache.get(id);
  if (!payload) return;
  ucsText("ucs-period", `${payload.anomaly_id} \u00b7 SEQ ${payload.seq}`);
  paint(target, ucsDossierHtml(payload));
  if (reveal && window.matchMedia("(max-width: 900px)").matches) {
    $("ucs-dossier-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function ucsSelect(reg, id) {
  const serial = ucsSerial(id, reg.code);
  if (!serial) return;
  const normalized = ucsMakeId(reg.code, serial);
  reg.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.delete("household");
  url.searchParams.set("state", reg.code);
  url.searchParams.set("undercover", normalized);
  url.hash = "undercover";
  window.history.replaceState(null, "", url);
  const input = $("ucs-permalink");
  const share = $("ucs-share");
  if (share) share.hidden = false;
  if (input) input.value = ucsPermalink(reg.code, normalized);
  ucsStatus("");
  const indexNode = $("ucs-index");
  const listTop = indexNode ? indexNode.scrollTop : 0;
  ucsRenderIndex(reg);
  if (indexNode && indexNode.scrollTop !== listTop) indexNode.scrollTop = listTop;
  ucsLoadDossier(reg, normalized, true, true);
}

/* ---------------------------------------------------------------- */
/* Permalink, export and stream plumbing                             */
/* ---------------------------------------------------------------- */

async function ucsCopyPermalink(reg) {
  const id = reg.selected;
  const input = $("ucs-permalink");
  if (!id || !input) return;
  const value = input.value || ucsPermalink(reg.code, id);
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
  ucsStatus(
    copied
      ? "Permalink copied \u2014 opening it selects this record on its next measured tick."
      : "The browser blocked the copy; the permalink above is selected, copy it from there.",
  );
}

function ucsExportBatch(reg) {
  const rows = reg.rows;
  if (!rows.length) {
    ucsStatus("The register has not loaded yet; nothing to export.");
    return;
  }
  try {
    const batch = reg.batch;
    const date = String(reg.date ?? "today").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const payload = {
      format: `omega.state.undercover.${reg.code}.batch/1`,
      exported_at: new Date().toISOString(),
      state: { code: reg.code, name: reg.name },
      report_date: reg.date ?? null,
      batch,
      source_ceiling: null,
      no_ceiling: true,
      county_total: reg.countyTotal,
      household_category: "AFRICAN AMERICAN HOUSEHOLD",
      metrics_per_dossier: 25,
      practices_per_dossier: 175,
      loaded: rows.length,
      source: new URL(`/api/state-undercover?state=${reg.code}&batch=1`, window.location.origin).toString(),
      note: `Declared exercise register for ${reg.name}. County names and seats are public data; the households, officer identifiers, locations, auxiliary support, missions, addresses, vehicles, transactions and observations are synthetic and dated to the report date.`,
      anomalies: rows,
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-${reg.code.toLowerCase()}-undercover-batch-${batch}-${date}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    ucsStatus(`Exported ${reg.code} batch ${batch} \u2014 ${rows.length} records, dated ${reg.date ?? "today"}.`);
  } catch (error) {
    ucsStatus(`Batch export failed: ${error.message}. The register is unchanged; try again.`);
  }
}

function ucsExportDossier(reg) {
  const id = reg.selected;
  const payload = id ? reg.cache.get(id) : null;
  if (!payload) {
    ucsStatus("The dossier is still assembling; try again once it has rendered.");
    return;
  }
  try {
    const file = JSON.parse(JSON.stringify(payload));
    file.export = {
      format: `omega.state.undercover.${reg.code}.export/1`,
      exported_at: new Date().toISOString(),
      permalink: ucsPermalink(reg.code, id),
      source: new URL(`/api/state-undercover?state=${reg.code}&id=${encodeURIComponent(id)}`, window.location.origin).toString(),
      tick_seq: payload.seq,
      separation: {
        live: "measured by this desk on this tick: CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65 seal",
        declared: `declared exercise undercover narrative for ${reg.name}; unvalidated; not a record of any person, officer, agency or county`,
        indicators: "25 published indicators with authority and threshold; the observed values are declared",
        practices: "175 controls in seven families; the control text is published practice, the application is declared",
      },
    };
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-${reg.code.toLowerCase()}-${id}-undercover-${payload.header?.addendum ?? "?"}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    ucsStatus(`Exported ${id} \u2014 live, declared, indicators and practices stay separate in the file.`);
  } catch (error) {
    ucsStatus(`Export failed: ${error.message}. The dossier is unchanged; reload and try again.`);
  }
}

function ucsStateVisible(reg) {
  const view = $("view-undercover");
  return Boolean(view) && !view.hidden && view.classList.contains("uc-state-mode") && !document.hidden && state.ucStates.active === reg.code;
}

function ucsSchedule(reg, delay = UCS_AUTOLOAD_MS) {
  clearTimeout(state.ucStates.timer);
  state.ucStates.timer = null;
  if (!reg || !reg.started || reg.paused || !ucsStateVisible(reg)) return;
  state.ucStates.timer = setTimeout(async () => {
    state.ucStates.timer = null;
    if (!ucsStateVisible(reg) || reg.paused) return;
    if (reg.loading) {
      ucsSchedule(reg, 400);
      return;
    }
    await ucsLoadBatch(reg);
    ucsSchedule(reg);
  }, delay);
}

function ucsStart(reg) {
  if (reg.started) {
    ucsSchedule(reg);
    return;
  }
  reg.started = true;
  const firstBatch = Math.max(1, reg.batch || 1);
  if (!reg.rows.length) {
    ucsLoadBatch(reg, firstBatch).then(() => {
      if (reg.selected) ucsLoadDossier(reg, reg.selected);
    });
  } else if (reg.selected) {
    ucsLoadDossier(reg, reg.selected);
  }
  ucsSchedule(reg);
}

function ucsTogglePause(reg) {
  reg.paused = !reg.paused;
  const button = $("ucs-pause");
  if (button) {
    button.textContent = reg.paused ? "Resume stream" : "Pause stream";
    button.setAttribute("aria-pressed", String(reg.paused));
  }
  if (reg.paused) {
    clearTimeout(state.ucStates.timer);
    state.ucStates.timer = null;
    ucsStatus("Stream paused. The register and the open dossier stay put until you resume.");
  } else {
    ucsStatus("Stream resumed; the next batch appends without moving the page.");
    ucsSchedule(reg);
  }
  ucsRenderMetrics(reg);
}

function ucsRenderAll(reg) {
  ucsApplyState(reg);
  ucsRenderIndex(reg);
  ucsRenderUniverse(reg);
  ucsRenderSources(reg);
  const share = $("ucs-share");
  const input = $("ucs-permalink");
  if (reg.selected) {
    if (share) share.hidden = false;
    if (input) input.value = ucsPermalink(reg.code, reg.selected);
    ucsText("ucs-period", reg.selected);
  } else {
    if (share) share.hidden = true;
    ucsText("ucs-period", "NO RECORD SELECTED");
  }
  const pauseButton = $("ucs-pause");
  if (pauseButton) {
    pauseButton.textContent = reg.paused ? "Resume stream" : "Pause stream";
    pauseButton.setAttribute("aria-pressed", String(reg.paused));
  }
  ucsRenderDossier(reg);
}

function selectUcState(code, keepUrl = false) {
  const next = code === "GA" || !code ? "GA" : UCS_NAMES[code] ? code : "GA";
  clearTimeout(state.ucStates.timer);
  state.ucStates.timer = null;
  state.ucStates.active = next;
  const view = $("view-undercover");
  if (!view) return;
  view.classList.toggle("uc-state-mode", next !== "GA");
  for (const button of document.querySelectorAll("#uc-states [data-uc-state]")) {
    const on = button.dataset.ucState === next;
    button.classList.toggle("is-active", on);
    button.setAttribute("aria-pressed", String(on));
  }
  const panel = $("uc-state-view");
  if (panel) panel.hidden = next === "GA";
  if (!keepUrl) ucsSetUrl(next);
  if (next === "GA") {
    if (typeof startUc === "function") startUc();
    return;
  }
  const reg = ucsReg(next);
  ucsApplyState(reg);
  if (reg.started) {
    ucsRenderAll(reg);
    ucsSchedule(reg);
  } else {
    ucsRenderAll(reg);
    ucsStart(reg);
  }
  view.scrollIntoView({ behavior: "auto", block: "start" });
}

document.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-uc-state]");
  if (tab) {
    selectUcState(tab.dataset.ucState);
    return;
  }
  const active = ucsActiveReg();
  if (!active) {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) {
      clearTimeout(state.ucStates.timer);
      state.ucStates.timer = null;
    }
    return;
  }
  const row = event.target.closest("[data-ucs-row]");
  if (row) {
    ucsSelect(active, row.dataset.ucsRow);
    return;
  }
  const jump = event.target.closest("[data-ucs-jump]");
  if (jump) {
    const section = document.getElementById(jump.dataset.ucsJump);
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const toggle = event.target.closest("[data-ucs-toggle]");
  if (toggle) {
    const open = toggle.dataset.ucsToggle === "open";
    for (const details of document.querySelectorAll("#ucs-dossier .gf-practices details")) details.open = open;
    ucsStatus(open ? "All 175 controls are expanded." : "All control families are collapsed.");
    return;
  }
  if (event.target.closest("#ucs-top")) {
    $("view-undercover")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (event.target.closest("#ucs-copy")) {
    ucsCopyPermalink(active);
    return;
  }
  if (event.target.closest("#ucs-export")) {
    ucsExportDossier(active);
    return;
  }
  if (event.target.closest("#ucs-batch-export")) {
    ucsExportBatch(active);
    return;
  }
  if (event.target.closest("#ucs-pause")) {
    ucsTogglePause(active);
    return;
  }
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    if (viewButton.dataset.view === "undercover") ucsSchedule(active);
    else {
      clearTimeout(state.ucStates.timer);
      state.ucStates.timer = null;
    }
  }
});

$("ucs-search")?.addEventListener("input", (event) => {
  const reg = ucsActiveReg();
  if (!reg) return;
  reg.query = event.target.value;
  ucsRenderIndex(reg);
});

$("ucs-category")?.addEventListener("change", (event) => {
  const reg = ucsActiveReg();
  if (!reg) return;
  reg.category = event.target.value;
  ucsRenderIndex(reg);
});

$("ucs-permalink")?.addEventListener("focus", (event) => {
  event.target.select();
  event.target.scrollLeft = 0;
});

document.addEventListener("visibilitychange", () => {
  const reg = ucsActiveReg();
  if (!reg) return;
  if (ucsStateVisible(reg)) ucsSchedule(reg);
  else {
    clearTimeout(state.ucStates.timer);
    state.ucStates.timer = null;
  }
});

const initialUcState = ucsStateFromLocation();
if (initialUcState) {
  if (window.location.hash !== "#undercover") {
    if (typeof switchView === "function") switchView("undercover");
    else window.location.hash = "undercover";
  }
  const reg = ucsReg(initialUcState);
  const pendingId = new URLSearchParams(window.location.search).get("undercover");
  const pendingSerial = ucsSerial(pendingId, initialUcState);
  if (pendingSerial) {
    reg.selected = ucsMakeId(initialUcState, pendingSerial);
    reg.batch = Math.ceil(pendingSerial / UCS_BATCH) - 1;
  }
  selectUcState(initialUcState, true);
}
