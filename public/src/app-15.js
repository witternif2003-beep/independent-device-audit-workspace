
function renderGfDossier() {
  const target = $("gf-dossier");
  if (!target) return;
  const id = state.finance.selected;
  if (!id) {
    target.innerHTML = `<div class="chain-empty">${GF_EMPTY}</div>`;
    return;
  }
  const payload = state.finance.cache.get(id);
  if (!payload) return;
  gfText("gf-period", `${payload.anomaly_id} \u00b7 SEQ ${payload.seq}`);
  paint(target, gfDossierHtml(payload));
}

function selectGf(id) {
  const serial = gfSerial(id);
  if (!serial) return;
  const normalized = `GF-${gfPad(serial, 4)}`;
  state.finance.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set("household", normalized);
  url.hash = "treasury";
  window.history.replaceState(null, "", url);
  const input = $("gf-permalink");
  const share = $("gf-share");
  if (share) share.hidden = false;
  if (input) input.value = gfPermalink(normalized);
  gfStatus("");
  renderGfIndex();
  loadGfDossier(normalized);
}

/* ---------------------------------------------------------------- */
/* Permalink and export                                              */
/* ---------------------------------------------------------------- */

$("gf-permalink")?.addEventListener("focus", (event) => {
  event.target.select();
  event.target.scrollLeft = 0;
});

async function copyGfPermalink() {
  const id = state.finance.selected;
  const input = $("gf-permalink");
  if (!id || !input) return;
  const value = input.value || gfPermalink(id);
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
  gfStatus(
    copied
      ? "Permalink copied \u2014 opening it selects this household on its next measured tick."
      : "The browser blocked the copy; the permalink above is selected, copy it from there.",
  );
}

