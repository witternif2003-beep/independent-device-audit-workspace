import { sendJson } from "../lib/vercel-http.mjs";

export default function handler(request, response) {
  return sendJson(response, 403, {
    error: "Live import events are disabled on the read-only Vercel preview.",
    mode: "read-only-preview"
  });
}
