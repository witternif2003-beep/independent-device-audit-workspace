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
  mesh: { meta: new Map(), full: new Map(), rollup: null, transport: null, quarantine: [], selected: null, started: false, source: null, poll: null },
};

/* ---------------------------------------------------------------- */
/* Rendering helpers                                                 */
/* ---------------------------------------------------------------- */

/* ---------------------------------------------------------------- */
/* Field mesh: 56 nodes                                             */
/* ---------------------------------------------------------------- */

const BAND_TONE = { GUARDED: "", WATCH: "is-watch", ELEVATED: "is-elevated", CRITICAL: "is-critical" };

const compactRow = (node) => [
  node.office_id,
  node.station,
  node.region,
  node.state,
  node.packet?.cve_id ?? node.cve,
  node.disposition ? node.disposition.status : null,
  node.score,
  node.band,
  node.disposition ? node.disposition.epss : null,
  node.disposition ? node.disposition.declared_exposure : null,
  node.checks?.fec ?? node.fec,
  node.checks?.signature ?? node.signature,
  (node.packet?.evidence_digest ?? node.digest ?? "").slice(0, 12),
  node.seq,
];

function meshNodes() {
  return [...state.mesh.meta.values()];
}

function filteredMesh() {
  const query = ($("mesh-search")?.value ?? "").trim().toLowerCase();
  const region = $("mesh-region")?.value ?? "";
  const nodeState = $("mesh-band")?.value ?? "";
  return meshNodes()
    .filter((node) => {
      if (region && node.region !== region) return false;
      if (nodeState && node.state !== nodeState) return false;
      if (!query) return true;
      return `${node.office_id} ${node.station} ${node.region} ${node.cve} ${node.status ?? ""}`.toLowerCase().includes(query);
    })
    .sort((a, b) => a.office_id.localeCompare(b.office_id));
}

function renderMeshMetrics() {
  const rollup = state.mesh.rollup;
  if (!rollup) return;
  $("mesh-sealed").textContent = rollup.sealed;
  $("mesh-quarantined").textContent = rollup.quarantined;
  $("mesh-mean").textContent = rollup.mean_score === null ? "\u2014" : rollup.mean_score;
  $("mesh-exposure").textContent = rollup.declared_exposure;
  $("mesh-count").textContent = `${filteredMesh().length} / ${rollup.offices}`;
  $("nav-mesh-count").textContent = rollup.sealed;
  const transport = state.mesh.transport;
  $("mesh-tick").textContent = transport
    ? `SSE / ${Math.round(transport.tick_ms / 1000)}s TICK \u00b7 SEQ ${transport.seq}`
    : "AWAITING STREAM";
}

function renderMeshGrid() {
  const nodes = filteredMesh();
  const grid = $("mesh-grid");
  grid.innerHTML = nodes.length
    ? nodes
        .map((node) => {
          const quarantined = node.state === "QUARANTINED";
          const selected = state.mesh.selected === node.office_id;
          const badge = quarantined
            ? `<span class="badge is-overdue">QUARANTINED</span>`
            : `<span class="badge ${STATUS_CLASS[node.status] ?? "is-quiet"}">${esc(node.status ?? "")}</span>`;
          return `<button class="mesh-node${quarantined ? " is-q" : ""}${selected ? " is-selected" : ""}" type="button" data-office="${esc(node.office_id)}" aria-pressed="${selected}">
            <span class="mesh-node-top"><span class="mesh-node-id">${esc(node.office_id)}</span><span class="mesh-node-score">${quarantined ? "\u2014" : esc(node.score)}</span></span>
            <span class="mesh-node-city">${esc(node.station)}</span>
            <span class="mesh-node-cve">${esc(quarantined ? "frame did not decode" : node.cve)}</span>
            <span class="band-bar"><i class="${BAND_TONE[node.band] ?? ""}" style="width:${quarantined ? 100 : node.score}%"></i></span>
            <span class="mesh-node-meta">${badge}<span>${quarantined ? "NO SCORE" : esc(node.band ?? "")}</span></span>
          </button>`;
        })
        .join("")
    : `<div class="chain-empty">No node matches this filter.</div>`;
  renderMeshMetrics();
}

function renderMeshRegions() {
  const regions = state.mesh.rollup?.regions ?? [];
  const target = $("mesh-regions");
  if (!regions.length) {
    target.innerHTML = `<div class="chain-empty">Awaiting the mesh stream\u2026</div>`;
    return;
  }
  target.innerHTML = renderKv(
    regions.map((region) => [
      region.region,
      `<code>${region.sealed}/${region.offices}</code> sealed \u00b7 mean ${region.mean_score ?? "\u2014"} \u00b7 ${region.overdue} overdue`,
      region.quarantined ? "is-warn" : "is-good",
    ]),
  );
}

