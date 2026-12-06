import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer as createNetServer } from "node:net";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hash = `sha256:${"b".repeat(64)}`;

function validRecord() {
  return {
    office: "Albany",
    state_or_territory: "NY",
    asset_id: "ASSET-INT-01",
    device_id: "DEVICE-INT-01",
    site: "Integration Test Site",
    model: "Fixture Model",
    serial_hash: hash,
    hardware_class: "TEST DEVICE",
    firmware_hash: hash,
    secure_boot_state: "VALID",
    tee_attestation_age: 12,
    last_calibration_date: "2026-02-01",
    operation_score: 94,
    malfunction_category: "TEST FIXTURE",
    compromised_confidence: 61,
    exceeded_max_ceiling_metrics: ["EE-03"],
    forensic_deep_dive_20: Array.from({ length: 20 }, (_, index) => ({
      metric_id: `EE-${String(index + 1).padStart(2, "0")}`,
      metric_name: `Integration metric ${index + 1}`,
      measured: { reading: 1 },
      limit: { source: "Test fixture", max_ceiling: 2 },
      uncertainty: 0.01,
      status: index === 2 ? "marginal" : "pass",
      evidence_hash: hash,
      suspected_cause: null,
      confidence_pct: 80,
      severity: "noncritical"
    })),
    audit_status: "PASS_100",
    evidence_hash: hash,
    battery: "10_POINT_S_TIER_OMEGA_ADMIN_BATTERY",
    designed_score: 100,
    device_tier: "P1_TIER_1",
    deployment_status: "DEPLOYED",
    contract_id: "CONTRACT-TEST",
    awardee: "Test awardee",
    standards_basis: "Test fixture only"
  };
}

function validProfile() {
  return {
    profile_id: "TEST-OEM-PROFILE",
    profile_version: "1.0",
    hardware_class: "TEST DEVICE",
    standards: [{
      standard_id: "TEST-OEM",
      revision: "A",
      authority: "OEM",
      source_ref: "Synthetic integration fixture"
    }],
    metrics: Array.from({ length: 20 }, (_, index) => ({
      metric_id: `EE-${String(index + 1).padStart(2, "0")}`,
      severity: "noncritical",
      weight: 1,
      checks: [{
        measurement_path: "reading",
        unit: "fixture-unit",
        standard_ref: "TEST-OEM@A",
        pass_range: { min: 0, max: 2 },
        marginal_range: { min: 0, max: 3 }
      }]
    }))
  };
}

async function reservePort() {
  const probe = createNetServer();
  await new Promise((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", resolve);
  });
  const port = probe.address().port;
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));
  return port;
}

