import { createServer } from "node:http";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import {
  AuditInputError,
  BATTERY_NAME,
  DEVICE_TIER,
  REQUIRED_COLUMNS,
  buildReport,
  createChainedEvent,
  normalizeAuditRow,
  parseAuditInput,
  sealRecord,
  sha256,
  validateStandardsProfile,
  verifyIntegrity
} from "./lib/audit-engine.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_FILE = path.resolve(process.env.AUDIT_DATA_FILE || path.join(ROOT, "data", "audit-store.json"));
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const DEFAULT_MAX_TEE_AGE = 30;
const configuredTeeAge = Number(process.env.MAX_TEE_ATTESTATION_AGE ?? DEFAULT_MAX_TEE_AGE);
const MAX_TEE_AGE = Number.isFinite(configuredTeeAge) && configuredTeeAge >= 0 ? configuredTeeAge : DEFAULT_MAX_TEE_AGE;
const configuredCriticalFailCount = Number(process.env.CRITICAL_FAIL_COUNT ?? 0);
const CRITICAL_FAIL_COUNT = Number.isInteger(configuredCriticalFailCount) && configuredCriticalFailCount >= 0
  ? configuredCriticalFailCount
  : 0;

let mutationQueue = Promise.resolve();
const eventClients = new Set();

function queueMutation(task) {
  const next = mutationQueue.then(task, task);
  mutationQueue = next.catch(() => {});
  return next;
}

async function readStore() {
  try {
    const text = await readFile(DATA_FILE, "utf8");
    const store = JSON.parse(text);
    if (!store || store.schema_version !== 1 || !Array.isArray(store.imports) || !Array.isArray(store.records)) {
      throw new Error("Audit store shape is invalid.");
    }
    return store;
  } catch (error) {
    if (error.code === "ENOENT") return { schema_version: 1, imports: [], records: [] };
    throw error;
  }
}

