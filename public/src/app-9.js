/* ---------------------------------------------------------------- */
/* Field mesh: per-office dossier (56 domestic dossiers)             */
/* ---------------------------------------------------------------- */

state.mesh.dossier = state.mesh.dossier ?? { cache: new Map(), index: null, loading: false };

const DOSSIER_EMPTY =
  "Select any node above, or a row in the addendum index, to open its dossier: header block, audit parameters, deep dive, industry-standards forensic suite and directives \u2014 with the live gate measured on this tick.";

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

/* ---------------------------------------------------------------- */
/* Dossier renderer (shared with the international post panel)       */
/* ---------------------------------------------------------------- */

function dossierTable(columns, rows) {
  return `<div class="dossier-table-wrap"><table class="dossier-table">
    <thead><tr>${columns.map((column) => `<th scope="col">${esc(column)}</th>`).join("")}</tr></thead>
    <tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${esc(String(cell ?? "\u2014"))}</td>`).join("")}</tr>`)
    .join("")}</tbody>
  </table></div>`;
}

function dossierHtml(payload) {
  const header = payload.header;
  const live = payload.live;
  const declared = payload.declared;
  const forensic = payload.forensic;
  const quarantined = live.state === "QUARANTINED";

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

  const forensicBlock = forensic
    ? `<section class="dossier-forensic">
        <div class="dossier-banner is-forensic">DECLARED \u2014 INDUSTRY-STANDARDS FORENSIC SUITE \u00b7 MODEL VALUES \u00b7 NOT A MEASUREMENT</div>
        <p class="dossier-foot">${esc(forensic.note)}</p>
        <div class="dossier-sample">${renderKv([
          ["EXHIBIT", esc(forensic.sample.exhibit)],
          ["LOT", esc(forensic.sample.lot)],
          ["BUILD", esc(forensic.sample.build)],
          ["LAB", esc(forensic.sample.lab)],
          ["INTAKE \u2192 CLOSE-OUT", esc(`${forensic.sample.intake} \u2192 ${forensic.sample.close_out}`)],
          ["AMBIENT", esc(`${forensic.sample.ambient_c} \u00b0C \u00b7 ${forensic.sample.ambient_rh} %RH`)],
          ["PHYSICAL FAMILY", esc(`${forensic.family_label} (${forensic.family})`)],
          ["SCOPE", esc(`${forensic.counts.stages} stages \u00b7 ${forensic.counts.instruments} instruments \u00b7 ${forensic.counts.measurements} measurements \u00b7 ${forensic.counts.standards} standards \u00b7 ${forensic.counts.controls} controls`)],
        ])}</div>

        <h4>3. Forensic workflow \u2014 declared stages</h4>
        ${dossierTable(
          ["Stage", "Method and instrument", "Output", "Basis"],
          forensic.workflow.map((stage) => [
            `${stage.id} \u00b7 ${stage.stage}`,
            `${stage.method} \u2014 ${stage.instrument}`,
            stage.output,
            stage.basis,
          ]),
        )}

        <h4>4. Declared measurement set</h4>
        <p class="dossier-p">${esc(forensic.counts.measurements)} rows, each with the method, the declared value, its tolerance, the expanded uncertainty at k=2 and the method family. Values with a \u201cdeclared exercise method\u201d basis are model parameters with no external reference method.</p>
        ${dossierTable(
          ["Parameter", "Method", "Declared value", "Tolerance", "U (k=2)", "Basis"],
          forensic.measurements.map((row) => [
            row.parameter,
            row.method,
            `${row.value} ${row.unit}`,
            row.tolerance,
            row.uncertainty,
            row.basis,
          ]),
        )}

        <h4>5. Standards and control baseline</h4>
        ${dossierTable(
          ["Standard", "Scope", "Declared use", "Status"],
          forensic.standards.map((row) => [row.standard, row.scope, row.declared_use, row.status]),
        )}
        <div class="dossier-baseline">
          <strong>${esc(forensic.baseline.id)} \u00b7 ${esc(forensic.baseline.label)}</strong>
          <p>${esc(forensic.baseline.statement)}</p>
          <p class="dossier-p"><b>Declared additions:</b> ${esc(forensic.baseline.stricter_than)}</p>
          <div class="dossier-baseline-cols">
            <div><span class="mono-label">COVERED</span><ul class="dossier-list">${forensic.baseline.covers.map((line) => `<li>${esc(line)}</li>`).join("")}</ul></div>
            <div><span class="mono-label">NOT CLAIMED</span><ul class="dossier-list">${forensic.baseline.not_claimed.map((line) => `<li>${esc(line)}</li>`).join("")}</ul></div>
          </div>
        </div>
        ${dossierTable(
          ["ID", "Control", "Requirement", "Evidence", "Status"],
          forensic.controls.map((row) => [row.id, row.control, row.requirement, row.evidence, row.status]),
        )}

        <h4>6. Chain of custody, sampling and uncertainty</h4>
        <ol class="dossier-list dossier-ordered">${forensic.custody.map((line) => `<li>${esc(line)}</li>`).join("")}</ol>
        <div class="dossier-sample">${renderKv([
          ["SAMPLING PLAN", esc(forensic.sampling.plan)],
          ["LOT", esc(forensic.sampling.lot)],
          ["SAMPLE", esc(forensic.sampling.sample)],
          ["ACCEPT / REJECT", esc(`${forensic.sampling.accept} / ${forensic.sampling.reject}`)],
          ["NOTE", esc(forensic.sampling.basis)],
        ])}</div>
        ${dossierTable(
          ["Component", "Estimate", "Distribution", "Divisor", "Contribution"],
          forensic.uncertainty.map((row) => [row.component, row.estimate, row.distribution, row.divisor, row.contribution]),
        )}
        ${dossierTable(
          ["Class", "Definition", "Required evidence"],
          forensic.reportability.map((row) => [row.id, row.definition, row.requirement]),
        )}
        <p class="dossier-foot">${esc(forensic.standards_note)}</p>
      </section>`
    : "";

  return `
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
      </section>

      ${forensicBlock}

      <section class="dossier-declared">
        <h4>7. Counterintelligence &amp; operational impact</h4>
        <ul class="dossier-list">${declared.impact.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>

        <h4>8. Immediate remediation directives</h4>
        <ol class="dossier-list dossier-ordered">${declared.directives.map((point) => `<li>${esc(point)}</li>`).join("")}</ol>

        <p class="dossier-foot">${esc(payload.note)}</p>
      </section>
    </article>`;
}

