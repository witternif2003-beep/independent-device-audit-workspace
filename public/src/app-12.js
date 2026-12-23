/* ---------------------------------------------------------------- */
/* Operation specifics: Georgia statewide anomaly register           */
/* One record per county, 25 indicators per dossier, dated today.    */
/* ---------------------------------------------------------------- */

VIEW_LABEL.method = "ESPIONAGE IN GEORGIA";

state.georgia = state.georgia ?? {
  rows: [],
  batch: 0,
  total: null,
  countyTotal: 159,
  entityTotal: 795,
  ceiling: null,
  type: "ALL",
  paused: false,
  seq: null,
  query: "",
  selected: null,
  cache: new Map(),
  loading: false,
  dossierLoading: false,
  started: false,
  timer: null,
  evicted: false,
};

const GA_AUTOLOAD_MS = 3000;
const GA_BATCH = 25;
const GA_EMPTY =
  "Select any record in the register to open its addendum dossier. Every dossier belongs to one Georgia law enforcement jurisdiction — a county sheriff's office, a police department, a state office or a military police element — is dated on the present day, and carries the reverse engineering, decrypted plaintext, intercept transcript, all 25 indicators with authoritative sources, and the live detection gate measured on this tick.";

function gaText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function gaPad(value, width) {
  return String(value).padStart(width, "0");
}

function gaSerial(id) {
  const serial = Number(String(id ?? "").toUpperCase().replace(/^GA-/, ""));
  return Number.isInteger(serial) && serial >= 1 ? serial : null;
}

function gaFromLocation() {
  return gaSerial(new URLSearchParams(window.location.search).get("anomaly"));
}

function gaPermalink(id) {
  const url = new URL(window.location.href);
  url.hash = "method";
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set("anomaly", id);
  return url.toString();
}

function gaStatus(message) {
  gaText("ga-share-status", message);
}

/* ---------------------------------------------------------------- */
/* Register                                                          */
/* ---------------------------------------------------------------- */

function filteredAnomalies() {
  const query = state.georgia.query.trim().toLowerCase();
  const typed = state.georgia.type === "ALL"
    ? state.georgia.rows
    : state.georgia.rows.filter((row) => row.entity_type === state.georgia.type);
  if (!query) return typed;
  return typed.filter((row) =>
    `${row.anomaly_id} ${row.county} ${row.seat} ${row.entity ?? ""} ${row.entity_type ?? ""} ${row.jurisdiction ?? ""} ${row.term} ${row.category} ${row.cve ?? ""} ${row.status}`
      .toLowerCase()
      .includes(query),
  );
}

function gaRowHtml(row) {
  const selected = state.georgia.selected === row.anomaly_id;
  const quarantined = row.state === "QUARANTINED";
  const badge = quarantined
    ? `<span class="badge is-overdue">QUARANTINED</span>`
    : `<span class="badge is-clear">${esc(row.state ?? "AWAITING")}</span>`;
  return `<button class="ga-index-row${selected ? " is-selected" : ""}" type="button" data-anomaly="${esc(row.anomaly_id)}" aria-pressed="${selected}">
    <span class="gir-id">${esc(row.anomaly_id)}</span>
    <span class="gir-county">${esc(row.county)} Co. &middot; ${esc(row.entity_type ?? "DEPT")}</span>
    <span class="gir-term">${esc(row.term)}</span>
    <span class="gir-meta">${esc(row.entity ?? row.seat)} &middot; ${esc(row.category)} &middot; ${esc(row.observed)}/25 observed &middot; ${esc(row.status)}</span>
    <span class="gir-live">${badge}<code>${esc(quarantined ? "frame refused" : row.cve ?? "\u2014")}</code>${quarantined ? "" : ` <b>${esc(row.score ?? "\u2014")}</b>`}</span>
  </button>`;
}

