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

/* The head fragment predates the fifth view, so the nav entry and the section
 * numbering are added once here; index-2c.html carries everything else. */
const methodNav = document.querySelector('.nav-item[data-view="method"]');
if (methodNav && !document.querySelector('.nav-item[data-view="field"]')) {
  const nav = document.createElement("button");
  nav.className = "nav-item";
  nav.type = "button";
  nav.dataset.view = "field";
  nav.innerHTML =
    '<span class="nav-index">04</span><span>Field mesh</span><span class="nav-count" id="nav-mesh-count">56</span>';
  methodNav.before(nav);
  const methodIndex = methodNav.querySelector(".nav-index");
  if (methodIndex) methodIndex.textContent = "05";
  const eyebrow = document.querySelector("#view-method .eyebrow");
  if (eyebrow) eyebrow.innerHTML = eyebrow.innerHTML.replace("/ 04", "/ 05");
}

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
