import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/* The mesh assigned advisories to offices and injected transport faults. Both
 * are simulation; the live source rows replace them. */
export default function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  return sendJson(response, 410, {
    error: "SIMULATION_REMOVED",
    detail:
      "The synthetic per-office mesh is no longer served. Live CISA KEV and FIRST EPSS rows, with all 56 offices and 63 posts as recipients, are at /api/anomalies.",
    live_endpoint: "/api/anomalies",
  });
}
