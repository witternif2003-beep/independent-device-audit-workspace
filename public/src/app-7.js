/* ---------------------------------------------------------------- */
/* Live anomalies: fetch, stream and shell wiring                    */
/* ---------------------------------------------------------------- */

VIEW_LABEL.field = "LIVE ANOMALIES";

/* The head document ships the Live anomalies and Field offices tabs. If a
 * cached head omits the anomaly tab, insert it ahead of Field offices so the
 * tab order and numbering stay 04 / 05 / 06. */
function ensureAnomalyTab() {
  const nav = document.querySelector(".primary-nav");
  if (!nav || nav.querySelector('[data-view="field"]')) return;
  const offices = nav.querySelector('[data-view="offices"]');
  const method = nav.querySelector('[data-view="method"]');
  const button = document.createElement("button");
  button.className = "nav-item";
  button.type = "button";
  button.dataset.view = "field";
  button.innerHTML =
    '<span class="nav-index">04</span><span>Live anomalies</span><span class="nav-count" id="nav-anomaly-count">0</span>';
  if (offices) {
    const index = offices.querySelector(".nav-index");
    if (index) index.textContent = "05";
    nav.insertBefore(button, offices);
  } else if (method) {
    nav.insertBefore(button, method);
  } else {
    nav.append(button);
  }
  if (method) {
    const index = method.querySelector(".nav-index");
    if (index) index.textContent = "06";
  }
}

ensureAnomalyTab();

/* The shell routes the initial hash before this fragment runs, so a direct
 * #field link would keep the default crumb. Re-route now that the label and
 * tab exist. */
if (window.location.hash === "#field") switchView("field");

function applyAnomalySnapshot(payload) {
  if (!payload || !Array.isArray(payload.anomalies)) throw new Error("Malformed anomaly snapshot");
  state.anomaly.snapshot = payload;
  state.anomaly.rows = payload.anomalies;
  state.anomaly.checkedAt = Date.now();
  state.anomaly.failures = 0;
  renderAnomalyAll();
  syncAnomalyDownload();
}

/* The batch is exactly the live rows on screen: the source fields CISA and
 * FIRST published in this catalog window, plus the snapshot metadata that says
 * where they came from. No office profile and no simulated row is added. */
function anomalyBatch() {
  const snapshot = state.anomaly.snapshot;
  if (!snapshot) return null;
  return {
    version: "omega.anomaly.batch/1",
    exported_at: new Date().toISOString(),
    mode: snapshot.mode,
    fingerprint: snapshot.fingerprint,
    seq: snapshot.seq,
    source: snapshot.source,
    coverage: {
      domestic: snapshot.coverage.domestic,
      international: snapshot.coverage.international,
      total: snapshot.coverage.total,
      basis: snapshot.coverage.basis,
      note: snapshot.coverage.note,
    },
    summary: snapshot.summary,
    anomalies: state.anomaly.rows,
  };
}

function syncAnomalyDownload() {
  const button = $("anomaly-download");
  if (!button) return;
  const rows = state.anomaly.snapshot ? state.anomaly.rows.length : 0;
  button.disabled = rows === 0;
  setAnomalyText("anomaly-download-count", rows);
}

