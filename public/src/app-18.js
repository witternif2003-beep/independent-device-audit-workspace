function renderUcDossier() {
  const target = $("uc-dossier");
  if (!target) return;
  const id = state.undercover.selected;
  if (!id) {
    target.innerHTML = `<div class="chain-empty">${UC_EMPTY}</div>`;
    return;
  }
  const payload = state.undercover.cache.get(id);
  if (!payload) return;
  ucText("uc-period", `${payload.anomaly_id} \u00b7 SEQ ${payload.seq}`);
  paint(target, ucDossierHtml(payload));
  if (window.matchMedia("(max-width: 900px)").matches) {
    $("uc-dossier-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function selectUc(id) {
  const serial = ucSerial(id);
  if (!serial) return;
  const normalized = `UC-${ucPad(serial, 4)}`;
  state.undercover.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.delete("anomaly");
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.delete("household");
  url.searchParams.set("undercover", normalized);
  url.hash = "undercover";
  window.history.replaceState(null, "", url);
  const input = $("uc-permalink");
  const share = $("uc-share");
  if (share) share.hidden = false;
  if (input) input.value = ucPermalink(normalized);
  ucStatus("");
  renderUcIndex();
  loadUcDossier(normalized);
}

/* ---------------------------------------------------------------- */
/* Permalink and export                                              */
/* ---------------------------------------------------------------- */

$("uc-permalink")?.addEventListener("focus", (event) => {
  event.target.select();
  event.target.scrollLeft = 0;
});

async function copyUcPermalink() {
  const id = state.undercover.selected;
  const input = $("uc-permalink");
  if (!id || !input) return;
  const value = input.value || ucPermalink(id);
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
  ucStatus(
    copied
      ? "Permalink copied \u2014 opening it selects this record on its next measured tick."
      : "The browser blocked the copy; the permalink above is selected, copy it from there.",
  );
  const button = $("uc-copy");
  if (copied && button) {
    const original = button.dataset.label ?? button.textContent;
    button.dataset.label = original;
    button.textContent = "Copied";
    setTimeout(() => {
      button.textContent = original;
    }, 1600);
  }
}

function exportUcBatch() {
  const rows = state.undercover.rows;
  if (!rows.length) {
    ucStatus("The register has not loaded yet; nothing to export.");
    return;
  }
  try {
    const batch = state.undercover.batch;
    const date = String(state.undercover.date ?? "today").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const payload = {
      format: "omega.georgia.undercover.batch/1",
      exported_at: new Date().toISOString(),
      report_date: state.undercover.date ?? null,
      batch,
      source_ceiling: null,
      no_ceiling: true,
      county_total: state.undercover.countyTotal,
      household_category: "AFRICAN AMERICAN HOUSEHOLD",
      metrics_per_dossier: 25,
      practices_per_dossier: 175,
      loaded: rows.length,
      source: new URL("/api/georgia-undercover?batch=1", window.location.origin).toString(),
      note: "Declared exercise register across all 159 Georgia counties. County names and seats are public data; the households, officer identifiers, locations, auxiliary support, missions, addresses, vehicles, transactions and observations are synthetic and dated to the report date.",
      anomalies: rows,
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-georgia-undercover-batch-${batch}-${date}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    ucStatus(`Exported batch ${batch} \u2014 ${rows.length} records, dated ${state.undercover.date ?? "today"}.`);
  } catch (error) {
    ucStatus(`Batch export failed: ${error.message}. The register is unchanged; try again.`);
  }
}

function exportUc() {
  const id = state.undercover.selected;
  const payload = id ? state.undercover.cache.get(id) : null;
  if (!payload) {
    ucStatus("The dossier is still assembling; try again once it has rendered.");
    return;
  }
  try {
    const file = JSON.parse(JSON.stringify(payload));
    file.export = {
      format: "omega.georgia.undercover.export/1",
      exported_at: new Date().toISOString(),
      permalink: ucPermalink(id),
      source: new URL(`/api/georgia-undercover?id=${encodeURIComponent(id)}`, window.location.origin).toString(),
      tick_seq: payload.seq,
      separation: {
        live: "measured by this desk on this tick: CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65 seal",
        declared: "declared exercise undercover narrative for an African American household, officer addendum, auxiliary support, locations, vehicles and transactions; unvalidated; not a record of any person, officer, agency or county",
        indicators: "25 published indicators with authority and threshold; the observed values are declared",
        practices: "175 controls in seven families; the control text is published practice, the application is declared",
      },
    };
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-${id}-georgia-undercover-${payload.header?.addendum ?? "?"}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    ucStatus(`Exported ${id} \u2014 live, declared, indicators and practices stay separate in the file.`);
  } catch (error) {
    ucStatus(`Export failed: ${error.message}. The dossier is unchanged; reload and try again.`);
  }
}

/* ---------------------------------------------------------------- */
/* Stream plumbing                                                   */
/* ---------------------------------------------------------------- */

function ucViewVisible() {
  const view = $("view-undercover");
  return Boolean(view) && !view.hidden && !view.classList.contains("uc-state-mode") && !document.hidden;
}

function scheduleUcBatch() {
  clearTimeout(state.undercover.timer);
  state.undercover.timer = null;
  if (!state.undercover.started || !ucViewVisible() || state.undercover.paused) return;
  state.undercover.timer = setTimeout(async () => {
    state.undercover.timer = null;
    await loadUcBatch(state.undercover.batch + 1);
    scheduleUcBatch();
  }, UC_AUTOLOAD_MS);
}

function startUc() {
  const stateParam = (new URLSearchParams(window.location.search).get("state") ?? "").toUpperCase();
  if (stateParam && stateParam !== "GA") return;
  if (state.undercover.started) {
    scheduleUcBatch();
    return;
  }
  state.undercover.started = true;
  const pending = ucFromLocation();
  const batch = pending ? Math.ceil(pending / UC_BATCH) : Math.max(1, state.undercover.batch);
  if (!state.undercover.rows.length) {
    loadUcBatch(batch).then(() => {
      if (state.undercover.selected) loadUcDossier(state.undercover.selected);
    });
  } else if (state.undercover.selected) {
    loadUcDossier(state.undercover.selected);
  }
  scheduleUcBatch();
}

function stopUc() {
  clearTimeout(state.undercover.timer);
  state.undercover.timer = null;
}

function toggleUcPause() {
  state.undercover.paused = !state.undercover.paused;
  const button = $("uc-pause");
  if (button) {
    button.textContent = state.undercover.paused ? "Resume stream" : "Pause stream";
    button.setAttribute("aria-pressed", String(state.undercover.paused));
  }
  if (state.undercover.paused) {
    stopUc();
    ucStatus("Stream paused. The register and the open dossier stay put until you resume.");
  } else {
    ucStatus("Stream resumed; the next batch appends without moving the page.");
    scheduleUcBatch();
  }
  renderUcMetrics();
}

document.addEventListener("click", (event) => {
  const row = event.target.closest("[data-undercover-row]");
  if (row) {
    selectUc(row.dataset.undercoverRow);
    return;
  }
  const jump = event.target.closest("[data-uc-jump]");
  if (jump) {
    const section = document.getElementById(jump.dataset.ucJump);
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const toggle = event.target.closest("[data-uc-toggle]");
  if (toggle) {
    const open = toggle.dataset.ucToggle === "open";
    for (const details of document.querySelectorAll("#uc-dossier .gf-practices details")) details.open = open;
    ucStatus(open ? "All 175 controls are expanded." : "All control families are collapsed.");
    return;
  }
  if (event.target.closest("#uc-top")) {
    $("view-undercover")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (event.target.closest("#uc-copy")) {
    copyUcPermalink();
    return;
  }
  if (event.target.closest("#uc-export")) {
    exportUc();
    return;
  }
  if (event.target.closest("#uc-batch-export")) {
    exportUcBatch();
    return;
  }
  if (event.target.closest("#uc-pause")) {
    toggleUcPause();
    return;
  }
  if (event.target.closest('[data-view="undercover"]')) {
    startUc();
    return;
  }
  if (event.target.closest("[data-view]")) stopUc();
});

$("uc-search")?.addEventListener("input", (event) => {
  state.undercover.query = event.target.value;
  renderUcIndex();
});

$("uc-category")?.addEventListener("change", (event) => {
  state.undercover.category = event.target.value;
  renderUcIndex();
});

document.addEventListener("visibilitychange", () => {
  if (ucViewVisible()) scheduleUcBatch();
  else stopUc();
});

const pendingUc = ucFromLocation();
if (pendingUc) {
  if (window.location.hash !== "#undercover") {
    if (typeof switchView === "function") switchView("undercover");
    else window.location.hash = "undercover";
  }
  state.undercover.selected = `UC-${ucPad(pendingUc, 4)}`;
  const share = $("uc-share");
  const input = $("uc-permalink");
  if (share) share.hidden = false;
  if (input) input.value = ucPermalink(state.undercover.selected);
}

if (window.location.hash === "#undercover") {
  if (typeof switchView === "function") switchView("undercover");
  startUc();
} else if (pendingUc) {
  startUc();
}