test("HTTP import validates, persists, reports, and exports an authorized fixture", async (t) => {
  const tempDirectory = await mkdtemp(path.join(os.tmpdir(), "device-audit-test-"));
  const port = await reservePort();
  const child = spawn(process.execPath, ["server.mjs"], {
    cwd: ROOT,
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      AUDIT_DATA_FILE: path.join(tempDirectory, "audit-store.json")
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let serverOutput = "";
  let eventController;
  let eventReader;
  child.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
  child.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });
  t.after(async () => {
    eventController?.abort();
    await eventReader?.cancel().catch(() => {});
    if (child.exitCode === null) {
      child.kill("SIGTERM");
      await once(child, "exit");
    }
    await rm(tempDirectory, { recursive: true, force: true });
  });

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Server did not start. ${serverOutput}`)), 5000);
    child.stdout.on("data", (chunk) => {
      if (chunk.toString().includes("listening on")) {
        clearTimeout(timeout);
        resolve();
      }
    });
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Server exited with code ${code}. ${serverOutput}`));
    });
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  const healthResponse = await fetch(`${baseUrl}/api/health`);
  const health = await healthResponse.json();
  assert.equal(healthResponse.status, 200);
  assert.equal(health.authentication, "not-configured");

  eventController = new AbortController();
  const eventResponse = await fetch(`${baseUrl}/api/events`, {
    headers: { Accept: "text/event-stream" },
    signal: eventController.signal
  });
  assert.equal(eventResponse.status, 200);
  eventReader = eventResponse.body.getReader();
  const decoder = new TextDecoder();
  let eventBuffer = "";
  const readEvent = async (name) => {
    const marker = `event: ${name}\n`;
    while (!eventBuffer.includes(marker)) {
      const chunk = await eventReader.read();
      if (chunk.done) throw new Error(`Event stream closed before ${name}.`);
      eventBuffer += decoder.decode(chunk.value, { stream: true });
    }
    const start = eventBuffer.indexOf(marker);
    let end = eventBuffer.indexOf("\n\n", start);
    while (end < 0) {
      const chunk = await eventReader.read();
      if (chunk.done) throw new Error(`Event stream closed before ${name} completed.`);
      eventBuffer += decoder.decode(chunk.value, { stream: true });
      end = eventBuffer.indexOf("\n\n", start);
    }
    const frame = eventBuffer.slice(start, end);
    eventBuffer = eventBuffer.slice(end + 2);
    const dataLine = frame.split("\n").find((line) => line.startsWith("data: "));
    return dataLine ? JSON.parse(dataLine.slice(6)) : null;
  };
  const streamReady = await readEvent("stream-ready");
  assert.equal(streamReady.source, "validated-local-import-commits");

  const source = JSON.stringify({ devices: [validRecord()], standards_profile: validProfile() });
  const headers = {
    "X-Declared-Authorized": "true",
    "X-Authorization-Id": encodeURIComponent("TEST-AUTH-001"),
    "X-Scope-Note": encodeURIComponent("Synthetic integration fixture only"),
    "X-File-Name": encodeURIComponent("fixture.json"),
    "X-Audit-Format": "json"
  };
  const importResponse = await fetch(`${baseUrl}/api/import`, { method: "POST", headers, body: source });
  const imported = await importResponse.json();
  assert.equal(importResponse.status, 201);
  assert.equal(imported.accepted_rows, 1);
  assert.equal(imported.integrity.valid, true);
  const streamedImport = await readEvent("audit-imported");
  assert.equal(streamedImport.review_rows, 1);
  assert.equal(streamedImport.fail_rows, 0);
  assert.equal(streamedImport.deployed_rows, 1);
  assert.equal(imported.import.standards_profile.profile_id, "TEST-OEM-PROFILE");

  const reportResponse = await fetch(`${baseUrl}/api/report`);
  const report = await reportResponse.json();
  assert.equal(report.summary.distinct_devices, 1);
  assert.equal(report.summary.devices_not_100, 1);
  assert.equal(report.summary.deployed_device_records, 1);
  assert.equal(report.summary.deployed_devices_not_100, 1);
  assert.equal(report.devices_not_100[0].audit_status, "DEGRADED");
  assert.equal(report.devices_not_100[0].status_mismatch, true);
  assert.equal(report.devices_not_100[0].standards_profile.profile_id, "TEST-OEM-PROFILE");
  assert.equal(report.devices_not_100[0].forensic_deep_dive_20[2].status, "pass");
  assert.equal(report.devices_not_100[0].forensic_deep_dive_20[2].source_status, "marginal");
  assert.equal(report.offices.find((office) => office.office === "Albany").devices_audited, 1);
  assert.equal(report.offices.find((office) => office.office === "Albany").deployed_devices_not_100, 1);
  assert.equal(report.deployment_by_office_class[0].devices_deployed, 1);
  assert.equal(report.offices.length, 56);

  const exportResponse = await fetch(`${baseUrl}/api/export?kind=devices`);
  const exportedDevices = await exportResponse.json();
  assert.equal(exportResponse.status, 200);
  assert.equal(exportedDevices[0].device_id, "DEVICE-INT-01");
  assert.equal(exportedDevices[0].weighted_anomaly_score, 0);

  const deploymentExportResponse = await fetch(`${baseUrl}/api/export?kind=deployments`);
  const deploymentExport = await deploymentExportResponse.json();
  assert.equal(deploymentExportResponse.status, 200);
  assert.equal(deploymentExport[0].contract_id, "CONTRACT-TEST");

  const deploymentExceptionsResponse = await fetch(`${baseUrl}/api/export?kind=deployed-not-100`);
  const deploymentExceptions = await deploymentExceptionsResponse.json();
  assert.equal(deploymentExceptionsResponse.status, 200);
  assert.equal(deploymentExceptions[0].device_id, "DEVICE-INT-01");

  const duplicateResponse = await fetch(`${baseUrl}/api/import`, { method: "POST", headers, body: source });
  assert.equal(duplicateResponse.status, 409);
});
