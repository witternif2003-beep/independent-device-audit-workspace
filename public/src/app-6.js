/* ---------------------------------------------------------------- */
/* Live anomaly watch: source-attributed rows (render layer)         */
/* ---------------------------------------------------------------- */

state.anomaly = state.anomaly ?? {
  snapshot: null,
  rows: [],
  filters: { query: "", severity: "", signal: "" },
  started: false,
  sourceHandle: null,
  poll: null,
  failures: 0,
  checkedAt: 0,
};

const SIGNAL_LABELS = {
  RANSOMWARE_USE_KNOWN: "Known ransomware use",
  KEV_DUE_OVERDUE: "Overdue",
  KEV_DUE_SOON: "Due within 14 days",
  EPSS_HIGH: "EPSS 10%+",
  EPSS_ELEVATED: "EPSS 1%+",
  FORENSIC_TRIAGE_REQUIRED: "Forensic triage",
  NEWLY_ADDED: "Newly added",
};

/* The addendum's controls, reproduced as requirements rather than results.
 * None is deployed here, and no exercise outcome from the narrative is
 * claimed: each row states the real status of this desk. */
const ADDENDUM_64_REQUIREMENTS = [
  {
    id: "VECTOR 12",
    control: "SmartNIC firmware hijack",
    requirement:
      "Verify a signed hardware-root-of-trust hash in the FPGA eFuse before the SmartNIC is enabled; power down the PCIe slot on mismatch.",
    status: "NOT APPLIED",
    gap: "No SmartNIC, FPGA, eFuse attestation or CPLD kill-switch exists in this deployment.",
  },
  {
    id: "VECTOR 34",
    control: "SGX side-channel / Plundervolt",
    requirement:
      "Reject out-of-spec voltage at a hardware regulator and run the enclave with oblivious RAM so cache-timing leaks reveal no access pattern.",
    status: "NOT APPLIED",
    gap: "No SGX enclave, controlled VRM or ORAM is present.",
  },
  {
    id: "VECTOR 56",
    control: "Insider threat / HSM coercion",
    requirement:
      "Limit smart-card PIN attempts to three, then zeroize the ML-DSA key, crypto-shred the local ledger and signal central command.",
    status: "NOT APPLIED",
    gap: "No HSM, smart card, zeroization path or central-command link exists here.",
  },
  {
    id: "GSP",
    control: "Global synchronization / MMR",
    requirement:
      "Send a local Merkle root and a zk-SNARK every 15 minutes; verify the proof and append the root to a global Merkle Mountain Range.",
    status: "NOT IMPLEMENTED",
    gap: "No uplink, zk circuit, Merkle Mountain Range or central aggregator is connected.",
  },
  {
    id: "GORGON",
    control: "Predictive eBPF sentinel",
    requirement:
      "Baseline expected syscalls, detect anomalous execve and file-open sequences, and block egress at XDP before data leaves.",
    status: "NOT ATTACHED",
    gap: "No eBPF sensor, Tetragon policy, ML model or XDP filter is loaded.",
  },
  {
    id: "SUSTAIN 1",
    control: "Biometric heartbeat lock",
    requirement:
      "Require a continuous biometric pulse for the dual-control session; wipe volatile key shards when the pulse stops.",
    status: "NOT PRESENT",
    gap: "No biometric sensor or dual-control key ceremony exists.",
  },
  {
    id: "SUSTAIN 2",
    control: "RF Faraday caging",
    requirement:
      "Detect unauthorized RF inside the room, sever room power and trigger a localized crypto-shred.",
    status: "NOT PRESENT",
    gap: "No RF sensor, room power control or crypto-shred path exists.",
  },
  {
    id: "SUSTAIN 3",
    control: "Thermite dead-man switch",
    requirement:
      "Destroy optical media after a breach if the administrative override is not entered within 30 seconds.",
    status: "NOT PRESENT",
    gap: "No breach sensor, override or destructive control exists in this deployment.",
  },
];

function setAnomalyText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function pct(value) {
  return `${(Number(value) * 100).toFixed(1)}%`;
}