function renderMeshQuarantine() {
  const items = state.mesh.quarantine ?? [];
  $("mesh-quarantine").innerHTML = items.length
    ? items
        .map(
          (item) => `<div class="quarantine-item">
            <div class="q-code"><b>${esc(item.code)}</b>${esc(item.office_id)} \u00b7 ${esc(item.station)}</div>
            <p>${esc(item.detail)} Rejected at seq ${esc(item.seq)}${item.simulated_impairment ? " \u00b7 injected burst" : ""}.</p>
            <div class="q-proof">${esc(item.proof.check)}<br>injected <b>${esc(item.proof.injected_bit_errors)}</b> \u00b7 residual <b>${esc(item.proof.residual_errors)}</b></div>
          </div>`,
        )
        .join("")
    : `<div class="chain-empty">No refusals in this tick.</div>`;
}

function selectMeshNode(id) {
  state.mesh.selected = id;
  renderMeshGrid();
  renderMeshDetail();
}

function renderMeshDetail() {
  const id = state.mesh.selected;
  if (!id) return;
  const full = state.mesh.full.get(id);
  const meta = state.mesh.meta.get(id);
  const node = full ?? meta;
  if (!node) return;
  $("mesh-detail-period").textContent = `${id} \u00b7 SEQ ${node.seq}`;
  if (!full) {
    $("mesh-detail").innerHTML = `<div class="chain-empty">Loading the sealed packet for ${esc(id)}\u2026</div>`;
    loadMesh().then(renderMeshDetail);
    return;
  }
  const quarantined = full.state === "QUARANTINED";
  $("mesh-detail").innerHTML = `
    <div class="mesh-detail-title"><strong>${esc(full.station)}</strong><span class="badge ${quarantined ? "is-overdue" : "is-clear"}">${esc(full.state)}</span></div>
    <p class="mesh-detail-note">Exercise profile: ${esc(full.profile.join(" \u00b7 "))}. Declared platform families only \u2014 not an asset inventory.</p>
    <div class="mesh-detail-grid">
      ${renderKv([
        ["Packet", `<code>${esc(full.packet.cve_id)}</code>`],
        ["Vendor / product", esc(`${full.packet.vendor} \u2014 ${full.packet.product}`)],
        ["Class", esc(full.packet.hardware_class)],
        ["Added / due", esc(`${full.packet.date_added} \u2192 ${full.packet.due_date}`)],
        ["Ransomware use", esc(full.packet.ransomware_use)],
        ["Evidence digest", `<code>${esc(full.packet.evidence_digest.slice(0, 32))}\u2026</code>`],
      ])}
      ${renderKv([
        ["Derived status", quarantined ? "not scored" : `<span class="badge ${STATUS_CLASS[full.disposition.status] ?? "is-quiet"}">${esc(full.disposition.status)}</span>`],
        ["Severity (desk)", quarantined ? "\u2014" : esc(full.disposition.severity)],
        ["EPSS", quarantined ? "\u2014" : esc(full.disposition.epss === null ? "unscored" : full.disposition.epss)],
        ["EPSS percentile", quarantined ? "\u2014" : esc(full.disposition.epss_percentile ?? "\u2014")],
        ["Days remaining", quarantined ? "\u2014" : esc(full.disposition.days_remaining)],
        ["Declared exposure", quarantined ? "\u2014" : esc(full.disposition.declared_exposure)],
        ["Score / band", quarantined ? "withheld" : `${esc(full.score)} \u00b7 ${esc(full.band)}`],
      ])}
    </div>
    <h3>Gate results</h3>
    ${renderKv([
      ["FEC", `<code>${esc(full.checks.fec_family)}</code>`, full.checks.fec ? "is-good" : "is-bad"],
      ["Frame", `${esc(full.checks.fec_frame_bytes)} B \u00b7 injected ${esc(full.checks.fec_injected)} \u00b7 corrected ${esc(full.checks.fec_corrected)}`, ""],
      ["ML-DSA-65", full.checks.signature ? "seal verified" : "refused", full.checks.signature ? "is-good" : "is-bad"],
      ["Signature", `<code>${esc(full.seal.signature_prefix)}\u2026</code>`],
    ])}
    <p class="mesh-detail-note">This packet is one live CISA KEV advisory routed to this node. It is not evidence about any office's hardware.</p>`;
}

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

