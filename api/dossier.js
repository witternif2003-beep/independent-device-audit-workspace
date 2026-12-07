import { dossier, dossierIndex, DOSSIER_VERSION, DOMESTIC_ADDENDUM_START, INTL_ADDENDUM_START } from "../lib/omega/dossier.mjs";
import { postCount } from "../lib/omega/intl-directory.mjs";
import { officeCount } from "../lib/omega/mesh-directory.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/dossier?id=FO-04          one domestic office, live gate + declared suite
 * /api/dossier?id=LG-07          one international post, same shape
 * /api/dossier?all=1             index of all 56 domestic dossiers
 * /api/dossier?all=1&scope=intl  index of all 63 international post dossiers
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    if (url.searchParams.get("all") === "1") {
      const requested = (url.searchParams.get("scope") ?? "domestic").toLowerCase();
      if (!["domestic", "intl", "international"].includes(requested)) {
        return sendJson(response, 400, {
          error: "DOSSIER_SCOPE_UNKNOWN",
          detail: "scope is domestic (default) or intl.",
          dossier_version: DOSSIER_VERSION,
        });
      }
      return sendJson(response, 200, await dossierIndex(Date.now(), requested === "domestic" ? "DOMESTIC" : "INTERNATIONAL"));
    }
    const id = (url.searchParams.get("id") ?? "").toUpperCase();
    if (!/^(FO|LG)-\d{2}$/.test(id)) {
      return sendJson(response, 400, {
        error: "DOSSIER_ID_REQUIRED",
        detail: `Pass ?id=FO-01..FO-${String(officeCount()).padStart(2, "0")} for a field office, ?id=LG-01..LG-${String(postCount()).padStart(2, "0")} for an international post, or ?all=1 (add &scope=intl for the post index).`,
        dossier_version: DOSSIER_VERSION,
        addenda: { domestic: DOMESTIC_ADDENDUM_START, international: INTL_ADDENDUM_START },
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
