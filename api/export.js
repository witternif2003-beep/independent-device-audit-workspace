import { buildReport } from "../lib/audit-engine.mjs";
import { emptyReport, securityHeaders, sendJson } from "../lib/vercel-http.mjs";

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export default function handler(request, response) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "Method not allowed." });
  const url = new URL(request.url ?? "/api/export", "https://preview.invalid");
  const report = buildReport(emptyReport());
  const kind = url.searchParams.get("kind") ?? "report";
  if (kind === "devices-csv") {
    const headers = ["office", "state_or_territory", "asset_id", "device_id", "hardware_class", "model", "operation_score", "audit_status"];
    const payload = `${headers.map(csvCell).join(",")}\r\n`;
    securityHeaders(response);
    response.statusCode = 200;
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", 'attachment; filename="p1_tier1_devices_not_100_sorted.csv"');
    response.setHeader("Cache-Control", "no-store");
    return response.end(payload);
  }

  const offices = [...report.offices, ...report.other_offices];
  const payload = kind === "devices" ? report.devices_not_100
    : kind === "deployments" ? report.deployed_devices
      : kind === "deployed-not-100" ? report.deployed_devices_not_100
        : kind === "deployment-coverage" ? report.deployment_by_office_class
          : kind === "offices" ? offices
            : report;
  const filename = kind === "devices" ? "p1_tier1_devices_not_100_sorted.json"
    : kind === "deployments" ? "p1_tier1_deployed_devices.json"
      : kind === "deployed-not-100" ? "p1_tier1_deployed_devices_not_100_sorted.json"
        : kind === "deployment-coverage" ? "p1_tier1_deployment_by_office_class.json"
          : kind === "offices" ? "p1_tier1_per_office_summary.json"
            : "audit-evidence-report.json";
  securityHeaders(response);
  response.statusCode = 200;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  response.setHeader("Cache-Control", "no-store");
  return response.end(`${JSON.stringify(payload, null, 2)}\n`);
}
