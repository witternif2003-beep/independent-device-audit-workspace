import { authorize, auditLog, policy } from "../lib/omega/admin.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

function readBody(request) {
  return new Promise((resolve, reject) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 32768) {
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
  if (request.method === "GET") {
    return sendJson(response, 200, { policy: policy(), audit: auditLog() });
  }
  if (request.method !== "POST") return methodNotAllowed(response, ["GET", "POST"]);

  let body;
  try {
    body = await readBody(request);
  } catch (error) {
    return sendJson(response, 400, { error: String(error?.message ?? error) });
  }
  const result = authorize(body);
  return sendJson(response, result.status, result.body);
}
