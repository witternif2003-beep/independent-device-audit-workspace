import { snapshot } from "../lib/omega/ledger.mjs";
import { signSeal, verifySeal } from "../lib/omega/pqc.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/api/record", "https://omega.invalid");
  const seq = Number(url.searchParams.get("seq"));
  if (!Number.isFinite(seq)) return sendJson(response, 400, { error: "SEQ_REQUIRED" });

  const current = await snapshot();
  const record = current.records.find((r) => r.seq === seq);
  if (!record) return sendJson(response, 404, { error: "RECORD_NOT_IN_WINDOW", window: current.records.map((r) => r.seq) });

  const signature = signSeal(record.seal);
  return sendJson(response, 200, {
    record,
    seal_signature: signature,
    seal_signature_verified: verifySeal(record.seal, signature.signature),
    keys: current.pqc.keys,
  });
}