function downloadAnomalyBatch() {
  const batch = anomalyBatch();
  if (!batch) {
    toast("The live batch has not loaded yet", "warn");
    return;
  }
  const catalog = String(batch.source.catalog_version ?? "catalog").replace(/[^0-9A-Za-z._-]/g, "_");
  const name = `integrity-desk-live-batch-${catalog}-${batch.seq}.json`;
  const blob = new Blob([JSON.stringify(batch, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Downloaded ${batch.anomalies.length} live rows · KEV ${batch.source.catalog_version}`, "ok");
}

function applyAnomalyCheck(payload) {
  if (!payload) return;
  state.anomaly.checkedAt = Date.now();
  if (!state.anomaly.snapshot) {
    loadAnomalies();
    return;
  }
  if (payload.fingerprint && payload.fingerprint !== state.anomaly.snapshot.fingerprint) {
    loadAnomalies();
    return;
  }
  /* The check frame carries this tick's own sequence and summary. Adopting
   * them keeps the label and the counters advancing every 3 s instead of
   * freezing on the sequence of the snapshot loaded once at connect. */
  if (payload.seq) state.anomaly.snapshot.seq = payload.seq;
  if (payload.summary) state.anomaly.snapshot.summary = payload.summary;
  if (payload.source) {
    state.anomaly.snapshot.source.catalog_version = payload.source.catalog_version;
    state.anomaly.snapshot.source.catalog_released = payload.source.catalog_released;
    state.anomaly.snapshot.source.epss.ok = payload.source.epss_ok;
    state.anomaly.snapshot.source.epss.scored = payload.source.epss_scored;
  }
  renderAnomalyMetrics();
  renderAnomalyTick();
}

let anomalyInFlight = false;
let anomalyFailures = 0;

async function loadAnomalies(attempt = 0) {
  if (anomalyInFlight) return;
  anomalyInFlight = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let payload = null;
  try {
    const response = await fetch("/api/anomalies", {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    anomalyFailures += 1;
    if (attempt < 2) {
      setTimeout(() => loadAnomalies(attempt + 1), 1000 * (attempt + 1));
      return;
    }
    setAnomalyText("anomaly-tick", "SOURCE UNREACHABLE · RETRYING");
    if (anomalyFailures === 3) {
      toast("Live anomaly source interrupted. Retrying quietly; the last measured snapshot stays on screen.", "warn");
    }
  } finally {
    clearTimeout(timeout);
    anomalyInFlight = false;
  }
  if (!payload) return;
  try {
    applyAnomalySnapshot(payload);
    if (anomalyFailures) {
      anomalyFailures = 0;
      toast("Live anomaly source restored", "ok");
    }
  } catch (error) {
    setAnomalyText("anomaly-tick", "RENDER FAILED · SEE CONSOLE");
    console.error("[anomalies] render failed", error);
  }
}

function startAnomalies() {
  if (state.anomaly.started) return;
  state.anomaly.started = true;
  loadAnomalies();

  const poll = (every = 15000) => {
    clearInterval(state.anomaly.poll);
    state.anomaly.poll = setInterval(loadAnomalies, every);
  };

  const resumeStream = () => {
    if (!state.anomaly.poll) return;
    clearInterval(state.anomaly.poll);
    state.anomaly.poll = null;
  };

  /* A mobile proxy or a buffered serverless response can hold the stream
   * socket open with no frames and no `error` event, which would leave the
   * tick stale and the rows frozen. When no frame has arrived for 8 s the
   * source is polled directly; the next stream frame clears the poll again. */
  const watchdog = () => {
    if (state.anomaly.poll) return;
    const lastFrame = state.anomaly.checkedAt || 0;
    if (Date.now() - lastFrame > 8000) poll(5000);
  };
  state.anomaly.watch = setInterval(watchdog, 2500);

  if (!("EventSource" in window)) return poll();
  try {
    const source = new EventSource("/api/anomaly-feed");
    state.anomaly.sourceHandle = source;
    source.addEventListener("snapshot", (event) => {
      try {
        resumeStream();
        applyAnomalySnapshot(JSON.parse(event.data));
      } catch (error) {
        console.error("[anomalies] snapshot parse failed", error);
      }
    });
    source.addEventListener("check", (event) => {
      try {
        resumeStream();
        applyAnomalyCheck(JSON.parse(event.data));
      } catch (error) {
        console.error("[anomalies] check parse failed", error);
      }
    });
    source.addEventListener("error", () => {
      if (state.anomaly.poll) return;
      source.close();
      toast("Live stream interrupted — polling the source instead", "warn");
      poll();
    });
  } catch {
    poll();
  }

  /* The source is checked every tick even when its content is unchanged, so
   * the labels age out honestly instead of pretending to update. */
  setInterval(() => {
    renderAnomalyMetrics();
    renderAnomalyTick();
  }, 10000);
}

window.addEventListener("online", () => {
  if (state.anomaly.started) loadAnomalies();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.anomaly.started) loadAnomalies();
});

document.addEventListener("click", (event) => {
  if (!event.target.closest('[data-view="field"]')) return;
  startAnomalies();
  /* A tab opened before the first snapshot landed waits for the retry timer on
   * a slow phone; fetching here fills it as soon as the tab is asked for. */
  if (!state.anomaly.snapshot) loadAnomalies();
});

$("anomaly-search")?.addEventListener("input", (event) => {
  state.anomaly.filters.query = event.target.value;
  renderAnomalyList();
});

$("anomaly-severity")?.addEventListener("change", (event) => {
  state.anomaly.filters.severity = event.target.value;
  renderAnomalyList();
});

$("anomaly-signal")?.addEventListener("change", (event) => {
  state.anomaly.filters.signal = event.target.value;
  renderAnomalyList();
});

$("anomaly-download")?.addEventListener("click", downloadAnomalyBatch);

syncAnomalyDownload();

/* The live tab is populated from the authority source as soon as the desk
 * loads: the snapshot and the 3 s check stream run whether or not the view is
 * on screen, so opening it never shows an empty panel. */
startAnomalies();