function renderFabric() {
  const snapshot = state.snapshot;
  if (!snapshot) return;
  const { integrity, ledger, storage, pqc } = snapshot;

  $("fec-grid").innerHTML = renderKv([
    ["Family", `<code>${esc(integrity.frames_checked ? "LDPC(512,256,sparse-6,7)" : "LDPC")}</code>`],
    ["Frames checked", `${integrity.frames_checked}`],
    ["Corrected bits", `${integrity.bit_errors_corrected}`],
    ["Injected per packet", "2\u20134"],
    ["Decoder", "hard decision bit-flipping, threshold 3"],
  ]);

  $("storage-grid").innerHTML = renderKv([
    ["Scheme", `<code>${esc(storage.family)}</code>`],
    ["Shards", `${storage.data_shards} data + ${storage.parity_shards} parity`],
    ["Erased in proof", `${storage.erased}`],
    ["Recovered", storage.ok ? "byte-identical" : "mismatch", storage.ok ? "is-good" : "is-bad"],
    ["Object lock", "declared in infra/terraform \u2014 not applied", "is-warn"],
  ]);

  $("pqc-grid").innerHTML = renderKv([
    ["Seal signature", `<code>${esc(pqc.keys.algorithm)}</code> / ${esc(pqc.keys.standard)}`],
    ["Signature bytes", `${esc(pqc.keys.public_key_bytes ? 3309 : 0)}`],
    ["Key mode", esc(pqc.keys.mode)],
    ["Public fingerprint", `<code>${esc(pqc.keys.public_key_fingerprint)}</code>`],
    ["Handshake", `${esc(pqc.algorithm)} \u00b7 ${esc(pqc.standard)}`],
    ["Ciphertext bytes", `${pqc.ciphertext_bytes}`],
    ["Round trip", pqc.roundtrip_ok ? "shared secret matched" : "mismatch", pqc.roundtrip_ok ? "is-good" : "is-bad"],
  ]);

  $("ledger-grid").innerHTML = renderKv([
    ["Height", `${ledger.height}`],
    ["Epoch", `${ledger.epoch} \u00b7 ${ledger.epoch_length} records`],
    ["Latest seal", `<code>${esc(shortHash(ledger.latest_seal, 18, 10))}</code>`],
    ["Acceptance", `${ledger.acceptance_rate}%`, ledger.acceptance_rate > 95 ? "is-good" : "is-warn"],
    ["Accepted / rejected", `${ledger.accepted_in_epoch} / ${ledger.rejected_in_epoch}`],
    ["Signatures", `${integrity.signatures} ML-DSA-65`, "is-good"],
  ]);
  $("ledger-epoch-label").textContent = `EPOCH ${ledger.epoch}`;
}

function renderAuthority() {
  const authority = state.authority;
  const panel = $("authority-panel");
  const stateLabel = $("authority-state");
  if (!authority) {
    panel.innerHTML = `<div class="chain-empty">Authority feed not reachable from this session.</div>`;
    stateLabel.textContent = "UNAVAILABLE";
    return;
  }
  const live = authority.state === "LIVE_AUTHORITY_REACHABLE";
  stateLabel.textContent = live ? "LIVE FEED REACHABLE" : "SNAPSHOT FALLBACK";
  panel.innerHTML = renderKv([
    ["Publisher", esc(authority.publisher)],
    ["Feed", `<code>${esc(authority.feed)}</code>`],
    ["Catalog version", `${esc(authority.live_version ?? authority.snapshot_version)} ${live ? "" : "(snapshot)"}`],
    ["Released", esc(authority.live_released ?? authority.snapshot_released)],
    ["Entries", `${esc(authority.live_count ?? authority.snapshot_count)}`],
    [
      "Drift vs snapshot",
      authority.drift === null ? "unknown" : `${authority.drift} new advisory${authority.drift === 1 ? "" : "ies"} on the feed`,
      authority.drift === 0 ? "is-good" : "is-warn",
    ],
    ["EPSS enrichment", authority.epss?.ok ? `${authority.epss.scored} CVEs scored by FIRST` : `unavailable (${esc(authority.epss?.error ?? "no data")})`, authority.epss?.ok ? "is-good" : "is-warn"],
  ]);
  $("side-catalog").textContent = authority.publisher ?? "CISA KEV";
  $("side-version").textContent = `catalog ${authority.snapshot_version ?? ""} \u00b7 ${authority.snapshot_count ?? 0} entries`;
}

/* ---------------------------------------------------------------- */
/* Data plumbing                                                     */
/* ---------------------------------------------------------------- */

function mergeRecords(records) {
  const seen = new Map(state.records.map((record) => [record.seq, record]));
  for (const record of records) seen.set(record.seq, record);
  state.records = [...seen.values()].sort((a, b) => b.seq - a.seq).slice(0, 60);
}

function applySnapshot(snapshot) {
  state.snapshot = snapshot;
  state.quarantine = snapshot.quarantine ?? [];
  mergeRecords(snapshot.records ?? []);
  renderHeader();
  renderMetrics();
  renderStream();
  renderQuarantine();
  renderFabric();
  renderChain();
  $("footer-time").textContent = `LIVE \u00b7 ${new Date(snapshot.generated_at).toISOString().slice(11, 19)} UTC`;
}

