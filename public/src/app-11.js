/* ---------------------------------------------------------------- */
/* Handler records: continuous addendum dossiers, batches of 25      */
/* ---------------------------------------------------------------- */

VIEW_LABEL.handlers = "HANDLER RECORDS";

state.handlers = state.handlers ?? {
  rows: [],
  batch: 0,
  seq: null,
  query: "",
  selected: null,
  cache: new Map(),
  dossierLoading: false,
  loading: false,
  started: false,
  timer: null,
};

const HANDLER_AUTOLOAD_MS = 4000;
const HANDLER_BATCH = 25;

const HANDLER_EMPTY =
  "Select any handler in the register to open its addendum dossier. The register fills itself from handler 0001 in batches of 25; each dossier carries the live gate measured on this tick, the declared handler narrative, operation specifics in decrypted plaintext (safe house, dead drops) and the industry-standard handler metrics for its theater. No electrical-engineering channel model is carried on this tab.";

function handlerText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function handlerPad(value, width) {
  return String(value).padStart(width, "0");
}

function handlerSerial(id) {
  const serial = Number(String(id ?? "").toUpperCase().replace(/^H-/, ""));
  return Number.isInteger(serial) && serial >= 1 ? serial : null;
}

function handlerFromLocation() {
  return handlerSerial(new URLSearchParams(window.location.search).get("handler"));
}

function handlerPermalink(id) {
  const url = new URL(window.location.href);
  url.hash = "handlers";
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set("handler", id);
  return url.toString();
}

function handlerStatus(message) {
  handlerText("handler-share-status", message);
}

/* ---------------------------------------------------------------- */
/* Register                                                          */
/* ---------------------------------------------------------------- */

function filteredHandlers() {
  const query = state.handlers.query.trim().toLowerCase();
  if (!query) return state.handlers.rows;
  return state.handlers.rows.filter((row) =>
    `${row.handler_id} ${row.codename} ${row.name} ${row.posting} ${row.theater ?? ""} ${row.base} ${row.cve ?? ""} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
}

function handlerRowHtml(row) {
  const selected = state.handlers.selected === row.handler_id;
  const quarantined = row.state === "QUARANTINED";
  const badge = quarantined
    ? `<span class="badge is-overdue">QUARANTINED</span>`
    : `<span class="badge is-clear">${esc(row.state ?? "AWAITING")}</span>`;
  return `<button class="handler-index-row${selected ? " is-selected" : ""}" type="button" data-handler="${esc(row.handler_id)}" aria-pressed="${selected}">
    <span class="hir-id">${esc(row.handler_id)}</span>
    <span class="hir-code">${esc(row.codename)}</span>
    <span class="hir-name">${esc(row.name)}</span>
    <span class="hir-post">${esc(row.posting)} &middot; ${esc(row.theater ?? "UNASSIGNED")} &middot; ${esc(row.base)}</span>
    <span class="hir-live">${badge}<code>${esc(quarantined ? "frame refused" : row.cve ?? "\u2014")}</code>${quarantined ? "" : ` <b>${esc(row.score ?? "\u2014")}</b>`}</span>
  </button>`;
}

function renderHandlerMetrics() {
  const rows = state.handlers.rows;
  handlerText("handler-count", rows.length);
  handlerText("handler-batches", state.handlers.batch);
  handlerText("handler-operating", rows.filter((row) => String(row.status ?? "").startsWith("OPERATING")).length);
  handlerText("handler-sealed", rows.filter((row) => row.state === "SEALED").length);
  handlerText("nav-handler-count", rows.length);
  handlerText("handler-filter-count", `${filteredHandlers().length} / ${rows.length}`);
  handlerText(
    "handler-register",
    state.handlers.batch
      ? `BATCH ${handlerPad(state.handlers.batch, 2)} \u00b7 ${rows.length} LOADED`
      : "AWAITING REGISTER",
  );
  handlerText(
    "handler-stream",
    state.handlers.batch
      ? `CONTINUOUS \u00b7 +${HANDLER_BATCH} / ${HANDLER_AUTOLOAD_MS / 1000}s \u00b7 SEQ ${state.handlers.seq ?? "\u2014"}`
      : "AWAITING REGISTER",
  );
}

function renderHandlerIndex() {
  const target = $("handler-index");
  if (!target) return;
  const rows = filteredHandlers();
  target.innerHTML = rows.length
    ? rows.map(handlerRowHtml).join("")
    : `<div class="chain-empty">No handler matches this filter.</div>`;
  renderHandlerMetrics();
}

/* A new batch is appended rather than re-rendering the whole register: the
 * list keeps growing while the tab is open, and a full rewrite every 4 s would
 * cost more on a phone than the 25 new rows are worth. */
function appendHandlerRows(rows) {
  const target = $("handler-index");
  if (!target) return;
  if (state.handlers.query.trim() || !rows.length) {
    renderHandlerIndex();
    return;
  }
  const fresh = rows.map(handlerRowHtml).join("");
  if (!state.handlers.rows.length || target.querySelector(".chain-empty")) target.innerHTML = fresh;
  else target.insertAdjacentHTML("beforeend", fresh);
  renderHandlerMetrics();
}

async function loadHandlerBatch(batch) {
  if (state.handlers.loading) return;
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  state.handlers.loading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let payload = null;
  try {
    const response = await fetch(`/api/handlers?batch=${index}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    handlerText("handler-stream", `SOURCE UNREACHABLE \u00b7 ${String(error.message).toUpperCase()}`);
  } finally {
    clearTimeout(timeout);
    state.handlers.loading = false;
  }
  if (!payload || !Array.isArray(payload.handlers)) return;
  const seen = new Set(state.handlers.rows.map((row) => row.handler_id));
  const added = payload.handlers.filter((row) => !seen.has(row.handler_id));
  state.handlers.rows = [...state.handlers.rows, ...added];
  state.handlers.batch = Math.max(state.handlers.batch, index);
  state.handlers.seq = payload.seq;
  appendHandlerRows(added);
  if (state.handlers.selected) loadHandlerDossier(state.handlers.selected);
}

