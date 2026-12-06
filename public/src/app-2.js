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
