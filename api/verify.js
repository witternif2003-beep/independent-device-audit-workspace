import { verifyChain } from "../lib/omega/ledger.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export default function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  try {
    return sendJson(response, 200, verifyChain());
  } catch (error) {
    return sendJson(response, 500, { ok: false, error: "VERIFY_FAILED", detail: String(error?.message ?? error) });
  }
}
