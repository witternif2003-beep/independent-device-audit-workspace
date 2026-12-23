/* ---------------------------------------------------------------- */
/* 11 — The White House anomalies (1600 Pennsylvania Avenue NW)       */
/* Source-grounded public-record ledger. Preview only.               */
/* No live White House source, no invented quotes, no FBI score.     */
/* ---------------------------------------------------------------- */

VIEW_LABEL.whitehouse = "THE WHITE HOUSE ANOMALIES";

const WH_BATCH_SIZE = 25;
const WH_TABS = {
  all: "ALL THREADS: every public document and every explicit gap. Use the search box to filter by id, thread, status, person, statute or source.",
  SCIF: "SCIF & SENSITIVE COMMUNICATIONS: only records about SCIF policy, the White House Situation Room and the March 2025 Signal chat. No public SCIF monitoring feed exists.",
  FINANCIAL: "FINANCIAL & CRYPTO CLAIMS: minority-staff estimates, token-sale figures and explicit gaps on fund locations. Political claims, not judicial findings.",
  indicators: "20-POINT INDICATOR CHECK: the published qualitative indicator guidance. No standardized public 20-point FBI real-time scoring system exists. Each record dossier applies all 20 rows.",
  crosswalk: "MASTER ADDENDUM: every category named in the request, its published legal basis, and the result of the public-record check. Legal and regulatory labels are kept.",
  method: "METHOD & RESEARCH PLAN: the public-record research plan, workarounds for missing sources, and why real-time White House monitoring is not possible from public information.",
  coverage: "COVERAGE PROOF: every item from the request, mapped to the place in this tab that handles it and the status found. An item is backed by a cited public document, marked as a gap, or marked as not done. Nothing is silently dropped.",
  v5: "V5 CONTROLS: fail-closed source registry, boundary lock, claim ladder, institutional gate, telemetry contract and integrity state. Verified is a gate, not a truth claim. Non-public sources and locations are not collected.",
  lens: "ESPIONAGE LENS: PEAT-24 categories, Espionage Claim State, minimum public evidence, 28 gates and the non-public data lane. All non-public fields are labeled and not collected. No aggregate espionage score.",
};

state.whitehouse = state.whitehouse ?? {
  rows: [],
  batch: 0,
  total: 0,
  totalBatches: 1,
  allLoaded: false,
  selected: null,
  tab: "all",
  query: "",
  loading: false,
  dossierLoading: false,
  started: false,
  cache: new Map(),
  live: null,
  indicators: null,
  indicatorNote: "",
  crosswalk: null,
  research: null,
  promptCoverage: null,
  v5: null,
  v6: null,
  peatFilter: "",
  claimFilter: "",
  autoRefresh: null,
  refreshSeconds: 30,
  reportDate: "",
};
if (!state.whitehouse.cache) state.whitehouse.cache = new Map();

function whText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function whPad(value, width) {
  return String(value).padStart(width, "0");
}

function whSerial(id) {
  const match = String(id ?? "").toUpperCase().match(/^WH-(\d+)$/);
  return match ? Number(match[1]) : null;
}

function whFromLocation() {
  return whSerial(new URLSearchParams(window.location.search).get("whv"));
}

function whPermalink(id) {
  const url = new URL(window.location.href);
  url.hash = "whitehouse";
  for (const key of ["anomaly", "handler", "office", "post", "household", "undercover", "state", "gcv"]) {
    url.searchParams.delete(key);
  }
  url.searchParams.set("whv", id);
  return url.toString();
}

function whStatus(message) {
  whText("wh-share-status", message);
}

function whViewVisible() {
  const view = $("view-whitehouse");
  return Boolean(view) && !view.hidden && !document.hidden;
}