function anomalyFiltered() {
  const query = (state.anomaly.filters.query ?? "").trim().toLowerCase();
  const severity = state.anomaly.filters.severity ?? "";
  const signal = state.anomaly.filters.signal ?? "";
  return state.anomaly.rows.filter((row) => {
    if (severity && row.severity !== severity) return false;
    if (signal && !row.signals.some((entry) => entry.code === signal)) return false;
    if (!query) return true;
    const haystack = [
      row.cve_id,
      row.vendor,
      row.product,
      row.title,
      row.action,
      ...row.signals.map((entry) => `${entry.code} ${SIGNAL_LABELS[entry.code] ?? ""}`),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

function renderAnomalyMetrics() {
  const snapshot = state.anomaly.snapshot;
  if (!snapshot) return;
  setAnomalyText("anomaly-count", snapshot.summary.anomalies);
  setAnomalyText("anomaly-critical", snapshot.summary.critical);
  setAnomalyText("anomaly-recipients", snapshot.summary.recipients);
  setAnomalyText("anomaly-catalog", snapshot.source.catalog_version);
  setAnomalyText("anomaly-source-version", `KEV ${snapshot.source.catalog_version} · EPSS ${snapshot.source.epss.ok ? "live" : "unavailable"}`);
  setAnomalyText("nav-anomaly-count", snapshot.summary.anomalies);
  setAnomalyText("coverage-domestic-count", `${snapshot.coverage.domestic} OFFICES`);
  setAnomalyText("coverage-intl-count", `${snapshot.coverage.international} POSTS`);

  const age = Math.max(0, Math.round((Date.now() - Date.parse(snapshot.generated_at)) / 1000));
  setAnomalyText("anomaly-check", age <= 20 ? "LIVE · SOURCE CHECKED" : `LAST CHECK ${age}s AGO`);
}

function renderAnomalyTick() {
  const snapshot = state.anomaly.snapshot;
  if (!snapshot) return;
  const checked = state.anomaly.checkedAt || Date.parse(snapshot.generated_at);
  const age = Math.max(0, Math.round((Date.now() - checked) / 1000));
  setAnomalyText(
    "anomaly-tick",
    age > 25 ? `STALE · LAST CHECK ${age}s AGO` : `LIVE CHECK / ${Math.round(snapshot.tick_ms / 1000)}s · SEQ ${snapshot.seq}`,
  );
}

function renderAnomalyList() {
  const target = $("anomaly-list");
  if (!target) return;
  const rows = anomalyFiltered();
  setAnomalyText("anomaly-filter-count", `${rows.length} / ${state.anomaly.rows.length}`);
  const empty = $("anomaly-empty");
  if (empty) empty.hidden = rows.length > 0;

  target.innerHTML = rows
    .map((row) => {
      const signals = row.signals
        .map(
          (entry) =>
            `<span class="badge ${SEVERITY_CLASS[row.severity] ?? "is-quiet"}">${esc(SIGNAL_LABELS[entry.code] ?? entry.code)}</span>`,
        )
        .join("");
      const epss =
        row.epss === null
          ? "EPSS unscored"
          : `EPSS ${pct(row.epss.score)}${
              row.epss.percentile === null ? "" : ` · ${Math.round(Number(row.epss.percentile) * 100)}th pct`
            }`;
      const due =
        row.days_to_due < 0
          ? `${Math.abs(row.days_to_due)}d overdue`
          : row.days_to_due === 0
            ? "due today"
            : `${row.days_to_due}d to due`;
      const cveUrl = `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(row.cve_id)}`;
      const epssUrl = `https://api.first.org/data/v1/epss?cve=${encodeURIComponent(row.cve_id)}`;
      return `<article class="anomaly-card">
        <div class="anomaly-card-top">
          <span class="badge ${SEVERITY_CLASS[row.severity] ?? "is-quiet"}">${esc(row.severity)}</span>
          <code>${esc(row.cve_id)}</code>
          <span class="anomaly-due">${esc(due)} · ${esc(row.due_date)}</span>
        </div>
        <h3>${esc(row.vendor)} — ${esc(row.product)}</h3>
        <p class="anomaly-title">${esc(row.title)}</p>
        <div class="anomaly-signals">${signals}</div>
        <p class="anomaly-action"><strong>Action</strong> ${esc(row.action)}</p>
        <div class="anomaly-source">
          ${esc(epss)} ·
          <a href="${esc(cveUrl)}" target="_blank" rel="noreferrer">NVD</a> ·
          <a href="${esc(epssUrl)}" target="_blank" rel="noreferrer">EPSS</a> ·
          source fields only
        </div>
      </article>`;
    })
    .join("");
}

function renderAnomalySignals() {
  const select = $("anomaly-signal");
  if (!select || !state.anomaly.snapshot) return;
  const current = select.value;
  const codes = [...new Set(state.anomaly.rows.flatMap((row) => row.signals.map((entry) => entry.code)))].sort();
  select.innerHTML =
    '<option value="">All signals</option>' +
    codes
      .map((code) => `<option value="${esc(code)}">${esc(SIGNAL_LABELS[code] ?? code)}</option>`)
      .join("");
  if (codes.includes(current)) select.value = current;
}

function renderCoverage() {
  const snapshot = state.anomaly.snapshot;
  if (!snapshot) return;
  const chip = (entry) =>
    `<span class="coverage-chip" title="${esc(entry.scope)} · ${esc(entry.region)}"><b>${esc(entry.id)}</b>${esc(entry.label)}</span>`;
  const domestic = $("coverage-domestic");
  const international = $("coverage-intl");
  if (domestic) domestic.innerHTML = snapshot.coverage.domestic_offices.map(chip).join("");
  if (international) international.innerHTML = snapshot.coverage.international_posts.map(chip).join("");
}

function renderRequirements() {
  const target = $("control-requirements");
  if (!target) return;
  target.innerHTML = ADDENDUM_64_REQUIREMENTS.map(
    (row) => `<div class="control-row">
      <div class="control-id"><b>${esc(row.id)}</b><span>${esc(row.control)}</span></div>
      <div class="control-body">
        <p>${esc(row.requirement)}</p>
        <span>${esc(row.gap)}</span>
      </div>
      <span class="badge is-overdue">${esc(row.status)}</span>
    </div>`,
  ).join("");
}

function renderAnomalySource() {
  const snapshot = state.anomaly.snapshot;
  if (!snapshot) return;
  const target = $("anomaly-source");
  if (!target) return;
  const source = snapshot.source;
  target.innerHTML = renderKv([
    ["Authority", `<a href="${esc(source.feed)}" target="_blank" rel="noreferrer">CISA KEV</a>`, "is-good"],
    ["Catalog", `${esc(source.catalog_version)} · released ${esc(source.catalog_released)}`],
    ["Replay window", `${esc(source.replay_window)} newest advisories`],
    [
      "EPSS",
      source.epss.ok
        ? `${esc(source.epss.scored)} scored · <a href="${esc(source.epss.source)}" target="_blank" rel="noreferrer">FIRST.org</a>`
        : `unavailable — ${esc(source.epss.error ?? "no response")}`,
      source.epss.ok ? "is-good" : "is-warn",
    ],
    ["Collection", "None connected — no SIGINT, intercept or office sensor", "is-warn"],
    ["Recipients", `${esc(snapshot.coverage.domestic)} domestic · ${esc(snapshot.coverage.international)} international · public labels only`],
    ["Desk thresholds", "EPSS 10% high, 1% elevated · KEV due 14 days · newly added 7 days"],
    ["Derived here", "Severity, ordering and action text only; every input is a source field"],
  ]);
}

function renderAnomalyAll() {
  renderAnomalyMetrics();
  renderAnomalyTick();
  renderAnomalySignals();
  renderAnomalyList();
  renderCoverage();
  renderRequirements();
  renderAnomalySource();
  renderOfficeDirectory();
}
