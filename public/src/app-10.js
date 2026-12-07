/* ---------------------------------------------------------------- */
/* International posts: legat dossiers, same renderer, own panel     */
/* ---------------------------------------------------------------- */

state.intl = state.intl ?? { cache: new Map(), index: null, loading: false, selected: null };

const INTL_EMPTY =
  "Select a post from the legat index to open its dossier. The post name is a public directory label; the profile, the audit parameters and every forensic line are a declared synthetic exercise profile, and the live gate is measured on this tick like any domestic node.";

async function loadIntlIndex() {
  if (state.intl.index || state.intl.loading) return;
  state.intl.loading = true;
  try {
    const response = await fetch("/api/dossier?all=1&scope=intl", { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.intl.index = await response.json();
    renderIntlIndex();
  } catch (error) {
    const target = $("intl-index");
    if (target) target.innerHTML = `<div class="chain-empty">Legat index unavailable: ${esc(error.message)}</div>`;
  } finally {
    state.intl.loading = false;
  }
}

function renderIntlIndex() {
  const payload = state.intl.index;
  const target = $("intl-index");
  if (!payload || !target) return;
  const period = $("intl-period");
  if (period && !state.intl.selected) period.textContent = `${payload.count} POSTS \u00b7 SEQ ${payload.seq}`;
  target.innerHTML = payload.offices
    .map((row) => {
      const selected = state.intl.selected === row.office_id;
      return `<button class="dossier-index-row${selected ? " is-selected" : ""}" type="button" data-post="${esc(row.office_id)}" aria-pressed="${selected}">
        <span class="dir-add">AD. ${esc(row.addendum)}</span>
        <span class="dir-office">${esc(row.office_id)}</span>
        <span class="dir-station">${esc(row.station)}</span>
        <span class="dir-vector"><code>${esc(row.vector_code)}</code> ${esc(row.vector_label)}</span>
        <span class="dir-units">${esc(row.region)} \u00b7 ${esc(row.audited_units)} declared</span>
      </button>`;
    })
    .join("");
}

async function loadIntlDossier(id) {
  if (!id) return;
  const cached = state.intl.cache.get(id);
  if (cached) {
    renderIntlDossier();
    return;
  }
  const target = $("intl-dossier");
  if (target) target.innerHTML = `<div class="chain-empty">Sealing the dossier for ${esc(id)}\u2026</div>`;
  try {
    const response = await fetch(`/api/dossier?id=${encodeURIComponent(id)}`, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.intl.cache.set(id, payload);
    if (state.intl.selected === id) renderIntlDossier();
  } catch (error) {
    if (target) target.innerHTML = `<div class="chain-empty">Post dossier unavailable: ${esc(error.message)}</div>`;
  }
}

function renderIntlDossier() {
  const target = $("intl-dossier");
  if (!target) return;
  const id = state.intl.selected;
  if (!id) {
    setShareUi("intl", null);
    target.innerHTML = `<div class="chain-empty">${INTL_EMPTY}</div>`;
    return;
  }
  const payload = state.intl.cache.get(id);
  if (!payload) return;
  setShareUi("intl", id);
  const period = $("intl-period");
  if (period) period.textContent = `${payload.office_id} \u00b7 SEQ ${payload.seq}`;
  paint(target, dossierHtml(payload));
}

function selectIntlPost(id) {
  if (!id) return;
  state.intl.selected = id;
  rememberNode("intl", id);
  renderIntlIndex();
  loadIntlDossier(id);
}

document.addEventListener("click", (event) => {
  const post = event.target.closest("[data-post]");
  if (post) {
    selectIntlPost(post.dataset.post);
    return;
  }
  if (event.target.closest("#intl-copy")) {
    copyPermalink("intl", state.intl.selected);
    return;
  }
  if (event.target.closest("#intl-export")) {
    exportDossier("intl", state.intl.selected);
    return;
  }
  if (event.target.closest('[data-view="offices"]')) loadIntlIndex();
});

const pendingPost = nodeFromLocation("post");
if (pendingPost) {
  if (window.location.hash !== "#offices") {
    if (typeof switchView === "function") switchView("offices");
    else window.location.hash = "offices";
  }
  state.intl.selected = pendingPost;
  loadIntlIndex();
  loadIntlDossier(pendingPost);
}

if (window.location.hash === "#offices") loadIntlIndex();
