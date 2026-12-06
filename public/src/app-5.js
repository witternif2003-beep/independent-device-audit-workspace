/* ---------------------------------------------------------------- */
/* Shell                                                             */
/* ---------------------------------------------------------------- */

const VIEW_LABEL = { overview: "LIVE OVERVIEW", fabric: "FABRIC & SEALS", ops: "OPERATIONS", method: "METHOD & LIMITS" };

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
