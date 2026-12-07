import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/* The dossier mixed a measured gate block with a declared exercise narrative,
 * a synthetic office profile and an inspection model. The desk no longer
 * serves that material. */
export default function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  return sendJson(response, 410, {
    error: "SIMULATION_REMOVED",
    detail:
      "The declared exercise dossier is no longer served. Live source rows are at /api/anomalies; the desk no longer publishes synthetic office profiles, vectors, intercepts or measurements.",
    live_endpoint: "/api/anomalies",
  });
}