function whTable(columns, rows, cls = "") {
  return `<div class="dossier-table-wrap"><table class="dossier-table ${cls}">
    <thead><tr>${columns.map((column) => `<th scope="col">${column}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

function whBadgeClass(status) {
  const text = String(status ?? "");
  if (/NO PUBLIC RECORD|NOT PUBLICLY VERIFIABLE|NONE FOUND/i.test(text)) return "is-overdue";
  if (/JUDICIAL PROCEEDING/i.test(text)) return "is-class";
  if (/CONGRESSIONAL/i.test(text)) return "is-open";
  if (/INSPECTOR GENERAL/i.test(text)) return "is-open";
  if (/POLICY/i.test(text)) return "is-clear";
  return "is-class";
}

function whStateClass(stateText) {
  const text = String(stateText ?? "");
  if (/^PUBLIC (RECORD|POLICY)/i.test(text)) return "is-clear";
  if (/^NOT APPLICABLE/i.test(text)) return "is-class";
  if (/^NOT PUBLICLY VERIFIABLE/i.test(text)) return "is-open";
  return "is-overdue";
}

function whRowHay(row) {
  return [
    row.id, row.title, row.thread, row.thread_label, row.status, row.evidence, row.date,
    row.subjects, row.place, row.thread_extra, (row.sources ?? []).map((source) => `${source.label} ${source.url}`).join(" "),
    row.derived?.verification?.gate, row.derived?.claim_ladder?.L1?.state, row.derived?.claim_ladder?.L2?.state,
    row.derived?.source_authority?.label, row.derived?.v6?.espionage_claim_state,
    (row.derived?.v6?.peat_categories ?? []).join(" "),
  ].join(" ").toLowerCase();
}

function whVisibleRows() {
  const query = state.whitehouse.query.trim().toLowerCase();
  const tab = state.whitehouse.tab;
  const peat = state.whitehouse.peatFilter;
  const claim = state.whitehouse.claimFilter;
  return state.whitehouse.rows.filter((row) => {
    if (tab === "SCIF" && row.thread !== "SCIF") return false;
    if (tab === "FINANCIAL" && row.thread !== "FINANCIAL") return false;
    if (peat && !(row.derived?.v6?.peat_categories ?? []).includes(peat)) return false;
    if (claim && row.derived?.v6?.espionage_claim_state !== claim) return false;
    return !query || whRowHay(row).includes(query);
  });
}

function whRowHtml(row) {
  const selected = state.whitehouse.selected === row.id;
  const counts = row.indicator_counts ?? { exists: 0, total: 20, not_found: 20, not_verifiable: 0, not_applicable: 0 };
  const hasGap = /NO PUBLIC RECORD|NOT PUBLICLY|NONE FOUND/i.test(row.status);
  const derived = row.derived ?? null;
  const gate = derived?.verification?.gate ?? "PENDING";
  const gateClass = gate === "PASS" ? "is-clear" : gate === "BLOCKED" ? "is-overdue" : "is-open";
  const l1State = derived?.claim_ladder?.L1?.state ?? "NO DERIVED DATA";
  const lens = derived?.v6 ?? null;
  const claimState = lens?.espionage_claim_state ?? "NO LENS";
  const claimClass = /^(CHARGED|ADJUDICATED)$/.test(claimState) ? "is-class" : /^(ALLEGED|INVESTIGATED|REPORTED_UNVERIFIED)$/.test(claimState) ? "is-open" : "is-overdue";
  const peatTags = (lens?.peat_categories ?? []).join(" ") || "NO PEAT TAG";
  const badge = hasGap
    ? `<span class="badge is-overdue">${esc(row.status)}</span>`
    : `<span class="badge ${row.thread === "SCIF" ? "is-open" : "is-class"}">${esc(row.status.split(" — ")[0])}</span>`;
  return `<button class="gf-index-row wh-row${selected ? " is-selected" : ""}" type="button" data-wh-row="${esc(row.id)}" aria-pressed="${selected}">
    <span class="gir-id">${esc(row.id)} <em class="wh-thread-tag">${esc(row.thread_label)}</em></span>
    <span class="gir-term">${esc(row.title)}</span>
    <span class="gir-meta">${esc(row.date)} &middot; ${esc(row.evidence)} &middot; ${esc(row.subjects)}</span>
    <span class="gir-meta wh-row-status">${badge} <b>${esc(counts.exists)}</b>/20 indicators with a public record &middot; <b>${esc(counts.not_found + counts.not_verifiable + counts.not_applicable)}</b> gap/NA</span>
    <span class="gir-meta wh-row-status wh-row-derived"><span class="badge ${gateClass}">${esc(gate === "PASS" ? "GATE PASS" : gate)}</span> <b>L1 ${esc(l1State)}</b> &middot; <b>${esc(derived?.source_authority?.source_count ?? 0)}</b> public sources &middot; chain <b>${esc(derived?.provenance?.chain_hash?.slice(0, 8) ?? "PENDING")}</b></span>
    <span class="gir-meta wh-row-status wh-row-lens"><span class="badge ${claimClass}">${esc(claimState)}</span> <b>${esc(peatTags)}</b> &middot; non-public: <b>NOT_COLLECTED</b></span>
  </button>`;
}

function whRenderRows() {
  const target = $("wh-index");
  if (!target) return;
  const visible = whVisibleRows();
  const tab = state.whitehouse.tab;
  const scoped = state.whitehouse.rows.filter((row) => {
    if (tab === "SCIF") return row.thread === "SCIF";
    if (tab === "FINANCIAL") return row.thread === "FINANCIAL";
    return true;
  });
  if (!scoped.length) {
    target.innerHTML = `<div class="chain-empty">No record in this tab yet. The register loads on open; if a live request failed, the panel shows the error above.</div>`;
    return;
  }
  if (!visible.length) {
    target.innerHTML = `<div class="chain-empty">No record matches this filter in this view.</div>`;
    return;
  }
  target.innerHTML = `<div class="wh-rows">${visible.map(whRowHtml).join("")}</div>`;
}

function whRenderMetrics() {
  const rows = state.whitehouse.rows;
  const live = state.whitehouse.live;
  const gaps = rows.filter((row) => /NO PUBLIC RECORD|NOT PUBLICLY|NONE FOUND/i.test(row.status)).length;
  const judicial = rows.filter((row) => /JUDICIAL PROCEEDING/i.test(row.status)).length;
  whText("wh-count", rows.length);
  whText("wh-live-count", live ? `${live.live_count}/${live.source_total}` : "—");
  whText("wh-judicial-count", judicial);
  whText("wh-gap-count", gaps);
  const visible = whVisibleRows().length;
  whText("wh-filter-count", `${visible} / ${rows.length}`);
  const exportButton = $("wh-batch-export");
  if (exportButton) exportButton.disabled = rows.length === 0;
  const nextButton = $("wh-next-batch");
  if (nextButton) {
    nextButton.disabled = state.whitehouse.allLoaded || state.whitehouse.loading;
    nextButton.textContent = state.whitehouse.allLoaded ? "All current records loaded" : `Load next ${WH_BATCH_SIZE}`;
  }
  whText(
    "wh-stream",
    state.whitehouse.batch
      ? `${rows.length} OF ${state.whitehouse.total} PUBLIC RECORDS LOADED · BATCH ${whPad(state.whitehouse.batch, 2)} · 25 PER BATCH · PREVIEW ONLY`
      : "AWAITING REGISTER",
  );
  whText("wh-report-date", state.whitehouse.reportDate || "PREVIEW ONLY");
  whText(
    "wh-report-batch",
    state.whitehouse.allLoaded
      ? "ALL CURRENT RECORDS LOADED · NOT DEPLOYED"
      : `BATCH ${whPad(state.whitehouse.batch || 1, 2)} · NOT DEPLOYED`,
  );
  const seen = new Set(rows.map((row) => row.id));
  const threads = new Set(rows.map((row) => row.thread_label));
  const liveText = live
    ? `${live.live_count}/${live.source_total} official pages answered at ${live.checked_at.slice(11, 19)} UTC`
    : "live check pending";
  const categoryCount = state.whitehouse.crosswalk?.length ?? 0;
  whText(
    "wh-coverage",
    `${seen.size} public records · ${threads.size} threads · ${judicial} judicial proceedings · ${gaps} gap or no-public-record items · ${liveText} · 20 qualitative indicator rows per dossier · ${categoryCount || "all"} requested categories crosswalked · preview only`,
  );
}

/* ---------------------------------------------------------------- */
/* Tabs                                                              */
/* ---------------------------------------------------------------- */

function whApplyTab() {
  const tab = state.whitehouse.tab;
  for (const button of document.querySelectorAll("#wh-tabs [data-wh-tab]")) {
    const on = button.dataset.whTab === tab;
    button.classList.toggle("is-active", on);
    button.setAttribute("aria-pressed", String(on));
  }
  const recordsTab = ["all", "SCIF", "FINANCIAL"].includes(tab);
  const recordsPanel = $("wh-records-panel");
  const indicatorsPanel = $("wh-indicators-panel");
  const crosswalkPanel = $("wh-crosswalk-panel");
  const methodPanel = $("wh-method-panel");
  const coveragePanel = $("wh-coverage-panel");
  const v5Panel = $("wh-v5-panel");
  const lensPanel = $("wh-lens-panel");
  if (recordsPanel) recordsPanel.hidden = !recordsTab;
  if (indicatorsPanel) indicatorsPanel.hidden = tab !== "indicators";
  if (crosswalkPanel) crosswalkPanel.hidden = tab !== "crosswalk";
  if (methodPanel) methodPanel.hidden = tab !== "method";
  if (coveragePanel) coveragePanel.hidden = tab !== "coverage";
  if (v5Panel) v5Panel.hidden = tab !== "v5";
  if (lensPanel) lensPanel.hidden = tab !== "lens";
  whText("wh-tab-note", WH_TABS[tab] ?? WH_TABS.all);
  if (recordsTab) whRenderRows();
}

function whSetTab(tab) {
  if (!WH_TABS[tab]) return;
  state.whitehouse.tab = tab;
  whApplyTab();
  whRenderMetrics();
}

/* ---------------------------------------------------------------- */
/* Indicators, crosswalk and method panels                           */
/* ---------------------------------------------------------------- */

function whRenderIndicators() {
  const target = $("wh-indicators");
  if (!target) return;
  const rows = state.whitehouse.indicators;
  if (!rows) return;
  if (state.whitehouse.indicatorNote) whText("wh-indicator-note", state.whitehouse.indicatorNote);
  target.innerHTML = whTable(
    ["#", "QUALITATIVE INDICATOR", "WHAT IT ASKS", "PUBLISHED BASIS", "STATUS"],
    rows.map((row) => [
      `<b>${esc(whPad(row.n, 2))}</b>`,
      `<b>${esc(row.name)}</b>`,
      esc(row.prompt),
      esc(row.basis),
      `<span class="badge is-class">QUALITATIVE — NOT A SCORE</span>`,
    ]),
    "wh-indicator-table",
  );
}

function whRenderCrosswalk() {
  const target = $("wh-crosswalk");
  if (!target) return;
  const rows = state.whitehouse.crosswalk;
  if (!rows) return;
  whText("wh-crosswalk-period", `${rows.length} REQUESTED CATEGORIES`);
  target.innerHTML = whTable(
    ["#", "CATEGORY NAMED IN REQUEST", "PUBLISHED LEGAL BASIS", "STATUS FOUND", "NOTE"],
    rows.map((row, index) => [
      `<b>${esc(whPad(index + 1, 2))}</b>`,
      `<b>${esc(row.category)}</b>`,
      esc(row.basis),
      `<span class="badge ${whBadgeClass(row.status)}">${esc(row.status)}</span>`,
      esc(row.note),
    ]),
    "wh-crosswalk-table",
  );
}

function whMethodHtml(plan) {
  if (!plan) return `<div class="chain-empty">Research plan unavailable.</div>`;
  const steps = (plan.steps ?? []).map(([title, text]) => `<li><b>${esc(title)}</b> ${esc(text)}</li>`).join("");
  const workarounds = (plan.workarounds ?? []).map(([title, text]) => `<li><b>${esc(title)}</b> ${esc(text)}</li>`).join("");
  const limits = (plan.limits ?? []).map((line) => `<li>${esc(line)}</li>`).join("");
  return `<article class="wh-method-body">
    <div class="wh-method-head">
      <span class="mono-label">RESEARCH PLAN &middot; PUBLIC SOURCES ONLY &middot; PREVIEW</span>
      <h4>${esc(plan.title)}</h4>
      <p class="dossier-p">${esc(plan.summary ?? "")}</p>
    </div>
    <h5>Research plan — steps</h5>
    <ol class="dossier-list dossier-ordered wh-plan-list">${steps}</ol>
    <h5>Workarounds for missing public sources</h5>
    <ul class="dossier-list wh-plan-list">${workarounds}</ul>
    <h5>Why real-time White House anomaly monitoring is not possible from public information</h5>
    <ul class="dossier-list wh-limit-list">${limits}</ul>
  </article>`;
}

function whRenderMethod() {
  const target = $("wh-method");
  if (!target) return;
  target.innerHTML = whMethodHtml(state.whitehouse.research);
}

function whRenderCoverage() {
  const target = $("wh-coverage-proof");
  if (!target) return;
  const rows = state.whitehouse.promptCoverage;
  if (!rows) return;
  const built = rows.filter((row) => !/NOT DONE|NO PUBLIC RECORD FOUND/i.test(row.status)).length;
  whText("wh-coverage-period", `${rows.length} PROMPT ITEMS · ${built} ACCOUNTED · ${rows.length - built} GAP OR NOT DONE`);
  target.innerHTML = whTable(
    ["#", "ITEM FROM THE REQUEST", "WHERE IT IS HANDLED IN THIS TAB", "STATUS FOUND", "NOTE"],
    rows.map((row, index) => [
      `<b>${esc(whPad(index + 1, 2))}</b>`,
      `<b>${esc(row.item)}</b>`,
      esc(row.where),
      `<span class="badge ${whBadgeClass(row.status)}">${esc(row.status)}</span>`,
      esc(row.note),
    ]),
    "wh-coverage-table",
  );
}

/* ---------------------------------------------------------------- */
/* v5 control plane                                                  */
/* ---------------------------------------------------------------- */

function whRenderV5Status() {
  const v5 = state.whitehouse.v5;
  if (!v5) return;
  const live = state.whitehouse.live;
  const integrity = v5.integrity ?? {};
  const gates = state.whitehouse.v6 ? null : (v5.institutional_gates ?? []);
  const v6 = state.whitehouse.v6;
  whText("wh-v5-poll", live?.checked_at ? `${live.checked_at.slice(0, 19).replace("T", " ")} UTC` : "PENDING");
  whText("wh-v5-latency", v5.source_latency_ms_max == null ? "\u2014" : `${v5.source_latency_ms_max} ms max`);
  whText("wh-v5-reviewer", `${v5.reviewer?.state ?? "PENDING"} \u00b7 ${v5.reviewer?.assigned ?? "unassigned"}`);
  whText("wh-v5-integrity", `${integrity.state ?? "PENDING"} \u00b7 CHAIN ${integrity.chain_verified ? "OK" : "FAIL"} \u00b7 PARITY ${integrity.parity_ok ? "OK" : "FAIL"}`);
  whText("wh-v5-gates", v6 ? `${v6.gates_passed}/${v6.gates_total} v6 PASS` : `${gates.filter((gate) => gate.pass).length}/${gates.length} PASS`);
  whText("wh-auto-refresh", state.whitehouse.autoRefresh ? `ACTIVE \u00b7 EVERY ${state.whitehouse.refreshSeconds}s WHILE PAGE IS OPEN` : "NOT STARTED");
}

function whV5Html(v5) {
  const gates = v5.institutional_gates ?? [];
  const registry = v5.source_registry ?? [];
  const coverage = v5.coverage ?? {};
  const integrity = v5.integrity ?? {};
  const gatesPass = gates.filter((gate) => gate.pass).length;
  const summary = `<div class="wh-v5-summary">
    <article><span class="mono-label">L0 REPRESENTED</span><strong>${esc(coverage.L0?.pct ?? 0)}%</strong><p>${esc(coverage.L0?.count ?? 0)} / ${esc(coverage.L0?.total ?? 0)} records. Schema accounting, not proof.</p></article>
    <article><span class="mono-label">L1 SOURCE-BOUND</span><strong>${esc(coverage.L1?.pct ?? 0)}%</strong><p>${esc(coverage.L1?.count ?? 0)} / ${esc(coverage.L1?.total ?? 0)} records with allowed public sources and a content hash.</p></article>
    <article><span class="mono-label">L2 ADJUDICATED</span><strong>${esc(coverage.L2?.pct ?? 0)}%</strong><p>${esc(coverage.L2?.count ?? 0)} / ${esc(coverage.L2?.total ?? 0)} records with a court or agency action. Not truth proof.</p></article>
    <article><span class="mono-label">INSTITUTIONAL GATES</span><strong>${esc(gatesPass)} / ${esc(gates.length)}</strong><p>Fail-closed controls. A failed gate blocks the affected row.</p></article>
    <article><span class="mono-label">INTEGRITY PLANE</span><strong>${esc(integrity.state ?? "PENDING")}</strong><p>SHA-256 chain + preview XOR parity. External timestamp not collected.</p></article>
    <article><span class="mono-label">SOURCE REGISTRY</span><strong>${esc(registry.length)}</strong><p>Allowed public hosts. Live page fetch uses the allowlist only.</p></article>
  </div>`;

  const ladder = whTable(
    ["<b>LEVEL</b>", "<b>NAME</b>", "<b>MEANING</b>", "<b>ALLOWED CLAIM</b>"],
    (v5.claim_ladder ?? []).map((row) => [
      `<b>${esc(row.level)}</b>`,
      `<b>${esc(row.name)}</b>`,
      esc(row.meaning),
      esc(row.allowed_claim),
    ]),
    "wh-v5-table",
  );

  const coverageRows = ["L0", "L1", "L2", "L3"].map((level) => {
    const row = coverage[level] ?? {};
    return [
      `<b>${esc(level)}</b>`,
      `<b>${esc(row.count ?? 0)} / ${esc(row.total ?? 0)}</b>`,
      `<span class="badge ${level === "L3" || level === "L2" ? "is-open" : "is-clear"}">${esc(row.pct ?? 0)}%</span>`,
      esc(row.note ?? ""),
    ];
  });

  const registryTable = whTable(
    ["<b>HOST</b>", "<b>CLASS</b>", "<b>AUTHORITY</b>", "<b>ALLOWED</b>", "<b>MODE</b>", "<b>LIVE SOURCES</b>", "<b>RECORD REFS</b>"],
    registry.map((row) => [
      `<b>${esc(row.host)}</b>`,
      esc(row.source_class),
      esc(row.authority),
      `<span class="badge ${row.allowed ? "is-clear" : "is-overdue"}">${row.allowed ? "ALLOWLISTED" : "BLOCKED"}</span>`,
      esc(row.mode),
      esc((row.live_source_ids ?? []).join(", ") || "\u2014"),
      esc((row.record_ids ?? []).join(", ") || "\u2014"),
    ]),
    "wh-v5-table wh-v5-registry-table",
  );

  const boundaryTable = whTable(
    ["<b>PROMPT DEMAND</b>", "<b>v5 STATE</b>", "<b>CONTROL NOTE</b>"],
    (v5.boundary_lock ?? []).map((row) => [
      `<b>${esc(row.demand)}</b>`,
      `<span class="badge ${/NOT_COLLECTED|NOT_AUTHORIZED|NOT_CLAIMED|false|OMITTED/i.test(row.status) ? "is-overdue" : "is-class"}">${esc(row.status)}</span>`,
      esc(row.note),
    ]),
    "wh-v5-table",
  );

  const apiTable = whTable(
    ["<b>DATA NEED</b>", "<b>PUBLIC SOURCE / API</b>", "<b>v5 STATUS</b>", "<b>GATE</b>"],
    (v5.api_coverage ?? []).map((row) => [
      `<b>${esc(row.need)}</b>`,
      esc(row.source),
      `<span class="badge ${/NOT_AUTHORIZED|NOT_COLLECTED|ARCHIVAL/i.test(row.status) ? "is-open" : "is-class"}">${esc(row.status)}</span>`,
      esc(row.gate),
    ]),
    "wh-v5-table",
  );

  const raeTable = whTable(
    ["<b>STAGE</b>", "<b>IMPLEMENTATION</b>", "<b>GATE</b>", "<b>PREVIEW STATUS</b>"],
    (v5.rae_plane ?? []).map((row) => [
      `<b>${esc(row.stage)}</b>`,
      esc(row.implementation),
      esc(row.gate),
      `<span class="badge ${/NOT RUN|NOT_REQUIRED|LIMITED/i.test(row.preview_status) ? "is-open" : "is-class"}">${esc(row.preview_status)}</span>`,
    ]),
    "wh-v5-table",
  );

  const telemetryTable = whTable(
    ["<b>METRIC</b>", "<b>PURPOSE</b>", "<b>SLO / GATE</b>", "<b>CURRENT SNAPSHOT</b>"],
    (v5.telemetry_contract ?? []).map((row) => [
      `<b>${esc(row.metric)}</b>`,
      esc(row.purpose),
      esc(row.slo),
      esc(row.snapshot),
    ]),
    "wh-v5-table",
  );

  const eccTable = whTable(
    ["<b>FAMILY</b>", "<b>KNOWN PROPERTY</b>", "<b>TAB 11 ASSIGNMENT</b>", "<b>PREVIEW STATUS</b>"],
    (v5.ecc_plan ?? []).map((row) => [
      `<b>${esc(row.family)}</b>`,
      esc(row.property),
      esc(row.assignment),
      esc(row.preview_status),
    ]),
    "wh-v5-table",
  );

  const reviewTable = whTable(
    ["<b>ID</b>", "<b>AREA</b>", "<b>FINDING</b>", "<b>FIX APPLIED</b>"],
    (v5.code_review ?? []).map((row) => [
      `<b>${esc(row.id)}</b>`,
      `<b>${esc(row.area)}</b>`,
      esc(row.finding),
      esc(row.fix),
    ]),
    "wh-v5-table",
  );

  const operating = v5.operating_context ?? {};
  return `<article class="wh-v5-controls-body">
    <p class="dossier-foot"><b>${esc(v5.note ?? "")}</b> ${esc(v5.operating_context?.provenance ?? "")}.</p>
    ${summary}
    <h5>Claim ladder — what this tab can claim</h5>
    ${ladder}
    <h5>Three-level coverage — reported honestly, record-level in this preview</h5>
    ${whTable(["<b>LEVEL</b>", "<b>COUNT</b>", "<b>SHARE</b>", "<b>NOTE</b>"], coverageRows, "wh-v5-table")}
    <h5>Source registry and boundary lock</h5>
    ${registryTable}
    <h5>Prompt demand vs v5 boundary state</h5>
    ${boundaryTable}
    <h5>API coverage matrix — design validated, not live validated</h5>
    ${apiTable}
    <h5>Reverse API Engineering plane — contained workflow</h5>
    ${raeTable}
    <h5>Telemetry contract — OpenTelemetry-native design; preview does not export</h5>
    ${telemetryTable}
    <h5>ECC integrity assignment — integrity only, not truth authentication</h5>
    ${eccTable}
    <p class="dossier-foot"><b>ECC NOTE:</b> ${esc(integrity.ecc_note ?? "")} Chain head <code>${esc(integrity.chain_head ?? "—")}</code>. Parity <code>${esc(integrity.parity ?? "—")}</code>.</p>
    <h5>v5 operating context</h5>
    ${whTable(["<b>KEY</b>", "<b>VALUE</b>"], Object.entries(operating).map(([key, value]) => [`<b>${esc(key)}</b>`, esc(String(value))]), "wh-v5-table")}
    <h5>Code review fixes applied to tab 11</h5>
    ${reviewTable}
    <p class="dossier-foot"><b>ATTESTATION LIMIT:</b> ${esc(integrity.attestation_label ?? "Cryptographically chained provenance; not a truth attestation.")} <b>REVIEWER:</b> ${esc(v5.reviewer?.state ?? "PENDING")}. <b>DEPLOYMENT:</b> ${esc(v5.deployment ?? "BLOCKED")}.</p>
  </article>`;
}

function whRenderV5() {
  const target = $("wh-v5-controls");
  if (!target) return;
  const v5 = state.whitehouse.v5;
  if (!v5) return;
  whText("wh-v5-period", `${v5.status} \u00b7 INTEGRITY ${v5.integrity?.state ?? "PENDING"} \u00b7 PREVIEW ONLY`);
  target.innerHTML = whV5Html(v5);
  whRenderV5Status();
}

/* ---------------------------------------------------------------- */
/* v6 espionage lens                                                 */
/* ---------------------------------------------------------------- */

function whLensHtml(v6) {
  const gates = v6.acceptance_gates ?? [];
  const gatesPass = v6.gates_passed ?? gates.filter((gate) => gate.pass).length;
  const taxonomy = v6.peat24 ?? [];
  const states = v6.claim_states ?? [];
  const nonPublic = v6.non_public_lane ?? [];
  const objectives = [
    `${(v6.claim_states ?? []).filter((state) => state.code === "NO_PUBLIC_RECORD").reduce((sum, state) => sum + state.count, 0)}`,
    `${(v6.claim_states ?? []).filter((state) => state.code === "ALLEGED").reduce((sum, state) => sum + state.count, 0)}`,
    `${(v6.claim_states ?? []).filter((state) => state.code === "INVESTIGATED").reduce((sum, state) => sum + state.count, 0)}`,
    `${(v6.claim_states ?? []).filter((state) => state.code === "CHARGED").reduce((sum, state) => sum + state.count, 0)}`,
  ];
  const summary = `<div class="wh-v5-summary wh-lens-summary">
    <article><span class="mono-label">PEAT-24 TAXONOMY</span><strong>${esc(taxonomy.length)}</strong><p>Categories mapped to CI-20 indicators and a public source class. Shown one by one. No aggregate score.</p></article>
    <article><span class="mono-label">CLAIM STATES</span><strong>${esc(objectives[0])} / ${esc(objectives[1])} / ${esc(objectives[2])} / ${esc(objectives[3])}</strong><p>NO_PUBLIC_RECORD / ALLEGED / INVESTIGATED / CHARGED. No ADJUDICATED record in this fixture.</p></article>
    <article><span class="mono-label">V6 GATES</span><strong>${esc(gatesPass)} / ${esc(gates.length)}</strong><p>Fail-closed. The reviewer gate stays pending until a human reviewer is assigned.</p></article>
    <article><span class="mono-label">NON-PUBLIC LANE</span><strong>${esc(nonPublic.length)} LABELS</strong><p>Every field is labeled NOT_AUTHORIZED_NOT_INGESTED or NOT_COLLECTED. Nothing non-public is collected.</p></article>
    <article><span class="mono-label">INTERCEPTED CONTENT</span><strong>NEVER DISPLAYED</strong><p>Public court or agency records only. No decrypted conversations or SCIF sensors.</p></article>
    <article><span class="mono-label">RESEARCH PLAN</span><strong>8 STEPS</strong><p>Public-record method, seven workarounds and explicit limits for the v6 lens.</p></article>
  </div>`;

  const taxonomyTable = whTable(
    ["<b>CODE</b>", "<b>PEAT CATEGORY</b>", "<b>CI-20</b>", "<b>MINIMUM PUBLIC EVIDENCE</b>", "<b>DISQUALIFIER</b>", "<b>ANOMALIES IN LENS</b>"],
    taxonomy.map((row) => [
      `<b>${esc(row.code)}</b>`,
      `<b>${esc(row.name)}</b>`,
      esc((row.ci20 ?? []).map((n) => `I${whPad(n, 2)}`).join(", ")),
      esc(row.min_evidence),
      esc(row.disqualifier),
      esc((row.anomaly_ids ?? []).join(", ") || "\u2014"),
    ]),
    "wh-v5-table wh-peat-table",
  );

  const stateTable = whTable(
    ["<b>CLAIM STATE</b>", "<b>MEANING</b>", "<b>REQUIRED EVIDENCE</b>", "<b>RECORDS</b>"],
    states.map((row) => [
      `<span class="badge ${/^(CHARGED|ADJUDICATED)$/.test(row.code) ? "is-class" : /^(ALLEGED|INVESTIGATED|REPORTED_UNVERIFIED)$/.test(row.code) ? "is-open" : "is-overdue"}">${esc(row.code)}</span>`,
      esc(row.meaning),
      esc(row.required),
      `<b>${esc(row.count)}</b>`,
    ]),
    "wh-v5-table",
  );

  const nonPublicTable = whTable(
    ["<b>NON-PUBLIC LANE</b>", "<b>TRUE LABEL</b>", "<b>CONTROL</b>"],
    nonPublic.map((row) => [
      `<b>${esc(row.lane)}</b>`,
      `<span class="badge is-overdue">${esc(row.state)}</span>`,
      esc(row.detail),
    ]),
    "wh-v5-table",
  );

  const controlsTable = whTable(
    ["<b>CONTROL</b>", "<b>RULE</b>", "<b>STATE</b>"],
    (v6.controls ?? []).map((row) => [
      `<b>${esc(row.control)}</b>`,
      esc(row.rule),
      `<span class="badge ${/NOT_|NEVER|ABSENT/i.test(row.state) ? "is-overdue" : "is-clear"}">${esc(row.state)}</span>`,
    ]),
    "wh-v5-table",
  );

  const apiTable = whTable(
    ["<b>PEAT CATEGORY</b>", "<b>PUBLIC SOURCE BINDING</b>", "<b>V6 STATUS</b>"],
    (v6.api_coverage ?? []).map((row) => [
      `<b>${esc(row.peat)}</b>`,
      esc(row.binding),
      `<span class="badge ${/NOT_|ARCHIVAL/i.test(row.status) ? "is-open" : "is-class"}">${esc(row.status)}</span>`,
    ]),
    "wh-v5-table",
  );

  const telemetryTable = whTable(
    ["<b>METRIC</b>", "<b>PURPOSE</b>", "<b>GATE</b>", "<b>CURRENT SNAPSHOT</b>"],
    (v6.telemetry ?? []).map((row) => [
      `<b>${esc(row.metric)}</b>`,
      esc(row.purpose),
      esc(row.gate),
      esc(row.snapshot),
    ]),
    "wh-v5-table",
  );

  const scifTable = whTable(
    ["<b>SCIF FIELD</b>", "<b>ALLOWED</b>", "<b>FORBIDDEN</b>", "<b>STATE</b>"],
    (v6.scif_policy ?? []).map((row) => [
      `<b>${esc(row.field)}</b>`,
      esc(row.allowed),
      esc(row.forbidden),
      `<span class="badge ${/NOT_/.test(row.state) ? "is-overdue" : "is-class"}">${esc(row.state)}</span>`,
    ]),
    "wh-v5-table",
  );

  const plan = v6.research_plan ?? {};
  const planHtml = `<ol class="dossier-list dossier-ordered wh-plan-list">${(plan.steps ?? []).map(([title, text]) => `<li><b>${esc(title)}</b> ${esc(text)}</li>`).join("")}</ol>
    <h5>Workarounds for missing public data</h5>
    <ul class="dossier-list wh-plan-list">${(plan.workarounds ?? []).map(([title, text]) => `<li><b>${esc(title)}</b> ${esc(text)}</li>`).join("")}</ul>
    <h5>Limits</h5>
    <ul class="dossier-list wh-limit-list">${(plan.limits ?? []).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>`;

  return `<article class="wh-v5-controls-body">
    <p class="dossier-foot"><b>${esc(v6.note ?? "")}</b> <b>NON-PUBLIC LABEL RULE:</b> ${esc(v6.non_public_label ?? "")}</p>
    ${summary}
    <h5>PEAT-24 taxonomy — every category shown individually</h5>
    ${taxonomyTable}
    <h5>Espionage Claim State — alleged is not adjudicated</h5>
    ${stateTable}
    <h5>Non-public data lane — true labels, no exception</h5>
    ${nonPublicTable}
    <h5>Espionage-specific controls</h5>
    ${controlsTable}
    <h5>API coverage for espionage categories — design validated</h5>
    ${apiTable}
    <h5>Telemetry additions — preview snapshot</h5>
    ${telemetryTable}
    <h5>SCIF view — espionage public-record context</h5>
    ${scifTable}
    <h5>${esc(plan.title ?? "v6 research plan")}</h5>
    <p class="dossier-p">${esc(plan.summary ?? "")}</p>
    ${planHtml}
    <p class="dossier-foot"><b>${esc(v6.pdb_label ?? "")}</b> <b>DEPLOYMENT:</b> ${esc(v6.deployment ?? "BLOCKED_UNTIL_OWNER_SAYS_GO")}. <b>REVIEWER:</b> ${esc(v6.reviewer?.state ?? "PENDING_HUMAN_REVIEW")}.</p>
  </article>`;
}

function whRenderLens() {
  const target = $("wh-lens-controls");
  if (!target) return;
  const v6 = state.whitehouse.v6;
  if (!v6) return;
  whText("wh-lens-period", `${v6.taxonomy} \u00b7 ${v6.gates_passed}/${v6.gates_total} GATES \u00b7 ${v6.status} \u00b7 PREVIEW ONLY`);
  target.innerHTML = whLensHtml(v6);
  whRenderV5Status();
}

/* ---------------------------------------------------------------- */
/* Live source check                                                 */
/* ---------------------------------------------------------------- */

function whRenderLive() {
  const target = $("wh-live-sources");
  if (!target) return;
  const live = state.whitehouse.live;
  if (!live) return;
  whText("wh-live-period", live.all_live ? `ALL ${live.live_count}/${live.source_total} LIVE` : `${live.live_count}/${live.source_total} LIVE`);
  whText("wh-live-tag", live.all_live ? "PUBLIC PAGES LIVE" : `${live.live_count}/${live.source_total} LIVE`);
  whText(
    "wh-live-check",
    `${live.all_live ? "LIVE SOURCE CHECK" : "PARTIAL SOURCE CHECK"} · ${live.live_count}/${live.source_total} OFFICIAL PAGES ANSWERED · ${live.checked_at.slice(11, 19)} UTC · PUBLIC PAGES ONLY`,
  );
  target.innerHTML = live.sources.map((source) => `<article class="wh-source-card ${source.ok ? "is-live" : "is-down"}">
    <header>
      <span class="badge ${source.ok ? "is-clear" : "is-overdue"}">${source.ok ? "LIVE" : "UNREACHABLE"}</span>
      <b>${esc(source.short)}</b>
      <span class="wh-source-count">${esc(source.item_count)} links</span>
    </header>
    <p><strong>${esc(source.agency)}</strong></p>
    <p>${esc(source.role)}</p>
    <div class="wh-source-meta"><span>HTTP ${esc(source.http_status || "ERR")}</span><span>${esc(source.checked_at.slice(11, 19))} UTC</span><a href="${esc(source.url)}" target="_blank" rel="noopener">Open official page</a></div>
    ${source.ok && source.latest?.length ? `<ul class="wh-source-list">${source.latest.slice(0, 4).map((item) => `<li><a href="${esc(item.url)}" target="_blank" rel="noopener">${esc(item.title)}</a></li>`).join("")}</ul>` : `<p class="wh-source-error">${esc(source.error || "No links parsed from this page. The page may use a different layout.")}</p>`}
  </article>`).join("");
}

/* ---------------------------------------------------------------- */
/* Dossier                                                           */
/* ---------------------------------------------------------------- */

function whDerivedHtml(derived, record) {
  if (!derived) {
    return `<section class="wh-dossier-section"><h4 id="wh-sec-8">8. Derived data from source authority and v5 controls</h4><p class="dossier-p"><b>BLOCKED:</b> No derived gate data is available for this record. The record cannot pass the verification gate.</p></section>`;
  }
  const ladderRows = ["L0", "L1", "L2", "L3"].map((level) => {
    const row = derived.claim_ladder?.[level] ?? {};
    let detail = row.detail ?? "";
    if (level === "L1") detail += ` Sources: ${row.source_count ?? 0}; hosts: ${row.host_count ?? 0}.`;
    if (level === "L2") detail += ` Official refs: ${(row.official_action_refs ?? []).join(" | ") || "none"}.`;
    return [`<b>${esc(level)}</b>`, `<b>${esc(row.state ?? "UNKNOWN")}</b>`, esc(detail)];
  });
  const authority = derived.source_authority ?? {};
  const authorityRows = [
    ["<b>SOURCE AUTHORITY</b>", `<b>${esc(authority.label ?? "UNKNOWN")}</b>`],
    ["<b>PUBLIC SOURCES / HOSTS</b>", `<b>${esc(authority.source_count ?? 0)}</b> sources &middot; <b>${esc(authority.host_count ?? 0)}</b> hosts`],
    ["<b>ALLOWLIST</b>", `<span class="badge ${authority.all_allowlisted ? "is-clear" : "is-overdue"}">${authority.all_allowlisted ? "ALLOWLISTED" : "BLOCKED"}</span>`],
    ["<b>PRIMARY / SECONDARY</b>", `<b>${esc(authority.primary_count ?? 0)}</b> / <b>${esc(authority.secondary_count ?? 0)}</b>`],
    ["<b>NON-PUBLIC SOURCES</b>", `<b>${esc(authority.non_public_count ?? 0)}</b> — not authorized, not ingested`],
    ["<b>SOURCE CLASSES</b>", Object.entries(authority.classes ?? {}).map(([key, value]) => `${esc(key)}: <b>${esc(value)}</b>`).join(" &middot; ")],
    ["<b>HOSTS</b>", esc((authority.hosts ?? []).join(", ") || "none")],
  ];
  const boundaryRows = [
    ["<b>NON-PUBLIC SOURCES</b>", esc(derived.boundaries?.non_public_sources ?? "")],
    ["<b>DECRYPTED CONVERSATIONS</b>", esc(derived.boundaries?.decrypted_conversations ?? "")],
    ["<b>SCIF SENSORS</b>", esc(derived.boundaries?.scif_sensors ?? "")],
    ["<b>FAMILY LOCATION</b>", esc(derived.boundaries?.family_location ?? "")],
    ["<b>FUND LOCATIONS</b>", esc(derived.boundaries?.fund_locations ?? "")],
    ["<b>CLASSIFIED ACCESS</b>", `<b>${derived.boundaries?.classified_access ? "YES" : "NONE"}</b>`],
    ["<b>PDB CLEARANCE</b>", `<b>${derived.boundaries?.pdb_clearance ? "YES" : "NONE"}</b> &middot; PDB-style shell only`],
    ["<b>REGULATORY ANALYSIS</b>", esc(derived.boundaries?.regulatory_analysis ?? "")],
  ];
  const provenance = derived.provenance ?? {};
  const integrity = derived.integrity ?? {};
  const provenanceRows = [
    ["<b>ALGORITHM</b>", esc(provenance.algorithm ?? "")],
    ["<b>CONTENT HASH</b>", `<code>${esc(provenance.content_hash ?? "")}</code>`],
    ["<b>SNAPSHOT HASH</b>", `<code>${esc(provenance.snapshot_hash ?? "")}</code>`],
    ["<b>PREV HASH</b>", `<code>${esc(provenance.prev_hash ?? "")}</code>`],
    ["<b>CHAIN HASH</b>", `<code>${esc(provenance.chain_hash ?? "")}</code> &middot; link <b>${esc(provenance.chain_index ?? "—")}</b>`],
    ["<b>QUOTE HASH STATE</b>", esc(provenance.quote_hash_state ?? "")],
    ["<b>INTEGRITY STATE</b>", `<span class="badge ${integrity.state === "OK" ? "is-clear" : "is-overdue"}">${esc(integrity.state ?? "PENDING")}</span> chain ${integrity.chain_verified ? "OK" : "FAIL"} &middot; parity ${integrity.parity_ok ? "OK" : "FAIL"}`],
    ["<b>ECC ASSIGNMENT</b>", esc(integrity.ecc_assignment ?? "")],
    ["<b>ECC CODEC</b>", esc(integrity.ecc_codec ?? "")],
    ["<b>EXTERNAL TIMESTAMP</b>", esc(provenance.external_timestamp ?? "")],
    ["<b>ATTESTATION</b>", esc(provenance.attestation_label ?? "")],
  ];
  const quoteRows = (derived.quote_integrity?.quotes ?? []).map((quote) => [
    `<b>${esc(quote.id)}</b>`,
    `${esc(quote.date)} &middot; <b>${esc(quote.publisher)}</b>`,
    `<b>${esc(quote.text)}</b><br><span class="wh-quote-note">${esc(quote.note ?? "")}</span>`,
    `<code>${esc(String(quote.quote_hash ?? "").slice(0, 16))}&hellip;</code><br><span class="badge ${quote.hash_match ? "is-clear" : "is-overdue"}">${quote.hash_match ? "HASH MATCH" : "HASH MISMATCH"}</span>`,
    `<span class="badge ${quote.wording_checked ? "is-clear" : "is-overdue"}">${esc(quote.wording_check ?? "NOT CHECKED")}</span>`,
    `<a href="${esc(quote.url)}" target="_blank" rel="noopener">Open source</a>`,
  ]);
  const pdb = derived.pdb_shell ?? {};
  const sourceSummary = pdb.source_summary ?? {};
  const pdbLines = [
    `MASTER ADDENDUM DOSSIER — ${record.id}`,
    `HANDLING: ${pdb.handling ?? ""}`,
    pdb.clearance ?? "PDB CLEARANCE: NONE • PDB-STYLE SHELL ONLY",
    `BLUF: ${pdb.bluf ?? "No public record located."}`,
    `KEY JUDGMENTS: ${(pdb.key_judgments ?? []).join(" | ")}`,
    `CI-20 SNAPSHOT: ${pdb.ci20_snapshot ?? ""}`,
    `SOURCE SUMMARY: official ${sourceSummary.official_gov ?? 0} • congressional ${sourceSummary.congressional ?? 0} • court document ${sourceSummary.court_document ?? 0} • public transcript ${sourceSummary.public_transcript ?? 0} • public reporting ${sourceSummary.public_reporting ?? 0} • non-public ${sourceSummary.non_public ?? 0}`,
    `DISSENT/REBUTTAL: ${pdb.dissent_rebuttal ?? ""}`,
    `WHAT WOULD CHANGE ASSESSMENT: ${pdb.what_would_change ?? ""}`,
    `REVIEW: ${pdb.review ?? ""}`,
    `ACQUISITION: ${pdb.acquisition ?? ""}`,
  ];
  const operationalRows = [
    ["<b>RUN ID</b>", esc(derived.acquisition?.run_id ?? "")],
    ["<b>MODE</b>", esc(derived.acquisition?.mode ?? "")],
    ["<b>MODEL / COST</b>", `${esc(derived.acquisition?.model ?? "none")} / $${esc(Number(derived.acquisition?.cost_usd ?? 0).toFixed(2))}`],
    ["<b>HEAL STATUS</b>", esc(derived.acquisition?.heal_status ?? "")],
    ["<b>REVIEWER</b>", `${esc(derived.review?.reviewer ?? "unassigned")} &middot; <b>${esc(derived.review?.state ?? "PENDING")}</b>`],
    ["<b>REVIEW RULE</b>", esc(derived.review?.rule ?? "")],
    ["<b>SCHEMA UUID</b>", `<code>${esc(derived.identity?.schema_uuid ?? "")}</code>`],
    ["<b>SEQUENCE</b>", `<b>${esc(derived.identity?.id ?? record.id)}</b> &rarr; next <b>${esc(derived.identity?.next_id ?? "")}</b> &middot; ceiling ${esc(derived.identity?.ceiling === null ? "none" : derived.identity?.ceiling)} &middot; ${esc(derived.identity?.sequence_policy ?? "")}`],
    ["<b>CI-20 POLICY</b>", esc(derived.ci20?.policy ?? "")],
    ["<b>AGGREGATE GUILT SCORE</b>", `<b>${derived.ci20?.aggregate_guilt_score === null ? "NONE" : esc(derived.ci20?.aggregate_guilt_score)}</b>`],
  ];

  return `<section class="wh-dossier-section">
    <h4 id="wh-sec-8">8. Derived data from source authority and v5 controls</h4>
    <div class="wh-v5-record-banner ${derived.verification?.gate === "PASS" ? "is-pass" : "is-blocked"}">
      <span class="badge ${derived.verification?.gate === "PASS" ? "is-clear" : "is-overdue"}">${esc(derived.verification?.gate ?? "PENDING")}</span>
      <b>${esc(derived.verification?.label ?? "BLOCKED")}</b>
      <span>L1 <b>${esc(derived.claim_ladder?.L1?.state ?? "UNKNOWN")}</b> &middot; L2 <b>${esc(derived.claim_ladder?.L2?.state ?? "UNKNOWN")}</b> &middot; integrity <b>${esc(integrity.state ?? "PENDING")}</b></span>
    </div>
    <p class="dossier-p">This block is derived for this anomaly from the public source authority list. A gate pass means the record passed local public-source controls. It is not a truth verdict. The tab never claims L3 truth proof.</p>
    <h5>Claim ladder</h5>
    ${whTable(["<b>LEVEL</b>", "<b>STATE</b>", "<b>DETAIL</b>"], ladderRows, "wh-v5-table")}
    <h5>Source authority — derived from this record's public source list</h5>
    ${renderKv(authorityRows)}
    <h5>Boundary lock</h5>
    ${renderKv(boundaryRows)}
    <h5>Provenance and integrity</h5>
    ${renderKv(provenanceRows)}
    <h5>Public quote wording and hash check</h5>
    ${quoteRows.length ? whTable(["<b>ID</b>", "<b>DATE / PUBLISHER</b>", "<b>EXACT TEXT</b>", "<b>QUOTE HASH</b>", "<b>WORDING CHECK</b>", "<b>SOURCE</b>"], quoteRows, "wh-v5-table wh-quote-table") : `<p class="dossier-p">No quote is part of this record. No quote was invented.</p>`}
    <h5>Rebuttal and context</h5>
    <p class="dossier-p"><b>${esc(derived.rebuttal?.state ?? "")}:</b> ${esc(derived.rebuttal?.text ?? "")}</p>
    <h5>PDB-style shell — not a PDB; no clearance</h5>
    <pre class="wh-pdb-shell">${esc(pdbLines.join("\n"))}</pre>
    <h5>Acquisition, review and sequence</h5>
    ${renderKv(operationalRows)}
    <p class="dossier-foot"><b>PROVENANCE LIMIT:</b> ${esc(provenance.attestation_label ?? "Cryptographically chained provenance; not a truth attestation.")}</p>
  </section>`;
}

function whLensDossierHtml(record) {
  const lens = record.derived?.v6;
  if (!lens) {
    return `<section class="wh-dossier-section"><h4 id="wh-sec-9">9. POTUS Espionage Anomalies lens — PEAT-24</h4><p class="dossier-p"><b>BLOCKED:</b> No v6 lens data is available for this record.</p></section>`;
  }
  const state = lens.espionage_claim_state;
  const stateClass = /^(CHARGED|ADJUDICATED)$/.test(state) ? "is-class" : /^(ALLEGED|INVESTIGATED|REPORTED_UNVERIFIED)$/.test(state) ? "is-open" : "is-overdue";
  const categoryRows = (lens.category_details ?? []).map((cat) => [
    `<b>${esc(cat.code)}</b>`,
    `<b>${esc(cat.name)}</b>`,
    esc((cat.ci20 ?? []).map((n) => `I${whPad(n, 2)}`).join(", ")),
    `<span class="badge ${cat.source_bound ? "is-clear" : "is-overdue"}">${esc(cat.evidence_state)}</span><br><span class="wh-quote-note">Matched CI-20: ${esc((cat.matched_ci20 ?? []).map((n) => `I${whPad(n, 2)}`).join(", ") || "none")}</span>`,
    esc(cat.min_evidence),
    esc(cat.disqualifier),
  ]);
  const nonPublicRows = (lens.non_public_lane ?? []).map((row) => [
    `<b>${esc(row.lane)}</b>`,
    `<span class="badge is-overdue">${esc(row.state)}</span>`,
    esc(row.detail),
  ]);
  const sourceRows = [
    ["<b>ANOMALY / UUID</b>", `<b>${esc(lens.anomaly_id)}</b> &middot; <code>${esc(lens.uuid)}</code>`],
    ["<b>PEAT-24 CATEGORIES</b>", (lens.peat_categories ?? []).map((code) => `<b>${esc(code)}</b>`).join(" &middot; ") || "None — meta record"],
    ["<b>ESPIONAGE CLAIM STATE</b>", `<span class="badge ${stateClass}">${esc(state)}</span> <b>${esc(lens.claim_state_meaning)}</b>`],
    ["<b>CLAIM STATE NOTE</b>", esc(lens.claim_state_note)],
    ["<b>SUBJECT SCOPE</b>", esc(lens.subject_scope)],
    ["<b>EVIDENCE GATE</b>", `<b>${esc(lens.evidence_gate?.state)}</b>`],
    ["<b>OFFICIAL ACTION REFS</b>", (lens.official_action_refs ?? []).map((ref) => `<b>${esc(ref)}</b>`).join("<br>") || "None in this record"],
    ["<b>REBUTTAL / CONTEXT</b>", esc(lens.rebuttal_context?.text ?? "")],
    ["<b>SEARCH LOG</b>", `<b>${esc(lens.search_log?.state)}</b> &middot; ${esc(lens.search_log?.searched_at)} &middot; ${esc(lens.search_log?.sources_checked)} public sources &middot; ${esc(lens.search_log?.note)}`],
    ["<b>INTERCEPTED CONTENT</b>", `<b>${esc(lens.boundaries?.intercepted_content)}</b> &middot; decrypted conversations: <b>${esc(lens.boundaries?.decrypted_conversations)}</b>`],
    ["<b>FAMILY SCOPE</b>", `family location: <b>${esc(lens.boundaries?.family_location)}</b> &middot; family private comms: <b>${esc(lens.boundaries?.family_private_comms)}</b>`],
    ["<b>NON-PUBLIC SOURCES</b>", `<b>${esc(lens.boundaries?.non_public_sources)}</b> &middot; fund locations: <b>${esc(lens.boundaries?.location_of_funds)}</b>`],
    ["<b>ESPIONAGE LABEL CONTROL</b>", `<b>${esc(lens.espionage_label?.state)}</b> &middot; ${esc(lens.espionage_label?.note)}`],
    ["<b>AUDIT HASH</b>", `<code>${esc(lens.audit_hash)}</code>`],
  ];
  const allegation = lens.allegation_statement
    ? `<p class="dossier-p"><b>PUBLIC ALLEGATION STATEMENT:</b> ${esc(lens.allegation_statement)}</p>`
    : `<p class="dossier-p"><b>PUBLIC ALLEGATION STATEMENT:</b> None. The state is ${esc(state)}.</p>`;
  const quotes = (lens.quoted_public_statement ?? []).map((quote) => `<li><b>${esc(quote.date)} &middot; ${esc(quote.publisher)}:</b> &ldquo;${esc(quote.text)}&rdquo; <a href="${esc(quote.url)}" target="_blank" rel="noopener">Source</a></li>`).join("");
  const financial = (lens.financial_disclosure_refs ?? []).map((ref) => `<li>${esc(ref.label)}</li>`).join("");
  const pdb = lens.pdb_shell_v6 ?? {};
  const pdbLines = [
    pdb.heading ?? `MASTER ADDENDUM DOSSIER — ${lens.anomaly_id} (ESPIONAGE LENS)`,
    `HANDLING: ${pdb.handling ?? ""}`,
    pdb.clearance ?? "PDB CLEARANCE: NONE • PDB-STYLE SHELL ONLY",
    `BLUF: ${pdb.bluf ?? ""}`,
    `PEAT-24 CATEGORIES: ${pdb.categories ?? ""}`,
    `ESPIONAGE CLAIM STATE: ${pdb.claim_state ?? ""}`,
    `CI-20 SNAPSHOT: ${pdb.ci20_snapshot ?? ""}`,
    `KEY JUDGMENTS: ${(pdb.key_judgments ?? []).join(" | ")}`,
    `SOURCE SUMMARY: ${pdb.source_summary ?? ""}`,
    `INTERCEPTED CONTENT: ${pdb.intercepted_content ?? ""}`,
    `FAMILY PRIVATE COMMS: ${pdb.family_private_comms ?? ""}`,
    `FUND LOCATION: ${pdb.fund_location ?? ""}`,
    `DISSENT/REBUTTAL: ${pdb.dissent_rebuttal ?? ""}`,
    `WHAT WOULD CHANGE ASSESSMENT: ${pdb.what_would_change ?? ""}`,
    `REVIEW: ${pdb.review ?? ""}`,
    `ACQUISITION: ${pdb.acquisition ?? ""}`,
  ];

  return `<section class="wh-dossier-section">
    <h4 id="wh-sec-9">9. POTUS Espionage Anomalies lens — PEAT-24</h4>
    <div class="wh-v5-record-banner ${lens.acceptance?.pass ? "is-pass" : "is-blocked"}">
      <span class="badge ${stateClass}">${esc(state)}</span>
      <b>${esc(lens.acceptance?.label ?? "LENS GATE BLOCKED")}</b>
      <span>PEAT-24: <b>${esc((lens.peat_categories ?? []).join(", ") || "none")}</b> &middot; evidence: <b>${esc(lens.evidence_gate?.state ?? "")}</b></span>
    </div>
    ${allegation}
    ${renderKv(sourceRows)}
    <h5>PEAT-24 categories for this anomaly — public evidence gate</h5>
    ${categoryRows.length ? whTable(["<b>CODE</b>", "<b>CATEGORY</b>", "<b>CI-20 MAP</b>", "<b>EVIDENCE STATE</b>", "<b>MINIMUM PUBLIC EVIDENCE</b>", "<b>DISQUALIFIER</b>"], categoryRows, "wh-v5-table") : `<p class="dossier-p">No PEAT-24 category applies to this meta record.</p>`}
    <h5>Non-public data lane — labeled, not collected</h5>
    ${whTable(["<b>NON-PUBLIC FIELD</b>", "<b>TRUE LABEL</b>", "<b>CONTROL</b>"], nonPublicRows, "wh-v5-table")}
    ${quotes ? `<h5>Quoted public statement — transcript only</h5><ul class="dossier-list">${quotes}</ul>` : `<p class="dossier-foot"><b>QUOTED PUBLIC STATEMENT:</b> None in this record. No quote is invented.</p>`}
    ${financial ? `<h5>Financial disclosure references</h5><ul class="dossier-list">${financial}</ul>` : `<p class="dossier-foot"><b>FINANCIAL DISCLOSURE REFS:</b> None in this record.</p>`}
    <h5>Espionage PDB-style brief shell — not a PDB; no clearance</h5>
    <pre class="wh-pdb-shell">${esc(pdbLines.join("\n"))}</pre>
    <p class="dossier-foot"><b>${esc(pdbLabel(record))}</b></p>
  </section>`;
}

function pdbLabel() {
  return "PDB-style presentation shell. Not a PDB. No classified access. Espionage categories are analytic labels, not findings.";
}

function whDossierHtml(payload) {
  const record = payload.record;
  const plan = payload.research_plan;
  const crosswalk = payload.crosswalk ?? [];
  const indicatorRows = record.indicator_rows ?? [];
  const counts = record.indicator_counts ?? { exists: 0, not_verifiable: 0, not_found: 0, not_applicable: 0, total: 20 };
  const statusClass = whBadgeClass(record.status);

  const metaRows = [
    ["<b>RECORD ID</b>", `<b>${esc(record.id)}</b>`],
    ["<b>STATUS LABEL</b>", `<span class="badge ${statusClass}">${esc(record.status)}</span>`],
    ["<b>EVIDENCE LEVEL</b>", esc(record.evidence)],
    ["<b>THREAD</b>", esc(record.thread_label)],
    ["<b>DATE</b>", esc(record.date)],
    ["<b>SUBJECTS</b>", esc(record.subjects)],
    ["<b>PLACE</b>", esc(record.place)],
    ["<b>ADDRESS UNDER REVIEW</b>", esc(payload.address)],
    ["<b>DATA AS OF</b>", `${esc(payload.report_date ?? "")} — checked against the cited public sources`],
    ["<b>NON-PUBLIC SOURCES</b>", "Not accessed. Public documents and public official pages only."],
    ["<b>INDICATOR SUMMARY</b>", `<b>${esc(counts.exists)}</b> rows with a public record &middot; <b>${esc(counts.not_verifiable)}</b> not publicly verifiable &middot; <b>${esc(counts.not_found)}</b> no public record found &middot; <b>${esc(counts.not_applicable)}</b> not applicable &middot; 20 rows total. No row is a score.`],
    ["<b>PREVIEW</b>", esc(payload.preview)],
    ["<b>RECORD HASH</b>", `<code>${esc(payload.hash)}</code>`],
  ];

  const evidenceRows = (record.evidence_list ?? []).map((line, index) => [
    `<b>${esc(whPad(index + 1, 2))}</b>`,
    esc(line),
  ]);
  const pendingRows = (record.pending ?? []).map((line) => `<li>${esc(line)}</li>`).join("");
  const gapRows = (record.gaps ?? []).map((line) => `<li><b>${esc(line)}</b></li>`).join("");

  const indicatorTable = whTable(
    ["#", "QUALITATIVE INDICATOR", "WHAT IT ASKS", "STATE FOR THIS RECORD", "NOTE"],
    indicatorRows.map((row) => [
      `<b>${esc(whPad(row.n, 2))}</b>`,
      `<b>${esc(row.name)}</b>`,
      esc(row.prompt),
      `<span class="badge ${whStateClass(row.state)}">${esc(row.state)}</span>`,
      esc(row.note),
    ]),
    "wh-indicator-table",
  );

  const crosswalkTable = whTable(
    ["#", "CATEGORY NAMED IN REQUEST", "PUBLISHED LEGAL BASIS", "STATUS FOUND", "NOTE"],
    crosswalk.map((row, index) => [
      `<b>${esc(whPad(index + 1, 2))}</b>`,
      `<b>${esc(row.category)}</b>`,
      esc(row.basis),
      `<span class="badge ${whBadgeClass(row.status)}">${esc(row.status)}</span>`,
      esc(row.note),
    ]),
    "wh-crosswalk-table",
  );

  const sourceRows = (record.sources ?? []).map((source) => [
    `<b>${esc(source.label)}</b>`,
    `<a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.url)}</a>`,
  ]);

  const jump = `<nav class="wh-jump" aria-label="Dossier sections">
    <button type="button" data-wh-jump="wh-sec-1">1 &middot; Brief &amp; status</button>
    <button type="button" data-wh-jump="wh-sec-2">2 &middot; Evidence</button>
    <button type="button" data-wh-jump="wh-sec-3">3 &middot; Pending &amp; gaps</button>
    <button type="button" data-wh-jump="wh-sec-4">4 &middot; 20 indicators</button>
    <button type="button" data-wh-jump="wh-sec-5">5 &middot; Requested categories</button>
    <button type="button" data-wh-jump="wh-sec-6">6 &middot; Sources</button>
    <button type="button" data-wh-jump="wh-sec-7">7 &middot; Method</button>
    <button type="button" data-wh-jump="wh-sec-8">8 &middot; Derived v5 data</button>
    <button type="button" data-wh-jump="wh-sec-9">9 &middot; Espionage lens</button>
  </nav>`;

  return `<article class="wh-dossier-body">
    <div class="wh-dossier-head">
      <div class="wh-dossier-mark"><span class="wh-dossier-tag">${esc(payload.preview)}</span> RECORD ${esc(record.id)} &middot; ${esc(record.thread_label)} &middot; 1600 PENNSYLVANIA AVENUE NW</div>
      <h3 class="wh-dossier-subject">${esc(record.title)}</h3>
      <div class="wh-dossier-sub">${esc(record.evidence)} &middot; ${esc(record.date)} &middot; ${esc(record.status)}</div>
    </div>

    <div class="wh-dossier-meta">${renderKv(metaRows)}</div>

    ${jump}

    <section class="wh-dossier-section">
      <h4 id="wh-sec-1">1. Official paragraph brief and status label</h4>
      ${(record.paragraphs ?? []).map((line) => `<p class="dossier-p">${esc(line)}</p>`).join("")}
      <p class="dossier-foot"><b>THREAD NOTE:</b> ${esc(record.thread_extra ?? "")}</p>
    </section>

    <section class="wh-dossier-section">
      <h4 id="wh-sec-2">2. Core public evidence</h4>
      ${evidenceRows.length ? whTable(["#", "CORE PUBLIC EVIDENCE"], evidenceRows, "wh-evidence-table") : `<p class="dossier-p">No public evidence record was found for this item.</p>`}
    </section>

    <section class="wh-dossier-section">
      <h4 id="wh-sec-3">3. Pending or disputed points, and gaps</h4>
      <h5>Pending or disputed points</h5>
      <ul class="dossier-list wh-pending-list">${pendingRows || "<li>None listed.</li>"}</ul>
      <h5>Gaps — what this record cannot show</h5>
      <ul class="dossier-list wh-gap-list">${gapRows || "<li>None listed.</li>"}</ul>
    </section>

    <section class="wh-dossier-section">
      <h4 id="wh-sec-4">4. All 20 qualitative indicator rows for this record</h4>
      <p class="dossier-p">${esc(payload.indicator_note)}</p>
      ${indicatorTable}
      <p class="dossier-foot">Each row is a prompt from published federal guidance. A state that reads PUBLIC RECORD EXISTS means a cited public document addresses the indicator in some way. It is not a finding that the indicator shows wrongdoing. A state that reads NO PUBLIC RECORD FOUND is a gap in the public record.</p>
    </section>

    <section class="wh-dossier-section">
      <h4 id="wh-sec-5">5. Master addendum — every category named in the request</h4>
      <p class="dossier-p">This is the full category crosswalk for the request, shown inside every dossier so no category is dropped. The published legal basis stays in place. A status of NO PUBLIC RECORD FOUND is a limit of the public record, not proof that no conduct occurred and not a finding of innocence.</p>
      ${crosswalkTable}
    </section>

    <section class="wh-dossier-section">
      <h4 id="wh-sec-6">6. Source links</h4>
      ${sourceRows.length ? whTable(["SOURCE", "LINK"], sourceRows, "wh-source-table") : `<p class="dossier-p">No public source exists for this item.</p>`}
      <p class="dossier-foot">Every link opens an official page or a published document. A link proves the document exists; it does not prove every claim made about it.</p>
    </section>

    <section class="wh-dossier-section">
      <h4 id="wh-sec-7">7. Method note for this record</h4>
      <p class="dossier-p">${esc(plan?.summary ?? "")}</p>
      <p class="dossier-foot"><b>PREVIEW ONLY — NOT DEPLOYED.</b> ${esc(payload.note)}</p>
    </section>

    ${whDerivedHtml(record.derived, record)}
    ${whLensDossierHtml(record)}
  </article>`;
}

function whRenderDossier(reveal = false) {
  const target = $("wh-dossier");
  if (!target) return;
  const id = state.whitehouse.selected;
  if (!id) {
    whText("wh-period", "NO RECORD SELECTED");
    return;
  }
  const payload = state.whitehouse.cache.get(id);
  if (!payload) return;
  whText("wh-period", `${payload.id} · ${payload.record.evidence} · ${payload.preview}`);
  target.innerHTML = whDossierHtml(payload);
  if (reveal && window.matchMedia("(max-width: 900px)").matches) {
    $("wh-dossier-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function whLoadDossier(id, force = false, reveal = false) {
  if (!id) return;
  const cached = state.whitehouse.cache.get(id);
  if (!force && cached) {
    whRenderDossier(reveal);
    return;
  }
  const token = (state.whitehouse.dossierToken ?? 0) + 1;
  state.whitehouse.dossierToken = token;
  state.whitehouse.dossierLoading = true;
  const target = $("wh-dossier");
  if (!cached && target) target.innerHTML = `<div class="chain-empty">Assembling the source-grounded dossier for ${esc(id)}&hellip;</div>`;
  try {
    const response = await fetch(`/api/whitehouse-records?id=${encodeURIComponent(id)}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.whitehouse.cache.set(id, payload);
    if (state.whitehouse.selected === id && state.whitehouse.dossierToken === token) whRenderDossier(reveal);
  } catch (error) {
    if (state.whitehouse.selected === id && state.whitehouse.dossierToken === token && target && !cached) {
      target.innerHTML = `<div class="chain-empty">Dossier unavailable: ${esc(error.message)}</div>`;
    }
  } finally {
    if (state.whitehouse.dossierToken === token) state.whitehouse.dossierLoading = false;
  }
}

function whSelect(id) {
  const serial = whSerial(id);
  if (!serial) return;
  const normalized = `WH-${whPad(serial, 4)}`;
  state.whitehouse.selected = normalized;
  const url = new URL(window.location.href);
  url.searchParams.set("whv", normalized);
  url.hash = "whitehouse";
  window.history.replaceState(null, "", url);
  const share = $("wh-share");
  const input = $("wh-permalink");
  if (share) share.hidden = false;
  if (input) input.value = whPermalink(normalized);
  whStatus("");
  whRenderRows();
  whLoadDossier(normalized, true, true);
}

/* ---------------------------------------------------------------- */
/* Load batches and metadata                                         */
/* ---------------------------------------------------------------- */

async function whLoadBatch(batchIndex = 1) {
  if (state.whitehouse.loading) return;
  const index = Math.max(1, Math.floor(Number(batchIndex) || 1));
  if (index > 1 && state.whitehouse.allLoaded) return;
  state.whitehouse.loading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  let payload = null;
  try {
    const response = await fetch(`/api/whitehouse-records?batch=${index}&t=${Date.now()}`, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    whText("wh-stream", `SOURCE UNREACHABLE · ${String(error.message).toUpperCase()}`);
  } finally {
    clearTimeout(timeout);
    state.whitehouse.loading = false;
  }
  if (!payload || !Array.isArray(payload.records)) return;

  const seen = new Set(state.whitehouse.rows.map((row) => row.id));
  const added = payload.records.filter((row) => !seen.has(row.id));
  state.whitehouse.rows = [...state.whitehouse.rows, ...added];
  state.whitehouse.batch = Math.max(state.whitehouse.batch, index);
  state.whitehouse.total = payload.total ?? state.whitehouse.rows.length;
  state.whitehouse.allLoaded = Boolean(payload.all_loaded);
  state.whitehouse.live = payload.live_sources ?? state.whitehouse.live;
  state.whitehouse.indicators = payload.indicators ?? state.whitehouse.indicators;
  state.whitehouse.indicatorNote = payload.indicator_note ?? state.whitehouse.indicatorNote;
  state.whitehouse.crosswalk = payload.crosswalk ?? state.whitehouse.crosswalk;
  state.whitehouse.research = payload.research_plan ?? state.whitehouse.research;
  state.whitehouse.promptCoverage = payload.prompt_coverage ?? state.whitehouse.promptCoverage;
  state.whitehouse.v5 = payload.v5 ?? state.whitehouse.v5;
  state.whitehouse.v6 = payload.v6 ?? state.whitehouse.v6;
  state.whitehouse.reportDate = payload.report_date ?? state.whitehouse.reportDate;
  whPopulateLensFilters();

  const pageY = window.scrollY;
  whRenderRows();
  whRenderMetrics();
  whRenderLive();
  if (state.whitehouse.indicators) whRenderIndicators();
  if (state.whitehouse.crosswalk) whRenderCrosswalk();
  if (state.whitehouse.research) whRenderMethod();
  if (state.whitehouse.promptCoverage) whRenderCoverage();
  whRenderV5Status();
  if (state.whitehouse.v5) whRenderV5();
  if (state.whitehouse.v6) whRenderLens();
  whApplyTab();
  if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo(0, pageY);
}

function whStartAutoRefresh() {
  if (state.whitehouse.autoRefresh) return;
  const seconds = state.whitehouse.refreshSeconds || 30;
  state.whitehouse.autoRefresh = window.setInterval(() => {
    if (document.hidden || state.whitehouse.loading) return;
    if (!whViewVisible()) return;
    whLoadBatch(1);
  }, seconds * 1000);
  whText("wh-auto-refresh", `ACTIVE \u00b7 EVERY ${seconds}s WHILE PAGE IS OPEN`);
}

function whStart() {
  if (state.whitehouse.started) return;
  state.whitehouse.started = true;
  const pending = whFromLocation();
  const batch = pending ? Math.ceil(pending / WH_BATCH_SIZE) : 1;
  state.whitehouse.tab = "all";
  whApplyTab();
  whStartAutoRefresh();
  whLoadBatch(batch).then(() => {
    if (state.whitehouse.selected) whLoadDossier(state.whitehouse.selected, false, false);
  });
}

/* ---------------------------------------------------------------- */
/* Export and copy                                                   */
/* ---------------------------------------------------------------- */

async function whCopyPermalink() {
  const id = state.whitehouse.selected;
  const input = $("wh-permalink");
  if (!id || !input) return;
  const value = input.value || whPermalink(id);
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
  whStatus(copied ? "Permalink copied — opening it selects this record." : "The browser blocked the copy; the permalink above is selected, copy it from there.");
}

function whExportBatch() {
  const rows = state.whitehouse.rows;
  if (!rows.length) {
    whStatus("The register has not loaded yet; nothing to export.");
    return;
  }
  try {
    const payload = {
      format: "omega.whitehouse.records.batch/1",
      preview: "PREVIEW ONLY — NOT DEPLOYED",
      exported_at: new Date().toISOString(),
      address: "1600 Pennsylvania Avenue NW, Washington, DC",
      batch: state.whitehouse.batch,
      total: state.whitehouse.total,
      loaded: rows.length,
      source: new URL("/api/whitehouse-records?batch=1", window.location.origin).toString(),
      live_sources: state.whitehouse.live ?? null,
      indicators: state.whitehouse.indicators ?? null,
      indicator_note: state.whitehouse.indicatorNote ?? "",
      crosswalk: state.whitehouse.crosswalk ?? null,
      research_plan: state.whitehouse.research ?? null,
      v5: state.whitehouse.v5 ?? null,
      v6: state.whitehouse.v6 ?? null,
      note: "Source-grounded public-record ledger. No live White House source, no non-public ingestion, no decrypted conversations, no invented quotes, no numeric FBI score. Gaps are marked NO PUBLIC RECORD FOUND or NOT PUBLICLY VERIFIABLE. v5/v6 controls are a source-bound gate, not proof. Non-public fields are labeled and not collected.",
      records: rows,
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-whitehouse-batch-${state.whitehouse.batch || 1}.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    whStatus(`Exported batch ${state.whitehouse.batch || 1} — ${rows.length} records.`);
  } catch (error) {
    whStatus(`Batch export failed: ${error.message}.`);
  }
}

function whExportDossier() {
  const id = state.whitehouse.selected;
  const payload = id ? state.whitehouse.cache.get(id) : null;
  if (!payload) {
    whStatus("The dossier is still assembling; try again once it has rendered.");
    return;
  }
  try {
    const file = JSON.parse(JSON.stringify(payload));
    file.export = {
      format: "omega.whitehouse.records.export/1",
      preview: "PREVIEW ONLY — NOT DEPLOYED",
      exported_at: new Date().toISOString(),
      permalink: whPermalink(id),
      source: new URL(`/api/whitehouse-records?id=${encodeURIComponent(id)}`, window.location.origin).toString(),
    };
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `integrity-desk-${id}-whitehouse-dossier.json`;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    whStatus(`Exported ${id} — brief, 20 indicator rows, categories, sources and gaps.`);
  } catch (error) {
    whStatus(`Export failed: ${error.message}.`);
  }
}

/* ---------------------------------------------------------------- */
/* Events and boot                                                   */
/* ---------------------------------------------------------------- */

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-wh-jump]")) {
    const section = document.getElementById(event.target.closest("[data-wh-jump]").dataset.whJump);
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const tabButton = event.target.closest("[data-wh-tab]");
  if (tabButton && tabButton.closest("#wh-tabs, #view-whitehouse")) {
    whSetTab(tabButton.dataset.whTab);
    return;
  }
  const rowButton = event.target.closest("[data-wh-row]");
  if (rowButton) {
    whSelect(rowButton.dataset.whRow);
    return;
  }
  if (event.target.closest("#wh-top")) {
    $("view-whitehouse")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (event.target.closest("#wh-copy")) {
    whCopyPermalink();
    return;
  }
  if (event.target.closest("#wh-export")) {
    whExportDossier();
    return;
  }
  if (event.target.closest("#wh-batch-export")) {
    whExportBatch();
    return;
  }
  if (event.target.closest("#wh-next-batch")) {
    if (!state.whitehouse.allLoaded) whLoadBatch(state.whitehouse.batch + 1);
    return;
  }
  const viewButton = event.target.closest("[data-view]");
  if (viewButton && viewButton.dataset.view === "whitehouse") whStart();
});

function whPopulateLensFilters() {
  const v6 = state.whitehouse.v6;
  if (!v6) return;
  const peat = $("wh-peat-filter");
  const claim = $("wh-claim-filter");
  if (peat && peat.dataset.ready !== "1") {
    peat.innerHTML = `<option value="">All PEAT-24 categories</option>${(v6.peat24 ?? []).map((row) => `<option value="${esc(row.code)}">${esc(row.code)} \u2014 ${esc(row.name)}</option>`).join("")}`;
    peat.dataset.ready = "1";
    peat.value = state.whitehouse.peatFilter || "";
  }
  if (claim && claim.dataset.ready !== "1") {
    claim.innerHTML = `<option value="">All espionage claim states</option>${(v6.claim_states ?? []).map((row) => `<option value="${esc(row.code)}">${esc(row.code)} (${esc(row.count)})</option>`).join("")}`;
    claim.dataset.ready = "1";
    claim.value = state.whitehouse.claimFilter || "";
  }
}

$("wh-search")?.addEventListener("input", (event) => {
  state.whitehouse.query = event.target.value;
  if (!["all", "SCIF", "FINANCIAL"].includes(state.whitehouse.tab)) state.whitehouse.tab = "all";
  whApplyTab();
  whRenderMetrics();
});

$("wh-peat-filter")?.addEventListener("change", (event) => {
  state.whitehouse.peatFilter = event.target.value;
  if (!["all", "SCIF", "FINANCIAL"].includes(state.whitehouse.tab)) state.whitehouse.tab = "all";
  whApplyTab();
  whRenderMetrics();
});

$("wh-claim-filter")?.addEventListener("change", (event) => {
  state.whitehouse.claimFilter = event.target.value;
  if (!["all", "SCIF", "FINANCIAL"].includes(state.whitehouse.tab)) state.whitehouse.tab = "all";
  whApplyTab();
  whRenderMetrics();
});

$("wh-permalink")?.addEventListener("focus", (event) => {
  event.target.select();
  event.target.scrollLeft = 0;
});

const pendingWh = whFromLocation();
if (pendingWh) {
  if (window.location.hash !== "#whitehouse") {
    if (typeof switchView === "function") switchView("whitehouse");
    else window.location.hash = "whitehouse";
  }
  state.whitehouse.selected = `WH-${whPad(pendingWh, 4)}`;
  const share = $("wh-share");
  const input = $("wh-permalink");
  if (share) share.hidden = false;
  if (input) input.value = whPermalink(state.whitehouse.selected);
}

if (window.location.hash === "#whitehouse") {
  if (typeof switchView === "function") switchView("whitehouse");
  whStart();
} else if (pendingWh) {
  whStart();
}
