import test from "node:test";
import assert from "node:assert/strict";
import healthHandler from "../api/health.js";
import reportHandler from "../api/report.js";
import importHandler from "../api/import.js";
import eventsHandler from "../api/events.js";
import exportHandler from "../api/export.js";

function mockResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: "",
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value = "") { this.body = String(value); }
  };
}

test("Vercel adapter is read-only and returns an empty 56-office scaffold", () => {
  const health = mockResponse();
  healthHandler({ method: "GET" }, health);
  assert.equal(health.statusCode, 200);
  assert.equal(JSON.parse(health.body).mode, "read-only-preview");

  const reportResponse = mockResponse();
  reportHandler({ method: "GET" }, reportResponse);
  const report = JSON.parse(reportResponse.body);
  assert.equal(report.offices.length, 56);
  assert.equal(report.summary.audit_records, 0);
  assert.equal(report.offices.every((office) => office.status === "NO DATA"), true);
});

test("Vercel adapter rejects imports and live event monitoring", () => {
  const importResponse = mockResponse();
  importHandler({ method: "POST" }, importResponse);
  assert.equal(importResponse.statusCode, 403);

  const eventsResponse = mockResponse();
  eventsHandler({ method: "GET" }, eventsResponse);
  assert.equal(eventsResponse.statusCode, 403);
});

test("Vercel read-only exports contain no device records", () => {
  const response = mockResponse();
  exportHandler({ method: "GET", url: "/api/export?kind=devices" }, response);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), []);
});
