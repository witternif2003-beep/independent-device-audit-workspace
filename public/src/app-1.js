const $ = (id) => document.getElementById(id);
const ESCAPE = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ESCAPE[ch]);
const tickTime = (seq) => new Date(seq * 3000).toISOString().slice(11, 19);
const shortHash = (value, head = 10, tail = 6) =>
  typeof value === "string" && value.length > head + tail ? `${value.slice(0, head)}\u2026${value.slice(-tail)}` : String(value ?? "");

const STATUS_CLASS = { CLEARED: "is-clear", OPEN: "is-open", OVERDUE: "is-overdue" };
const SEVERITY_CLASS = { CRITICAL: "is-critical", HIGH: "is-open", MEDIUM: "is-open", LOW: "is-quiet", UNSCORED: "is-quiet" };

const state = {
  records: [],
  quarantine: [],
  snapshot: null,
  authority: null,
  connected: false,
  telemetryTimer: null,
  clockTimer: null,
};

/* ---------------------------------------------------------------- */
/* Rendering helpers                                                 */
/* ---------------------------------------------------------------- */

function renderKv(rows) {
  return `<dl class="kv-grid">${rows
    .map(
      ([label, value, tone]) =>
        `<div class="kv-row"><dt>${esc(label)}</dt><dd class="${tone ? esc(tone) : ""}">${value}</dd></div>`,
    )
    .join("")}</dl>`;
}

function renderStatusProfile(target, entries, total) {
  const denominator = total || 1;
  target.innerHTML = entries
    .map(([label, count, kind]) => {
      const pct = Math.round((count / denominator) * 100);
      return `<div class="status-row">
        <span class="status-name">${esc(label)}</span>
        <span class="status-track"><span class="status-fill ${kind}" style="width:${pct}%"></span></span>
        <span class="status-total">${count}</span>
      </div>`;
    })
    .join("");
}

function renderMetrics() {
  const counts = { CLEARED: 0, OPEN: 0, OVERDUE: 0, ransomware: 0 };
  for (const record of state.records) {
    counts[record.disposition?.status ?? "OPEN"] += 1;
    if (record.ransomware_use === "Known") counts.ransomware += 1;
  }
  $("stat-records").textContent = state.records.length;
  $("stat-open").textContent = counts.OPEN;
  $("stat-overdue").textContent = counts.OVERDUE;
  $("stat-ransomware").textContent = counts.ransomware;

  renderStatusProfile(
    $("status-profile"),
    [
      ["CLEARED", counts.CLEARED, ""],
      ["OPEN", counts.OPEN, "is-degraded"],
      ["OVERDUE", counts.OVERDUE, "is-fail"],
    ],
    state.records.length,
  );

  const classes = { SERVER: 0, ENDPOINT: 0, NETWORK: 0, IOT: 0 };
  for (const record of state.records) classes[record.hardware_class] = (classes[record.hardware_class] ?? 0) + 1;
  renderStatusProfile(
    $("class-profile"),
    Object.entries(classes).map(([name, count]) => [name, count, ""]),
    state.records.length,
  );

  $("nav-seal-count").textContent = state.records.length;
  $("nav-queue-count").textContent = state.quarantine.length;
}

function renderStream() {
  const body = $("stream-body");
  const empty = $("stream-empty");
  if (!state.records.length) {
    body.innerHTML = "";
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  body.innerHTML = state.records
    .slice(0, 40)
    .map(
      (record) => `<tr data-seq="${record.seq}" tabindex="0">
        <td class="cell-mono">${esc(tickTime(record.seq))}</td>
        <td class="cell-mono"><b>${esc(record.cve_id)}</b></td>
        <td><span class="cell-title"><strong>${esc(record.product)}</strong><span>${esc(record.vendor)}</span></span></td>
        <td><span class="badge is-class">${esc(record.hardware_class)}</span></td>
        <td><span class="badge ${SEVERITY_CLASS[record.disposition?.severity] ?? ""}">${esc(record.disposition?.severity ?? "UNSCORED")}</span></td>
        <td><span class="badge ${STATUS_CLASS[record.disposition?.status] ?? ""}">${esc(record.disposition?.status ?? "OPEN")}</span></td>
        <td class="cell-mono">${esc(shortHash(record.seal, 8, 6))}</td>
      </tr>`,
    )
    .join("");
}

function renderQuarantine() {
  const list = $("quarantine-list");
  if (!state.quarantine.length) {
    list.innerHTML = `<div class="chain-empty">No rejections observed in this window.</div>`;
    return;
  }
  list.innerHTML = state.quarantine
    .slice(-6)
    .reverse()
    .map((item) => {
      const proof = item.proof
        ? `checked <b>${esc(item.proof.check)}</b> &rarr; ${item.proof.accepted ? "accepted" : "refused"}`
        : "refused";
      return `<div class="quarantine-item">
        <span class="q-code"><b>${esc(item.code)}</b>${esc(item.probe ?? "")}</span>
        <p>${esc(item.detail ?? "")}<br><span style="color:#9c8b82">seq ${esc(item.seq)} \u00b7 ${esc(item.rejected_at ?? "")}</span></p>
        <span class="q-proof">${proof}</span>
      </div>`;
    })
    .join("");
}

function renderChain() {
  const target = $("chain-list");
  if (!state.records.length) {
    target.innerHTML = `<div class="chain-empty">Waiting for the first sealed packet.</div>`;
    return;
  }
  target.innerHTML = state.records
    .slice(0, 12)
    .map(
      (record) => `<div class="chain-row">
        <b>#${esc(String(record.seq).slice(-6))}</b>
        <span>${esc(record.cve_id)}</span>
        <span class="chain-seal">${esc(record.seal)}</span>
        <span class="chain-tag">${esc(shortHash(record.record_hash, 6, 4))}</span>
      </div>`,
    )
    .join("");
}

function renderHeader() {
  const integrity = state.snapshot?.integrity;
  const pill = $("integrity-pill");
  const label = $("integrity-label");
  if (integrity) {
    pill.classList.toggle("is-valid", integrity.score === 100);
    pill.classList.toggle("is-invalid", integrity.score !== 100);
    label.textContent = `VALIDATION ${integrity.score}/100 \u00b7 ${state.records.length} PACKETS`;
    $("notice-title").textContent = `Live authority feed \u00b7 ${state.records.length} validated packets`;
    $("notice-body").textContent =
      "Every rendered packet passed HMAC source authentication, the strict schema, an FEC frame round trip and an ML-DSA-65 seal. Rejected packets are held in the quarantine lane.";
    $("notice-tag").textContent = "STREAMING";
  }
  const streamPill = $("stream-pill");
  streamPill.classList.toggle("is-connected", state.connected);
  streamPill.classList.toggle("is-disconnected", !state.connected);
  $("stream-label").textContent = state.connected ? "AUTHORITY STREAM LIVE" : "STREAM RECONNECTING";
}
