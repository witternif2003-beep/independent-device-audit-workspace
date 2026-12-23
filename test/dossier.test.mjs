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

    // A shared export must keep the halves apart: the declared object carries
    // none of the measured fields, so re-publishing it cannot imply a reading.
    for (const measured of ["state", "digest", "seal", "fec", "score", "cve", "quarantine"]) {
      assert.ok(!(measured in payload.declared), `declared must not carry ${measured}`);
    }
    for (const supplied of ["vector", "audited_units", "sections", "directives"]) {
      assert.ok(!(supplied in payload.live), `live must not carry ${supplied}`);
    }
  }
});

test("the live half mirrors the mesh node and never inherits declared content", async () => {
  const now = Date.now();
  const index = await dossierIndex(now);
  for (const row of index.offices) {
    const payload = await dossier(row.office_id, now);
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

test("international posts carry their own dossiers and continue the addendum series", async () => {
  const now = Date.now();
  const index = await dossierIndex(now, "INTERNATIONAL");
  assert.equal(index.scope, "INTERNATIONAL");
  assert.equal(index.count, 63);
  assert.equal(index.offices.length, 63);
  const addenda = index.offices.map((row) => row.addendum);
  assert.equal(new Set(addenda).size, 63);
  assert.equal(Math.min(...addenda), 63);
  assert.equal(Math.max(...addenda), 125);

  for (const row of index.offices) {
    assert.match(row.office_id, /^LG-\d{2}$/);
    const payload = await dossier(row.office_id, now);
    assert.equal(payload.scope, "INTERNATIONAL");
    assert.ok(payload.country, `country for ${row.office_id}`);
    assert.match(payload.header.subject, /INTERNATIONAL POST/);
    assert.match(payload.header.subject, /LEGAT/);
    assert.equal(payload.declared.sections.length, 4);
    assert.equal(payload.declared.declared_passes, 0);
    assert.equal(payload.live.state, row.state);
  }

  assert.equal(await dossier("LG-64"), null);
  assert.equal(await dossier("FO-99"), null);
});

test("every dossier carries the industry-standards forensic suite, declared only", async () => {
  const families = new Set();
  const companies = new Set();
  for (const row of (await dossierIndex()).offices) {
    const payload = await dossier(row.office_id);
    const forensic = payload.forensic;
    assert.equal(forensic.declared, true);
    assert.ok(forensic.counts.stages >= 12);
    assert.ok(forensic.counts.instruments >= 7);
    assert.ok(forensic.counts.measurements >= 8);
    assert.ok(forensic.counts.standards >= 15);
    assert.ok(forensic.counts.controls >= 14);
    assert.equal(forensic.custody.length, 8);
    assert.equal(forensic.uncertainty.length, 7);
    assert.match(forensic.baseline.statement, /not an NSA/);
    assert.ok(forensic.baseline.not_claimed.some((line) => /FIPS 140-3/.test(line)));
    assert.match(forensic.standards_note, /No clause text is reproduced/);

    for (const measurement of forensic.measurements) {
      assert.ok(measurement.parameter && measurement.method);
      assert.ok(measurement.value !== undefined && measurement.value !== null);
      assert.ok(measurement.tolerance && measurement.uncertainty && measurement.basis);
    }

    // The suite is declared content and stays out of the measured half.
    assert.ok(!("forensic" in payload.live));
    assert.ok(!("digest" in forensic) && !("seal" in forensic) && !("score" in forensic));
    families.add(forensic.family);
    companies.add(forensic.sample.lab);
  }
  assert.ok(families.size >= 8);
  assert.ok(companies.size >= 2);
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