async function writeStore(store) {
  await mkdir(path.dirname(DATA_FILE), { recursive: true });
  const temporary = `${DATA_FILE}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(store, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  await rename(temporary, DATA_FILE);
}

function securityHeaders(response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'");
}

function sendJson(response, statusCode, payload) {
  securityHeaders(response);
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(payload));
}

function sendError(response, statusCode, message, issues = []) {
  sendJson(response, statusCode, { error: message, issues });
}

function writeStreamEvent(response, eventName, payload) {
  response.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function openEventStream(request, response) {
  if (request.headers["sec-fetch-site"] && request.headers["sec-fetch-site"] !== "same-origin") {
    return sendError(response, 403, "Cross-site event streams are not accepted.");
  }
  securityHeaders(response);
  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no"
  });
  response.flushHeaders();
  eventClients.add(response);
  writeStreamEvent(response, "stream-ready", {
    mode: "offline-authorized-imports-only",
    source: "validated-local-import-commits"
  });
  const heartbeat = setInterval(() => {
    if (!response.destroyed && !response.writableEnded) response.write(": keepalive\n\n");
  }, 20000);
  response.on("close", () => {
    clearInterval(heartbeat);
    eventClients.delete(response);
  });
}

function broadcastImport(event) {
  const payload = {
    import_id: event.import_id,
    received_at: event.received_at,
    accepted_rows: event.accepted_rows,
    review_rows: event.review_rows,
    fail_rows: event.fail_rows,
    deployed_rows: event.deployed_rows,
    chain_hash: event.chain_hash
  };
  for (const client of eventClients) {
    if (client.destroyed || client.writableEnded) {
      eventClients.delete(client);
      continue;
    }
    writeStreamEvent(client, "audit-imported", payload);
  }
}

function decodeHeader(value, fallback = "") {
  if (!value) return fallback;
  try {
    return decodeURIComponent(value);
  } catch {
    return fallback;
  }
}

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_UPLOAD_BYTES) {
        tooLarge = true;
        chunks.length = 0;
      } else if (!tooLarge) {
        chunks.push(chunk);
      }
    });
    request.on("end", () => {
      if (tooLarge) {
        const error = new Error("Upload exceeds the 12 MiB limit.");
        error.statusCode = 413;
        reject(error);
      } else {
        resolve(Buffer.concat(chunks));
      }
    });
    request.on("error", reject);
  });
}

function isScoped(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Each input row must be an object.");
  const tier = String(row.device_tier ?? "").trim();
  const battery = String(row.battery ?? "").trim();
  if (!tier || !battery) throw new Error("device_tier and battery are required for scope filtering.");
  if (tier !== DEVICE_TIER || battery !== BATTERY_NAME) return false;
  if (row.designed_score === null || row.designed_score === undefined || String(row.designed_score).trim() === "") {
    throw new Error("designed_score is required for scope filtering.");
  }
  const designedScore = Number(row.designed_score);
  if (!Number.isFinite(designedScore) || designedScore < 0 || designedScore > 100) {
    throw new Error("designed_score must be a number from 0 to 100.");
  }
  if (designedScore !== 100) return false;
  const missing = REQUIRED_COLUMNS.filter((column) => !Object.hasOwn(row, column));
  if (missing.length) throw new Error(`Missing required fields: ${missing.join(", ")}.`);
  return true;
}

function recordIdentity(record) {
  return `${record.office.toLowerCase()}|${record.asset_id}|${record.device_id}`;
}

async function importAudit(request, response) {
  if (request.headers["sec-fetch-site"] && request.headers["sec-fetch-site"] !== "same-origin") {
    return sendError(response, 403, "Cross-site import requests are not accepted.");
  }
  if (request.headers["x-declared-authorized"] !== "true") {
    return sendError(response, 403, "Confirm the authorization declaration before importing.");
  }

  const authorizationId = decodeHeader(request.headers["x-authorization-id"], "").trim();
  const scopeNote = decodeHeader(request.headers["x-scope-note"], "").trim();
  const filename = path.basename(decodeHeader(request.headers["x-file-name"], "audit-export")).slice(0, 160);
  const format = String(request.headers["x-audit-format"] ?? "").toLowerCase();
  if (!authorizationId || authorizationId.length > 160) {
    return sendError(response, 400, "A written authorization or audit reference is required (up to 160 characters).");
  }
  if (!scopeNote || scopeNote.length > 500) {
    return sendError(response, 400, "A concise authorized scope note is required (up to 500 characters).");
  }
  if (!filename || !["csv", "json"].includes(format)) {
    return sendError(response, 400, "Choose a .csv or .json audit export.");
  }

  let body;
  try {
    body = await readRequestBody(request);
  } catch (error) {
    return sendError(response, error.statusCode ?? 400, error.message);
  }
  if (!body.length) return sendError(response, 400, "The selected file is empty.");

  const sourceFileHash = sha256(body);
  let rawRows;
  let standardsProfile;
  try {
    const parsedInput = parseAuditInput(body.toString("utf8"), format);
    rawRows = parsedInput.rows;
    standardsProfile = parsedInput.standards_profile ? validateStandardsProfile(parsedInput.standards_profile) : null;
  } catch (error) {
    if (error instanceof AuditInputError) return sendError(response, 422, error.message, error.issues);
    return sendError(response, 422, `Audit export or standards profile validation failed: ${error.message}`);
  }

  return queueMutation(async () => {
    let store;
    try {
      store = await readStore();
    } catch {
      return sendError(response, 500, "Stored audit data could not be read; no import was written.");
    }
    const integrity = verifyIntegrity(store);
    if (!integrity.valid) return sendError(response, 409, "Stored audit integrity check failed. Import is blocked.", [integrity.reason]);
    if (store.imports.some((event) => event.source_file_sha256 === sourceFileHash)) {
      return sendError(response, 409, "This exact source file was already imported.");
    }

    const accepted = [];
    const rejected = [];
    let ignoredOutOfScope = 0;
    for (let index = 0; index < rawRows.length; index += 1) {
      const row = rawRows[index];
      try {
        if (!isScoped(row)) {
          ignoredOutOfScope += 1;
          continue;
        }
        accepted.push(normalizeAuditRow(row, MAX_TEE_AGE, CRITICAL_FAIL_COUNT, standardsProfile));
      } catch (error) {
        rejected.push(`Row ${format === "csv" ? index + 2 : index + 1}: ${error.message}`);
      }
    }

    if (rejected.length) {
      return sendError(response, 422, "Import was rejected atomically: one or more in-scope rows failed validation.", rejected.slice(0, 50));
    }
    if (!accepted.length) {
      return sendError(response, 422, "No in-scope P1_TIER_1 records using the required battery and designed_score 100 were found.");
    }

    const identities = new Set();
    for (const record of accepted) {
      const identity = recordIdentity(record);
      if (identities.has(identity)) return sendError(response, 422, "Import contains duplicate office / asset_id / device_id records.");
      identities.add(identity);
    }

    const importId = randomUUID();
    const receivedAt = new Date().toISOString();
    const records = accepted.map((record) => sealRecord({
      ...record,
      import_id: importId,
      imported_at: receivedAt,
      source_file_sha256: sourceFileHash
    }));
    const previousHash = store.imports.at(-1)?.chain_hash ?? "GENESIS";
    const event = createChainedEvent({
      import_id: importId,
      received_at: receivedAt,
      filename,
      file_format: format,
      source_file_sha256: sourceFileHash,
      authorization_id: authorizationId,
      scope_note: scopeNote,
      authorization_self_attested: true,
      parser_version: "1.0.0",
      max_tee_attestation_age_days: MAX_TEE_AGE,
      external_critical_fail_count: CRITICAL_FAIL_COUNT,
      standards_profile: standardsProfile,
      accepted_rows: records.length,
      review_rows: records.filter((record) => record.needs_review).length,
      fail_rows: records.filter((record) => record.audit_status === "FAIL").length,
      deployed_rows: records.filter((record) => record.deployment_status === "DEPLOYED").length,
      ignored_out_of_scope_rows: ignoredOutOfScope,
      record_hashes: records.map((record) => record.record_sha256)
    }, previousHash);

    store.imports.push(event);
    store.records.push(...records);
    try {
      await writeStore(store);
    } catch {
      return sendError(response, 500, "Import could not be persisted; no success was recorded.");
    }
    const report = buildReport(store);
    broadcastImport(event);
    return sendJson(response, 201, {
      message: "Validated audit export imported.",
      import: event,
      accepted_rows: records.length,
      ignored_out_of_scope_rows: ignoredOutOfScope,
      integrity: report.integrity,
      summary: report.summary
    });
  });
}

function csvCell(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function toDevicesCsv(devices) {
  const columns = [
    "office", "state_or_territory", "asset_id", "device_id", "site", "hardware_class", "model",
    "serial_hash", "firmware_hash", "secure_boot_state", "tee_attestation_state", "tee_attestation_age",
    "last_calibration_date", "deployment_status", "contract_id", "awardee", "quantity_deployed",
    "standards_basis", "procurement_source_url", "operation_score", "malfunction_category",
    "compromised_confidence", "source_confidence_band", "weighted_anomaly_score", "confidence_band",
    "audit_status", "source_audit_status", "status_mismatch", "exceeded_max_ceiling_metrics",
    "forensic_deep_dive_20", "evidence_hash", "source_file_sha256", "record_sha256", "import_id"
  ];
  const lines = [columns.join(",")];
  for (const device of devices) {
    lines.push(columns.map((column) => csvCell(Array.isArray(device[column]) ? JSON.stringify(device[column]) : device[column])).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

async function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/health") {
    return sendJson(response, 200, {
      status: "ok",
      mode: "offline-authorized-imports-only",
      tee_attestation_max_age_days: MAX_TEE_AGE,
      external_critical_fail_count: CRITICAL_FAIL_COUNT,
      persistence: "local-json-store",
      authentication: "not-configured"
    });
  }
  if (request.method === "GET" && url.pathname === "/api/events") return openEventStream(request, response);
  if (request.method === "GET" && url.pathname === "/api/report") {
    try {
      const store = await readStore();
      return sendJson(response, 200, buildReport(store));
    } catch {
      return sendError(response, 500, "Stored audit data could not be read.");
    }
  }
  if (request.method === "POST" && url.pathname === "/api/import") return importAudit(request, response);
  if (request.method === "GET" && url.pathname === "/api/export") {
    try {
      const store = await readStore();
      const report = buildReport(store);
      if (!report.integrity.valid) return sendError(response, 409, "Export blocked because the local integrity check failed.");
      const kind = url.searchParams.get("kind") ?? "report";
      if (kind === "devices-csv") {
        const content = toDevicesCsv(report.devices_not_100);
        securityHeaders(response);
        response.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="p1_tier1_devices_not_100_sorted.csv"',
          "Cache-Control": "no-store"
        });
        return response.end(content);
      }
      const officeSummary = [...report.offices, ...report.other_offices].sort((left, right) =>
        (right.max_reported_confidence ?? -1) - (left.max_reported_confidence ?? -1)
      );
      const payload = kind === "devices"
        ? report.devices_not_100
        : kind === "deployments"
          ? report.deployed_devices
          : kind === "deployed-not-100"
            ? report.deployed_devices_not_100
          : kind === "deployment-coverage"
            ? report.deployment_by_office_class
            : kind === "offices"
              ? officeSummary
              : report;
      const filename = kind === "devices"
        ? "p1_tier1_devices_not_100_sorted.json"
        : kind === "deployments"
          ? "p1_tier1_deployed_devices.json"
          : kind === "deployed-not-100"
            ? "p1_tier1_deployed_devices_not_100_sorted.json"
          : kind === "deployment-coverage"
            ? "p1_tier1_deployment_by_office_class.json"
            : kind === "offices"
              ? "p1_tier1_per_office_summary.json"
              : "audit-evidence-report.json";
      securityHeaders(response);
      response.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store"
      });
      return response.end(`${JSON.stringify(payload, null, 2)}\n`);
    } catch {
      return sendError(response, 500, "Report could not be exported.");
    }
  }
  return sendError(response, 404, "API route not found.");
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

async function serveStatic(request, response, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return sendError(response, 400, "Invalid URL path.");
  }
  const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
  const filePath = path.resolve(PUBLIC_DIR, relativePath);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    return sendError(response, 404, "File not found.");
  }
  try {
    const content = await readFile(filePath);
    securityHeaders(response);
    response.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath)] ?? "application/octet-stream",
      "Cache-Control": "no-store"
    });
    if (request.method === "HEAD") return response.end();
    return response.end(content);
  } catch {
    return sendError(response, 404, "File not found.");
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://workspace.invalid");
  if (url.pathname.startsWith("/api/")) return handleApi(request, response, url);
  if (request.method !== "GET" && request.method !== "HEAD") return sendError(response, 405, "Method not allowed.");
  return serveStatic(request, response, url);
});

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";
server.listen(port, host, () => {
  console.log(`Independent audit workspace listening on http://${host}:${port}`);
  console.log(`Local data file: ${DATA_FILE}`);
  console.log(`Required CSV columns: ${REQUIRED_COLUMNS.length}; battery: ${BATTERY_NAME}`);
});

server.on("error", (error) => {
  console.error(`Server error: ${error.message}`);
  process.exitCode = 1;
});