/* The dossier re-renders on every 3 s tick. Replacing its markup with the same
 * scroll offset left the page jumping under a reader (worst on a phone), so
 * the panel's top edge is pinned across the write whenever it is in view. */
function paint(target, html) {
  if (!target) return;
  const top = target.getBoundingClientRect().top;
  const y = window.scrollY;
  target.innerHTML = html;
  if (top >= 0 && top < window.innerHeight * 0.8) {
    const shift = target.getBoundingClientRect().top - top;
    if (shift) window.scrollTo(0, Math.max(0, y + shift));
  }
}

function renderDossier() {
  const target = $("mesh-dossier");
  if (!target) return;
  const id = state.mesh.selected;
  if (!id) {
    setShareUi("domestic", null);
    target.innerHTML = `<div class="chain-empty">${DOSSIER_EMPTY}</div>`;
    return;
  }
  const payload = state.mesh.dossier.cache.get(id);
  if (!payload) return;
  setShareUi("domestic", id);
  $("dossier-period").textContent = `${payload.office_id} \u00b7 SEQ ${payload.seq}`;
  paint(target, dossierHtml(payload));
}

/* ---------------------------------------------------------------- */
/* Permalink and export (both panels)                                */
/* ---------------------------------------------------------------- */

/* The node travels in the query string, not the hash: the shell derives the
 * view name from the whole hash ("#offices"), so "#offices/FO-07" would route
 * to a view that does not exist. "?office=FO-07#offices" opens the field view
 * and selects the node once the first mesh tick lands. */
const SHARE = {
  domestic: { param: "office", share: "dossier-share", input: "dossier-permalink", status: "dossier-share-status" },
  intl: { param: "post", share: "intl-share", input: "intl-permalink", status: "intl-share-status" },
};

function nodeFromLocation(param) {
  const id = (new URLSearchParams(window.location.search).get(param) ?? "").toUpperCase();
  return /^(FO|LG)-\d{2}$/.test(id) ? id : null;
}

function permalinkFor(kind, id) {
  const url = new URL(window.location.href);
  url.hash = "offices";
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set(SHARE[kind].param, id);
  return url.toString();
}

function shareStatus(kind, message) {
  const status = $(SHARE[kind].status);
  if (status) status.textContent = message;
}

function setShareUi(kind, id) {
  const ids = SHARE[kind];
  const share = $(ids.share);
  const input = $(ids.input);
  if (!share) return;
  if (!id) {
    share.hidden = true;
    if (input) input.value = "";
    shareStatus(kind, "");
    return;
  }
  share.hidden = false;
  if (input) input.value = permalinkFor(kind, id);
}

/* Keep the address bar on the dossier being read, so a reload and a copied
 * address both reopen the same node. replaceState leaves the shell's routing
 * untouched (it has no hashchange listener) and adds no history entries. */
