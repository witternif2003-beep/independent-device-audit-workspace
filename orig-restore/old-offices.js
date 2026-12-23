import { mesh } from "../lib/omega/offices.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  try {
    return sendJson(response, 200, await mesh());
  } catch (error) {
    return sendJson(response, 500, { error: "MESH_FAILED", detail: String(error?.message ?? error) });
  }
}
