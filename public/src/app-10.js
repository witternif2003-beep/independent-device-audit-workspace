/* ---------------------------------------------------------------- */
/* Field office directory: the 56 domestic offices and 63 posts      */
/* shown as live-queue recipient labels only                         */
/* ---------------------------------------------------------------- */

VIEW_LABEL.offices = "FIELD OFFICES";

state.offices = state.offices ?? { query: "", scope: "" };

function officeDirectory() {
  const coverage = state.anomaly?.snapshot?.coverage;
  if (!coverage) return [];
  return [...(coverage.domestic_offices ?? []), ...(coverage.international_posts ?? [])];
}

function officeFiltered() {
  const query = (state.offices.query ?? "").trim().toLowerCase();
  const scope = state.offices.scope ?? "";
  return officeDirectory().filter((entry) => {
    if (scope && entry.scope !== scope) return false;
    if (!query) return true;
    return [entry.id, entry.label, entry.region, entry.scope].join(" ").toLowerCase().includes(query);
  });
}

function renderOfficeDirectory() {
  const snapshot = state.anomaly?.snapshot;
  const grid = $("office-grid");
  if (!snapshot || !grid) return;
  const coverage = snapshot.coverage ?? {};
  const directory = officeDirectory();
  const rows = officeFiltered();

  setAnomalyText("office-domestic", coverage.domestic ?? 0);
  setAnomalyText("office-international", coverage.international ?? 0);
  setAnomalyText("office-recipients", coverage.total ?? directory.length);
  setAnomalyText("office-queue", snapshot.summary.anomalies);
  setAnomalyText("offices-total", `${coverage.domestic ?? 0} + ${coverage.international ?? 0}`);
  setAnomalyText("offices-source-version", `KEV ${snapshot.source.catalog_version}`);
  setAnomalyText("offices-check", "LIVE · SHARED QUEUE");
  setAnomalyText("offices-tick", `SAME QUEUE · SEQ ${snapshot.seq}`);
  setAnomalyText("nav-office-count", coverage.total ?? directory.length);
  setAnomalyText("office-filter-count", `${rows.length} / ${directory.length}`);

  grid.innerHTML = rows
    .map(
      (entry) => `<article class="office-card">
        <div class="office-card-top">
          <strong>${esc(entry.label)}</strong>
          <span class="office-state-label">${esc(entry.scope === "INTERNATIONAL" ? "POST" : "OFFICE")}</span>
        </div>
        <p class="office-risk-summary">${esc(entry.region)} &middot; same live queue</p>
        <div class="office-card-bottom"><strong>${esc(entry.id)}</strong><span>recipient label</span></div>
      </article>`,
    )
    .join("");

  const empty = $("office-empty");
  if (empty) {
    empty.hidden = rows.length > 0;
    if (!rows.length) {
      empty.innerHTML =
        '<span class="empty-symbol">--</span><strong>No recipient matches this filter</strong><p>The directory is fixed at 56 domestic offices and 63 posts. Clearing the filter lists all of them.</p>';
    }
  }
}

/* The directory is carried in the anomaly snapshot, so opening this tab starts
 * the same source load the live queue uses. */
function startOfficeDirectory() {
  if (typeof startAnomalies === "function") startAnomalies();
}

document.addEventListener("click", (event) => {
  if (event.target.closest('[data-view="offices"]')) startOfficeDirectory();
});

$("office-search")?.addEventListener("input", (event) => {
  state.offices.query = event.target.value;
  renderOfficeDirectory();
});

$("office-scope")?.addEventListener("change", (event) => {
  state.offices.scope = event.target.value;
  renderOfficeDirectory();
});

if (window.location.hash === "#offices") {
  switchView("offices");
  startOfficeDirectory();
}
