/* ---------------------------------------------------------------- */
/* 12 — FBI indicators (ATL): live sensor client                      */
/* Evidence Audit Protocol, v2026-12-23. Preview only.                */
/* SSE stream + polling fallback. Measured channels only; ATL         */
/* operational systems and behavioral indicators are NOT observed.    */
/* No non-public, device-level or personnel data.                     */
/* ---------------------------------------------------------------- */

VIEW_LABEL.atl = "AIRPORT SECURITY PLAN";

const ATL_LIVE_POLL_MS = 5000;
const ATL_LIVE_MAX_ROWS = 200;
const ATL_BATCH_SIZE = 25;
const ATL_TABS = {
  register: "LIVE REGISTER: sensor frames pushed over server-sent events every 2 seconds, with a 5-second polling fallback. The live record count is a continuous UTC sweep count from the plane's fixed epoch and does not reset at 00:00 UTC; the 25-indicator sweep continues from the same count. Every row opens its verified frame dossier below. All 25 indicators are auto-provisioned from source authority; M04 and M11 also have operational channels. No ATL system is observed.",
  sensors: "LIVE SENSORS: the engineering specification of the live plane — measured channels, thresholds, real alert rules, process/source/catalogue/chain sensor readings, the public-surface feed table with honest FRESH, ACCESS_GATED, UNAVAILABLE and DEGRADED states, the lawful coverage classes A-E, the six authorization-gated feeds (NOT_DEPLOYED), the 25-indicator channel map and what is deliberately not measured. ATL operational systems are not observed.",
  architecture: "ARCHITECTURE: the nine component-class layers L0-L8, their public components with confidence grades, the live-channel state of each layer, the cross-layer dependency model, the accounting matrix, planned deltas and the UNRESOLVED list. No device locations, coverage maps or setpoints.",
  threat: "THREAT MODEL: actor classes, the layer-by-layer adversary interest and control mapping, CISA Cross-Sector CPGs, IEC 62443-3-3 requirements, NIST CSF 2.0 rollup and the ranked remediation roadmap. Controls are named; they are not asserted to be operating.",
  program: "DEFENSIVE PROGRAM: the remediation tracking register, rules of engagement, evidence artifact catalog, metric definitions, governance cadence, twelve tabletop scenarios, playbooks, training, supplier assurance, audit calendar, crisis-comms OPSEC and program health indicators. Statuses remain DOCUMENTED as requirement.",
  operator: "OPERATOR SIDE: who at ATL does what, decision rights, the first 30/60/90 days, organisational structure, funding path, what cannot be delegated, realistic constraints and the single-page action list. No owner has been named; this is a proposal.",
  espionage: "ESPIONAGE LENS: the ATL-specific defensive counterintelligence view, the claim ladder, claims withheld, the reverse-engineering scope (defensive artifact analysis only), and what an adversary is assumed to already know versus what controls must deny.",
  indicators: "25 INDICATORS: the FBI-anchored counterintelligence indicator set with a live channel map, a lawful resolution matrix and comprehensive documentation for every anomaly. All 25 rows are auto-provisioned from published source authority with derived technique, threshold, metric, control, evidence and a SHA-256 authority binding; each authority URL is live-checked. Each row also carries a lawful path: Class A public feeds resolve 0 of the 25 (operational context only); 16 indicators need written operator authorization and stay NOT_DEPLOYED; 9 are UNRESOLVED by design; 7 carry aggregate records context. Every anomaly also has a documentation block: lawful coverage, plain-language decode of the published FBI wording (not decryption; no ciphertext exists), ATL accounting across all nine layers L0-L8, candidate log sources, role classes, behavioral prompts, candidate admissible-evidence classes, time, location, methodology and defensive reverse engineering, with a SHA-256 doc binding. ATL systems, logs, people and behavior are accounted for but NOT observed or collected. M04 and M11 also have operational channels. No standardized public FBI numeric score exists; presence is not proof of wrongdoing.",
  research: "RESEARCH PLAN: W1-W18 — primary documents, procurement records, vendor case studies, trade-press triangulation, FOIA and records, explicit non-pursuit, live sensor onboarding, baseline statistics, key ceremony, stream transport, auto-provisioning, endpoint workarounds, the public-surface sensor plane, the lawful resolution matrix, the records ledger, authorization-gated connectors, upgrade disposition and the gated-feed workaround — plus the verification log (V01-V08) and its limits.",
  coverage: "COVERAGE PROOF: every item from the request mapped to the place in this tab that handles it and the status found. An item is COVERED, BOUNDED, PARTIAL or explicitly withheld. Nothing is silently dropped.",
  evidence: "EVIDENCE AUDIT: the claim ladder, the claims withheld, the live-plane limits, the non-public lane, the marking rule, the UNRESOLVED list and the exact limits of this dossier. Evidence-audit mode exposes the audit trail; it does not grant privileged access.",
  sources: "SOURCES: FAA, ATL, City of Atlanta, Georgia EPD, vendor, trade press, FBI, DoD, ODNI, CISA, NIST, MITRE, FIPS 204, WHATWG SSE, OpenTelemetry and statute links used by this tab.",
};

state.atl = {
  frames: [],
  selected: null,
  tab: "register",
  query: "",
  layer: "ALL",
  indicator: "ALL",
  status: "ALL",
  paused: false,
  heldFrames: 0,
  scrolling: false,
  pendingLive: false,
  rendered: false,
  loading: false,
  started: false,
  source: "CONNECTING",
  meta: null,
  lastFrame: null,
  dossier: null,
  dossierToken: 0,
  es: null,
  pollTimer: null,
  live: {
    seq_today: 0,
    today: "",
    report_date: "",
    frames_captured: 0,
    alerts_today: 0,
    alert_events_today: [],
    sse_clients: 0,
    measured_at: "",
    chain_head: null,
    chain_ok: null,
    chain_verification: null,
    authority_provisioning: null,
    tick_ms: 2000,
    source_health: { state: "PENDING", live_count: 0, total: 10, avg_latency_ms: null, slowest_ms: null, checked_at: null, rows: [] },
    public_surface: { state: "PENDING", total: 7, fresh: 0, gated: 0, unavailable: 0, pending: 7, checked_at: null, statuses: {} },
    public_feeds: null,
  },
};

function atlText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function atlPad(value, width) {
  return String(value).padStart(width, "0");
}

function atlValidFrameId(id) {
  return /^ATL-LIVE-\d{8}-\d{5,}$/.test(String(id ?? "").toUpperCase());
}

function atlFromLocation() {
  const value = new URLSearchParams(window.location.search).get("atlv");
  return value && atlValidFrameId(value) ? value.toUpperCase() : null;
}

function atlPermalink(id) {
  const url = new URL(window.location.href);
  url.hash = "atl";
  for (const key of ["anomaly", "handler", "office", "post", "household", "undercover", "state", "gcv", "whv"]) {
    url.searchParams.delete(key);
  }
  url.searchParams.set("atlv", id);
  return url.toString();
}

function atlStatusMessage(message) {
  atlText("atl-share-status", message);
}

function atlClock(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : `${d.toISOString().slice(11, 19)} UTC`;
}

function atlNum(value, digits = 1) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(digits) : "—";
}

