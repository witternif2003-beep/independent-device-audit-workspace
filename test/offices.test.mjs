import test from "node:test";
import assert from "node:assert/strict";
import { mesh, officeCount, offices } from "../lib/omega/offices.mjs";

test("mesh covers 56 distinct public offices", () => {
  const list = offices();
  assert.equal(officeCount(), 56);
  assert.equal(list.length, 56);
  assert.equal(new Set(list.map((office) => office.id)).size, 56);
  assert.ok(list.every((office) => office.station.includes(",")));
  assert.deepEqual(list[0], {
    id: "FO-01",
    city: "Albany",
    state: "NY",
    region: "NORTHEAST",
    station: "Albany, NY",
    profile: list[0].profile,
  });
});

test("every node is sealed or quarantined with an executed proof", async () => {
  const result = await mesh();
  assert.equal(result.nodes.length, 56);
  assert.equal(result.rollup.sealed + result.rollup.quarantined, 56);
  assert.equal(result.profile_basis, "SYNTHETIC_EXERCISE_PROFILE");

  for (const node of result.nodes) {
    assert.ok(["SEALED", "QUARANTINED"].includes(node.state));
    assert.equal(node.checks.signature, true);
    assert.equal(node.packet.office_id, node.office_id);
    assert.match(node.packet.cve_id, /^CVE-\d{4}-\d{4,}$/);
  }

  for (const item of result.quarantine) {
    assert.equal(item.proof.accepted, false);
    assert.equal(item.code, "FEC_DECODE_FAILURE");
    assert.ok(item.proof.injected_bit_errors > 0);
  }
});

test("quarantined nodes carry no score and sealed nodes stay in range", async () => {
  const result = await mesh();
  for (const node of result.nodes) {
    if (node.state === "QUARANTINED") {
      assert.equal(node.score, null);
      assert.equal(node.disposition, null);
      continue;
    }
    assert.ok(node.score >= 0 && node.score <= 100);
    assert.ok(["GUARDED", "WATCH", "ELEVATED", "CRITICAL"].includes(node.band));
    assert.ok(["CLEARED", "OPEN", "OVERDUE"].includes(node.disposition.status));
  }
  const quarantineIds = new Set(result.quarantine.map((item) => item.office_id));
  assert.equal(result.rollup.quarantined, quarantineIds.size);
});
