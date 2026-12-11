import { georgiaFinanceBatch, georgiaFinanceDossier, GF_VERSION } from "../lib/omega/georgia-finance.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/georgia-finance?batch=1     records 0001-0025 across seven sectors, no ceiling
 * /api/georgia-finance?batch=40    records 0976-1000, still appending
 * /api/georgia-finance?id=GF-0001  one 25-indicator finance dossier, dated today
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    const id = url.searchParams.get("id");
    if (id) {
      const serial = Number(String(id).toUpperCase().replace(/^GF-/, ""));
      if (!Number.isInteger(serial) || serial < 1) {
        return sendJson(response, 400, {
          error: "ANOMALY_ID_REQUIRED",
          detail: "Pass ?id=GF-0001 for one entity dossier, or ?batch=1 for the first 25 records.",
          finance_version: GF_VERSION,
        });
      }
      const payload = await georgiaFinanceDossier(serial);
      if (!payload) {
        return sendJson(response, 404, {
          error: "ANOMALY_NOT_IN_REGISTER",
          anomaly_id: `GF-${String(serial).padStart(4, "0")}`,
          county_total: 159,
          source_ceiling: null,
        });
      }
      return sendJson(response, 200, payload);
    }

    const batch = Math.max(1, Math.floor(Number(url.searchParams.get("batch") ?? "1") || 1));
    return sendJson(response, 200, await georgiaFinanceBatch(batch));
  } catch (error) {
    return sendJson(response, 500, { error: "GEORGIA_FINANCE_REGISTER_FAILED", detail: String(error?.message ?? error) });
  }
}
