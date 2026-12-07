import { anomalies } from "../lib/omega/anomalies.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  try {
    const payload = await anomalies();
    response.setHeader("Cache-Control", "no-store");
    return sendJson(response, 200, payload);
  } catch (error) {
    return sendJson(response, 500, {
      error: "ANOMALIES_FAILED",
      detail: String(error?.message ?? error),
    });
  }
}
