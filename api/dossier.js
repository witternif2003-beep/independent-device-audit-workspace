import { dossier, dossierIndex, DOSSIER_VERSION } from "../lib/omega/dossier.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/dossier?id=FO-04   one office, live gate + declared exercise sections
 * /api/dossier?all=1      index of all 56, same tick
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    if (url.searchParams.get("all") === "1") {
      return sendJson(response, 200, await dossierIndex());
    }
    const id = (url.searchParams.get("id") ?? "").toUpperCase();
    if (!/^FO-\d{2}$/.test(id)) {
      return sendJson(response, 400, {
        error: "DOSSIER_ID_REQUIRED",
        detail: "Pass ?id=FO-01 (FO-01..FO-56) for one dossier, or ?all=1 for the index.",
        dossier_version: DOSSIER_VERSION,
      });
    }
    const payload = await dossier(id);
    if (!payload) {
      return sendJson(response, 404, { error: "OFFICE_NOT_IN_DIRECTORY", office_id: id });
    }
    return sendJson(response, 200, payload);
  } catch (error) {
    return sendJson(response, 500, { error: "DOSSIER_FAILED", detail: String(error?.message ?? error) });
  }
}
