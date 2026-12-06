import { snapshot } from "../lib/omega/ledger.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  try {
    return sendJson(response, 200, await snapshot());
  } catch (error) {
    return sendJson(response, 500, { error: "SNAPSHOT_FAILED", detail: String(error?.message ?? error) });
  }
}
