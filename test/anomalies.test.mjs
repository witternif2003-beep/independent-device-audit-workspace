import test from "node:test";
import assert from "node:assert/strict";
import { anomalies, RECIPIENTS } from "../lib/omega/anomalies.mjs";

test("live anomalies cover every public recipient without synthetic data", async () => {
  const snapshot = await anomalies();
  assert.equal(snapshot.mode, "LIVE_SOURCE_ONLY");
  assert.equal(snapshot.coverage.domestic, 56);
  assert.equal(snapshot.coverage.international, 63);
  assert.equal(snapshot.coverage.total, 119);
  assert.equal(RECIPIENTS.length, 119);
  assert.equal(snapshot.summary.recipients, 119);
  assert.equal(snapshot.source.sigint.connected, false);
  assert.ok(snapshot.anomalies.length > 0);

  for (const row of snapshot.anomalies) {
    assert.match(row.cve_id, /^CVE-\d{4}-\d{4,}$/);
    assert.ok(row.signals.length > 0);
    assert.ok(["CRITICAL", "HIGH", "MEDIUM"].includes(row.severity));
    assert.ok(row.signals.every((signal) => typeof signal.code === "string"));
    assert.equal(row.profile, undefined);
    assert.equal(row.declared, undefined);
    assert.equal(row.forensic, undefined);
    assert.equal(row.simulated, undefined);
  }

  assert.equal(snapshot.source.basis, "LIVE_SOURCE_DATA");
  assert.equal(snapshot.source.applies_to.total, 119);
  assert.ok(snapshot.source.fields.includes("dueDate"));
  assert.ok(!JSON.stringify(snapshot).includes("SYNTHETIC"));
  assert.ok(!JSON.stringify(snapshot).includes("DECLARED"));
});