function renderGaMetrics() {
  const rows = state.georgia.rows;
  gaText("ga-count", rows.length);
  gaText("ga-batches", state.georgia.batch);
  gaText("ga-counties", new Set(rows.map((row) => row.county)).size);
  gaText("ga-observed", rows.reduce((sum, row) => sum + Number(row.observed ?? 0), 0));
  const exportButton = $("ga-batch-export");
  if (exportButton) exportButton.disabled = rows.length === 0;
  gaText("ga-filter-count", `${filteredAnomalies().length} / ${rows.length}`);
  const ceiling = "NO CEILING";
  gaText(
    "ga-stream",
    state.georgia.batch
      ? `${state.georgia.paused ? "PAUSED" : "CONTINUOUS"} \u00b7 ${rows.length} LOADED \u00b7 ${ceiling} \u00b7 SEQ ${state.georgia.seq ?? "\u2014"}`
      : "AWAITING REGISTER",
  );
  if (state.georgia.batch) {
    gaText("ga-report-date", state.georgia.date ?? "TODAY");
    gaText(
      "ga-report-batch",
      `CONTINUOUS \u00b7 NO CEILING \u00b7 BATCH ${gaPad(state.georgia.batch, 2)}`,
    );
  }
  const countOf = (type) => new Set(rows.filter((row) => row.entity_type === type).map((row) => row.entity)).size;
  gaText(
    "ga-coverage",
    `${countOf("SHERIFF")} sheriff's offices \u00b7 ${countOf("POLICE")} police departments \u00b7 ${countOf("STATE")} state offices \u00b7 ${countOf("MILITARY")} military police elements \u00b7 ${new Set(rows.map((row) => row.county)).size} of ${state.georgia.countyTotal} counties loaded`,
  );
}

function renderGaIndex() {
  const target = $("ga-index");
  if (!target) return;
  const rows = filteredAnomalies();
  target.innerHTML = rows.length
    ? rows.map(gaRowHtml).join("")
    : `<div class="chain-empty">No county matches this filter.</div>`;
  renderGaMetrics();
}

function appendGaRows(rows) {
  const target = $("ga-index");
  if (!target) return;
  if (state.georgia.query.trim() || !rows.length) {
    renderGaIndex();
    return;
  }
  const fresh = rows.map(gaRowHtml).join("");
  if (!state.georgia.rows.length || target.querySelector(".chain-empty")) target.innerHTML = fresh;
  else target.insertAdjacentHTML("beforeend", fresh);
  renderGaMetrics();
}