function rememberNode(kind, id) {
  const url = new URL(window.location.href);
  url.searchParams.delete("office");
  url.searchParams.delete("post");
  url.searchParams.set(SHARE[kind].param, id);
  url.hash = "offices";
  window.history.replaceState(null, "", url);
  setShareUi(kind, id);
  shareStatus(kind, "");
}

async function copyPermalink(kind, id) {
  const input = $(SHARE[kind].input);
  if (!id || !input) return;
  const value = input.value || permalinkFor(kind, id);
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
  shareStatus(
    kind,
    copied
      ? "Permalink copied \u2014 opening it selects this dossier on its next measured tick."
      : "The browser blocked the copy; the permalink above is selected, copy it from there.",
  );
}

/* The export writes the dossier exactly as rendered: `live` and `declared` stay
 * separate objects, and `forensic` stays a third, declared-only object. */
function dossierFile(payload, id, permalink) {
  const file = JSON.parse(JSON.stringify(payload));
  file.export = {
    format: "omega.dossier.export/1",
    exported_at: new Date().toISOString(),
    permalink,
    source: new URL(`/api/dossier?id=${encodeURIComponent(id)}`, window.location.origin).toString(),
    tick_seq: payload.seq,
    separation: {
      live: "measured by this desk on this tick: CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65 seal",
      declared: "supplied exercise narrative; unvalidated; not a finding about any office, device or person",
      forensic: "declared industry-standards inspection model; model values, no real device examined",
      rule: "`live`, `declared` and `forensic` are separate objects and are never merged; keep them apart when republishing.",
    },
  };
  const stamp = String(payload.header?.data_as_of ?? "undated")
    .toLowerCase()
    .replace(/\s+/g, "-");
  const name = `integrity-desk-${id}-addendum-${payload.header?.addendum ?? "?"}-${stamp}.json`;
  return { name, text: `${JSON.stringify(file, null, 2)}\n` };
}

function exportDossier(kind, id) {
  const payload = id ? state.mesh.dossier.cache.get(id) ?? state.intl?.cache.get(id) : null;
  if (!payload) {
    shareStatus(kind, "The dossier is still sealing; try again once it has rendered.");
    return;
  }
  try {
    const permalink = permalinkFor(kind, id);
    const file = dossierFile(payload, id, permalink);
    const blob = new Blob([file.text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    /* Revoking straight away can cancel the download in some browsers. */
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    shareStatus(kind, `Exported ${file.name} \u2014 live, declared and forensic stay separate in the file.`);
  } catch (error) {
    shareStatus(kind, `Export failed: ${error.message}. The dossier is unchanged; reload and try again.`);
  }
}

/* Selecting the text must not scroll the field to its tail: the visible value
 * started at "#offices" and ended looking like a broken "#offi" link. */
function selectPermalink(event) {
  const input = event.target;
  input.select();
  input.scrollLeft = 0;
}

$("dossier-permalink")?.addEventListener("focus", selectPermalink);
$("intl-permalink")?.addEventListener("focus", selectPermalink);

/* The shell's selection and tick handlers stay where they are; this fragment
 * only adds the dossier fetch and render to them. */
const meshTickWithDossier = applyMeshTick;
state.mesh.pendingOffice = nodeFromLocation("office");
applyMeshTick = function (payload) {
  meshTickWithDossier(payload);
  if (state.mesh.pendingOffice && state.mesh.meta.has(state.mesh.pendingOffice)) {
    const id = state.mesh.pendingOffice;
    state.mesh.pendingOffice = null;
    selectMeshNode(id);
    return;
  }
  if (state.mesh.selected) loadDossier(state.mesh.selected);
};

const selectNodeWithDossier = selectMeshNode;
selectMeshNode = function (id) {
  selectNodeWithDossier(id);
  rememberNode("domestic", id);
  renderDossierIndex();
  loadDossier(id);
};

const startMeshWithDossier = startMesh;
startMesh = function () {
  startMeshWithDossier();
  loadDossierIndex();
};

document.addEventListener("click", (event) => {
  if (event.target.closest("#dossier-copy")) {
    copyPermalink("domestic", state.mesh.selected);
    return;
  }
  if (event.target.closest("#dossier-export")) {
    exportDossier("domestic", state.mesh.selected);
    return;
  }
  if (event.target.closest('[data-view="offices"]')) loadDossierIndex();
});

/* A permalink opens "?office=FO-07#offices": the hash already started the mesh,
 * so only the view and the pending node selection are needed. */
if (state.mesh.pendingOffice) {
  if (window.location.hash !== "#offices") {
    if (typeof switchView === "function") switchView("offices");
    else window.location.hash = "offices";
  }
  startMesh();
}

if (window.location.hash === "#offices") loadDossierIndex();
