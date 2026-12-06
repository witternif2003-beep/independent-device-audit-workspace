import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";

const TE = new TextEncoder();

export function bytesOf(value) {
  if (typeof value === "string") return TE.encode(value);
  if (value instanceof Uint8Array) return value;
  return TE.encode(JSON.stringify(value));
}

/** SHA-256 over the concatenation of the given parts, returned as hex. */
export function h256(...parts) {
  const h = sha256.create();
  for (const part of parts) h.update(bytesOf(part));
  return bytesToHex(h.digest());
}

/** SHA-256 as raw 32 bytes. */
export function digest32(...parts) {
  const h = sha256.create();
  for (const part of parts) h.update(bytesOf(part));
  return h.digest();
}

/** Deterministic JSON so hashes never depend on key order. */
export function canonical(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  const keys = Object.keys(value).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
}

export function truncate(value, max = 96) {
  const text = String(value ?? "");
  return text.length > max ? text.slice(0, max - 1) + "\u2026" : text;
}

export { bytesToHex, hexToBytes, utf8ToBytes };