async function loadGaBatch(batch) {
  if (state.georgia.loading) return;
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  state.georgia.loading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let payload = null;
  try {
    const response = await fetch(`/api/georgia?batch=${index}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    gaText("ga-stream", `SOURCE UNREACHABLE \u00b7 ${String(error.message).toUpperCase()}`);
  } finally {
    clearTimeout(timeout);
    state.georgia.loading = false;
  }
  if (!payload || !Array.isArray(payload.anomalies)) return;
  const seen = new Set(state.georgia.rows.map((row) => row.anomaly_id));
  const added = payload.anomalies.filter((row) => !seen.has(row.anomaly_id));
  state.georgia.rows = [...state.georgia.rows, ...added];
  state.georgia.batch = Math.max(state.georgia.batch, index);
  state.georgia.total = payload.batch_total ?? null;
  state.georgia.countyTotal = payload.county_total ?? state.georgia.countyTotal;
  state.georgia.entityTotal = payload.entity_total ?? state.georgia.entityTotal;
  state.georgia.seq = payload.seq;
  state.georgia.date = payload.report_date;
  /* Appending must not move the reader. The window offset and the register's
   * own scroll position are captured and restored after the new rows land, so
   * a batch that arrives mid-sentence never skips the page. */
  const pageY = window.scrollY;
  const indexNode = $("ga-index");
  const listTop = indexNode ? indexNode.scrollTop : 0;
  appendGaRows(added);
  if (indexNode && indexNode.scrollTop !== listTop) indexNode.scrollTop = listTop;
  if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo(0, pageY);
  /* The open dossier is deliberately left alone: it is a reading surface, and
   * re-fetching it on every 3 s batch was what moved the page under the reader. */
}

/* ---------------------------------------------------------------- */
/* Dossier                                                           */
/* ---------------------------------------------------------------- */

async function loadGaDossier(id, force = false) {
  if (!id || state.georgia.dossierLoading) return;
  const cached = state.georgia.cache.get(id);
  if (!force && cached && cached.seq === state.georgia.seq) {
    renderGaDossier();
    return;
  }
  state.georgia.dossierLoading = true;
  const target = $("ga-dossier");
  if (!cached && target) target.innerHTML = `<div class="chain-empty">Assembling the dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/georgia?id=${encodeURIComponent(id)}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.georgia.cache.set(id, payload);
    if (state.georgia.selected === id) {
      state.georgia.seq = payload.seq;
      renderGaDossier();
    }
  } catch (error) {
    if (target && !cached) target.innerHTML = `<div class="chain-empty">Anomaly dossier unavailable: ${esc(error.message)}</div>`;
  } finally {
    state.georgia.dossierLoading = false;
  }
}

function gaDossierHtml(payload) {
  const header = payload.header;
  const live = payload.live;
  const record = payload.record;
  const reverse = record.reverse_engineering;
  const engineering = record.financial ?? {};
  const quarantined = live.state === "QUARANTINED";

  const liveRows = [
    ["Node", `<span class="badge ${quarantined ? "is-overdue" : "is-clear"}">${esc(live.state)}</span>`],
    ["Advisory", `<code>${esc(live.cve)}</code>`, "is-good"],
    ["Vendor / product", esc(`${live.vendor} \u2014 ${live.product}`)],
    ["Added / due", esc(`${live.date_added} \u2192 ${live.due_date}`)],
    ["Derived status", quarantined ? "withheld" : esc(live.status)],
    ["EPSS", quarantined ? "\u2014" : esc(live.epss === null ? "unscored" : live.epss)],
    ["Desk score / band", quarantined ? "withheld (no score)" : `${esc(live.score)} \u00b7 ${esc(live.band)}`],
    ["Packet digest", `<code>${esc(live.digest.slice(0, 32))}\u2026</code>`],
    ["FEC", `injected ${esc(live.fec.injected)} \u00b7 corrected ${esc(live.fec.corrected)} \u00b7 ${esc(live.fec.frame_bytes)} B`, live.fec.ok ? "is-good" : "is-bad"],
    ["ML-DSA-65 seal", `<code>${esc(live.seal.signature_prefix)}\u2026</code>`],
  ];

  const contextRows = [
    ["County", `${record.county} County — ${record.seat}`],
    ["County centroid (Census)", `${record.espionage_context.county_coordinates[0]}, ${record.espionage_context.county_coordinates[1]}`],
    ["Facility", `${record.espionage_context.facility} — ${record.espionage_context.facility_coordinates[0]}, ${record.espionage_context.facility_coordinates[1]}`],
    ["Declared markers", record.espionage_context.actors.map((actor) => `${actor.label}${actor.role ? ` (${actor.role})` : ""} ${actor.coordinates[0]}, ${actor.coordinates[1]}`).join(" · ")],
    ["Declared clearance", record.espionage_context.clearance],
    ["Occurred", `${record.occurred_at} — ${record.date}`],
  ];

  const reverseRows = [
    ["Artifact", reverse.artifact],
    ["SHA-256", `<code>${esc(reverse.sha256)}</code>`],
    ["Build / serial", esc(reverse.signature)],
    ["Confidence", esc(reverse.confidence)],
    ["ATT&CK mapping", esc(reverse.attack_mapping.join(" · "))],
    ["Indicators", reverse.iocs.map((ioc) => `<code>${esc(ioc)}</code>`).join("<br>")],
  ];

  const interceptRows = (record.intercepts ?? []).map((line) => [
    line.time.slice(11, 19) + "Z",
    line.channel,
    line.from,
    `${line.text}${line.translation ? ` [translation: ${line.translation}]` : ""}`,
    `${line.bytes} B`,
  ]);

  const timelineRows = (record.timeline ?? []).map((step) => [
    new Date(step.time).toISOString().slice(11, 19) + "Z",
    step.event,
  ]);

  const metricRows = (record.metrics?.rows ?? []).map((row) => [
    String(row.n),
    row.category === "TECHNICAL" ? `TECH · ${row.metric}` : `BEHAV · ${row.metric}`,
    row.technique && row.technique !== "—" ? row.technique : "—",
    row.status,
    row.evidence,
    `${row.standard}${row.sources?.length ? ` — ${row.sources.join("; ")}` : ""}`,
  ]);

  const money = engineering;
  const financeRows = [
    ["Transfers", money.transfers ?? "—"],
    ["Wire", money.wire ?? "—"],
    ["Bank / SWIFT", `${money.bank ?? "—"} — ${money.swift ?? "—"}`],
    ["Memo", money.memo ?? "—"],
    ["Instruments", (money.instruments ?? []).join(" · ")],
  ];

  return `
    <article class="dossier ga-dossier-body">
      <div class="ga-dossier-head">
        <div class="dossier-mark"><span class="dossier-tag">DECLARED EXERCISE</span> ANOMALY ${esc(header.addendum)} · ${esc(record.county.toUpperCase())} COUNTY</div>
        <h3 class="dossier-subject">${esc(header.subject)}</h3>
        <div class="dossier-sub">REPORT ${esc(header.report)} · WINDOW ${esc(header.window)} · MEASURED ${esc(live.measured_at)} · TICK ${esc(live.tick_ms / 1000)}s</div>
      </div>

      <div class="dossier-kv">
        ${renderKv([
          ["CLASSIFICATION", "EXERCISE//DECLARED-NARRATIVE", "is-warn"],
          ["REGISTER", esc(header.batch_line)],
          ["DISTRIBUTION", esc(header.distribution)],
          ["PRIORITY", esc(header.priority), "is-warn"],
          ["DATA AS OF", esc(header.data_as_of)],
        ])}
        <p class="dossier-mark-note">${esc(header.marking_note)}</p>
      </div>

      <section class="dossier-jurisdiction">
        <div class="dossier-live-head"><span>JURISDICTION \u00b7 ${esc(record.entity?.type ?? "OFFICE")}</span><span class="dossier-live-tag">${esc(record.entity?.licence ?? "\u2014")}</span></div>
        <div class="dossier-kv">${renderKv([
          ["Office", record.entity?.name ?? record.seat],
          ["Jurisdiction", record.entity?.jurisdiction ?? record.county],
          ["Authority", record.entity?.authority ?? "\u2014"],
          ["Coordinates", record.entity ? `${record.entity.coordinates[0]}, ${record.entity.coordinates[1]}` : "\u2014"],
          ["Cycle", `${record.cycle ?? 1} \u2014 every jurisdiction is revisited with a new case`],
        ])}</div>
      </section>

      <section class="dossier-live">
        <div class="dossier-live-head"><span>LIVE GATE · MEASURED THIS TICK</span><span class="dossier-live-tag">${esc(payload.profile_basis)}</span></div>
        <div class="dossier-kv">${renderKv(liveRows)}</div>
        <p class="dossier-foot">One live CISA KEV advisory routed to this node: it is a statement about the advisory, not about any county office or its hardware.</p>
      </section>

      <section class="dossier-live">
        <div class="dossier-live-head"><span>DETECTION SOURCE · LIVE CATALOG</span><span class="dossier-live-tag">MEASURED</span></div>
        <div class="dossier-kv">${renderKv([
          ["Source", payload.detection?.source ?? "—"],
          ["Advisory", `<code>${esc(payload.detection?.advisory ?? "—")}</code>`],
          ["Vendor / product", esc(payload.detection ? `${payload.detection.vendor} — ${payload.detection.product}` : "—")],
          ["Detected", esc(payload.detection?.detected_at ?? "—")],
        ])}</div>
        <p class="dossier-foot">${esc(payload.detection?.basis ?? "")}</p>
      </section>

      <section class="dossier-declared">
        <div class="dossier-banner">DECLARED — EXERCISE NARRATIVE · NOT VALIDATED · NOT A BUREAU FINDING</div>

        <h4>1. Term, definition and espionage context</h4>
        <p class="dossier-p"><b>${esc(record.term)}</b> — ANOMALY ${esc(header.addendum)} [${esc(record.status)}] · ${esc(record.category)} · ${esc(record.date)}.</p>
        <p class="dossier-p">${esc(record.definition)}</p>
        <h5>Declared geometry</h5>
        <div class="dossier-sample">${renderKv(contextRows)}</div>

        <h4>2. Reverse engineering of the anomaly</h4>
        <p class="dossier-p">Static and dynamic analysis of the recovered artefact, run to a repeatable method. Digests are exercise values; the steps are the published laboratory order.</p>
        <div class="dossier-sample">${renderKv(reverseRows)}</div>
        <h5>Recovered configuration</h5>
        <ul class="dossier-list">${reverse.recovered_config.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
        <h5>Unpack and reconstruction steps</h5>
        <ol class="dossier-list dossier-ordered">${reverse.unpack_steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>

        <h4>3. Decrypted plaintext — the declared narrative</h4>
        <div class="dossier-banner is-forensic">DECLARED — DECRYPTED PLAINTEXT · NOT INTERCEPTED · NOT VALIDATED</div>
        ${record.plaintext.map((line) => `<p class="dossier-p ga-plaintext">${esc(line)}</p>`).join("")}

        <h4>4. Intercept transcript</h4>
        ${dossierTable(["Time (UTC)", "Channel", "Party", "Passage", "Size"], interceptRows)}
        <p class="dossier-foot">Exercise transcript. No traffic was intercepted, decrypted or collected; every passage is declared narrative written for this record.</p>

        <h4>5. All 25 industry-standard indicators</h4>
        <p class="dossier-p">${esc(record.metrics.basis)}</p>
        <div class="ga-metrics">
          ${dossierTable(
            ["#", "Indicator", "Technique", "Status", "Observed evidence for this anomaly", "Authoritative basis"],
            metricRows,
          )}
        </div>
        <p class="dossier-foot">${esc(record.metrics.observed)} of 25 observed on this record. Negative results are kept in the table so the reader can see what the collection did not see; the indicator set is published, the observations are declared.</p>

        <h4>6. Financial, phone, device and equipment record</h4>
        <h5>Financial</h5>
        <div class="dossier-sample">${renderKv(financeRows)}</div>
        <h5>Phones</h5>
        ${dossierTable(["Party", "Number", "IMEI", "Device"], record.phones.map((p) => [p.party, p.number, p.imei, p.device]))}
        <h5>Banking</h5>
        <ul class="dossier-list">${record.banking.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
        <h5>Devices</h5>
        <ul class="dossier-list">${record.devices.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
        <h5>Modified equipment</h5>
        <ul class="dossier-list">${record.modified_equipment.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>

        <h4>7. Impact and timeline</h4>
        <ul class="dossier-list">${record.impact.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
        ${dossierTable(["Time (UTC, today)", "Event"], timelineRows)}

        <h4>8. Charges, chain and forensic methodology</h4>
        <p class="dossier-p">Declared federal charges on the record: ${record.charges.map((charge) => `<b>${esc(charge)}</b>`).join("; ")}.</p>
        <p class="dossier-p">Case chain: ${esc(record.chain)} · Codename ${esc(record.codename)} · Batch ${esc(record.batch)} of ${esc(record.batch_total)}. These are exercise fields, not a charging decision or a court record.</p>
        <ol class="dossier-list dossier-ordered">${record.forensic_methodology.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>

        <p class="dossier-foot">${esc(payload.note)}</p>
      </section>
    </article>`;
}

function renderGaDossier() {
  const target = $("ga-dossier");
  if (!target) return;
  const id = state.georgia.selected;
  if (!id) {
    target.innerHTML = `<div class="chain-empty">${GA_EMPTY}</div>`;
    return;
  }
  const payload = state.georgia.cache.get(id);
  if (!payload) return;
  gaText("ga-period", `${payload.anomaly_id} \u00b7 SEQ ${payload.seq}`);
  paint(target, gaDossierHtml(payload));
}

function selectGa(id) {
  const serial = gaSerial(id);
  if (!serial) return;
  const normalized = `GA-${gaPad(serial, 4)}`;
  state.georgia.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.delete("handler");
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set("anomaly", normalized);
  url.hash = "method";
  window.history.replaceState(null, "", url);
  const input = $("ga-permalink");
  const share = $("ga-share");
  if (share) share.hidden = false;
  if (input) input.value = gaPermalink(normalized);
  gaStatus("");
  renderGaIndex();
  loadGaDossier(normalized);
}

/* ---------------------------------------------------------------- */
/* Permalink and export                                              */
/* ---------------------------------------------------------------- */

$("ga-permalink")?.addEventListener("focus", (event) => {
  event.target.select();
  event.target.scrollLeft = 0;
});

async function copyGaPermalink() {
  const id = state.georgia.selected;
  const input = $("ga-permalink");
  if (!id || !input) return;
  const value = input.value || gaPermalink(id);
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
  gaStatus(
    copied
      ? "Permalink copied \u2014 opening it selects this anomaly on its next measured tick."
      : "The browser blocked the copy; the permalink above is selected, copy it from there.",
  );
}

function gaExportFile(payload, id, permalink) {
  const file = JSON.parse(JSON.stringify(payload));
  file.export = {
    format: "omega.georgia.export/1",
    exported_at: new Date().toISOString(),
    permalink,
    source: new URL(`/api/georgia?id=${encodeURIComponent(id)}`, window.location.origin).toString(),
    tick_seq: payload.seq,
    separation: {
      live: "measured by this desk on this tick: CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65 seal",
      declared: "declared exercise narrative; unvalidated; not a finding about any person, county office or facility",
      engineering: "declared reverse-engineering block; exercise values, not a real analysis of real firmware",
      metrics: "all 25 published indicators with their authoritative basis; the observations attached to them are declared",
      rule: "`live`, `declared`, `record.reverse_engineering` and `record.metrics` stay separate objects and are never merged.",
    },
  };
  const label = String(payload.header?.data_as_of ?? "undated").toLowerCase().replace(/\s+/g, "-");
  return {
    name: `integrity-desk-${id}-georgia-addendum-${payload.header?.addendum ?? "?"}-${label}.json`,
    text: `${JSON.stringify(file, null, 2)}\n`,
  };
}

/* Reading control: a reader can stop the append stream without leaving the
 * tab, then resume it from the same batch position. */
function toggleGaPause() {
  state.georgia.paused = !state.georgia.paused;
  const button = $("ga-pause");
  if (button) {
    button.textContent = state.georgia.paused ? "Resume stream" : "Pause stream";
    button.setAttribute("aria-pressed", String(state.georgia.paused));
  }
  if (state.georgia.paused) {
    stopGa();
    gaStatus("Stream paused. The register and the open dossier stay put until you resume.");
  } else {
    gaStatus("Stream resumed; the next batch appends without moving the page.");
    scheduleGaBatch();
  }
  renderGaMetrics();
}

/* One file for the whole loaded register: the batch rows on screen plus the
 * report date and the source list, so a reader can keep the batch without
 * opening every dossier. */
function exportGaBatch() {
  const rows = state.georgia.rows;
  if (!rows.length) {
    gaStatus("The register has not loaded yet; nothing to export.");
    return;
  }
  try {
    const batch = state.georgia.batch;
    const date = String(state.georgia.date ?? "today").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const payload = {
      format: "omega.georgia.batch/1",
      exported_at: new Date().toISOString(),
      report_date: state.georgia.date ?? null,
      batch,
      batch_total: state.georgia.total,
      county_total: state.georgia.countyTotal,
      source_ceiling: null,
      no_ceiling: true,
      entity_total: state.georgia.entityTotal,
      metrics_per_dossier: 25,
      loaded: rows.length,
      source: new URL("/api/georgia?batch=1", window.location.origin).toString(),
      note: "Declared exercise register. County names and seats are public data; the anomalies, people, intercepts, transfers and metric observations are synthetic and dated to the report date.",
      anomalies: rows,
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-espionage-georgia-batch-${batch}-${date}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    gaStatus(`Exported batch ${batch} \u2014 ${rows.length} counties, dated ${state.georgia.date ?? "today"}.`);
  } catch (error) {
    gaStatus(`Batch export failed: ${error.message}. The register is unchanged; try again.`);
  }
}

function exportGa() {
  const id = state.georgia.selected;
  const payload = id ? state.georgia.cache.get(id) : null;
  if (!payload) {
    gaStatus("The dossier is still assembling; try again once it has rendered.");
    return;
  }
  try {
    const file = gaExportFile(payload, id, gaPermalink(id));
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
    gaStatus(`Exported ${file.name} \u2014 live, declared, engineering and metrics stay separate in the file.`);
  } catch (error) {
    gaStatus(`Export failed: ${error.message}. The dossier is unchanged; reload and try again.`);
  }
}

/* ---------------------------------------------------------------- */
/* Stream plumbing                                                   */
/* ---------------------------------------------------------------- */

function gaViewVisible() {
  const view = $("view-method");
  return Boolean(view) && !view.hidden && !document.hidden;
}

function scheduleGaBatch() {
  clearTimeout(state.georgia.timer);
  state.georgia.timer = null;
  if (!state.georgia.started || !gaViewVisible() || state.georgia.paused) return;
  state.georgia.timer = setTimeout(async () => {
    state.georgia.timer = null;
    await loadGaBatch(state.georgia.batch + 1);
    scheduleGaBatch();
  }, GA_AUTOLOAD_MS);
}

function startGa() {
  if (state.georgia.started) {
    scheduleGaBatch();
    return;
  }
  state.georgia.started = true;
  const pending = gaFromLocation();
  const batch = pending ? Math.ceil(pending / GA_BATCH) : Math.max(1, state.georgia.batch);
  if (!state.georgia.rows.length) loadGaBatch(batch);
  scheduleGaBatch();
}

function stopGa() {
  clearTimeout(state.georgia.timer);
  state.georgia.timer = null;
}

document.addEventListener("click", (event) => {
  const row = event.target.closest("[data-anomaly]");
  if (row) {
    selectGa(row.dataset.anomaly);
    return;
  }
  if (event.target.closest("#ga-copy")) {
    copyGaPermalink();
    return;
  }
  if (event.target.closest("#ga-export")) {
    exportGa();
    return;
  }
  if (event.target.closest("#ga-batch-export")) {
    exportGaBatch();
    return;
  }
  if (event.target.closest("#ga-pause")) {
    toggleGaPause();
    return;
  }
  if (event.target.closest('[data-view="method"]')) {
    startGa();
    return;
  }
  if (event.target.closest("[data-view]")) stopGa();
});

$("ga-search")?.addEventListener("input", (event) => {
  state.georgia.query = event.target.value;
  renderGaIndex();
});

$("ga-type")?.addEventListener("change", (event) => {
  state.georgia.type = event.target.value;
  renderGaIndex();
});

document.addEventListener("visibilitychange", () => {
  if (gaViewVisible()) scheduleGaBatch();
  else stopGa();
});

const pendingGa = gaFromLocation();
if (pendingGa) {
  if (window.location.hash !== "#method") {
    if (typeof switchView === "function") switchView("method");
    else window.location.hash = "method";
  }
  state.georgia.selected = `GA-${gaPad(pendingGa, 4)}`;
  const share = $("ga-share");
  const input = $("ga-permalink");
  if (share) share.hidden = false;
  if (input) input.value = gaPermalink(state.georgia.selected);
}

if (window.location.hash === "#method") {
  if (typeof switchView === "function") switchView("method");
  startGa();
} else if (pendingGa) {
  startGa();
}
