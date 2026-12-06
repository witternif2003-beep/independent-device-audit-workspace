import { sendJson } from "../lib/vercel-http.mjs";

export default function handler(request, response) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "Method not allowed." });
  return sendJson(response, 200, {
    status: "ok",
    mode: "read-only-preview",
    persistence: "none",
    authentication: "read-only-empty-data"
  });
}