function atlTable(columns, rows, cls = "") {
  return `<div class="dossier-table-wrap"><table class="dossier-table atl-table ${cls}">
    <thead><tr>${columns.map((column) => `<th scope="col">${column}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

function atlSourceLinks(ids) {
  if (!ids || !ids.length) return "—";
  const byId = Object.fromEntries((state.atl.meta?.sources ?? []).map((source) => [source.id, source]));
  return ids
    .map((id) => byId[id])
    .filter(Boolean)
    .slice(0, 3)
    .map((source) => `<a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.short)}</a>`)
    .join(" · ");
}

function atlStateBadge(value) {
  const text = String(value ?? "SOURCE_AUTHORITY_PENDING");
  const cls = text === "MEASURED_OK" || text === "AUTHORITY_BOUND_OK"
    ? "is-clear"
    : text === "MEASURED_ALERT" || text === "AUTHORITY_BOUND_ALERT"
      ? "is-overdue"
      : text === "NOT_MEASURED_PENDING" || text === "SOURCE_AUTHORITY_PENDING"
        ? "is-open"
        : "is-class";
  return `<span class="badge ${cls}">${esc(text.replaceAll("_", " "))}</span>`;
}

/* ---------------------------------------------------------------- */
/* Live register rows and metrics                                    */
/* ---------------------------------------------------------------- */

function atlLiveChannelRow(row) {
  const live = state.atl.live;
  const health = live.source_health ?? {};
  const healthRows = health.rows ?? [];
  const sources = row.authority?.sources ?? [];
  if (row.code === "M11") {
    const st = live.chain_ok === true ? "MEASURED_OK" : live.chain_ok === false ? "MEASURED_ALERT" : row.state;
    return { ...row, state: st, authority: { ...row.authority, answer: `${sources.length}/${sources.length} mapped` } };
  }
  if (row.code === "M04") {
    const st = !health.state || health.state === "PENDING" ? "NOT_MEASURED_PENDING" : health.state === "READY" ? "MEASURED_OK" : "MEASURED_ALERT";
    return { ...row, state: st, authority: { ...row.authority, answer: `${health.live_count ?? 0}/${health.total ?? 0}`, gated: health.gated_count ?? 0 } };
  }
  if (!healthRows.length || !sources.length) return row;
  const matched = sources.map((src) => healthRows.find((item) => item.id === src.id)).filter(Boolean);
  if (!matched.length) return row;
  const answered = matched.filter((item) => item.status === "LIVE" || item.status === "ACCESS_GATED").length;
  const gated = matched.filter((item) => item.status === "ACCESS_GATED").length;
  const pending = matched.every((item) => item.status === "PENDING");
  const st = pending ? "SOURCE_AUTHORITY_PENDING" : answered === sources.length ? "AUTHORITY_BOUND_OK" : "AUTHORITY_BOUND_ALERT";
  return { ...row, state: st, authority: { ...row.authority, answer: `${answered}/${sources.length}`, answered, gated } };
}

function atlRefreshIndicatorsPanel() {
  const meta = state.atl.meta;
  const node = $("atl-indicators");
  if (!meta || !node || typeof atlIndicatorsHtml !== "function") return;
  const html = atlIndicatorsHtml(meta);
  if (node.innerHTML === html) return;
  const openDocs = [...node.querySelectorAll("details[data-atl-doc][open]")].map((item) => item.dataset.atlDoc);
  atlKeepPlace(() => {
    node.innerHTML = html;
    for (const code of openDocs) {
      const detail = node.querySelector(`details[data-atl-doc="${code}"]`);
      if (detail) detail.open = true;
    }
    node.dataset.rendered = "1";
  });
}

function atlRefreshResearchPanel() {
  const meta = state.atl.meta;
  const node = $("atl-research");
  if (!meta || !node || typeof atlResearchHtml !== "function" || state.atl.tab !== "research") return;
  const html = atlResearchHtml(meta);
  if (node.innerHTML === html) return;
  atlKeepPlace(() => {
    node.innerHTML = html;
    node.dataset.rendered = "1";
  });
}

function atlRowHay(frame) {
  return [
    frame.id, frame.at, frame.layer?.id, frame.layer?.name, frame.layer?.short, frame.layer?.domain,
    frame.indicator?.code, frame.indicator?.name, frame.indicator?.category, frame.indicator?.fbi_basis,
    frame.measurement?.channel, frame.measurement?.state, frame.measurement?.detail,
    (frame.alerts ?? []).map((alert) => `${alert.channel} ${alert.detail}`).join(" "),
  ].join(" ").toLowerCase();
}

function atlFilteredFrames() {
  const query = state.atl.query.trim().toLowerCase();
  return state.atl.frames.filter((frame) => {
    if (state.atl.layer !== "ALL" && frame.layer?.id !== state.atl.layer) return false;
    if (state.atl.indicator !== "ALL" && frame.indicator?.code !== state.atl.indicator) return false;
    if (state.atl.status !== "ALL" && frame.measurement?.state !== state.atl.status) return false;
    return !query || atlRowHay(frame).includes(query);
  });
}

function atlRowHtml(frame) {
  const selected = state.atl.selected === frame.id;
  const m = frame.measurement ?? {};
  const proc = frame.sensors?.process ?? {};
  const src = frame.sensors?.public_sources ?? {};
  const chain = frame.chain ?? {};
  const alerts = (frame.alerts ?? []).length ? ` · <b>ALERT ${esc(frame.alerts.map((alert) => alert.channel).join(", "))}</b>` : "";
  return `<button class="gf-index-row atl-row${selected ? " is-selected" : ""}" type="button" data-atl-row="${esc(frame.id)}" aria-pressed="${selected}">
    <span class="gir-id">${esc(frame.id)} <em class="atl-layer-tag">${esc(frame.layer.id)} &middot; ${esc(frame.layer.short)}</em></span>
    <span class="gir-term">${esc(frame.indicator.code)} &mdash; ${esc(frame.indicator.name)}</span>
    <span class="gir-meta">${atlStateBadge(m.state)} <b>${esc(m.channel ?? "SOURCE_AUTHORITY_BOUND")}</b> &middot; ${esc(m.detail ?? "")}${alerts}</span>
    <span class="gir-meta atl-row-status"><span class="badge is-class">LIVE FRAME</span> ${esc(atlClock(frame.at))} &middot; seq <b>${esc(frame.seq_today)}</b> &middot; lag ${esc(atlNum(proc.loop_lag_ms))} ms &middot; CPU ${esc(atlNum(proc.cpu_pct))}% &middot; sources ${esc(src.live_count ?? "—")}/${esc(src.total ?? "—")} &middot; chain <code>${esc(String(chain.digest ?? "").slice(0, 12))}</code> ${chain.chain_ok ? "OK" : "FAIL"}</span>
  </button>`;
}

function atlRowsEmpty() {
  const frames = state.atl.frames;
  if (!frames.length) return `<div class="chain-empty">No live frame has arrived yet. The register connects to the sensor plane automatically; use Load latest if the stream stays quiet.</div>`;
  return `<div class="chain-empty">No live frame matches this filter in the ${frames.length}-frame window.</div>`;
}

/* Reader stability: live updates in this tab must not move what the
 * reader is looking at. Shifts above the reading line are cancelled
 * with a scroll correction, and an active text selection is kept. */
let atlScrollAdjustUntil = 0;
let atlScrollTimer = null;
const ATL_ANCHOR_SELECTOR = "h2, h3, h4, p, li, tr, .atl-row, .atl-research-card, .atl-callout, .atl-chip-row, .chain-empty, .atl-ticker-cell, .atl-dossier-head";

function atlFiltersActive() {
  return Boolean(state.atl.query.trim() || state.atl.layer !== "ALL" || state.atl.indicator !== "ALL" || state.atl.status !== "ALL");
}

function atlSelectionInside(node) {
  if (!node) return false;
  const sel = window.getSelection?.();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return false;
  return node.contains(sel.anchorNode) || node.contains(sel.focusNode);
}

function atlNodeRef(node) {
  if (node.id) return { kind: "id", key: node.id };
  if (node.dataset?.atlRow) return { kind: "row", key: node.dataset.atlRow };
  const parts = [];
  const view = $("view-atl");
  let current = node;
  while (current && current !== view && current.nodeType === 1) {
    const parent = current.parentElement;
    if (!parent) break;
    let index = 1;
    for (const sibling of parent.children) {
      if (sibling === current) break;
      if (sibling.tagName === current.tagName) index += 1;
    }
    parts.unshift(`${current.tagName.toLowerCase()}:nth-of-type(${index})`);
    current = parent;
  }
  return { kind: "path", key: parts.join(" > "), tag: node.tagName };
}

function atlResolveRef(ref) {
  const view = $("view-atl");
  if (!view || !ref) return null;
  if (ref.kind === "id") return document.getElementById(ref.key);
  if (ref.kind === "row") {
    const list = $("atl-index");
    if (!list) return null;
    return [...list.querySelectorAll("[data-atl-row]")].find((node) => node.dataset.atlRow === ref.key) ?? null;
  }
  if (!ref.key) return null;
  try {
    const node = view.querySelector(`:scope > ${ref.key}`);
    return node && node.tagName === ref.tag ? node : null;
  } catch {
    return null;
  }
}

function atlReadAnchor() {
  const view = $("view-atl");
  if (!view || view.hidden || view.offsetParent === null) return null;
  if (window.scrollY <= 0) return null;
  const found = [];
  for (const node of view.querySelectorAll(ATL_ANCHOR_SELECTOR)) {
    if (node.closest("[hidden]") || node.closest(".atl-controls")) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
    found.push({ node, top: rect.top });
  }
  found.sort((a, b) => a.top - b.top);
  return found.slice(0, 12).map(({ node, top }) => ({ ref: atlNodeRef(node), topDoc: top + window.scrollY }));
}

function atlRestoreAnchor(anchors) {
  if (!anchors || !anchors.length) return;
  for (const anchor of anchors) {
    const node = atlResolveRef(anchor.ref);
    if (!node || !node.isConnected) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    const delta = rect.top + window.scrollY - anchor.topDoc;
    if (Math.abs(delta) > 0.5) {
      atlScrollAdjustUntil = performance.now() + 250;
      window.scrollBy(0, delta);
    }
    return;
  }
}

function atlKeepPlace(mutate) {
  const anchors = atlReadAnchor();
  mutate();
  atlRestoreAnchor(anchors);
}

function atlTrimRows(list, limit = ATL_LIVE_MAX_ROWS) {
  /* Removing the oldest row repacks every tile in the grid. Do not repack
   * while the register is on screen and the reader may be in the middle
   * of a row; trim on the next tick after the register is out of view. */
  const rect = list.getBoundingClientRect();
  if (rect.bottom > 0 && rect.top < window.innerHeight) return;
  while (list.children.length > limit) {
    const first = list.firstElementChild;
    if (!first || atlSelectionInside(first)) break;
    list.removeChild(first);
  }
}

function atlRenderRows() {
  state.atl.rendered = true;
  const target = $("atl-index");
  if (!target) return;
  const visible = atlFilteredFrames();
  atlKeepPlace(() => {
    if (!visible.length) {
      target.innerHTML = atlRowsEmpty();
      return;
    }
    target.innerHTML = `<div class="atl-rows">${visible.map(atlRowHtml).join("")}</div>`;
  });
}

function atlSyncRows() {
  const target = $("atl-index");
  if (!target) return;
  const visible = atlFilteredFrames();
  const list = target.querySelector(".atl-rows");
  if (!list) {
    atlRenderRows();
    return;
  }
  if (atlSelectionInside(target)) {
    if (atlFiltersActive()) return;
    const existing = new Set([...list.children].map((node) => node.dataset.atlRow));
    const missing = state.atl.frames.filter((frame) => !existing.has(frame.id));
    if (missing.length) {
      atlKeepPlace(() => {
        list.insertAdjacentHTML("beforeend", missing.map(atlRowHtml).join(""));
        atlTrimRows(list);
      });
    }
    return;
  }
  if (!visible.length) {
    atlKeepPlace(() => {
      target.innerHTML = atlRowsEmpty();
    });
    return;
  }
  if (atlFiltersActive()) {
    atlRenderRows();
    return;
  }
  const existing = [...list.children].map((node) => node.dataset.atlRow);
  const wanted = visible.map((frame) => frame.id);
  if (existing.length > wanted.length) {
    const tail = existing.slice(existing.length - wanted.length);
    if (!tail.every((id, index) => id === wanted[index])) {
      atlRenderRows();
      return;
    }
    atlKeepPlace(() => atlTrimRows(list));
    return;
  }
  const isPrefix = existing.every((id, index) => id === wanted[index]);
  if (!isPrefix) {
    atlRenderRows();
    return;
  }
  const missing = visible.slice(existing.length);
  if (!missing.length) return;
  atlKeepPlace(() => {
    list.insertAdjacentHTML("beforeend", missing.map(atlRowHtml).join(""));
    atlTrimRows(list);
  });
}

function atlCoverageText() {
  const frames = state.atl.frames;
  if (!frames.length) return "Coverage resolves as the live plane reports.";
  const layers = new Set(frames.map((frame) => frame.layer?.id)).size;
  const indicators = new Set(frames.map((frame) => frame.indicator?.code)).size;
  const measured = frames.filter((frame) => frame.measurement?.measured).length;
  const provisioned = frames.filter((frame) => frame.measurement?.provisioned !== false).length;
  return `${layers} of 9 layers and ${indicators} of 25 indicators are represented in the ${frames.length}-frame window. ${provisioned} of ${frames.length} frames were swept on a source-authority channel; ${measured} used an operational measured channel. All 25 indicators are auto-provisioned from source authority, and no ATL system is observed. The live counter is ${state.atl.live.seq_today}; it is continuous from the plane's fixed epoch and the plane has no ceiling.`;
}

function atlSourceLabel() {
  return state.atl.source === "LIVE" ? "LIVE (SSE)" : state.atl.source;
}

function atlRenderMetrics() {
  const live = state.atl.live;
  const frames = state.atl.frames;
  const health = live.source_health ?? {};
  atlText("atl-count", live.seq_today);
  atlText("atl-frames", frames.length);
  atlText("atl-alerts", live.alerts_today);
  atlText("atl-source-live", `${health.live_count ?? 0}/${health.total ?? 10}`);
  atlText("atl-seq-today", live.seq_today);
  atlText("atl-frame-count", frames.length);
  atlText("atl-filter-count", `${atlFilteredFrames().length} / ${frames.length}`);
  const exportButton = $("atl-batch-export");
  if (exportButton) exportButton.disabled = frames.length === 0;
  const batchButton = $("atl-batch-download");
  if (batchButton) batchButton.disabled = frames.length === 0;
  const date = live.report_date || "TODAY";
  atlText("atl-report-date", date);
  atlText("atl-report-date-side", date);
  atlText("atl-report-batch-side", `PREVIEW ONLY · NOT DEPLOYED · LIVE ${live.seq_today}`);
  atlText("atl-sse-state", atlSourceLabel());
  atlText("atl-live-tag", state.atl.source === "LIVE" ? "LIVE" : atlSourceLabel());
  atlText("atl-coverage", atlCoverageText());
  if (!state.atl.selected) atlText("atl-gate-state", live.chain_ok === false ? "CHAIN ALERT" : live.chain_ok ? "CHAIN VERIFIED" : state.atl.gate);
  atlRenderStatus();
}

function atlRenderStatus() {
  const live = state.atl.live;
  const frames = state.atl.frames;
  const held = state.atl.heldFrames > 0 ? ` · ${state.atl.heldFrames} NEW FRAME${state.atl.heldFrames === 1 ? "" : "S"} HELD` : "";
  const pause = $("atl-pause");
  if (pause) {
    pause.textContent = state.atl.paused ? "Resume stream" : "Pause stream";
    pause.setAttribute("aria-pressed", String(state.atl.paused));
  }
  atlText("atl-stream", state.atl.paused
    ? `PAUSED · ${frames.length} FRAMES IN WINDOW${held} · ${live.seq_today} LIVE`
    : `STREAMING · ${frames.length} FRAMES IN WINDOW · ${live.seq_today} LIVE · ${atlSourceLabel()}`);
  atlText("atl-live-check", state.atl.paused ? `STREAM PAUSED BY READER${held}` : `LIVE · SSE · 2 s TICK · ${live.tick_ms} ms`);
}

function atlTickerHtml() {
  const live = state.atl.live;
  const frame = state.atl.lastFrame;
  if (!frame) return `<div class="chain-empty">Waiting for the live sensor plane&hellip;</div>`;
  const proc = frame.sensors?.process ?? {};
  const src = live.source_health ?? {};
  const chain = frame.chain ?? {};
  const cell = (label, value, cls = "") => `<div class="atl-ticker-cell ${cls}"><span>${label}</span><b>${value}</b></div>`;
  return `<div class="atl-ticker-grid">
    ${cell("MEASURED AT", esc(atlClock(frame.at)))}
    ${cell("TICK", `${esc(live.tick_ms)} ms`)}
    ${cell("EVENT-LOOP LAG", `${esc(atlNum(proc.loop_lag_ms))} ms`, proc.loop_lag_ms > 250 ? "is-alert" : "")}
    ${cell("PROCESS CPU", `${esc(atlNum(proc.cpu_pct))}%`, proc.cpu_pct > 85 ? "is-alert" : "")}
    ${cell("PROCESS RSS", `${esc(atlNum(proc.rss_mb))} MB`)}
    ${cell("HEAP USED", `${esc(atlNum(proc.heap_used_mb))} MB`)}
    ${cell("PUBLIC SOURCES", `${esc(src.live_count ?? 0)}/${esc(src.total ?? 10)} ${esc(src.state ?? "PENDING")}`, src.state && src.state !== "READY" ? "is-alert" : "")}
    ${cell("SOURCE LATENCY", src.avg_latency_ms == null ? "—" : `${esc(src.avg_latency_ms)} ms avg`)}
    ${cell("CHAIN HEAD", `<code>${esc(String(chain.digest ?? "").slice(0, 16))}</code>`)}
    ${cell("SEAL", `${esc(chain.seal_alg ?? "ML-DSA-65")} · ${chain.signature_ok ? "VERIFIED" : "FAIL"}`, chain.signature_ok ? "" : "is-alert")}
    ${cell("FEC", `${esc(chain.fec_family ?? "LDPC")} · ${chain.fec_ok ? "OK" : "FAIL"}`, chain.fec_ok ? "" : "is-alert")}
    ${cell("REAL ALERTS TODAY", esc(live.alerts_today), live.alerts_today ? "is-alert" : "")}
  </div>`;
}

function atlRenderTicker() {
  const node = $("atl-ticker");
  if (!node || atlSelectionInside(node)) return;
  atlKeepPlace(() => {
    node.innerHTML = atlTickerHtml();
  });
}

function atlPopulateFilters() {
  const meta = state.atl.meta;
  if (!meta) return;
  const layer = $("atl-layer-filter");
  if (layer && layer.dataset.ready !== "1") {
    layer.innerHTML = `<option value="ALL">All layers</option>${(meta.architecture?.layers ?? []).map((row) => `<option value="${esc(row.id)}">${esc(row.id)} — ${esc(row.name)}</option>`).join("")}`;
    layer.dataset.ready = "1";
    layer.value = state.atl.layer;
  }
  const indicator = $("atl-indicator-filter");
  if (indicator && indicator.dataset.ready !== "1") {
    indicator.innerHTML = `<option value="ALL">All 25 indicators</option>${(meta.indicators ?? []).map((row) => `<option value="${esc(row.code)}">${esc(row.code)} — ${esc(row.name)}</option>`).join("")}`;
    indicator.dataset.ready = "1";
    indicator.value = state.atl.indicator;
  }
}

/* ---------------------------------------------------------------- */
/* Sub-tabs                                                          */
/* ---------------------------------------------------------------- */

function atlSetTab(tab) {
  const next = ATL_TABS[tab] ? tab : "register";
  state.atl.tab = next;
  for (const button of document.querySelectorAll("#atl-tabs [data-atl-tab]")) {
    const active = button.dataset.atlTab === next;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  }
  const register = $("atl-panel-register");
  if (register) register.hidden = next !== "register";
  for (const key of Object.keys(ATL_TABS)) {
    if (key === "register") continue;
    const panel = $(`atl-panel-${key}`);
    if (panel) panel.hidden = key !== next;
  }
  atlText("atl-tab-note", ATL_TABS[next]);
  if (state.atl.meta) {
    atlRenderMetaPanels();
    if (next === "sensors") atlRenderSensors();
    if (next === "research") atlRefreshResearchPanel();
  }
}

/* ---------------------------------------------------------------- */
/* Live sensors panel (re-rendered as readings change)               */
/* ---------------------------------------------------------------- */

function atlSensorReadingRows() {
  const frame = state.atl.lastFrame;
  const live = state.atl.live;
  const channels = state.atl.meta?.live_channels ?? [];
  const provisioned = channels.filter((row) => row.provisioned).length;
  const proc = frame?.sensors?.process ?? {};
  const cat = frame?.sensors?.catalog ?? {};
  const chain = frame?.chain ?? {};
  const src = live.source_health ?? {};
  const ver = live.chain_verification ?? {};
  return [
    ["Process CPU", `${atlNum(proc.cpu_pct)} %`, "> 85 % raises a MEDIUM alert", proc.cpu_pct > 85 ? "ALERT" : "OK"],
    ["Event-loop lag", `${atlNum(proc.loop_lag_ms)} ms`, "> 250 ms raises a MEDIUM alert", proc.loop_lag_ms > 250 ? "ALERT" : "OK"],
    ["Process RSS", `${atlNum(proc.rss_mb)} MB`, "recorded per tick", "MEASURED"],
    ["Heap used", `${atlNum(proc.heap_used_mb)} MB`, "recorded per tick", "MEASURED"],
    ["Process uptime", `${proc.uptime_s ?? "—"} s`, "sensor-plane process age", "MEASURED"],
    ["CPU time", `${proc.cpu_user_ms ?? "—"} ms user / ${proc.cpu_system_ms ?? "—"} ms system`, "cumulative process CPU time", "MEASURED"],
    ["Public-source reachability", `${src.live_count ?? 0}/${src.total ?? 10} LIVE (${src.state ?? "PENDING"})`, "any source that fails raises a MEDIUM alert per check", src.state === "READY" ? "OK" : src.state === "PENDING" ? "PENDING" : "ALERT"],
    ["Source latency", src.avg_latency_ms == null ? "—" : `${src.avg_latency_ms} ms avg / ${src.slowest_ms ?? "—"} ms slowest`, "5,000 ms timeout per source; cached 60 s", src.state === "READY" ? "OK" : "PARTIAL"],
    ["Authority auto-provisioning", `${provisioned}/${channels.length} indicators · ${src.live_count ?? 0}/${src.total ?? 0} authority URLs answered${src.gated_count ? ` (${src.gated_count} access-gated)` : ""}`, "All 25 rows resolved from published source authority with derived data and a SHA-256 binding; 401/403 counts as answered and gated", src.state === "READY" ? "OK" : src.state === "PENDING" ? "PENDING" : "ALERT"],
    ["Public-surface feeds", `${live.public_surface?.fresh ?? 0}/${live.public_surface?.total ?? 7} FRESH · ${live.public_surface?.gated ?? 0} ACCESS_GATED · ${live.public_surface?.unavailable ?? 0} UNAVAILABLE/DEGRADED`, "Seven public feeds polled keyless (cached 60 s); gated, missing or failed feeds show the true state and are never bypassed", live.public_surface?.state === "READY" ? "OK" : live.public_surface?.state === "PENDING" ? "PENDING" : "PARTIAL"],
    ["CISA KEV catalog", `v${cat.version ?? "—"} · ${cat.count ?? "—"} entries · released ${cat.released ?? "—"}`, "digest bound to the snapshot of record", "MEASURED"],
    ["Catalog digest", `<code>${esc(cat.digest ?? "—")}</code>`, "SHA-256 over the first 120 entries (id + dateAdded)", "MEASURED"],
    ["FEC round trip", `${chain.fec_family ?? "LDPC"} · injected ${chain.fec_injected ?? "—"} bits · corrected ${chain.fec_corrected ?? "—"} bits`, "same digest recovered; fail raises a HIGH alert", chain.fec_ok ? "OK" : "ALERT"],
    ["Post-quantum seal", `${chain.seal_alg ?? "ML-DSA-65"} (${chain.seal_standard ?? "FIPS 204"}) · ${chain.seal_bytes ?? "—"} bytes`, "verify must return true on the frame digest", chain.signature_ok ? "OK" : "ALERT"],
    ["Hash chain", `<code>${esc(String(chain.digest ?? "").slice(0, 24))}</code>`, "prev digest must match the previous captured frame or the day anchor", chain.chain_ok ? "OK" : "ALERT"],
    ["Chain re-verification", `${ver.verified_frames ?? "—"}/${ver.checked_frames ?? "—"} frames checked on last poll`, "last 10 frames re-verified (linkage + signature + FEC)", ver.verified_frames === ver.checked_frames ? "OK" : "CHECK"],
    ["SSE clients", `${live.sse_clients ?? 0} · browser transport ${atlSourceLabel()}`, "server push every 2 s; polling fallback every 5 s", "MEASURED"],
  ].map((row) => [esc(row[0]), row[1], esc(row[2]), atlStateBadge(row[3] === "MEASURED" ? "MEASURED_OK" : row[3] === "OK" ? "MEASURED_OK" : row[3] === "ALERT" || row[3] === "CHECK" ? "MEASURED_ALERT" : row[3] === "PENDING" ? "NOT_MEASURED_PENDING" : "NOT_MEASURED")]);
}

function atlSensorsHtml(meta) {
  const live = state.atl.live;
  const channels = (meta.live_channels ?? []).map(atlLiveChannelRow);
  const measured = channels.filter((row) => row.measured);
  const provisioned = channels.filter((row) => row.provisioned);
  const law = meta.lawful_coverage ?? null;
  const liveStatuses = live.public_surface?.statuses ?? {};
  const feedBase = live.public_feeds?.rows ?? law?.feeds ?? meta.public_feeds?.rows ?? [];
  const feedRows = feedBase.map((row) => ({ ...row, status: liveStatuses[row.id] ?? row.status }));
  const gatedRows = (law?.gated_feeds ?? []).map((row) => [`<b>${esc(row.name)}</b><br><small>${esc(row.id)}</small>`, esc(row.requires), atlLawfulBadge(row.status), esc(row.resolves), esc(row.note)]);
  const classRows = (law?.classes ?? []).map((row) => [`<b>${esc(row.id)}</b>`, esc(row.name), atlLawfulBadge(row.state), esc(row.resolves), esc(row.limit)]);
  const surface = live.public_surface ?? law?.public_surface ?? {};
  const src = live.source_health ?? {};
  const sourceRows = (src.rows ?? []).map((row) => [
    `<b>${esc(row.short ?? row.id)}</b>`,
    row.status === "LIVE"
      ? `<span class="badge is-clear">LIVE</span>`
      : row.status === "ACCESS_GATED"
        ? `<span class="badge is-open">ACCESS GATED</span>`
        : `<span class="badge is-overdue">${esc(row.status)}</span>`,
    `${esc(row.latency_ms)} ms`,
    esc(row.error ?? (row.http_status ? `HTTP ${row.http_status}` : "—")),
  ]);
  const alerts = live.alert_events_today ?? [];
  const alertRows = alerts.length
    ? alerts.slice().reverse().map((row) => [`<b>${esc(row.channel)}</b>`, esc(row.severity ?? ""), esc(row.detail ?? ""), esc(atlClock(row.at)), `<code>${esc(row.frame_id ?? "")}</code>`])
    : [];
  const alertBlock = alertRows.length
    ? atlTable(["CHANNEL", "SEVERITY", "DETAIL", "AT", "FRAME"], alertRows, "atl-alert-table")
    : `<div class="chain-empty">No real alert has fired today. Alerts appear here only when a measured threshold trips: public source failure, loop lag over 250 ms, CPU over 85 %, or a failed FEC / ML-DSA-65 / chain check. Repeated conditions are not re-alerted every tick.</div>`;
  const channelRows = channels.map((row) => [
    `<b>${esc(row.code)}</b><br><small>${esc(row.category ?? "")}</small>`,
    esc(row.name),
    row.measured ? `<span class="badge is-clear">MEASURED + PROVISIONED</span>` : `<span class="badge is-clear">PROVISIONED</span>`,
    `<b>${esc(row.channel)}</b>`,
    esc(row.sensor),
    `Technique ${esc(row.authority?.derived?.technique ?? "—")}<br><small>Metric: ${esc(row.authority?.derived?.metric ?? "—")}<br>Binding <code>${esc(row.authority?.binding_short ?? "—")}</code> &middot; ${esc(row.authority?.answer ?? "pending")} sources &middot; ${esc(String(row.state ?? "").replaceAll("_", " "))}</small>`,
    esc(row.threshold),
    `${esc(row.reason)}${row.authority?.gated ? `<br><small>${esc(row.authority.gated)} authority URL(s) access-gated by publisher bot rule and counted as answered.</small>` : ""}`,
  ]);
  return `
    <p class="atl-lead">The live plane is a real measurement system running in this server process. It measures the platform, public authority availability and catalogue integrity every ${esc(live.tick_ms)} ms, and proves each frame with a hash chain, an FEC round trip and a post-quantum signature. All 25 indicators are auto-provisioned from published source authority with derived threshold, technique, metric, control, evidence and a SHA-256 authority binding; ${measured.length} of ${channels.length} also have an operational measured channel (M04, M11). The public-surface plane tracks seven public feeds with honest states; no public feed resolves any of the 25 insider indicators, and six operator feeds are NOT_DEPLOYED. It does <b>not</b> observe ATL operational systems, personnel, tenants or the non-public lane, and it does not pretend to.</p>
    <div class="atl-chip-row">
      <span class="atl-v5-chip">TICK ${esc(live.tick_ms)} ms</span>
      <span class="atl-v5-chip">SSE PUSH + POLLING FALLBACK</span>
      <span class="atl-v5-chip">25-INDICATOR SWEEP CYCLE</span>
      <span class="atl-v5-chip">9-LAYER SWEEP CYCLE</span>
      <span class="atl-v5-chip">ML-DSA-65 (FIPS 204)</span>
      <span class="atl-v5-chip">LDPC(512,256) ROUND TRIP</span>
      <span class="atl-v5-chip">SHA-256 HASH CHAIN</span>
      <span class="atl-v5-chip">PUBLIC SURFACE ${esc(String(surface.state ?? "PENDING"))} · ${esc(surface.fresh ?? 0)}/${esc(surface.total ?? 7)} FRESH</span>
      <span class="atl-v5-chip is-block">ATL SYSTEMS NOT OBSERVED</span>
      <span class="atl-v5-chip is-block">NON-PUBLIC LANE NOT_COLLECTED</span>
    </div>
    ${atlSubhead("Live sensor readings", "current values from the latest tick and last source check")}
    ${atlTable(["SENSOR", "READING", "THRESHOLD OR RULE", "STATE"], atlSensorReadingRows(), "atl-sensor-table")}
    ${atlSubhead("Public-source check", `cached 60 s · last check ${esc(src.checked_at ?? "pending")}`)}
    ${sourceRows.length ? atlTable(["SOURCE", "STATUS", "LATENCY", "DETAIL"], sourceRows, "atl-source-table") : `<div class="chain-empty">The first public-source check is running.</div>`}
    ${atlSubhead("Real alert rules and events today", "raised only on measured thresholds")}
    ${alertBlock}
    ${atlSubhead("Live channel map — all 25 indicators", `${provisioned.length} auto-provisioned from source authority · ${measured.length} operational channel(s)`)}
    ${atlTable(["CODE", "INDICATOR", "PROVISIONED", "CHANNEL", "SENSOR", "DERIVED DATA / BINDING", "THRESHOLD", "BASIS FOR THE STATE SHOWN"], channelRows, "atl-channel-table")}
    ${atlSubhead("Lawful coverage classes A-E", "A public context · B records · C authorization · D TSA/FAA · E unresolved by design")}
    ${law ? atlTable(["CLASS", "NAME", "STATE", "RESOLVES", "LIMIT"], classRows, "atl-class-table") : `<div class="chain-empty">Lawful coverage payload pending.</div>`}
    ${atlSubhead("Public-surface feeds", `${surface.fresh ?? 0}/${surface.total ?? feedRows.length} fresh · ${surface.gated ?? 0} access-gated · ${surface.unavailable ?? 0} unavailable or degraded · checked ${esc(surface.checked_at ?? "pending")}`)}
    ${feedRows.length ? atlTable(["FEED", "CLASS", "AUTH", "STATE", "READING", "LIMIT AND WORKAROUND"], feedRows.map((row) => [`<b>${esc(row.name)}</b><br><small>${esc(row.endpoint)}</small>`, `Class ${esc(row.class)}`, esc(row.auth ?? "-"), `${atlLawfulBadge(row.status)}${row.checked_at ? `<br><small>${esc(atlClock(row.checked_at))}</small>` : ""}`, esc(row.summary_text ?? "-"), `${esc(row.note ?? "")}${row.workaround ? `<br><small><b>Workaround:</b> ${esc(row.workaround)}</small>` : ""}`]), "atl-feed-table") : `<div class="chain-empty">The first public-surface check is pending.</div>`}
    ${atlSubhead("Authorization-gated feeds", "NOT_DEPLOYED - authorization required")}
    ${gatedRows.length ? atlTable(["FEED", "REQUIRES", "STATUS", "INDICATORS", "NOTE"], gatedRows, "atl-gated-table") : `<div class="chain-empty">Lawful coverage payload pending.</div>`}
    ${atlSubhead("Not collected — stated plainly", "no ATL operational or behavioral data")}
    ${atlUl([
      `Lawful coverage: public feeds resolve 0 of the 25 insider indicators; ${esc(law?.summary?.authorization_required ?? 16)} are authorization-gated NOT_DEPLOYED and ${esc(law?.summary?.unresolved_by_design ?? 9)} are UNRESOLVED by design. The records ledger is NOT_SUBMITTED. No admin protocol reverse engineering or unauthorized access is used.`,
    ])}
    ${atlUl([
      "ATL operational systems: SACS, CCTV, AOC, SCADA, BHS, Plane Train, fuel systems and tenants are not read, not queried and not observed.",
      "Behavioral indicators: no personnel, badge, biometric, HR, email, travel or insider-threat data is collected or inferred. They are source-authority bound prompts only.",
      "Device-level detail: topology, camera coordinates and coverage, alarm points, VLAN IDs, SCADA setpoints and TSA ASP contents are not collected.",
      "Alert counts and the live record count describe this sensor plane; they are not confirmed espionage incidents. A source-authority row means the published authority document was checked and bound, not that ATL activity was detected.",
    ])}
    <p class="atl-foot">${esc(meta.note ?? "")}</p>`;
}

function atlRenderSensors() {
  const node = $("atl-sensors");
  if (!node || !state.atl.meta || atlSelectionInside(node)) return;
  atlKeepPlace(() => {
    node.innerHTML = atlSensorsHtml(state.atl.meta);
  });
}

/* ---------------------------------------------------------------- */
/* Live connection: SSE first, polling fallback                      */
/* ---------------------------------------------------------------- */

function atlSetSource(mode) {
  if (state.atl.source === mode) return;
  state.atl.source = mode;
  atlText("atl-sse-state", atlSourceLabel());
  atlText("atl-live-tag", mode === "LIVE" ? "LIVE" : mode);
}

function atlApplySummary(payload) {
  const live = state.atl.live;
  for (const key of ["seq_today", "today", "report_date", "frames_captured", "alerts_today", "sse_clients", "measured_at", "chain_head", "chain_ok", "chain_verification", "authority_provisioning", "public_surface", "tick_ms"]) {
    if (payload[key] !== undefined) live[key] = payload[key];
  }
  if (Array.isArray(payload.alert_events_today)) live.alert_events_today = payload.alert_events_today;
  if (payload.source_health) live.source_health = { ...live.source_health, ...payload.source_health };
  if (payload.public_feeds) live.public_feeds = payload.public_feeds;
}

function atlApplySnapshot(payload) {
  if (!payload || typeof payload !== "object") return;
  /* While paused the visible tab is frozen: no rows, counters, ticker or
   * sensor panel change. Only the held-frame count is updated. */
  if (state.atl.paused && state.atl.rendered) {
    if (Number.isFinite(payload.seq_today) && payload.seq_today > state.atl.live.seq_today) {
      state.atl.heldFrames = payload.seq_today - state.atl.live.seq_today;
      atlRenderStatus();
    }
    return;
  }
  state.atl.live = { ...state.atl.live };
  if (payload.architecture && payload.indicators) {
    state.atl.meta = { ...(state.atl.meta ?? {}), ...payload };
    atlPopulateFilters();
  } else if (state.atl.meta) {
    state.atl.meta = { ...state.atl.meta, ...payload };
  }
  atlApplySummary(payload);
  if (payload.public_feeds) state.atl.live.public_feeds = payload.public_feeds;
  if (Array.isArray(payload.frames) && payload.frames.length) {
    state.atl.frames = payload.frames.slice(-ATL_LIVE_MAX_ROWS);
    state.atl.lastFrame = state.atl.frames[state.atl.frames.length - 1];
  }
  if (state.atl.rendered) state.atl.heldFrames = 0;
  if (state.atl.scrolling && state.atl.rendered) {
    state.atl.pendingLive = true;
    return;
  }
  atlSyncRows();
  state.atl.rendered = true;
  atlRenderMetrics();
  atlRenderTicker();
  atlRenderMetaPanels();
  atlRefreshIndicatorsPanel();
  atlRefreshResearchPanel();
  if (state.atl.tab === "sensors") atlRenderSensors();
}

function atlStoreFrame(frame) {
  if (!frame || !frame.id) return;
  const frames = state.atl.frames;
  if (!frames.some((row) => row.id === frame.id)) {
    frames.push(frame);
    if (frames.length > ATL_LIVE_MAX_ROWS) frames.splice(0, frames.length - ATL_LIVE_MAX_ROWS);
  }
  state.atl.lastFrame = frame;
}

function atlPaintFrame(frame) {
  if (!frame || !frame.id) return;
  const target = $("atl-index");
  const list = target?.querySelector(".atl-rows");
  if (list && !atlFiltersActive()) {
    atlKeepPlace(() => {
      const existing = new Set([...list.children].map((node) => node.dataset.atlRow));
      if (!existing.has(frame.id)) list.insertAdjacentHTML("beforeend", atlRowHtml(frame));
      atlTrimRows(list);
    });
  } else if (atlSelectionInside(target)) {
    /* Keep the reader's selection; the next tick syncs the list. */
  } else {
    atlRenderRows();
  }
  atlRenderMetrics();
  atlRenderTicker();
  atlRefreshIndicatorsPanel();
  atlRefreshResearchPanel();
  if (state.atl.tab === "sensors") atlRenderSensors();
}

function atlFlushLive() {
  if (!state.atl.rendered || state.atl.paused) return;
  state.atl.pendingLive = false;
  atlSyncRows();
  atlRenderMetrics();
  atlRenderTicker();
  atlRefreshIndicatorsPanel();
  atlRefreshResearchPanel();
  if (state.atl.tab === "sensors") atlRenderSensors();
}

function atlApplyFrame(frame, summary) {
  if (!frame) return;
  if (state.atl.paused) {
    if (Number.isFinite(frame.seq_today) && frame.seq_today > state.atl.live.seq_today) {
      state.atl.heldFrames = frame.seq_today - state.atl.live.seq_today;
      atlRenderStatus();
    }
    return;
  }
  if (summary) atlApplySummary(summary);
  if (frame.sensors?.public_sources) {
    state.atl.live.source_health = { ...state.atl.live.source_health, ...frame.sensors.public_sources };
  }
  atlStoreFrame(frame);
  if (state.atl.scrolling && state.atl.rendered) {
    state.atl.pendingLive = true;
    return;
  }
  atlPaintFrame(frame);
}

async function atlFetchSnapshot() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`/api/atl-security?limit=${ATL_LIVE_MAX_ROWS}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function atlLoadSnapshot(manual = false) {
  if (state.atl.loading) return;
  state.atl.loading = true;
  try {
    const payload = await atlFetchSnapshot();
    atlApplySnapshot(payload);
    if (state.atl.source !== "LIVE") atlSetSource("POLLING");
    if (state.atl.selected) atlLoadDossier(state.atl.selected, false);
  } catch (error) {
    atlText("atl-stream", `SOURCE UNREACHABLE · ${String(error.message).toUpperCase()}`);
    if (manual) atlStatusMessage(`Snapshot failed: ${error.message}.`);
  } finally {
    state.atl.loading = false;
  }
}

function atlStartPolling() {
  if (state.atl.pollTimer) return;
  state.atl.pollTimer = window.setInterval(() => {
    if (document.hidden || state.atl.loading) return;
    if (state.atl.es && state.atl.es.readyState === 1) return;
    atlSetSource("POLLING");
    atlFetchSnapshot()
      .then((payload) => {
        atlApplySnapshot(payload);
        if (!state.atl.es || state.atl.es.readyState !== 1) atlSetSource("POLLING");
      })
      .catch(() => atlSetSource("OFFLINE"));
  }, ATL_LIVE_POLL_MS);
}

function atlStopPolling() {
  if (state.atl.pollTimer) {
    window.clearInterval(state.atl.pollTimer);
    state.atl.pollTimer = null;
  }
}

function atlConnectStream() {
  if (typeof window.EventSource !== "function") {
    atlStartPolling();
    atlLoadSnapshot();
    return;
  }
  let es;
  try {
    es = new EventSource("/api/atl-security?stream=1");
  } catch {
    atlStartPolling();
    atlLoadSnapshot();
    return;
  }
  state.atl.es = es;
  es.addEventListener("snapshot", (event) => {
    try {
      atlApplySnapshot(JSON.parse(event.data));
      atlSetSource("LIVE");
      atlStopPolling();
      if (state.atl.selected && !state.atl.dossier) atlLoadDossier(state.atl.selected, false);
    } catch {
      atlSetSource("RECONNECTING");
    }
  });
  es.addEventListener("frame", (event) => {
    try {
      const payload = JSON.parse(event.data);
      atlApplyFrame(payload.frame, payload.summary);
      atlSetSource("LIVE");
    } catch {
      /* ignore one malformed frame */
    }
  });
  es.onopen = () => {
    atlSetSource("LIVE");
    atlStopPolling();
  };
  es.onerror = () => {
    if (state.atl.source !== "OFFLINE") atlSetSource("RECONNECTING");
    atlStartPolling();
  };
}

function atlStart() {
  if (state.atl.started) return;
  state.atl.started = true;
  atlSetTab(state.atl.tab);
  atlLoadSnapshot().then(() => {
    if (state.atl.selected) atlLoadDossier(state.atl.selected, false);
  });
  atlConnectStream();
}

/* ---------------------------------------------------------------- */
/* Dossier load                                                      */
/* ---------------------------------------------------------------- */

function atlRenderDossier(reveal = false) {
  const target = $("atl-dossier");
  const payload = state.atl.dossier;
  if (!target || !payload) return;
  atlText("atl-period", `${payload.id} · ${payload.layer.id} ${payload.layer.short} · ${payload.sweep.code} · ${payload.report_date}`);
  target.innerHTML = atlDossierHtml(payload);
  state.atl.gate = payload.gate?.pass ? "PASS (LIVE FRAME GATE)" : "BLOCKED";
  atlText("atl-gate-state", state.atl.gate);
  if (reveal && window.matchMedia("(max-width: 900px)").matches) {
    $("atl-dossier-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function atlLoadDossier(id, force = false, reveal = false) {
  if (!id) return;
  const cached = state.atl.dossier && state.atl.dossier.id === id ? state.atl.dossier : null;
  if (!force && cached) {
    atlRenderDossier(reveal);
    return;
  }
  const token = (state.atl.dossierToken ?? 0) + 1;
  state.atl.dossierToken = token;
  const target = $("atl-dossier");
  if (target) target.innerHTML = `<div class="chain-empty">Verifying live frame ${esc(id)}&hellip;</div>`;
  try {
    const response = await fetch(`/api/atl-security?id=${encodeURIComponent(id)}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
    });
    const payload = await response.json();
    if (!response.ok) {
      if (state.atl.selected === id && state.atl.dossierToken === token && target) {
        target.innerHTML = `<div class="chain-empty">${esc(payload.note ?? payload.error ?? "Frame not found.")} Reload the latest window and select a current frame.</div>`;
      }
      return;
    }
    if (state.atl.selected === id && state.atl.dossierToken === token) {
      state.atl.dossier = payload;
      atlRenderDossier(reveal);
    }
  } catch (error) {
    if (state.atl.selected === id && state.atl.dossierToken === token && target) {
      target.innerHTML = `<div class="chain-empty">Dossier unavailable: ${esc(error.message)}</div>`;
    }
  }
}

