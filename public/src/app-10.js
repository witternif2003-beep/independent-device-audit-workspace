/* ---------------------------------------------------------------- */
/* Field addenda: one dossier per office, in the supplied format.    */
/* The gate is measured live; the narrative is declared exercise.    */
/* This tab is self-contained: it reads /api/dossier only and shares */
/* no state, renderer or timer with the live anomaly tab.            */
/* ---------------------------------------------------------------- */

VIEW_LABEL.offices = "FIELD ADDENDA";

state.offices = state.offices ?? {
  index: null,
  gate: null,
  loading: false,
  detail: new Map(),
  pending: null,
  selected: null,
  query: "",
  scope: "",
  renderedKey: "",
  fetchedAt: 0,
  refresh: null,
  ticker: null,
};

const MONTHS_SHORT = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ADDENDA_REFRESH_MS = 20000;

const addendumCode = (value) => `AD. ${String(value).padStart(2, "0")}`;

const setOfficeText = (id, value) => {
  const node = $(id);
  if (node) node.textContent = value;
};

function officeEntries() {
  return state.offices.index?.offices ?? [];
}

function officeEntry(id) {
  const key = String(id ?? "").toUpperCase();
  return officeEntries().find((entry) => entry.office_id === key) ?? null;
}

function officeFiltered() {
  const query = (state.offices.query ?? "").trim().toLowerCase();
  const scope = state.offices.scope ?? "";
  return officeEntries().filter((entry) => {
    if (scope && entry.scope !== scope) return false;
    if (!query) return true;
    return [entry.office_id, entry.station, entry.region, entry.vector_code, entry.vector_label, entry.addendum]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });
}

function permalinkFor(id) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.searchParams.set("office", id);
  url.hash = "offices";
  return url.toString();
}

function activeGate() {
  const detail = state.offices.selected ? state.offices.detail.get(state.offices.selected) : null;
  return detail?.live ?? state.offices.gate ?? null;
}

function gateAgeSeconds() {
  const gate = activeGate();
  if (!gate || gate.error) return null;
  const measured = Date.parse(state.offices.fetchedAt || 0) || Date.parse(gate.generated_at);
  return Math.max(0, Math.round((Date.now() - measured) / 1000));
}

function liveAgeLabel() {
  const gate = activeGate();
  if (!gate) return "GATE PENDING";
  if (gate.error) return "GATE UNAVAILABLE";
  const age = gateAgeSeconds();
  if (age === null) return "GATE PENDING";
  return age <= 2 ? "LIVE · CHECKED NOW" : `LIVE · CHECKED ${age}s AGO`;
}

function setShareStatus(message) {
  const node = $("dossier-share-status");
  if (!node) return;
  node.textContent = message;
  clearTimeout(state.offices.statusTimer);
  state.offices.statusTimer = setTimeout(() => {
    node.textContent = "";
  }, 4000);
}

