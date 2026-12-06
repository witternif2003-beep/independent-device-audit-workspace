import { buildReport } from "../lib/audit-engine.mjs";
import { emptyReport, sendJson } from "../lib/vercel-http.mjs";

export default function handler(request, response) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "Method not allowed." });
  return sendJson(response, 200, buildReport(emptyReport()));
}
