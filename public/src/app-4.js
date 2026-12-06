const ADMIN_ACTIONS = [
  ["READ_LEDGER", "Read ledger", {}],
  ["UPDATE_INGESTION_SCHEMA", "Schema change \u00b7 no approver", {}],
  ["UPDATE_INGESTION_SCHEMA", "Schema change \u00b7 dual control", { second_approver_id: "reviewer.02" }],
  ["DELETE_SEALED_SEGMENT", "Delete sealed segment", { second_approver_id: "reviewer.02" }],
];

function renderAdmin(actions) {
  $("policy-actions").innerHTML = ADMIN_ACTIONS.map(
    ([action, label, context], index) =>
      `<button class="button button-outline button-small" type="button" data-action="${esc(action)}" data-index="${index}">${esc(label)}</button>`,
  ).join("");
}

async function loadAdmin() {
  try {
    const response = await fetch("/api/admin", { headers: { accept: "application/json" } });
    const data = await response.json();
    renderAdmin(data.policy.actions);
    $("audit-list").innerHTML = data.audit
      .slice()
      .reverse()
      .slice(0, 10)
      .map(
        (entry) => `<div class="chain-row">
          <b>#${esc(entry.seq)}</b>
          <span>${esc(entry.outcome ?? entry.event ?? "")}</span>
          <span class="chain-seal">${esc(shortHash(entry.seal, 22, 8))}</span>
          <span class="chain-tag">${esc((entry.action ?? "genesis").replace(/_/g, " "))}</span>
        </div>`,
      )
      .join("");
  } catch {
    $("audit-list").innerHTML = `<div class="chain-empty">Policy engine unavailable.</div>`;
  }
}

async function runAdminAction(action, context) {
  const target = $("admin-result");
  target.hidden = false;
  target.dataset.tone = "warn";
  target.innerHTML = `<strong>Authorising ${esc(action)}…</strong>`;
  try {
    const response = await fetch("/api/admin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, user: { id: "auditor.01", mfa_verified: true }, context }),
    });
    const result = await response.json();
    const refused = response.status !== 200;
    target.dataset.tone = refused ? "bad" : "ok";
    target.innerHTML = `<strong>${esc(result.error ?? result.status)}</strong>
      <span>${esc(result.detail ?? "Policy decision recorded.")}</span>
      <code>audit #${esc(result.audit_seq)} \u00b7 seal ${esc(shortHash(result.audit_seal, 20, 10))}</code>`;
    loadAdmin();
  } catch (error) {
    target.dataset.tone = "bad";
    target.innerHTML = `<strong>Request failed</strong><span>${esc(error.message)}</span>`;
  }
}

async function probeIngest() {
  const target = $("ingest-result");
  target.hidden = false;
  target.dataset.tone = "warn";
  target.innerHTML = "<strong>Posting a signed packet…</strong>";
  try {
    const response = await fetch("/api/ingest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        payload: { schema_version: "omega.evidence/2", cve_id: "CVE-0000-0000" },
        signature: "deadbeef",
      }),
    });
    const result = await response.json();
    target.dataset.tone = response.ok ? "ok" : "bad";
    target.innerHTML = `<strong>HTTP ${response.status} \u00b7 ${esc(result.error ?? result.status)}</strong>
      <span>${esc(result.detail ?? "Rejected before persistence.")}</span>
      <code>${esc(JSON.stringify(result))}</code>`;
  } catch (error) {
    target.dataset.tone = "bad";
    target.innerHTML = `<strong>Request failed</strong><span>${esc(error.message)}</span>`;
  }
}
