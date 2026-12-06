import { ingest } from "../lib/omega/ledger.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

function readBody(request) {
  return new Promise((resolve, reject) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 65536) {
        reject(new Error("BODY_TOO_LARGE"));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    request.on("error", reject);
  });
}

export default async function handler(request, response) {
  if (request.method !== "POST") return methodNotAllowed(response, ["POST"]);
  let body;
  try {
    body = await readBody(request);
  } catch (error) {
    return sendJson(response, 400, { error: String(error?.message ?? error) });
  }
  const result = ingest(body);
  return sendJson(response, result.status, result.body);
}
