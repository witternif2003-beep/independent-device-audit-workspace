import { sendJson } from "../lib/vercel-http.mjs";

export default function handler(request, response) {
  return sendJson(response, 403, {
    error: "Imports are disabled on the read-only Vercel preview.",
    mode: "read-only-preview"
  });
}