function pushUpdate(payload) {
  if (payload.ledger) state.snapshot = { ...(state.snapshot ?? {}), ledger: payload.ledger, integrity: payload.integrity, metrics: payload.metrics };
  if (payload.record) {
    mergeRecords([payload.record]);
    renderStream();
    renderMetrics();
    renderFabric();
    renderChain();
    const row = document.querySelector(`tr[data-seq="${payload.record.seq}"]`);
    if (row) row.classList.add("is-new");
  }
  renderHeader();
}

function pushQuarantine(item) {
  state.quarantine = [...state.quarantine, item].slice(-20);
  renderQuarantine();
  renderMetrics();
  toast(`${item.code} at seq ${item.seq} \u2014 quarantined`, "bad");
}

function connect() {
  if (!("EventSource" in window)) return fallback();
  const source = new EventSource("/api/feed");
  source.addEventListener("open", () => {
    state.connected = true;
    renderHeader();
  });
  source.addEventListener("snapshot", (event) => {
    state.connected = true;
    applySnapshot(JSON.parse(event.data));
  });
  source.addEventListener("update", (event) => pushUpdate(JSON.parse(event.data)));
  source.addEventListener("quarantine", (event) => pushQuarantine(JSON.parse(event.data)));
  source.addEventListener("error", () => {
    state.connected = false;
    renderHeader();
  });
}

async function fallback() {
  try {
    const response = await fetch("/api/snapshot", { headers: { accept: "application/json" } });
    if (response.ok) applySnapshot(await response.json());
  } catch {
    toast("Snapshot unavailable", "bad");
  }
}

