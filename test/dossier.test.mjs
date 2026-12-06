import test from "node:test";
import assert from "node:assert/strict";
import { dossier, dossierIndex, VECTORS, addendumFor, unitsFor } from "../lib/omega/dossier.mjs";
import { offices } from "../lib/omega/offices.mjs";
import { OFFICES } from "../lib/omega/mesh-directory.mjs";

test("every field office has a dossier in the supplied addendum format", async () => {
  const index = await dossierIndex();
  assert.equal(index.count, 56);
  assert.equal(index.offices.length, 56);
  assert.equal(new Set(index.offices.map((row) => row.addendum)).size, 56);
  assert.equal(index.offices[0].addendum, 7);
  assert.equal(index.offices[0].vector_code, VECTORS[0].code);

  for (const office of offices()) {
    const payload = await dossier(office.id);
    assert.ok(payload, `dossier for ${office.id}`);
    assert.equal(payload.office_id, office.id);
    assert.equal(payload.profile_basis, "SYNTHETIC_EXERCISE_PROFILE");
    assert.match(payload.header.subject, /ADDENDUM \d+/);
    assert.match(payload.header.subject, /DECLARED EXERCISE DOSSIER/);
    assert.match(payload.header.window, /Z \u2013 /);
    assert.equal(payload.declared.sections.length, 4);
    assert.deepEqual(payload.declared.sections.map((section) => section.key), ["A", "B", "C", "D"]);
    assert.equal(payload.declared.audited_units, unitsFor(OFFICES.find((row) => row.id === office.id)));
    assert.equal(payload.declared.audited_units % 2, 0);
    assert.ok(payload.declared.audited_units >= 36 && payload.declared.audited_units <= 60);
    assert.equal(payload.declared.declared_passes, 0);
    assert.ok(payload.declared.directives.length >= 3);
    assert.ok(payload.declared.impact.length >= 2);
    assert.match(payload.note, /unvalidated/);
  }
});

test("the live half mirrors the mesh node and never inherits declared content", async () => {
  const index = await dossierIndex();
  for (const row of index.offices) {
    const payload = await dossier(row.office_id);
    const live = payload.live;
    assert.equal(live.state, row.state);
    assert.equal(live.cve, row.cve);
    assert.equal(live.score, row.score);
    assert.equal(live.seq ?? payload.seq, payload.seq);
    assert.match(live.digest, /^[0-9a-f]{64}$/);
    assert.equal(live.seal.alg, "ML-DSA-65");
    assert.equal(typeof live.fec.ok, "boolean");
    assert.ok(!("vector" in live));
    assert.ok(!("audited_units" in live));

    if (live.state === "QUARANTINED") {
      assert.equal(live.fec.ok, false);
      assert.equal(live.score, null);
      assert.equal(live.status, null);
      assert.ok(live.quarantine);
      assert.equal(live.quarantine.proof.accepted, false);
    } else {
      assert.ok(live.score >= 0 && live.score <= 100);
      assert.ok(["CLEARED", "OPEN", "OVERDUE"].includes(live.status));
      assert.equal(live.quarantine, null);
    }
  }
});

test("vectors cycle across the 56 nodes and every archetype is reachable", async () => {
  const index = await dossierIndex();
  const seen = new Set(index.offices.map((row) => row.vector_code));
  assert.equal(seen.size, VECTORS.length);
  assert.equal(index.offices[VECTORS.length].vector_code, index.offices[0].vector_code);
  assert.equal(addendumFor(OFFICES[0]), 7);
  assert.equal(addendumFor(OFFICES[55]), 62);
  assert.equal(await dossier("FO-99"), null);
});
