import { snapshot } from "../lib/omega/ledger.mjs";
import { telemetry } from "../lib/omega/telemetry.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  try {
    const current = await snapshot();
    return sendJson(response, 200, await telemetry(current));
  } catch (error) {
    return sendJson(response, 500, { error: "TELEMETRY_FAILED", detail: String(error?.message ?? error) });
  }
}