async function loadAuthority() {
  try {
    const response = await fetch("/api/authority", { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.authority = await response.json();
  } catch {
    state.authority = null;
  }
  renderAuthority();
}

async function verifyChain() {
  const target = $("verify-result");
  target.hidden = false;
  target.dataset.tone = "warn";
  target.innerHTML = "<strong>Rebuilding the epoch…</strong><span>Recomputing every SHA-256 seal and ML-DSA-65 signature from the epoch genesis.</span>";
  try {
    const response = await fetch("/api/verify", { headers: { accept: "application/json" } });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail ?? result.error ?? "verify failed");
    target.dataset.tone = result.ok ? "ok" : "bad";
    target.innerHTML = `<strong>${result.ok ? "Chain intact" : "Chain mismatch"}</strong>
      <span>${esc(result.records_checked)} records recomputed \u00b7 ${esc(result.signatures_verified)} ML-DSA-65 signatures valid \u00b7 epoch ${esc(result.epoch)} \u00b7 ${esc(result.elapsed_ms)} ms</span>
      <code>latest seal ${esc(result.latest_seal)}</code>`;
    toast(result.ok ? "Chain verified" : "Chain mismatch detected", result.ok ? "ok" : "bad");
  } catch (error) {
    target.dataset.tone = "bad";
    target.innerHTML = `<strong>Verification failed</strong><span>${esc(error.message)}</span>`;
  }
}

async function openRecord(seq) {
  const dialog = $("record-dialog");
  const content = $("record-content");
  $("record-title").textContent = `Record ${seq}`;
  content.innerHTML = `<div class="chain-empty">Loading sealed packet…</div>`;
  dialog.showModal();
  try {
    const response = await fetch(`/api/record?seq=${encodeURIComponent(seq)}`, { headers: { accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "record unavailable");
    const record = data.record;
    $("record-title").textContent = `${record.cve_id} \u00b7 ${record.product}`;
    content.innerHTML = `
      ${renderKv([
        ["Vendor", esc(record.vendor)],
        ["Product", esc(record.product)],
        ["Class", esc(record.hardware_class)],
        ["Status", `<span class="badge ${STATUS_CLASS[record.disposition?.status] ?? ""}">${esc(record.disposition?.status ?? "OPEN")}</span>`],
        ["Severity", `<span class="badge ${SEVERITY_CLASS[record.disposition?.severity] ?? ""}">${esc(record.disposition?.severity ?? "UNSCORED")}</span>`],
        ["Added / due", `${esc(record.date_added)} \u2192 ${esc(record.due_date)}`],
        ["EPSS", record.disposition?.epss === null ? "not scored" : `${(record.disposition?.epss ?? 0).toFixed(4)} (p${(record.disposition?.epss_percentile ?? 0).toFixed(2)})`],
        ["Authority", `${esc(record.source_authority)} \u00b7 ${esc(record.catalog_version)}`],
        ["Record hash", `<code>${esc(record.record_hash)}</code>`],
        ["Chain seal", `<code>${esc(record.seal)}</code>`],
        ["FEC", `${record.checks.fec_corrected}/${record.checks.fec_injected} bits corrected \u00b7 ${esc(record.checks.fec_family)}`, record.checks.fec ? "is-good" : "is-bad"],
        ["Signature", `${esc(data.seal_signature.alg)} \u00b7 ${esc(data.seal_signature.signature_bytes)} bytes \u00b7 ${data.seal_signature_verified ? "verified" : "invalid"}`, data.seal_signature_verified ? "is-good" : "is-bad"],
      ])}
      <h3>Sealed payload</h3>
      <pre class="mono-block">${esc(JSON.stringify(record, (key, value) => (key === "seal_signature" ? undefined : value), 2))}</pre>
      <h3>ML-DSA-65 signature (base64)</h3>
      <pre class="mono-block">${esc(data.seal_signature.signature)}</pre>`;
  } catch (error) {
    content.innerHTML = `<div class="chain-empty">${esc(error.message)}</div>`;
  }
}

/* ---------------------------------------------------------------- */
/* Operations view                                                   */
/* ---------------------------------------------------------------- */

function toneForState(value) {
  if (/^(AVAILABLE|OK|LIVE)/.test(value)) return "is-good";
  if (/UNAVAILABLE|UNMOUNTED|NOT_CONFIGURED/.test(value)) return "is-warn";
  return "";
}

async function loadTelemetry() {
  try {
    const response = await fetch("/api/telemetry", { headers: { accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "telemetry failed");
    $("telemetry-grid").innerHTML = [
      ["PQC HANDSHAKES", data.counters.pqc_handshakes, "ML-KEM-768 round trips"],
      ["FEC CORRECTIONS", data.counters.fec_errors_corrected, "bits repaired in window"],
      ["SEALS WITNESSED", data.counters.worm_seals_validated, "chain positions"],
      ["QUARANTINE", data.counters.quarantine_events, "packets refused"],
    ]
      .map(
        ([label, value, note]) =>
          `<div class="tile"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`,
      )
      .join("");

    $("capability-body").innerHTML = Object.entries(data.capabilities)
      .filter(([key]) => !key.endsWith("_reason"))
      .map(([key, value]) => {
        const reasonKey = `${key}_reason`;
        return `<tr><td class="cell-mono">${esc(key)}</td><td><span class="badge ${toneForState(value) === "is-good" ? "is-clear" : "is-open"}">${esc(value)}</span></td><td style="font-size:10px;color:#7b877e">${esc(data.capabilities[reasonKey] ?? "\u2014")}</td></tr>`;
      })
      .join("");

    $("host-grid").innerHTML = renderKv([
      ["Node", esc(data.process.node)],
      ["Region", esc(data.process.region)],
      ["RSS / heap", `${data.process.rss_mb} MB / ${data.process.heap_used_mb} MB`],
      ["Event loop lag", `${data.process.event_loop_lag_ms} ms`, data.process.event_loop_lag_ms < 40 ? "is-good" : "is-warn"],
      ["procfs", data.host.available ? "mounted" : "unmounted", data.host.available ? "is-good" : "is-warn"],
      ["Load (1m)", data.host.load1 === null ? "n/a" : String(data.host.load1)],
      ["Memory available", data.host.mem_available_mb === null ? "n/a" : `${data.host.mem_available_mb} MB`],
      ["eBPF events", `${data.kernel_security_events.observed} \u00b7 ${esc(data.kernel_security_events.reason)}`, "is-warn"],
    ]);
    $("host-region").textContent = String(data.process.region).toUpperCase();
  } catch {
    $("telemetry-grid").innerHTML = `<div class="chain-empty" style="grid-column:1/-1">Telemetry unavailable.</div>`;
  }
}

const ADMIN_ACTIONS = [
  ["READ_LEDGER", "Read ledger", {}],
  ["UPDATE_INGESTION_SCHEMA", "Schema change \u00b7 no approver", {}],
  ["UPDATE_INGESTION_SCHEMA", "Schema change \u00b7 dual control", { second_approver_id: "reviewer.02" }],
  ["DELETE_SEALED_SEGMENT", "Delete sealed segment", { second_approver_id: "reviewer.02" }],
];

function renderAdmin(actions) {
  $("policy-actions").innerHTML = ADMIN_ACTIONS.map(
    ([action, label, context], index) =>
      `<button class="button button-outline button-small" type="button" data-action="${esc(action)}" data-index="${index}">${esc(label)}</button>`,
  ).join("");
}

async function loadAdmin() {
  try {
    const response = await fetch("/api/admin", { headers: { accept: "application/json" } });
    const data = await response.json();
    renderAdmin(data.policy.actions);
    $("audit-list").innerHTML = data.audit
      .slice()
      .reverse()
      .slice(0, 10)
      .map(
        (entry) => `<div class="chain-row">
          <b>#${esc(entry.seq)}</b>
          <span>${esc(entry.outcome ?? entry.event ?? "")}</span>
          <span class="chain-seal">${esc(shortHash(entry.seal, 22, 8))}</span>
          <span class="chain-tag">${esc((entry.action ?? "genesis").replace(/_/g, " "))}</span>
        </div>`,
      )
      .join("");
  } catch {
    $("audit-list").innerHTML = `<div class="chain-empty">Policy engine unavailable.</div>`;
  }
}

async function runAdminAction(action, context) {
  const target = $("admin-result");
  target.hidden = false;
  target.dataset.tone = "warn";
  target.innerHTML = `<strong>Authorising ${esc(action)}…</strong>`;
  try {
    const response = await fetch("/api/admin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, user: { id: "auditor.01", mfa_verified: true }, context }),
    });
    const result = await response.json();
    const refused = response.status !== 200;
    target.dataset.tone = refused ? "bad" : "ok";
    target.innerHTML = `<strong>${esc(result.error ?? result.status)}</strong>
      <span>${esc(result.detail ?? "Policy decision recorded.")}</span>
      <code>audit #${esc(result.audit_seq)} \u00b7 seal ${esc(shortHash(result.audit_seal, 20, 10))}</code>`;
    loadAdmin();
  } catch (error) {
    target.dataset.tone = "bad";
    target.innerHTML = `<strong>Request failed</strong><span>${esc(error.message)}</span>`;
  }
}

async function probeIngest() {
  const target = $("ingest-result");
  target.hidden = false;
  target.dataset.tone = "warn";
  target.innerHTML = "<strong>Posting a signed packet…</strong>";
  try {
    const response = await fetch("/api/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        payload: { schema_version: "omega.evidence/2", cve_id: "CVE-0000-0000" },
        signature: "deadbeef",
      }),
    });
    const result = await response.json();
    target.dataset.tone = response.ok ? "ok" : "bad";
    target.innerHTML = `<strong>HTTP ${response.status} \u00b7 ${esc(result.error ?? result.status)}</strong>
      <span>${esc(result.detail ?? "Rejected before persistence.")}</span>
      <code>${esc(JSON.stringify(result))}</code>`;
  } catch (error) {
    target.dataset.tone = "bad";
    target.innerHTML = `<strong>Request failed</strong><span>${esc(error.message)}</span>`;
  }
}

function applyMeshTick(payload) {
  const nodes = payload.nodes ?? [];
  const next = new Map();
  for (const row of nodes) {
    const [office_id, station, region, nodeState, cve, status, score, band, epss, exposure, fec, signature, digest, seq] = row;
    next.set(office_id, { office_id, station, region, state: nodeState, cve, status, score, band, epss, exposure, fec, signature, digest, seq });
  }
  state.mesh.meta = next;
  state.mesh.rollup = payload.rollup ?? state.mesh.rollup;
  state.mesh.transport = payload.transport ?? state.mesh.transport;
  state.mesh.quarantine = payload.quarantine ?? [];
  const select = $("mesh-region");
  const regions = state.mesh.rollup?.regions ?? [];
  if (select && select.options.length === 1 && regions.length) {
    for (const region of regions) {
      const option = document.createElement("option");
      option.value = region.region;
      option.textContent = region.region;
      select.append(option);
    }
  }
  renderMeshRegions();
  renderMeshQuarantine();
  renderMeshGrid();
  renderMeshDetail();
}

async function loadMesh() {
  try {
    const response = await fetch("/api/offices", { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.mesh.full = new Map((payload.nodes ?? []).map((node) => [node.office_id, node]));
    applyMeshTick({ ...payload, nodes: (payload.nodes ?? []).map(compactRow) });
  } catch (error) {
    toast(`Mesh unavailable: ${error.message}`, "bad");
  }
}

function startMesh() {
  if (state.mesh.started) return;
  state.mesh.started = true;
  loadMesh();
  const poll = () => {
    clearInterval(state.mesh.poll);
    state.mesh.poll = setInterval(loadMesh, 4000);
  };
  if (!("EventSource" in window)) return poll();
  try {
    const source = new EventSource("/api/office-feed");
    state.mesh.source = source;
    source.addEventListener("mesh", (event) => applyMeshTick(JSON.parse(event.data)));
    source.addEventListener("error", () => {
      if (state.mesh.poll) return;
      source.close();
      toast("Mesh stream dropped \u2014 polling instead", "warn");
      poll();
    });
  } catch {
    poll();
  }
}

/* ---------------------------------------------------------------- */
/* Shell                                                             */
/* ---------------------------------------------------------------- */

const VIEW_LABEL = { overview: "LIVE OVERVIEW", fabric: "FABRIC & SEALS", ops: "OPERATIONS", field: "FIELD MESH", method: "METHOD & LIMITS" };

function switchView(view) {
  for (const section of document.querySelectorAll(".page-view")) {
    const isTarget = section.id === `view-${view}`;
    section.classList.toggle("is-visible", isTarget);
    section.hidden = !isTarget;
  }
  for (const button of document.querySelectorAll(".nav-item")) {
    button.classList.toggle("is-active", button.dataset.view === view);
  }
  $("view-crumb").textContent = VIEW_LABEL[view] ?? "OVERVIEW";
  if (view === "field") startMesh();
  if (view === "ops") {
    loadTelemetry();
    loadAdmin();
    clearInterval(state.telemetryTimer);
    state.telemetryTimer = setInterval(loadTelemetry, 6000);
  } else {
    clearInterval(state.telemetryTimer);
  }
  window.location.hash = view === "overview" ? "" : view;
}

let toastTimer = null;
function toast(message, tone = "ok") {
  const node = $("toast");
  node.textContent = message;
  node.dataset.tone = tone;
  node.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("is-visible"), 3200);
}

function wire() {
  document.addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) {
      event.preventDefault();
      switchView(viewButton.dataset.view);
      return;
    }
    const row = event.target.closest("tr[data-seq]");
    if (row) {
      openRecord(row.dataset.seq);
      return;
    }
    const meshNode = event.target.closest("[data-office]");
    if (meshNode) {
      selectMeshNode(meshNode.dataset.office);
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      const spec = ADMIN_ACTIONS[Number(actionButton.dataset.index)];
      runAdminAction(spec[0], spec[2]);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    const row = event.target.closest("tr[data-seq]");
    if (row) openRecord(row.dataset.seq);
  });

  $("verify-button").addEventListener("click", verifyChain);
  $("verify-top").addEventListener("click", verifyChain);
  $("ingest-button").addEventListener("click", probeIngest);
  $("mesh-search").addEventListener("input", renderMeshGrid);
  $("mesh-region").addEventListener("change", renderMeshGrid);
  $("mesh-band").addEventListener("change", renderMeshGrid);
  $("dialog-close").addEventListener("click", () => $("record-dialog").close());
  $("record-dialog").addEventListener("click", (event) => {
    if (event.target === $("record-dialog")) $("record-dialog").close();
  });
}