async function loadDossierIndex(force = false) {
  if (!force && (state.offices.loading || state.offices.index)) return;
  if (state.offices.loading) return;
  state.offices.loading = true;
  try {
    const response = await fetch("/api/dossier", {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.offices.index = payload;
    state.offices.gate = payload.live ?? null;
    state.offices.fetchedAt = Date.now();
    if (!state.offices.selected) {
      const wanted = new URL(window.location.href).searchParams.get("office");
      const initial = officeEntry(wanted) ?? officeFiltered()[0] ?? null;
      state.offices.selected = initial?.office_id ?? null;
    }
    renderOfficeDirectory();
    if (state.offices.selected) loadDossierDetail(state.offices.selected);
  } catch (error) {
    const empty = $("office-empty");
    if (empty) {
      empty.hidden = false;
      empty.innerHTML = `<span class="empty-symbol">--</span><strong>Addendum index unavailable</strong><p>${esc(error.message)}. The live anomaly tab is unaffected.</p>`;
    }
  } finally {
    state.offices.loading = false;
  }
}

async function loadDossierDetail(id, force = false) {
  const key = String(id ?? "").toUpperCase();
  if (!key) return;
  if (!force && (state.offices.detail.has(key) || state.offices.pending === key)) {
    renderDossier();
    return;
  }
  if (state.offices.pending === key) return;
  state.offices.pending = key;
  try {
    const response = await fetch(`/api/dossier?office=${encodeURIComponent(key)}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.offices.detail.set(key, payload);
    state.offices.fetchedAt = Date.now();
  } catch (error) {
    if (!state.offices.detail.has(key)) toast(`Addendum unavailable: ${error.message}`, "bad");
  } finally {
    if (state.offices.pending === key) state.offices.pending = null;
  }
  renderDossier();
}

function renderLiveGate() {
  const gate = activeGate();
  if (!gate) {
    return '<div class="chain-empty">Fetching the measured gate. The declared narrative below does not depend on it.</div>';
  }
  if (gate.error) {
    return `<div class="chain-empty">The gate could not be measured: ${esc(gate.detail ?? gate.error)}. The live anomaly tab is unaffected.</div>`;
  }
  const summary = gate.summary ?? {};
  const source = gate.source ?? {};
  return renderKv([
    ["Authority", `<a href="${esc(source.feed)}" target="_blank" rel="noreferrer">CISA KEV</a> + FIRST EPSS`, "is-good"],
    ["Catalog", `${esc(source.catalog_version)} · released ${esc(source.catalog_released)}`],
    ["Measured", `${esc(liveAgeLabel())} · fingerprint <code>${esc(shortHash(gate.fingerprint, 8, 6))}</code>`],
    [
      "Live rows",
      `${esc(summary.anomalies)} anomalies · ${esc(summary.critical)} critical · ${esc(summary.overdue)} overdue · ${esc(summary.ransomware)} ransomware-linked`,
    ],
    [
      "EPSS",
      source.epss?.ok
        ? `${esc(source.epss.scored)} scored`
        : `unavailable — ${esc(source.epss?.error ?? "no response")}`,
      source.epss?.ok ? "is-good" : "is-warn",
    ],
    ["Sequence", `${esc(gate.seq)} · tick ${esc(Math.round((gate.tick_ms ?? 3000) / 1000))}s`],
    ["Collection", "None connected — no SIGINT, intercept or office sensor", "is-warn"],
    ["Office-specific data", "None. This addendum carries the shared queue, not an office measurement.", "is-warn"],
  ]);
}

function renderDossier() {
  const target = $("office-dossier");
  if (!target) return;
  const id = state.offices.selected;
  const entry = officeEntry(id);
  if (!id || !entry) {
    target.innerHTML = '<div class="chain-empty">Select an addendum to open its dossier.</div>';
    return;
  }
  const detail = state.offices.detail.get(id);
  if (!detail) {
    target.innerHTML = `<div class="chain-empty">Loading addendum ${esc(addendumCode(entry.addendum))} · ${esc(entry.station)}&hellip;</div>`;
    return;
  }

  const header = detail.header;
  const declared = detail.declared;
  const gate = activeGate();
  const rows = gate && !gate.error ? gate.summary?.anomalies ?? "—" : "—";
  const sections = declared.sections
    .map(
      (section) => `<div class="dossier-sub-block">
        <h5>${esc(section.key)} / ${esc(section.title)}</h5>
        <ul class="dossier-list">${section.points.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>
      </div>`,
    )
    .join("");

  target.innerHTML = `
    <div class="dossier-head">
      <div class="dossier-mark">
        <span class="dossier-tag">DECLARED EXERCISE</span>
        <span>${esc(addendumCode(header.addendum))} · ${esc(entry.station)}</span>
      </div>
      <h2 class="dossier-subject">${esc(header.subject)}</h2>
      <div class="dossier-sub">REPORTING WINDOW ${esc(header.window)} · GATE ${esc(
        liveAgeLabel().replace("LIVE · ", ""),
      )} · TICK ${gate && !gate.error ? esc(Math.round((gate.tick_ms ?? 3000) / 1000)) : "--"}s</div>
      <div class="dossier-kv">${renderKv([
        ["Classification", header.classification, "is-warn"],
        ["Distribution", header.distribution],
        ["Priority", header.priority, "is-bad"],
      ])}</div>
      <p class="dossier-mark-note">${esc(header.marking_note)}</p>

      <div class="dossier-live">
        <div class="dossier-live-head">
          <span>LIVE GATE / MEASURED ON THIS TICK</span>
          <span class="dossier-live-tag" id="dossier-live-age">${esc(liveAgeLabel())}</span>
        </div>
        ${renderLiveGate()}
        <p class="dossier-mark-note">Only this gate is measured. Nothing in it is attributed to ${esc(
          entry.station,
        )}: every recipient on this desk receives the same ${esc(rows)} live rows.</p>
      </div>

      <div class="dossier-declared">
        <div class="dossier-banner">DECLARED — NOT MEASURED · NOT A FINDING</div>
        <h4>Vector ${esc(declared.vector.code)} · ${esc(declared.vector.label)}</h4>
        <p class="dossier-p">${esc(declared.audited_units)} declared units · ${esc(declared.protocol)} · ${esc(
          declared.declared_passes,
        )} passed / ${esc(declared.declared_failures)} failed in the narrative.</p>
        <div class="dossier-verdict">${esc(declared.verdict)}</div>
        ${sections}
        <h5>Impact &amp; range</h5>
        <ul class="dossier-list">${declared.impact.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>
        <h5>Directives</h5>
        <ul class="dossier-list dossier-ordered">${declared.directives.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>
        <p class="dossier-foot">${esc(detail.note)}</p>
      </div>
    </div>`;
}

function renderOfficeDirectory() {
  const grid = $("office-grid");
  if (!grid) return;
  const entries = officeEntries();
  const rows = officeFiltered();
  const gate = activeGate();
  const summary = gate && !gate.error ? gate.summary : null;
  const source = gate && !gate.error ? gate.source : null;

  setOfficeText("office-addenda", entries.length || 119);
  setOfficeText("office-vectors", state.offices.index?.vector_count ?? "--");
  setOfficeText("office-filter-count", `${rows.length} / ${entries.length}`);
  if (summary && source) {
    setOfficeText("office-queue", summary.anomalies);
    setOfficeText("office-catalog", source.catalog_version);
    setOfficeText("offices-total", entries.length || summary.recipients);
    setOfficeText(
      "offices-source-version",
      `KEV ${source.catalog_version} · EPSS ${source.epss?.ok ? "live" : "unavailable"}`,
    );
    setOfficeText("offices-check", "LIVE GATE · DECLARED ADDENDA");
    setOfficeText("offices-tick", `${liveAgeLabel()} · SEQ ${gate.seq}`);
    setOfficeText("nav-office-count", entries.length || summary.recipients);
  } else {
    setOfficeText("offices-tick", liveAgeLabel());
  }

  const key = `${state.offices.selected ?? ""}|${state.offices.query}|${state.offices.scope}|${rows
    .map((row) => row.office_id)
    .join(",")}`;
  if (key !== state.offices.renderedKey) {
    state.offices.renderedKey = key;
    grid.innerHTML = rows
      .map((row) => {
        const selected = row.office_id === state.offices.selected;
        return `<button class="dossier-index-row${selected ? " is-selected" : ""}" type="button" data-office="${esc(
          row.office_id,
        )}" aria-pressed="${selected}" role="listitem">
          <span class="dir-add">${esc(addendumCode(row.addendum))}</span>
          <span class="dir-office">${esc(row.office_id)}</span>
          <span class="dir-station">${esc(row.station)}</span>
          <span class="dir-vector">${esc(row.vector_code)} ${esc(row.vector_label)}</span>
          <span class="dir-units">${esc(row.audited_units)} declared</span>
        </button>`;
      })
      .join("");
  }

  const empty = $("office-empty");
  if (empty) {
    empty.hidden = rows.length > 0;
    if (!rows.length) {
      empty.innerHTML =
        '<span class="empty-symbol">--</span><strong>No addendum matches this filter</strong><p>The index holds 56 field offices and 63 posts. Clearing the filter lists all of them.</p>';
    }
  }

  const share = $("dossier-share");
  if (share) share.hidden = !state.offices.selected;
  if (state.offices.selected) {
    const input = $("dossier-permalink");
    const link = permalinkFor(state.offices.selected);
    if (input && input.value !== link) input.value = link;
    renderDossier();
  }
}

function selectOffice(id) {
  const entry = officeEntry(id);
  if (!entry) return;
  state.offices.selected = entry.office_id;
  state.offices.fetchedAt = Date.now();
  history.replaceState(null, "", permalinkFor(entry.office_id));
  loadDossierDetail(entry.office_id);
  renderOfficeDirectory();
}

function dossierExportPayload() {
  const id = state.offices.selected;
  const entry = officeEntry(id);
  const detail = state.offices.detail.get(id);
  if (!entry || !detail) return null;
  return {
    version: "integrity-desk.addendum/1",
    exported_at: new Date().toISOString(),
    mode: "DECLARED_EXERCISE_WITH_LIVE_GATE",
    office: {
      office_id: entry.office_id,
      scope: entry.scope,
      station: entry.station,
      region: entry.region,
      addendum: entry.addendum,
    },
    header: detail.header,
    live_gate: detail.live ?? state.offices.gate ?? null,
    declared: detail.declared,
    note: detail.note,
  };
}

function exportDossier() {
  const payload = dossierExportPayload();
  if (!payload) {
    toast("The addendum has not loaded yet", "warn");
    return;
  }
  const now = new Date();
  const name = `integrity-desk-${payload.office.office_id}-addendum-${payload.office.addendum}-${String(
    now.getUTCDate(),
  ).padStart(2, "0")}-${MONTHS_SHORT[now.getUTCMonth()]}-${now.getUTCFullYear()}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Exported ${name}`, "ok");
}

async function copyDossierLink() {
  const id = state.offices.selected;
  if (!id) return;
  const link = permalinkFor(id);
  try {
    await navigator.clipboard.writeText(link);
    setShareStatus("Link copied to the clipboard");
  } catch {
    const input = $("dossier-permalink");
    input?.focus();
    input?.select();
    const copied = typeof document.execCommand === "function" && document.execCommand("copy");
    setShareStatus(copied ? "Link copied to the clipboard" : "Select the field and copy");
  }
}

function startOfficeTicker() {
  if (state.offices.ticker) return;
  state.offices.ticker = setInterval(() => {
    const age = $("dossier-live-age");
    if (age) age.textContent = liveAgeLabel();
    const gate = activeGate();
    if (gate && !gate.error) setOfficeText("offices-tick", `${liveAgeLabel()} · SEQ ${gate.seq}`);
  }, 1000);
}

/* The addenda tab keeps itself current on its own timer while it is open. The
 * live anomaly tab has its own source, poll and renderer. */
function startOfficeRefresh() {
  if (state.offices.refresh) return;
  state.offices.refresh = setInterval(() => {
    if (window.location.hash !== "#offices" || document.visibilityState !== "visible") return;
    if (!state.offices.selected) return loadDossierIndex(true);
    loadDossierDetail(state.offices.selected, true);
  }, ADDENDA_REFRESH_MS);
}

function startOfficeDirectory() {
  startOfficeTicker();
  startOfficeRefresh();
  loadDossierIndex();
}

document.addEventListener("click", (event) => {
  const row = event.target.closest("[data-office]");
  if (row && row.dataset.office) {
    selectOffice(row.dataset.office);
    return;
  }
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

$("dossier-copy")?.addEventListener("click", copyDossierLink);
$("dossier-export")?.addEventListener("click", exportDossier);

if (window.location.hash === "#offices") {
  switchView("offices");
  startOfficeDirectory();
}
