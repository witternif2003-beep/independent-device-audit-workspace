import { authorityHealth, catalog, epssFor, replaySet } from "../lib/omega/kev.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const health = await authorityHealth();
  const epss = await epssFor(replaySet().slice(0, 60).map((entry) => entry.cveID));
  return sendJson(response, 200, {
    ...health,
    epss: { ok: epss.ok, error: epss.error, scored: epss.map.size, source: "https://api.first.org/data/v1/epss" },
    catalog_sample: replaySet().slice(0, 5).map((entry) => ({
      cve: entry.cveID,
      vendor: entry.vendorProject,
      product: entry.product,
      added: entry.dateAdded,
      due: entry.dueDate,
    })),
    publisher_count: new Set(catalog().entries.map((entry) => entry.vendorProject)).size,
  });
}