/* ---------------------------------------------------------------- */
/* Dossier                                                           */
/* ---------------------------------------------------------------- */

async function loadHandlerDossier(id, force = false) {
  if (!id || state.handlers.dossierLoading) return;
  const cached = state.handlers.cache.get(id);
  if (!force && cached && cached.seq === state.handlers.seq) {
    renderHandlerDossier();
    return;
  }
  state.handlers.dossierLoading = true;
  const target = $("handler-dossier");
  if (!cached && target) target.innerHTML = `<div class="chain-empty">Sealing the dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/handlers?id=${encodeURIComponent(id)}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.handlers.cache.set(id, payload);
    if (state.handlers.selected === id) {
      state.handlers.seq = payload.seq;
      renderHandlerDossier();
    }
  } catch (error) {
    if (target && !cached) target.innerHTML = `<div class="chain-empty">Handler dossier unavailable: ${esc(error.message)}</div>`;
  } finally {
    state.handlers.dossierLoading = false;
  }
}

/* The handler addendum keeps the field mesh header and live gate verbatim, then
 * replaces its electrical-engineering deep dive and forensic suite with the
 * operation specifics and the standard handler metrics. The shared
 * `dossierHtml` stays untouched so the field mesh tab renders exactly as
 * before. */
function handlerDossierHtml(payload) {
  const header = payload.header;
  const live = payload.live;
  const declared = payload.declared;
  const operations = payload.operations ?? {};
  const metrics = payload.metrics ?? { rows: [], standard: "" };
  const safe = operations.safe_house ?? {};
  const quarantined = live.state === "QUARANTINED";

  const liveRows = [
    ["Node", `<span class="badge ${quarantined ? "is-overdue" : "is-clear"}">${esc(live.state)}</span>`],
    ["Advisory", `<code>${esc(live.cve)}</code>`, "is-good"],
    ["Vendor / product", esc(`${live.vendor} \u2014 ${live.product}`)],
    ["Added / due", esc(`${live.date_added} \u2192 ${live.due_date}`)],
    ["Derived status", quarantined ? "withheld" : esc(live.status)],
    ["EPSS", quarantined ? "\u2014" : esc(live.epss === null ? "unscored" : live.epss)],
    ["Days remaining", quarantined ? "\u2014" : esc(live.days_remaining)],
    ["Desk score / band", quarantined ? "withheld (no score)" : `${esc(live.score)} \u00b7 ${esc(live.band)}`],
    ["Packet digest", `<code>${esc(live.digest.slice(0, 32))}\u2026</code>`],
    ["FEC", `injected ${esc(live.fec.injected)} \u00b7 corrected ${esc(live.fec.corrected)} \u00b7 ${esc(live.fec.frame_bytes)} B`, live.fec.ok ? "is-good" : "is-bad"],
    ["ML-DSA-65", live.seal.alg, live.fec.ok ? "is-good" : "is-bad"],
    ["Seal", `<code>${esc(live.seal.signature_prefix)}\u2026</code>`],
  ];

  const quarantineBlock = quarantined && live.quarantine
    ? `<div class="dossier-quarantine"><strong>${esc(live.quarantine.code)} \u00b7 ${esc(live.quarantine.station)}</strong>
        <p>${esc(live.quarantine.detail)}</p>
        <div class="q-proof">${esc(live.quarantine.proof.check)}<br>injected <b>${esc(live.quarantine.proof.injected_bit_errors)}</b> \u00b7 residual <b>${esc(live.quarantine.proof.residual_errors)}</b> \u00b7 accepted <b>${esc(live.quarantine.proof.accepted)}</b></div>
      </div>`
    : "";

  const safeRows = [
    ["DESIGNATION", esc(safe.designation ?? "\u2014")],
    ["COVER", esc(safe.cover ?? "\u2014")],
    ["DISTRICT", esc(safe.district ?? "\u2014")],
    ["ENTRY", esc(safe.entry ?? "\u2014")],
    ["OCCUPANCY", esc(safe.occupancy ?? "\u2014")],
    ["KEEPER", esc(safe.keeper ?? "\u2014")],
    ["EGRESS", esc(safe.egress ?? "\u2014")],
    ["CAPACITY", esc(safe.capacity ?? "\u2014")],
    ["KEY CONTROL", esc(safe.key_control ?? "\u2014")],
    ["EMERGENCY", esc(safe.emergency ?? "\u2014")],
  ];

  const dropRows = (operations.dead_drops ?? []).map((drop) => [
    drop.designation,
    drop.site,
    drop.marker,
    drop.cycle,
    `${drop.capacity}. Recovery: ${drop.recovery}.`,
    `${drop.compromise}. Fallback: ${drop.fallback}.`,
  ]);

  return `
    <article class="dossier">
      <div class="dossier-head">
        <div class="dossier-mark"><span class="dossier-tag">DECLARED EXERCISE</span> ADDENDUM ${esc(header.addendum)} \u00b7 ${esc(payload.station.toUpperCase())}</div>
        <h3 class="dossier-subject">${esc(header.subject)}</h3>
        <div class="dossier-sub">REPORTING WINDOW ${esc(header.window)} \u00b7 MEASURED ${esc(live.measured_at)} \u00b7 TICK ${esc(live.tick_ms / 1000)}s</div>
      </div>

      <div class="dossier-kv">
        ${renderKv([
          ["CLASSIFICATION", "EXERCISE//DECLARED-NARRATIVE", "is-warn"],
          ["OPERATIONAL HEADER", "AFRICAN AMERICAN SPECIFIC", "is-warn"],
          ["DISTRIBUTION", esc(header.distribution)],
          ["PRIORITY", esc(header.priority), "is-warn"],
          ["REPORTING WINDOW", esc(header.window)],
        ])}
        <p class="dossier-mark-note">${esc(header.marking_note)} Declared label on file: <code>${esc(header.declared_marking)}</code>.</p>
      </div>

      <section class="dossier-live">
        <div class="dossier-live-head"><span>LIVE GATE \u00b7 MEASURED THIS TICK</span><span class="dossier-live-tag">${esc(payload.profile_basis)}</span></div>
        <div class="dossier-kv">${renderKv(liveRows)}</div>
        ${quarantineBlock}
        <p class="dossier-foot">One live CISA KEV advisory routed to this node, sealed through SHA-256 \u2192 LDPC(512,256) \u2192 ML-DSA-65. It is a statement about the advisory, not about any office's hardware.</p>
      </section>

      <section class="dossier-declared">
        <div class="dossier-banner">DECLARED \u2014 SUPPLIED NARRATIVE \u00b7 NOT VALIDATED \u00b7 NOT A BUREAU FINDING</div>

        <h4>1. Executive summary &amp; audit parameters</h4>
        <p class="dossier-p">Declared parameters for this record: <b>${esc(declared.audited_units)}</b> audited units against <b>${esc(declared.protocol)}</b>. Declared result: <b>${esc(declared.declared_passes)}</b> passed, <b>${esc(declared.declared_failures)}</b> failed \u2014 <b>${esc(declared.verdict)}</b>.</p>
        <p class="dossier-p">Live result on this tick, measured above: <b>${esc(live.state)}</b>${quarantined ? " with the frame refused and no score assigned" : ` \u00b7 ${esc(live.status)} \u00b7 ${esc(live.cve)} \u00b7 score ${esc(live.score)} (${esc(live.band)})`}. The two statements sit side by side and are never merged.</p>
        <p class="dossier-p">Declared theater: <b>${esc(payload.handler?.posting?.theater ?? "\u2014")}</b> \u00b7 ${esc(payload.station)} \u00b7 ${esc(payload.region)}. The handler, the safe house and every drop below belong to this declared theater only.</p>

        <h4>2. Operation specifics \u2014 safe house and dead drops</h4>
        <div class="dossier-banner is-forensic">${esc(operations.plaintext_banner ?? "DECLARED \u2014 DECRYPTED PLAINTEXT")}</div>
        ${(operations.plaintext ?? []).map((line) => `<p class="dossier-p handler-plaintext">${esc(line)}</p>`).join("")}
        <h5>Safe house ${esc(safe.designation ?? "")}</h5>
        <div class="dossier-sample">${renderKv(safeRows)}</div>
        <h5>Dead drops</h5>
        ${dossierTable(
          ["Drop", "Site", "Marker", "Cycle", "Capacity and recovery", "Compromise and fallback"],
          dropRows,
        )}

        <h4>3. Industry-standard handler metrics</h4>
        <p class="dossier-p">${esc(metrics.standard)}</p>
        <div class="handler-metrics">
          ${dossierTable(
            ["Metric", "Standard", "Declared value", "Basis"],
            (metrics.rows ?? []).map((row) => [row.metric, row.standard, row.value, row.basis]),
          )}
        </div>
        <p class="dossier-foot">The same metric set is carried for every theater on the register. Grading is a declared exercise value attached to a fictional persona; it is not a performance record for any officer, asset or post.</p>

        <h4>4. Declared narrative \u2014 identity, posting, assets and tradecraft</h4>
        ${declared.sections
          .map(
            (section) => `<div class="dossier-sub-block">
              <h5>${esc(section.key)}. ${esc(section.title)}</h5>
              <ul class="dossier-list">${section.points.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>
            </div>`,
          )
          .join("")}
      </section>

      <section class="dossier-declared">
        <h4>5. Counterintelligence &amp; operational impact</h4>
        <ul class="dossier-list">${declared.impact.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>

        <h4>6. Immediate remediation directives</h4>
        <ol class="dossier-list dossier-ordered">${declared.directives.map((point) => `<li>${esc(point)}</li>`).join("")}</ol>

        <p class="dossier-foot">${esc(payload.note)}</p>
      </section>
    </article>`;
}

function renderHandlerDossier() {
  const target = $("handler-dossier");
  if (!target) return;
  const id = state.handlers.selected;
  if (!id) {
    target.innerHTML = `<div class="chain-empty">${HANDLER_EMPTY}</div>`;
    return;
  }
  const payload = state.handlers.cache.get(id);
  if (!payload) return;
  handlerText("handler-period", `${payload.office_id} \u00b7 SEQ ${payload.seq}`);
  paint(target, handlerDossierHtml(payload));
}

function selectHandler(id) {
  const serial = handlerSerial(id);
  if (!serial) return;
  const normalized = `H-${handlerPad(serial, 4)}`;
  state.handlers.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set("handler", normalized);
  url.hash = "handlers";
  window.history.replaceState(null, "", url);
  const input = $("handler-permalink");
  const share = $("handler-share");
  if (share) share.hidden = false;
  if (input) input.value = handlerPermalink(normalized);
  handlerStatus("");
  renderHandlerIndex();
  loadHandlerDossier(normalized);
}

/* ---------------------------------------------------------------- */
/* Permalink and export                                              */
/* ---------------------------------------------------------------- */

function selectHandlerPermalink(event) {
  event.target.select();
  event.target.scrollLeft = 0;
}

$("handler-permalink")?.addEventListener("focus", selectHandlerPermalink);

async function copyHandlerPermalink() {
  const id = state.handlers.selected;
  const input = $("handler-permalink");
  if (!id || !input) return;
  const value = input.value || handlerPermalink(id);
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
  handlerStatus(
    copied
      ? "Permalink copied \u2014 opening it selects this handler on its next measured tick."
      : "The browser blocked the copy; the permalink above is selected, copy it from there.",
  );
}

/* The handler export builds its own file so the shared field-mesh `dossierFile`
 * stays exactly as it is: `live`, `declared`, `operations` and `metrics` stay
 * separate objects and the source points at the handler endpoint. */
function handlerExportFile(payload, id, permalink) {
  const file = JSON.parse(JSON.stringify(payload));
  file.export = {
    format: "omega.dossier.export/1",
    exported_at: new Date().toISOString(),
    permalink,
    source: new URL(`/api/handlers?id=${encodeURIComponent(id)}`, window.location.origin).toString(),
    tick_seq: payload.seq,
    separation: {
      live: "measured by this desk on this tick: CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65 seal",
      declared: "supplied exercise narrative; unvalidated; not a finding about any person or post",
      operations: "declared safe house, dead drops and decrypted plaintext; exercise narrative, not intercepted traffic",
      metrics: "declared industry-standard handler metrics for the record's theater; not a performance record",
      rule: "`live`, `declared`, `operations` and `metrics` are separate objects and are never merged; keep them apart when republishing.",
    },
  };
  const stamp = String(payload.header?.data_as_of ?? "undated")
    .toLowerCase()
    .replace(/\s+/g, "-");
  return {
    name: `integrity-desk-${id}-addendum-${payload.header?.addendum ?? "?"}-${stamp}.json`,
    text: `${JSON.stringify(file, null, 2)}\n`,
  };
}

function exportHandler() {
  const id = state.handlers.selected;
  const payload = id ? state.handlers.cache.get(id) : null;
  if (!payload) {
    handlerStatus("The dossier is still sealing; try again once it has rendered.");
    return;
  }
  try {
    const file = handlerExportFile(payload, id, handlerPermalink(id));
    const blob = new Blob([file.text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    handlerStatus(`Exported ${file.name} \u2014 live, declared, operations and metrics stay separate in the file.`);
  } catch (error) {
    handlerStatus(`Export failed: ${error.message}. The dossier is unchanged; reload and try again.`);
  }
}

/* ---------------------------------------------------------------- */
/* Stream plumbing                                                   */
/* ---------------------------------------------------------------- */

function handlerViewVisible() {
  const view = $("view-handlers");
  return Boolean(view) && !view.hidden && !document.hidden;
}

function scheduleHandlerBatch() {
  clearTimeout(state.handlers.timer);
  state.handlers.timer = null;
  if (!state.handlers.started || !handlerViewVisible()) return;
  state.handlers.timer = setTimeout(async () => {
    state.handlers.timer = null;
    await loadHandlerBatch(state.handlers.batch + 1);
    scheduleHandlerBatch();
  }, HANDLER_AUTOLOAD_MS);
}

function startHandlers() {
  if (state.handlers.started) {
    scheduleHandlerBatch();
    return;
  }
  state.handlers.started = true;
  const pending = handlerFromLocation();
  const batch = pending ? Math.ceil(pending / HANDLER_BATCH) : Math.max(1, state.handlers.batch);
  if (!state.handlers.rows.length) loadHandlerBatch(batch);
  scheduleHandlerBatch();
}

function stopHandlers() {
  clearTimeout(state.handlers.timer);
  state.handlers.timer = null;
}

document.addEventListener("click", (event) => {
  const row = event.target.closest("[data-handler]");
  if (row) {
    selectHandler(row.dataset.handler);
    return;
  }
  if (event.target.closest("#handler-copy")) {
    copyHandlerPermalink();
    return;
  }
  if (event.target.closest("#handler-export")) {
    exportHandler();
    return;
  }
  if (event.target.closest('[data-view="handlers"]')) {
    startHandlers();
    return;
  }
  if (event.target.closest("[data-view]")) stopHandlers();
});

$("handler-search")?.addEventListener("input", (event) => {
  state.handlers.query = event.target.value;
  renderHandlerIndex();
});

document.addEventListener("visibilitychange", () => {
  if (handlerViewVisible()) scheduleHandlerBatch();
  else stopHandlers();
});

/* A permalink opens "?handler=H-0051#handlers": the hash already routed the
 * view, so the register only has to load the batch that holds the record. */
const pendingHandler = handlerFromLocation();
if (pendingHandler) {
  if (window.location.hash !== "#handlers") {
    if (typeof switchView === "function") switchView("handlers");
    else window.location.hash = "handlers";
  }
  state.handlers.selected = `H-${handlerPad(pendingHandler, 4)}`;
  const share = $("handler-share");
  const input = $("handler-permalink");
  if (share) share.hidden = false;
  if (input) input.value = handlerPermalink(state.handlers.selected);
  startHandlers();
}

/* The shell routes the initial hash before this fragment runs, so a direct
 * #handlers link would keep the default crumb. Re-route now that the label
 * and the view exist. */
if (window.location.hash === "#handlers") {
  if (typeof switchView === "function") switchView("handlers");
  startHandlers();
}
