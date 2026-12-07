/* ---------------------------------------------------------------- */
/* Field mesh: 56 nodes (render layer)                               */
/* ---------------------------------------------------------------- */

state.mesh = state.mesh ?? {
  meta: new Map(),
  full: new Map(),
  rollup: null,
  transport: null,
  quarantine: [],
  selected: null,
  started: false,
  source: null,
  poll: null,
};

const BAND_TONE = { GUARDED: "", WATCH: "is-watch", ELEVATED: "is-elevated", CRITICAL: "is-critical" };

const compactRow = (node) => [
  node.office_id,
  node.station,
  node.region,
  node.state,
  node.packet.cve_id,
  node.disposition ? node.disposition.status : null,
  node.score,
  node.band,
  node.disposition ? node.disposition.epss : null,
  node.disposition ? node.disposition.declared_exposure : null,
  node.checks.fec,
  node.checks.signature,
  node.packet.evidence_digest.slice(0, 12),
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

/* Optional chrome (the nav badge is absent on this shell) must never abort a
 * tick: an unguarded write here threw at the end of renderMeshGrid, so the
 * detail, dossier and permalink render that follow never ran. */
function setText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function renderMeshMetrics() {
  const rollup = state.mesh.rollup;
  if (!rollup) return;
  setText("mesh-sealed", rollup.sealed);
  setText("mesh-quarantined", rollup.quarantined);
  setText("mesh-mean", rollup.mean_score === null ? "\u2014" : rollup.mean_score);
  setText("mesh-exposure", rollup.declared_exposure);
  setText("mesh-count", `${filteredMesh().length} / ${rollup.offices}`);
  setText("nav-office-count", rollup.sealed);
  const transport = state.mesh.transport;
  setText(
    "mesh-tick",
    transport
      ? `SSE / ${Math.round(transport.tick_ms / 1000)}s TICK \u00b7 SEQ ${transport.seq}`
      : "AWAITING STREAM",
  );
}

function renderMeshGrid() {
  const nodes = filteredMesh();
  $("mesh-grid").innerHTML = nodes.length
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
  if (!target) return;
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
  const target = $("mesh-quarantine");
  if (!target) return;
  target.innerHTML = items.length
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
  const detail = $("mesh-detail");
  if (!detail) return;
  setText("mesh-detail-period", `${id} \u00b7 SEQ ${node.seq}`);
  if (!full) {
    detail.innerHTML = `<div class="chain-empty">Loading the sealed packet for ${esc(id)}\u2026</div>`;
    loadMesh().then(renderMeshDetail);
    return;
  }
  const quarantined = full.state === "QUARANTINED";
  detail.innerHTML = `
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

/* ---------------------------------------------------------------- */
/* Field mesh: stream plumbing and shell wiring                      */
/* ---------------------------------------------------------------- */

function applyMeshTick(payload) {
  const next = new Map();
  for (const row of payload.nodes ?? []) {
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

/* A single aborted request (phone asleep, Wi-Fi handover, a backgrounded tab
 * resuming) used to surface as "Mesh unavailable: Load failed" and stay on
 * screen. A failed poll is now retried twice before anything is shown,
 * overlapping loads coalesce, and recovery clears the state quietly. */
let meshInFlight = false;
let meshFailures = 0;
let meshStreamDropped = false;

function meshPhase(text) {
  const tick = $("mesh-tick");
  if (tick) tick.textContent = text;
}

async function loadMesh(attempt = 0) {
  if (meshInFlight) return;
  meshInFlight = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let payload = null;
  try {
    const response = await fetch("/api/offices", {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (error) {
    meshFailures += 1;
    if (attempt < 2) {
      meshPhase(`RECONNECTING \u00b7 ATTEMPT ${attempt + 2} OF 3`);
      setTimeout(() => loadMesh(attempt + 1), 1000 * (attempt + 1));
      return;
    }
    meshPhase("RECONNECTING \u00b7 WILL RETRY");
    if (meshFailures === 3) {
      toast("Mesh link interrupted. Retrying quietly; the last measured tick stays on screen.", "warn");
    }
  } finally {
    clearTimeout(timer);
    meshInFlight = false;
  }
  if (!payload) return;
  state.mesh.full = new Map((payload.nodes ?? []).map((node) => [node.office_id, node]));
  /* The tick render is a separate failure from the link: reporting a render
   * error as "mesh unavailable" hid the real fault, so it is caught apart and
   * named on the tick label. */
  try {
    applyMeshTick({ ...payload, nodes: (payload.nodes ?? []).map(compactRow) });
    if (meshFailures) {
      meshFailures = 0;
      toast("Mesh link restored", "ok");
    }
  } catch (error) {
    meshPhase("TICK RENDER FAILED \u00b7 SEE CONSOLE");
    console.error("[mesh] tick render failed", error);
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
      if (!meshStreamDropped) {
        meshStreamDropped = true;
        toast("Live stream interrupted \u2014 polling instead", "warn");
      }
      poll();
    });
  } catch {
    poll();
  }
}

/* Resuming a phone or reconnecting clears the failure count and refreshes at
 * once, so the desk does not sit on a stale tick with a red banner. */
window.addEventListener("online", () => {
  if (!state.mesh.started) return;
  meshFailures = 0;
  loadMesh();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.mesh.started) loadMesh();
});

/* The section and the nav button ship in index-2c.html, so the shell only
 * needs the route label, the filter controls and the stream start. */
VIEW_LABEL.offices = "FIELD MESH";

document.addEventListener("click", (event) => {
  const office = event.target.closest("[data-office]");
  if (office) {
    selectMeshNode(office.dataset.office);
    return;
  }
  if (event.target.closest('[data-view="offices"]')) startMesh();
});

for (const [id, eventName] of [
  ["mesh-search", "input"],
  ["mesh-region", "change"],
  ["mesh-band", "change"],
]) {
  $(id)?.addEventListener(eventName, renderMeshGrid);
}

if (window.location.hash === "#offices") startMesh();