function exportGfBatch() {
  const rows = state.finance.rows;
  if (!rows.length) {
    gfStatus("The register has not loaded yet; nothing to export.");
    return;
  }
  try {
    const batch = state.finance.batch;
    const date = String(state.finance.date ?? "today").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const payload = {
      format: "omega.georgia.finance.batch/1",
      exported_at: new Date().toISOString(),
      report_date: state.finance.date ?? null,
      batch,
      source_ceiling: null,
      no_ceiling: true,
      county_total: state.finance.countyTotal,
      sector_total: state.finance.sectorTotal,
      sectors_loaded: [...new Set(rows.map((row) => row.sector))],
      sector_filter: state.finance.sector,
      household_category: "AFRICAN AMERICAN HOUSEHOLD",
      metrics_per_dossier: 25,
      practices_per_dossier: 175,
      loaded: rows.length,
      source: new URL("/api/georgia-finance?batch=1", window.location.origin).toString(),
      universe: state.finance.universe,
      note: "Declared exercise register across seven sectors. County names and seats, and the institution, airport, asset-entity and office names, are public data; the entities, accounts, balances, transactions and observations are synthetic and dated to the report date.",
      anomalies: rows,
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-georgia-household-finance-batch-${batch}-${date}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    gfStatus(`Exported batch ${batch} \u2014 ${rows.length} households, dated ${state.finance.date ?? "today"}.`);
  } catch (error) {
    gfStatus(`Batch export failed: ${error.message}. The register is unchanged; try again.`);
  }
}

function exportGf() {
  const id = state.finance.selected;
  const payload = id ? state.finance.cache.get(id) : null;
  if (!payload) {
    gfStatus("The dossier is still assembling; try again once it has rendered.");
    return;
  }
  try {
    const file = JSON.parse(JSON.stringify(payload));
    file.export = {
      format: "omega.georgia.finance.export/1",
      exported_at: new Date().toISOString(),
      permalink: gfPermalink(id),
      source: new URL(`/api/georgia-finance?id=${encodeURIComponent(id)}`, window.location.origin).toString(),
      tick_seq: payload.seq,
      separation: {
        live: "measured by this desk on this tick: CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65 seal",
        declared: "declared exercise finance narrative for a household, county office, law-enforcement unit, institution, state asset entity, airport or contractor; unvalidated; not a record of any person, agency, campus, airport, contractor or county",
        indicators: "25 published indicators with authority and threshold; the observed values are declared",
        practices: "175 controls in seven families; the control text is real published practice, the application is declared",
      },
    };
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-${id}-georgia-household-finance-${payload.header?.addendum ?? "?"}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    gfStatus(`Exported ${id} \u2014 live, declared, indicators and practices stay separate in the file.`);
  } catch (error) {
    gfStatus(`Export failed: ${error.message}. The dossier is unchanged; reload and try again.`);
  }
}

/* ---------------------------------------------------------------- */
/* Stream plumbing                                                   */
/* ---------------------------------------------------------------- */

function gfViewVisible() {
  const view = $("view-treasury");
  return Boolean(view) && !view.hidden && !document.hidden;
}

function scheduleGfBatch() {
  clearTimeout(state.finance.timer);
  state.finance.timer = null;
  if (!state.finance.started || !gfViewVisible() || state.finance.paused) return;
  state.finance.timer = setTimeout(async () => {
    state.finance.timer = null;
    await loadGfBatch(state.finance.batch + 1);
    scheduleGfBatch();
  }, GF_AUTOLOAD_MS);
}

function startGf() {
  if (state.finance.started) {
    scheduleGfBatch();
    return;
  }
  state.finance.started = true;
  const pending = gfFromLocation();
  const batch = pending ? Math.ceil(pending / GF_BATCH) : Math.max(1, state.finance.batch);
  if (!state.finance.rows.length) loadGfBatch(batch);
  scheduleGfBatch();
}

function stopGf() {
  clearTimeout(state.finance.timer);
  state.finance.timer = null;
}

function toggleGfPause() {
  state.finance.paused = !state.finance.paused;
  const button = $("gf-pause");
  if (button) {
    button.textContent = state.finance.paused ? "Resume stream" : "Pause stream";
    button.setAttribute("aria-pressed", String(state.finance.paused));
  }
  if (state.finance.paused) {
    stopGf();
    gfStatus("Stream paused. The register and the open dossier stay put until you resume.");
  } else {
    gfStatus("Stream resumed; the next batch appends without moving the page.");
    scheduleGfBatch();
  }
  renderGfMetrics();
}

document.addEventListener("click", (event) => {
  const row = event.target.closest("[data-household-row]");
  if (row) {
    selectGf(row.dataset.householdRow);
    return;
  }
  if (event.target.closest("#gf-copy")) {
    copyGfPermalink();
    return;
  }
  if (event.target.closest("#gf-export")) {
    exportGf();
    return;
  }
  if (event.target.closest("#gf-batch-export")) {
    exportGfBatch();
    return;
  }
  if (event.target.closest("#gf-pause")) {
    toggleGfPause();
    return;
  }
  if (event.target.closest('[data-view="treasury"]')) {
    startGf();
    return;
  }
  if (event.target.closest("[data-view]")) stopGf();
});

$("gf-search")?.addEventListener("input", (event) => {
  state.finance.query = event.target.value;
  renderGfIndex();
});

$("gf-category")?.addEventListener("change", (event) => {
  state.finance.category = event.target.value;
  renderGfIndex();
});

$("gf-sector")?.addEventListener("change", (event) => {
  state.finance.sector = event.target.value;
  renderGfIndex();
});

document.addEventListener("visibilitychange", () => {
  if (gfViewVisible()) scheduleGfBatch();
  else stopGf();
});

const pendingGf = gfFromLocation();
if (pendingGf) {
  if (window.location.hash !== "#treasury") {
    if (typeof switchView === "function") switchView("treasury");
    else window.location.hash = "treasury";
  }
  state.finance.selected = `GF-${gfPad(pendingGf, 4)}`;
  const share = $("gf-share");
  const input = $("gf-permalink");
  if (share) share.hidden = false;
  if (input) input.value = gfPermalink(state.finance.selected);
}

if (window.location.hash === "#treasury") {
  if (typeof switchView === "function") switchView("treasury");
  startGf();
} else if (pendingGf) {
  startGf();
}