function atlSelect(id) {
  if (!atlValidFrameId(id)) return;
  const normalized = String(id).toUpperCase();
  state.atl.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.set("atlv", normalized);
  url.hash = "atl";
  window.history.replaceState(null, "", url);
  const share = $("atl-share");
  const input = $("atl-permalink");
  if (share) share.hidden = false;
  if (input) input.value = atlPermalink(normalized);
  atlStatusMessage("");
  atlRenderRows();
  atlLoadDossier(normalized, true, true);
}

/* ---------------------------------------------------------------- */
/* Export and copy                                                   */
/* ---------------------------------------------------------------- */

async function atlCopyPermalink() {
  const id = state.atl.selected;
  const input = $("atl-permalink");
  if (!id || !input) return;
  const value = input.value || atlPermalink(id);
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
  atlStatusMessage(copied ? "Permalink copied — opening it selects this live frame while the frame is still in the window." : "The browser blocked the copy; the permalink above is selected, copy it from there.");
}

function atlDownload(filename, payload) {
  const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function atlDownloadBatch() {
  const frames = state.atl.frames.slice(-ATL_BATCH_SIZE);
  if (!frames.length) {
    atlStatusMessage("The live window has not loaded yet; no batch to download.");
    return;
  }
  try {
    const live = state.atl.live;
    const meta = state.atl.meta ?? {};
    const first = frames[0].id;
    const last = frames[frames.length - 1].id;
    atlDownload(`integrity-desk-fbi-indicators-batch-${live.today || "today"}-${live.seq_today}.json`, {
      format: "omega.atl.live.batch/2",
      preview: "PREVIEW ONLY — NOT DEPLOYED",
      exported_at: new Date().toISOString(),
      batch: {
        size: frames.length,
        requested: ATL_BATCH_SIZE,
        first,
        last,
        today: live.today,
        seq_today: live.seq_today,
        report_date: live.report_date,
      },
      source: new URL(`/api/atl-security?limit=${ATL_LIVE_MAX_ROWS}`, window.location.origin).toString(),
      note: meta.note ?? "",
      live: {
        today: live.today,
        seq_today: live.seq_today,
        tick_ms: live.tick_ms,
        alerts_today: live.alerts_today,
        alert_events_today: live.alert_events_today,
        chain_verification: live.chain_verification,
        authority_provisioning: live.authority_provisioning,
        source_health: live.source_health,
      },
      live_channels: meta.live_channels ?? [],
      lawful_coverage: meta.lawful_coverage ?? null,
      public_feeds: meta.public_feeds ?? null,
      frames,
      disclaimer: "Measured: server process telemetry, public authority reachability, public-surface feed status, CISA KEV state, FEC + ML-DSA-65 + SHA-256 chain. All 25 indicators are auto-provisioned from published source authority with derived data and a SHA-256 binding; M04 and M11 also have operational channels. Lawful coverage: public feeds resolve 0 of the 25 indicators (operational context only); 16 are authorization-gated NOT_DEPLOYED; 9 are unresolved by design; the records ledger is NOT_SUBMITTED; gated or missing public feeds show their true state. Each channel row carries comprehensive anomaly documentation (ATL accounting across all nine layers, candidate logs, role classes, behavior prompts, candidate admissible-evidence classes, time, location, methodology, defensive reverse engineering and a plain-language decode that is not decryption). ATL operational systems and behavioral data are NOT observed or collected.",
    });
    atlStatusMessage(`Downloaded batch of ${frames.length} live frames (${first} to ${last}).`);
  } catch (error) {
    atlStatusMessage(`Batch download failed: ${error.message}.`);
  }
}

function atlExportBatch() {
  const frames = state.atl.frames;
  if (!frames.length) {
    atlStatusMessage("The live window has not loaded yet; nothing to export.");
    return;
  }
  try {
    const live = state.atl.live;
    const meta = state.atl.meta ?? {};
    atlDownload(`integrity-desk-atl-live-window-${live.today || "today"}.json`, {
      format: "omega.atl.live.window/2",
      preview: "PREVIEW ONLY — NOT DEPLOYED",
      exported_at: new Date().toISOString(),
      source: new URL(`/api/atl-security?limit=${ATL_LIVE_MAX_ROWS}`, window.location.origin).toString(),
      note: meta.note ?? "",
      live: {
        today: live.today,
        seq_today: live.seq_today,
        tick_ms: live.tick_ms,
        alerts_today: live.alerts_today,
        alert_events_today: live.alert_events_today,
        chain_verification: live.chain_verification,
        source_health: live.source_health,
      },
      live_channels: meta.live_channels ?? [],
      indicator_channels: meta.live_channels ?? [],
      lawful_coverage: meta.lawful_coverage ?? null,
      public_feeds: meta.public_feeds ?? null,
      frames,
      disclaimer: "Measured: server process telemetry, public authority reachability, public-surface feed status, CISA KEV state, FEC + ML-DSA-65 + SHA-256 chain. All 25 indicators are auto-provisioned from published source authority with derived data and a SHA-256 binding; M04 and M11 also have operational channels. Lawful coverage: public feeds resolve 0 of the 25 indicators (operational context only); 16 are authorization-gated NOT_DEPLOYED; 9 are unresolved by design; the records ledger is NOT_SUBMITTED; gated or missing public feeds show their true state. Each channel row carries comprehensive anomaly documentation (ATL accounting across all nine layers, candidate logs, role classes, behavior prompts, candidate admissible-evidence classes, time, location, methodology, defensive reverse engineering and a plain-language decode that is not decryption). ATL operational systems and behavioral data are NOT observed or collected.",
    });
    atlStatusMessage(`Exported the live window — ${frames.length} measured frames, ${live.seq_today} records today.`);
  } catch (error) {
    atlStatusMessage(`Window export failed: ${error.message}.`);
  }
}

function atlExportDossier() {
  const payload = state.atl.dossier;
  if (!payload) {
    atlStatusMessage("Open a live frame first; the dossier is not loaded.");
    return;
  }
  try {
    const file = JSON.parse(JSON.stringify(payload));
    file.export = {
      format: "omega.atl.live.dossier/2",
      preview: "PREVIEW ONLY — NOT DEPLOYED",
      exported_at: new Date().toISOString(),
      permalink: atlPermalink(payload.id),
      source: new URL(`/api/atl-security?id=${encodeURIComponent(payload.id)}`, window.location.origin).toString(),
    };
    atlDownload(`integrity-desk-${payload.id}-atl-live-dossier.json`, file);
    atlStatusMessage(`Exported ${payload.id} — measurement, 25 indicator rows with comprehensive anomaly documentation, chain, layer, controls, evidence, research and evidence-audit block.`);
  } catch (error) {
    atlStatusMessage(`Export failed: ${error.message}.`);
  }
}

/* ---------------------------------------------------------------- */
/* Live frame dossier                                                */
/* ---------------------------------------------------------------- */

function atlLiveLimitsHtml(meta) {
  const channels = (meta.live_channels ?? []).map(atlLiveChannelRow);
  const measured = channels.filter((row) => row.measured);
  const provisioned = channels.filter((row) => row.provisioned);
  return `${atlSubhead("Live sensor plane — scope of the measurements")}
    <p class="atl-lead">Operational measured channels: ${measured.map((row) => `<b>${esc(row.code)}</b> ${esc(row.name)} (${esc(row.channel)})`).join("; ") || "none"}. All ${provisioned.length} of ${channels.length} indicators are auto-provisioned from published source authority with derived technique, threshold, metric, control, evidence and a SHA-256 authority binding; each authority URL is live-checked. The live record count is a clock-driven sweep count of this sensor plane, not a count of confirmed incidents.</p>
    ${atlUl([
      "Measured on this server every 2 s: process CPU, RSS, heap, uptime, event-loop lag; public authority reachability (all registry URLs in the live check, cached 60 s; HTTP 401/403 recorded as access-gated and answered); CISA KEV catalog version, count and digest; FEC round trip, ML-DSA-65 signature and SHA-256 chain link for every frame.",
      "Provisioned from source authority for all 25 indicators: published FBI/DoD/ODNI/CISA/NIST/MITRE sources, derived threshold, technique, metric, control and evidence, and a SHA-256 binding over the authority record. This checks the authority document, not ATL behavior.",
      "Comprehensive anomaly documentation for all 25: lawful resolution path, plain-language decode of the published FBI wording (not decryption; no ciphertext exists), ATL accounting across all nine layers L0-L8, candidate log sources, role classes, behavioral prompts, candidate admissible-evidence classes, time window, location class, methodology and defensive reverse engineering, with a SHA-256 doc binding. ATL systems, logs, people and behavior are accounted for but not observed or collected.",
      "Public-surface feeds: seven tracked (KATL METAR, FAA NAS status, ATL ArcGIS ATL_Airport, named utility layers, ATL monthly traffic page, raced public ADS-B with OpenSky fallback, LiveATC public page). Keyless feeds are polled and show FRESH, ACCESS_GATED, UNAVAILABLE or DEGRADED. Gated or missing pages are not bypassed and no reading is fabricated.",
      "Lawful coverage: 0 of the 25 insider indicators are resolved by public feeds; 16 are authorization-gated and NOT_DEPLOYED; 9 are UNRESOLVED by design; 7 carry aggregate records context. Six operator feeds are NOT_DEPLOYED and the records ledger is NOT_SUBMITTED. No admin protocol reverse engineering or unauthorized access is used.",
      "Not observed: ATL operational systems (SACS, CCTV, AOC, SCADA, BHS, Plane Train, fuel, tenants).",
      "Not collected: personnel, badge, biometric, HR, email, travel or insider-threat data; device topology, camera coverage, alarm points, VLAN IDs, setpoints, TSA ASP contents.",
      "No NSA system, classified dataset or offensive tool is used or implied. The live plane uses public standards only: FIPS 204 ML-DSA, LDPC FEC, SHA-256, server-sent events, OpenTelemetry-style metrics.",
    ])}`;
}

const ATL_ANOM_DOC_HTML = new Map();

function atlAnomalyDocHtml(doc) {
  if (!doc) return "";
  const docKey = `${doc.code}|${doc.lawful_coverage?.state ?? ""}`;
  if (ATL_ANOM_DOC_HTML.has(docKey)) return ATL_ANOM_DOC_HTML.get(docKey);
  const acct = doc.atl_accounting ?? {};
  const rev = doc.reverse_engineering ?? {};
  const plain = doc.plain_language ?? {};
  const time = doc.time ?? {};
  const loc = doc.location ?? {};
  const sysRows = (acct.systems ?? []).map((row) => [`<b>${esc(row.id)}</b> ${esc(row.short)}`, esc(row.relevance ?? "INDIRECT"), esc(row.domain ?? "")]);
  const evidenceRows = (doc.admissible_evidence ?? []).map((row) => [`<b>${esc(row.item)}</b>`, esc(row.basis), esc((row.source_ids ?? []).join(", ")), atlGradeBadge("CANDIDATE — NOT COLLECTED")]);
  const sourceRows = (doc.sources ?? []).map((row) => [`<b>${esc(row.short)}</b>`, esc(row.title), atlGradeBadge(row.grade), `<a href="${esc(row.url)}" target="_blank" rel="noopener">open</a>`]);
  const html = `<div class="atl-anom-doc-body" data-atl-anom="${esc(doc.code)}">
    ${doc.lawful_coverage ? atlLawfulCoverageHtml(doc.lawful_coverage) : ""}
    <div class="atl-callout"><b>DOCUMENTATION STATE:</b> ${esc(doc.documentation_state ?? "")} &middot; doc binding <code>${esc(doc.doc_binding_short ?? "—")}</code></div>
    ${atlSubhead("Plain-language decode — not decryption", plain.status ?? "")}
    <p class="atl-lead">${esc(plain.plaintext ?? "")}</p>
    <p class="dossier-foot">${esc(plain.note ?? "")}</p>
    ${atlSubhead("FBI basis and metrics", "published authority")}
    ${atlTable(["FIELD", "VALUE"], [
      ["FBI indicator", esc(doc.fbi_indicator ?? "—")],
      ["Metric", esc(doc.fbi_metric ?? "—")],
      ["Threshold", esc(doc.fbi_threshold ?? "—")],
      ["Technique", esc(doc.technique ?? "—")],
      ["Definition", esc(doc.definition ?? "—")],
    ], "atl-dossier-kv")}
    ${atlSubhead("Time and location", "component-class only")}
    ${atlTable(["PROPERTY", "VALUE"], [
      ["Time window", esc(time.window ?? "—")],
      ["Cadence", esc(time.cadence ?? "—")],
      ["Baseline", esc(time.baseline ?? "—")],
      ["Location class", esc(loc.component_class ?? "—")],
      ["Detail level", esc(loc.detail_level ?? "—")],
    ], "atl-dossier-kv")}
    ${atlSubhead("Methodology", "defensive, authorised operator only")}
    <ol class="atl-action-list">${(doc.methodology ?? []).map((step) => `<li>${esc(step)}</li>`).join("")}</ol>
    ${atlSubhead("Reverse engineering of this anomaly", "defensive decode of the published indicator")}
    ${atlTable(["PROPERTY", "VALUE"], [
      ["Question", esc(rev.question ?? "—")],
      ["Observable components", (rev.observable_components ?? []).map((item) => esc(item)).join("<br>")],
      ["Hypothesis test", esc(rev.hypothesis_test ?? "—")],
      ["Disconfirming evidence", esc(rev.disconfirming_evidence ?? "—")],
      ["Control test", esc(rev.control_test ?? "—")],
    ], "atl-dossier-kv")}
    <p class="dossier-foot">${esc(rev.scope ?? "")}</p>
    ${atlSubhead("Admissible evidence from source authority", "candidate evidence classes — not collected")}
    ${atlTable(["EVIDENCE CLASS", "BASIS", "SOURCES", "STATUS"], evidenceRows, "atl-evidence-table")}
    <p class="dossier-foot">Admissibility is decided by counsel, not by this desk. Nothing in this table is collected in this tab.</p>
    ${atlSubhead("ATL accounting — all nine systems", "accounting frame, not an observation feed")}
    ${atlTable(["ATL LAYER / SYSTEM", "RELEVANCE", "DOMAIN"], sysRows, "atl-accounting-table")}
    ${atlTable(["ACCOUNTING DIMENSION", "STATUS", "CANDIDATE ITEMS"], [
      ["Logs", esc(acct.logs?.status ?? "NOT_COLLECTED"), (acct.logs?.candidate_sources ?? []).map((item) => esc(item)).join("<br>")],
      ["People / roles", esc(acct.people?.status ?? "NOT_COLLECTED"), (acct.people?.role_classes ?? []).map((item) => esc(item)).join("<br>")],
      ["Behavior prompts", esc(acct.behavior?.status ?? "NOT_OBSERVED"), (acct.behavior?.prompts ?? []).map((item) => esc(item)).join("<br>")],
      ["ATL systems observed", "<b>false</b>", esc(acct.accounting_rule ?? "")],
      ["Collection", `<b>${esc(acct.collection ?? "NOT_COLLECTED")}</b>`, esc(doc.systems_note ?? "")],
    ], "atl-dossier-kv")}
    ${atlSubhead("Authority sources", "published documents")}
    ${atlTable(["SOURCE", "TITLE", "GRADE", "LINK"], sourceRows, "atl-sources-table")}
    <p class="dossier-foot">${esc(doc.limits ?? "")}</p>
  </div>`;
  ATL_ANOM_DOC_HTML.set(docKey, html);
  return html;
}

function atlDossierHtml(payload) {
  const frame = payload.frame;
  const layer = payload.layer;
  const gate = payload.gate ?? { pass: false, checks: [], measured_at: "" };
  const m = payload.measurement ?? {};
  const chain = payload.chain ?? {};
  const proc = frame.sensors?.process ?? {};
  const src = frame.sensors?.public_sources ?? {};
  const cat = frame.sensors?.catalog ?? {};
  const gateRows = (gate.checks ?? []).map((row) => [
    `<b>${esc(row.id)}</b>`,
    esc(row.check),
    row.pass ? `<span class="badge is-clear">PASS</span>` : `<span class="badge is-overdue">BLOCKED</span>`,
  ]);
  const indicatorRows = (payload.indicator_rows ?? []).map((row) => {
    const cov = row.lawful_coverage ?? row.documentation?.lawful_coverage;
    return [
      `<b>${esc(row.code)}</b><br><small>${esc(row.category)}</small>`,
      `<b>${esc(row.name)}</b><br><small>${esc(row.basis)}</small>`,
      `<b>${esc(row.channel)}</b><br><small>${row.measured ? "OPERATIONAL + PROVISIONED" : "PROVISIONED FROM SOURCE AUTHORITY"}${row.authority?.binding_short ? ` &middot; binding <code>${esc(row.authority.binding_short)}</code>` : ""}</small>`,
      atlStateBadge(row.state),
      `${esc(row.observation)}<br><small>Threshold: ${esc(row.threshold)}${row.derived?.technique ? ` &middot; Technique: ${esc(row.derived.technique)}` : ""}${row.derived?.metric ? ` &middot; Metric: ${esc(row.derived.metric)}` : ""} &middot; Control: ${esc(row.control)}</small>`,
      cov ? `<b>Class ${esc(cov.class)}</b><br>${atlLawfulBadge(cov.state)}<br><small>${esc(cov.resolves_via ?? "-")}</small>` : "-",
    ];
  });
  const lawfulRows = (payload.indicator_rows ?? []).map((row) => {
    const cov = row.lawful_coverage ?? row.documentation?.lawful_coverage;
    if (!cov) return null;
    const detail = [
      cov.gated?.length ? `Gated: ${esc(cov.gated.join(", "))}` : "",
      cov.records ? `Records: ${esc(cov.records)}` : "",
      cov.unresolved ? `Unresolved: ${esc(cov.unresolved)}` : "",
    ].filter(Boolean).join("<br>") || "-";
    return [
      `<b>${esc(row.code)}</b>`,
      `Class <b>${esc(cov.class)}</b>${(cov.secondary ?? []).length ? ` + ${esc(cov.secondary.join(","))}` : ""}`,
      atlLawfulBadge(cov.state),
      esc(cov.resolves_via ?? "-"),
      detail,
    ];
  }).filter(Boolean);
  const alertRows = (frame.alerts ?? []).map((row) => [`<b>${esc(row.channel)}</b>`, esc(row.severity), esc(row.detail), `${esc(row.value)} vs ${esc(row.threshold)}`]);
  const verificationRows = (payload.verification ?? []).map((row) => [`<b>${esc(row.id)}</b>`, esc(row.claim), esc(row.result), atlGradeBadge(row.grade)]);
  const sourceRows = (payload.sources ?? []).map((source) => [`<b>${esc(source.short)}</b>`, esc(source.title), atlGradeBadge(source.grade), `<a href="${esc(source.url)}" target="_blank" rel="noopener">open</a>`]);
  const research = (payload.research_plan ?? []).map((item) => `<article class="atl-research-card"><span class="mono-label">${esc(item.id)}</span><h4>${esc(item.title)}</h4><p>${esc(item.body)}</p></article>`).join("");
  const layerComponents = layer.components.map(([text, grade]) => `<li><span>${esc(text)}</span> ${atlGradeBadge(grade)}</li>`).join("");
  const layerLive = payload.layer_live ?? { state: "NOT_MEASURED", channel: "NONE", note: "" };
  const sweep = payload.sweep ?? {};
  return `<article class="atl-dossier-body">
    <header class="atl-dossier-head">
      <div>
        <div class="atl-dossier-mark">UNCLASSIFIED // LIVE SENSOR TELEMETRY // COMPONENT-CLASS ONLY // ATL SYSTEMS NOT OBSERVED // NOT FOR OPERATIONAL USE</div>
        <h3>${esc(payload.id)} — ${esc(sweep.code)} ${esc(sweep.name)}</h3>
        <p class="atl-dossier-sub">${esc(layer.id)} ${esc(layer.name)} &middot; captured ${esc(atlClock(frame.at))} on ${esc(payload.report_date)} &middot; live sweep ${esc(frame.seq_today)} &middot; tick ${esc(frame.tick_ms)} ms</p>
      </div>
      <span class="atl-dossier-tag">${esc(m.state ?? "SOURCE_AUTHORITY_PENDING")}</span>
    </header>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-1">1. Live measurement on this tick</h4>
      <p class="dossier-p">${esc(m.detail ?? "")}</p>
      ${atlTable(["FIELD", "VALUE"], [
        ["Frame", `<b>${esc(frame.id)}</b> (slot ${esc(frame.slot)}, continuous UTC sweep ${esc(frame.seq_today)})`],
        ["Captured at", `${esc(frame.at)} (${esc(atlClock(frame.at))})`],
        ["Swept layer", `${esc(layer.id)} — ${esc(layer.name)}`],
        ["Swept indicator", `${esc(sweep.code)} — ${esc(sweep.name)} (${esc(sweep.category)})`],
        ["Measurement channel", `<b>${esc(m.channel)}</b> &middot; state ${atlStateBadge(m.state)} &middot; measured ${m.measured ? "true" : "false"}`],
        ["Value vs threshold", `${esc(m.value ?? "—")} vs ${esc(m.threshold ?? "—")}`],
        ["ATL systems observed", `<b>${frame.atl_systems_observed ? "true" : "false"}</b> — no operational system is read by this plane`],
        ["Non-public lane", `<b>${esc(frame.non_public_lane)}</b> — device topology, camera coverage, alarm points, VLAN IDs, setpoints, ASP contents are not collected`],
        ["Confirmed espionage incidents", "<b>NOT CLAIMED</b> — the live count is the sweep count of this sensor plane, not an incident count"],
      ], "atl-dossier-kv")}
      ${alertRows.length ? `${atlSubhead("Real alerts raised on this frame")}${atlTable(["CHANNEL", "SEVERITY", "DETAIL", "VALUE VS THRESHOLD"], alertRows, "atl-alert-table")}` : `<p class="dossier-p"><b>Real alerts on this frame:</b> none. The measured threshold did not trip on this tick.</p>`}
      ${atlSubhead("Live sensor snapshot carried by this frame", "process, public sources, catalogue")}
      ${atlTable(["SENSOR", "READING ON THIS FRAME"], [
        ["Process CPU", `${esc(atlNum(proc.cpu_pct))} %`],
        ["Event-loop lag", `${esc(atlNum(proc.loop_lag_ms))} ms`],
        ["Process RSS / heap", `${esc(atlNum(proc.rss_mb))} MB / ${esc(atlNum(proc.heap_used_mb))} MB`],
        ["Process uptime", `${esc(proc.uptime_s)} s`],
        ["Public sources", `${esc(src.live_count)}/${esc(src.total)} LIVE (${esc(src.state)}) &middot; avg ${esc(src.avg_latency_ms ?? "—")} ms &middot; checked ${esc(src.checked_at ?? "pending")}`],
        ["CISA KEV catalog", `v${esc(cat.version)} &middot; ${esc(cat.count)} entries &middot; digest <code>${esc(cat.digest)}</code>`],
      ], "atl-sensor-table")}
    </section>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-2">2. Provenance — FEC, ML-DSA-65 and hash chain</h4>
      ${atlTable(["PROPERTY", "VALUE"], [
        ["Previous digest", `<code>${esc(chain.prev)}</code>`],
        ["Frame digest", `<code>${esc(chain.digest)}</code>`],
        ["FEC round trip", `${esc(chain.fec_family)} &middot; injected ${esc(chain.fec_injected)} bits &middot; corrected ${esc(chain.fec_corrected)} bits &middot; ok <b>${chain.fec_ok ? "true" : "false"}</b>`],
        ["Post-quantum seal", `${esc(chain.seal_alg)} (${esc(chain.seal_standard)}) &middot; ${esc(chain.seal_bytes)} bytes &middot; verify <b>${chain.signature_ok ? "true" : "false"}</b>`],
        ["Chain OK", `<b>${chain.chain_ok ? "true" : "false"}</b>`],
      ], "atl-dossier-kv")}
      <p class="dossier-foot">Each frame is recomputed as SHA-256 over the canonical frame body plus the previous digest. The digest bytes make an LDPC(512,256) round trip with 2 injected bit errors and an ML-DSA-65 signature. Re-verification of the last 10 frames happens on every snapshot poll. A failed check raises a HIGH real alert. A gate pass means source-bound and verified, not true.</p>
      ${atlTable(["GATE", "CHECK", "RESULT"], gateRows, "atl-gate-table")}
      <p class="dossier-foot">${esc(gate.kind ?? "")} &middot; measured ${esc(gate.measured_at ?? "")} &middot; pass=${gate.pass ? "true" : "false"}.</p>
    </section>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-3">3. All 25 FBI-anchored espionage indicators — live channel map and comprehensive documentation</h4>
      <p class="dossier-p">Every dossier applies all 25 qualitative prompts. On this tick, <b>${esc(sweep.code)}</b> was swept and shows ${atlStateBadge(m.state)}. All 25 rows are auto-provisioned from published source authority with derived threshold, technique, metric, control, evidence and a SHA-256 binding; each authority URL is live-checked. Each row also carries a lawful resolution path: public feeds resolve 0 of the 25; 16 are authorization-gated NOT_DEPLOYED; 9 are UNRESOLVED by design. M04 (public-source authority integrity) and M11 (audit-chain integrity) also have operational measured channels. No ATL operational or behavioral data is collected. Absence of an indicator is not proof of anything, and presence is not proof of wrongdoing.</p>
      ${atlTable(["CODE", "INDICATOR AND FBI BASIS", "LIVE CHANNEL", "STATE ON THIS FRAME", "OBSERVATION, THRESHOLD AND CONTROL", "LAWFUL COVERAGE"], indicatorRows, "atl-indicator-table")}
      ${atlSubhead("Lawful resolution path — all 25", "0 resolved by public feeds · 16 authorization-gated · 9 unresolved by design")}
      ${atlTable(["CODE", "CLASS", "STATE", "LAWFUL PATH", "GATED / RECORDS / UNRESOLVED"], lawfulRows, "atl-coverage-table")}
      ${atlSubhead("Comprehensive anomaly documentation — all 25", "ATL systems, logs, people and behavior accounted for; not observed or collected")}
      <div class="atl-anom-docs">${(payload.indicator_rows ?? []).map((row) => (row.documentation ? `<details class="atl-anom-detail" data-atl-doc="${esc(row.code)}"><summary><b>${esc(row.code)}</b> ${esc(row.name)} <small>&middot; ${esc(row.documentation.fbi_metric ?? "—")} &middot; ${esc(row.category)}</small></summary>${atlAnomalyDocHtml(row.documentation)}</details>` : "")).join("")}</div>
      <p class="dossier-foot">No public FBI document publishes a standardized numeric real-time scoring system. Channel states describe the sensor, not a person. Plain-language decode is not decryption; admissible evidence is a candidate class only; ATL systems, logs, people and behavior are not collected.</p>
    </section>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-4">4. Component-class layer block — ${esc(layer.id)} ${esc(layer.name)}</h4>
      <p class="dossier-p">${esc(layer.summary)}</p>
      <div class="atl-callout"><b>LIVE CHANNEL FOR THIS LAYER: ${esc(layerLive.state)}</b> — ${esc(layerLive.note)}</div>
      <ul class="atl-component-list">${layerComponents}</ul>
      ${atlTable(["LAYER PROPERTY", "VALUE"], [
        ["Domain", esc(layer.domain)],
        ["Dependencies", esc(layer.dependencies)],
        ["Cascade on failure", esc(layer.cascade)],
        ["Planned delta", esc(layer.delta)],
        ["Tabletop scenario", esc(layer.tabletop)],
        ["Playbook structure", esc(layer.playbook)],
        ["Evidence artifacts", esc((payload.evidence_artifacts ?? []).join(" · "))],
      ], "atl-dossier-kv")}
      <p class="dossier-foot">Device-level detail for this layer (topology, coordinates, alarm points, VLAN IDs, setpoints) is Protected Information and is not present. The layer is described at component-class level only.</p>
    </section>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-5">5. Controls, evidence catalog and register</h4>
      ${atlTable(["ADVERSARY INTEREST", "CONTROL", "FRAMEWORK ANCHOR", "EVIDENCE"], (payload.layer_controls ?? []).map((row) => row.map((cell) => esc(cell))), "atl-control-table")}
      ${atlTable(["CONTROL CLASS", "EVIDENCE ARTIFACT", "WHAT GOOD LOOKS LIKE"], (payload.evidence_catalog ?? []).map((row) => row.map((cell) => esc(cell))), "atl-evidence-table")}
      ${atlTable(["#", "REGISTER ACTION", "OWNER ROLE", "ARTIFACT", "STATUS AT v2026-12-23"], (payload.register ?? []).map((row) => row.map((cell) => esc(cell))), "atl-register-table")}
      <p class="dossier-foot">Controls are named; they are not asserted to be operating at ATL. Register items remain DOCUMENTED as requirement. The live sensor plane measures only its own channels.</p>
    </section>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-6">6. Research plan, verification and sources</h4>
      <div class="atl-research-grid">${research}</div>
      ${verificationRows.length ? atlTable(["ID", "CLAIM", "BUILD-TIME RESULT", "GRADE"], verificationRows, "atl-verification-table") : ""}
      ${atlTable(["SOURCE", "TITLE", "GRADE", "LINK"], sourceRows, "atl-sources-table")}
    </section>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-7">7. Evidence audit block</h4>
      ${atlTable(["CLAIM", "STATE", "MEANING"], (payload.claim_ladder ?? []).map((row) => row.map((cell) => esc(cell))), "atl-claim-table")}
      <p class="dossier-p"><b>Claims withheld:</b> ${(payload.withheld ?? []).map((item) => esc(item)).join("; ")}.</p>
      <p class="dossier-p"><b>Non-public lane:</b> ${esc(payload.non_public_lane)}. <b>Reverse engineering:</b> ${esc(payload.reverse_engineering?.scope ?? "")}</p>
      <p class="dossier-p"><b>Prohibited:</b> ${(payload.reverse_engineering?.prohibited ?? []).map((item) => esc(item)).join(" ")}</p>
      ${atlLiveLimitsHtml(payload)}
    </section>

    <section class="atl-dossier-section">
      <h4 id="atl-sec-8">8. Method note for this frame</h4>
      <p class="dossier-p">${esc(payload.note ?? "")}</p>
      <p class="dossier-foot"><b>PREVIEW ONLY — NOT DEPLOYED.</b> ${esc(payload.classification ?? "")}</p>
    </section>
  </article>`;
}

/* ---------------------------------------------------------------- */
/* Events and boot                                                   */
/* ---------------------------------------------------------------- */

document.addEventListener("click", (event) => {
  const tabButton = event.target.closest("[data-atl-tab]");
  if (tabButton) {
    atlSetTab(tabButton.dataset.atlTab);
    if (!state.atl.started) atlStart();
    return;
  }
  const rowButton = event.target.closest("[data-atl-row]");
  if (rowButton) {
    atlSelect(rowButton.dataset.atlRow);
    return;
  }
  if (event.target.closest("#atl-top")) {
    $("view-atl")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (event.target.closest("#atl-copy")) {
    atlCopyPermalink();
    return;
  }
  if (event.target.closest("#atl-export")) {
    atlExportDossier();
    return;
  }
  if (event.target.closest("#atl-batch-export")) {
    atlExportBatch();
    return;
  }
  if (event.target.closest("#atl-batch-download")) {
    atlDownloadBatch();
    return;
  }
  if (event.target.closest("#atl-next-batch")) {
    state.atl.paused = false;
    state.atl.heldFrames = 0;
    state.atl.pendingLive = false;
    atlRenderStatus();
    atlLoadSnapshot(true);
    return;
  }
  if (event.target.closest("#atl-pause")) {
    state.atl.paused = !state.atl.paused;
    state.atl.heldFrames = 0;
    state.atl.pendingLive = false;
    atlRenderStatus();
    if (!state.atl.paused) atlLoadSnapshot(true);
    return;
  }
  const viewButton = event.target.closest("[data-view]");
  if (viewButton && viewButton.dataset.view === "atl") atlStart();
});

const atlSearch = $("atl-search");
atlSearch?.addEventListener("input", (event) => {
  state.atl.query = event.target.value;
  atlRenderRows();
  atlRenderMetrics();
});
$("atl-layer-filter")?.addEventListener("change", (event) => {
  state.atl.layer = event.target.value;
  atlRenderRows();
  atlRenderMetrics();
});
$("atl-indicator-filter")?.addEventListener("change", (event) => {
  state.atl.indicator = event.target.value;
  atlRenderRows();
  atlRenderMetrics();
});
$("atl-status-filter")?.addEventListener("change", (event) => {
  state.atl.status = event.target.value;
  atlRenderRows();
  atlRenderMetrics();
});
$("atl-permalink")?.addEventListener("focus", (event) => {
  event.target.select();
  event.target.scrollLeft = 0;
});

/* WAI-ARIA tabs: arrow keys, Home and End move between the twelve views. */
$("atl-tabs")?.addEventListener("keydown", (event) => {
  const button = event.target.closest("[data-atl-tab]");
  if (!button) return;
  const buttons = [...document.querySelectorAll("#atl-tabs [data-atl-tab]")];
  const index = buttons.indexOf(button);
  if (index < 0) return;
  let next = null;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") next = buttons[(index + 1) % buttons.length];
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = buttons[(index - 1 + buttons.length) % buttons.length];
  else if (event.key === "Home") next = buttons[0];
  else if (event.key === "End") next = buttons[buttons.length - 1];
  if (!next) return;
  event.preventDefault();
  atlSetTab(next.dataset.atlTab);
  next.focus();
  if (!state.atl.started) atlStart();
});

/* While the reader scrolls this tab, live rows and panels wait. They are
 * applied once scrolling settles, with the reading position anchored. */
window.addEventListener("scroll", () => {
  if (performance.now() < atlScrollAdjustUntil) return;
  const view = $("view-atl");
  if (!view || view.hidden || view.offsetParent === null) return;
  state.atl.scrolling = true;
  window.clearTimeout(atlScrollTimer);
  atlScrollTimer = window.setTimeout(() => {
    state.atl.scrolling = false;
    if (state.atl.pendingLive) atlFlushLive();
  }, 400);
}, { passive: true });

const pendingAtl = atlFromLocation();
if (pendingAtl) {
  if (window.location.hash !== "#atl") {
    if (typeof switchView === "function") switchView("atl");
    else window.location.hash = "atl";
  }
  state.atl.selected = pendingAtl;
  const share = $("atl-share");
  const input = $("atl-permalink");
  if (share) share.hidden = false;
  if (input) input.value = atlPermalink(pendingAtl);
}

if (window.location.hash === "#atl" || pendingAtl) {
  if (typeof switchView === "function") switchView("atl");
  atlStart();
}
