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
VIEW_LABEL.field = "FIELD MESH";

document.addEventListener("click", (event) => {
  const office = event.target.closest("[data-office]");
  if (office) {
    selectMeshNode(office.dataset.office);
    return;
  }
  if (event.target.closest('[data-view="field"]')) startMesh();
});

for (const [id, eventName] of [
  ["mesh-search", "input"],
  ["mesh-region", "change"],
  ["mesh-band", "change"],
]) {
  $(id)?.addEventListener(eventName, renderMeshGrid);
}

if (window.location.hash === "#field") startMesh();