function startClock() {
  const update = () => {
    if (!state.connected) {
      $("footer-time").textContent = "FEED RECONNECTING";
      return;
    }
    const stamp = new Date().toISOString().slice(11, 19);
    $("footer-time").textContent = `LIVE \u00b7 ${stamp} UTC`;
  };
  clearInterval(state.clockTimer);
  state.clockTimer = setInterval(update, 1000);
  update();
}

wire();
startClock();
switchView(window.location.hash.replace("#", "") || "overview");
connect();
loadAuthority();
setInterval(loadAuthority, 5 * 60 * 1000);

/* ---------------------------------------------------------------- */
/* Field mesh: per-office dossier (56 dossiers, addendum format)     */
/* ---------------------------------------------------------------- */

state.mesh.dossier = state.mesh.dossier ?? { cache: new Map(), index: null, loading: false };

const DOSSIER_EMPTY =
  "Select any node above, or a row in the addendum index, to open its dossier: header block, audit parameters, deep dive, impact and directives \u2014 with the live gate measured on this tick.";

async function loadDossierIndex() {
  if (state.mesh.dossier.index || state.mesh.dossier.loading) return;
  state.mesh.dossier.loading = true;
  try {
    const response = await fetch("/api/dossier?all=1", { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.mesh.dossier.index = await response.json();
    renderDossierIndex();
  } catch (error) {
    const target = $("dossier-index");
    if (target) target.innerHTML = `<div class="chain-empty">Addendum index unavailable: ${esc(error.message)}</div>`;
  } finally {
    state.mesh.dossier.loading = false;
  }
}

function renderDossierIndex() {
  const payload = state.mesh.dossier.index;
  const target = $("dossier-index");
  if (!payload || !target) return;
  $("dossier-period").textContent = `${payload.count} DOSSIERS \u00b7 SEQ ${payload.seq}`;
  target.innerHTML = payload.offices
    .map((row) => {
      const selected = state.mesh.selected === row.office_id;
      return `<button class="dossier-index-row${selected ? " is-selected" : ""}" type="button" data-office="${esc(row.office_id)}" aria-pressed="${selected}">
        <span class="dir-add">AD. ${esc(row.addendum)}</span>
        <span class="dir-office">${esc(row.office_id)}</span>
        <span class="dir-station">${esc(row.station)}</span>
        <span class="dir-vector"><code>${esc(row.vector_code)}</code> ${esc(row.vector_label)}</span>
        <span class="dir-units">${esc(row.audited_units)} declared</span>
      </button>`;
    })
    .join("");
}

async function loadDossier(id) {
  if (!id) return;
  const node = state.mesh.meta.get(id);
  const cached = state.mesh.dossier.cache.get(id);
  if (cached && node && cached.seq === node.seq) {
    renderDossier();
    return;
  }
  const target = $("mesh-dossier");
  if (target) target.innerHTML = `<div class="chain-empty">Sealing the dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/dossier?id=${encodeURIComponent(id)}`, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.mesh.dossier.cache.set(id, payload);
    if (state.mesh.selected === id) renderDossier();
  } catch (error) {
    if (target) target.innerHTML = `<div class="chain-empty">Dossier unavailable: ${esc(error.message)}</div>`;
  }
}

function renderDossier() {
  const target = $("mesh-dossier");
  if (!target) return;
  const id = state.mesh.selected;
  if (!id) {
    target.innerHTML = `<div class="chain-empty">${DOSSIER_EMPTY}</div>`;
    return;
  }
  const payload = state.mesh.dossier.cache.get(id);
  if (!payload) return;

  const header = payload.header;
  const live = payload.live;
  const declared = payload.declared;
  const quarantined = live.state === "QUARANTINED";
  const stampLine = `${payload.office_id} \u00b7 SEQ ${payload.seq}`;
  $("dossier-period").textContent = stampLine;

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

  target.innerHTML = `
    <article class="dossier">
      <div class="dossier-head">
        <div class="dossier-mark"><span class="dossier-tag">DECLARED EXERCISE</span> ADDENDUM ${esc(header.addendum)} \u00b7 ${esc(payload.station.toUpperCase())}</div>
        <h3 class="dossier-subject">${esc(header.subject)}</h3>
        <div class="dossier-sub">REPORTING WINDOW ${esc(header.window)} \u00b7 MEASURED ${esc(live.measured_at)} \u00b7 TICK ${esc(live.tick_ms / 1000)}s</div>
      </div>

      <div class="dossier-kv">
        ${renderKv([
          ["CLASSIFICATION", "EXERCISE//DECLARED-NARRATIVE", "is-warn"],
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
        <p class="dossier-p">Declared parameters for this node: <b>${esc(declared.audited_units)}</b> audited units against <b>${esc(declared.protocol)}</b>. Declared result: <b>${esc(declared.declared_passes)}</b> passed, <b>${esc(declared.declared_failures)}</b> failed \u2014 <b>${esc(declared.verdict)}</b>.</p>
        <p class="dossier-p">Live result on this tick, measured above: <b>${esc(live.state)}</b>${quarantined ? " with the frame refused and no score assigned" : ` \u00b7 ${esc(live.status)} \u00b7 ${esc(live.cve)} \u00b7 score ${esc(live.score)} (${esc(live.band)})`}. The two statements sit side by side and are never merged.</p>
        <p class="dossier-p">Declared vector: <code>${esc(declared.vector.code)}</code> \u2014 ${esc(declared.vector.label)}. Assignment is a declared round-robin over the ${esc(payload.vector_count)} supplied archetypes.</p>

        <h4>2. Electrical engineering deep dive</h4>
        ${declared.sections
          .map(
            (section) => `<div class="dossier-sub-block">
              <h5>${esc(section.key)}. ${esc(section.title)}</h5>
              <ul class="dossier-list">${section.points.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>
            </div>`,
          )
          .join("")}

        <h4>3. Counterintelligence &amp; operational impact</h4>
        <ul class="dossier-list">${declared.impact.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>

        <h4>4. Immediate remediation directives</h4>
        <ol class="dossier-list dossier-ordered">${declared.directives.map((point) => `<li>${esc(point)}</li>`).join("")}</ol>

        <p class="dossier-foot">${esc(payload.note)}</p>
      </section>
    </article>`;
}

/* The shell's selection and tick handlers stay where they are; this fragment
 * only adds the dossier fetch and render to them. */
const meshTickWithDossier = applyMeshTick;
applyMeshTick = function (payload) {
  meshTickWithDossier(payload);
  if (state.mesh.selected) loadDossier(state.mesh.selected);
};

const selectNodeWithDossier = selectMeshNode;
selectMeshNode = function (id) {
  selectNodeWithDossier(id);
  renderDossierIndex();
  loadDossier(id);
};

const startMeshWithDossier = startMesh;
startMesh = function () {
  startMeshWithDossier();
  loadDossierIndex();
};

document.addEventListener("click", (event) => {
  if (event.target.closest('[data-view="field"]')) loadDossierIndex();
});

if (window.location.hash === "#field") loadDossierIndex();
