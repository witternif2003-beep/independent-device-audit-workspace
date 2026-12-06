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
