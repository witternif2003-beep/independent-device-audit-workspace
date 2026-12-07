import { sendJson } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

export default function handler(request, response) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "METHOD_NOT_ALLOWED" });
  return sendJson(response, 410, {
    error: "SIMULATION_REMOVED",
    detail:
      "The synthetic mesh stream is no longer served. The live source stream is at /api/anomaly-feed.",
    live_endpoint: "/api/anomaly-feed",
  });
}
