/**
 * Post-quantum provenance primitives.
 *
 * ML-DSA-65 (FIPS 204) signs every chain seal; ML-KEM-768 (FIPS 203) performs
 * the ingress -> processor key establishment. Keys are derived from a seed so
 * stateless function instances all verify the same chain.
 *
 * Honest caveat: a seed-derived key held in one process is a demo key
 * hierarchy, not an HSM/KMS-backed key ceremony.
 */
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa";
import { ml_kem768 } from "@noble/post-quantum/ml-kem";
import { digest32, utf8ToBytes, bytesToHex } from "./util.mjs";

const envSeed = process.env.OMEGA_SEAL_SEED ?? "omega-integrity-fabric/dev-seed";
const KEY_MODE = process.env.OMEGA_SEAL_SEED ? "SEEDED" : "DEV_DETERMINISTIC";

const MLDSA_SEED = digest32(envSeed, "|omega|ml-dsa-65|");
// FIPS 203 keygen takes a 64-byte seed (d || z).
const MLKEM_SEED = new Uint8Array([...digest32(envSeed, "|omega|ml-kem-768|d"), ...digest32(envSeed, "|omega|ml-kem-768|z")]);

let dsaKeypair = null;
let kemKeypair = null;

function dsa() {
  if (!dsaKeypair) dsaKeypair = ml_dsa65.keygen(MLDSA_SEED);
  return dsaKeypair;
}
function kem() {
  if (!kemKeypair) kemKeypair = ml_kem768.keygen(MLKEM_SEED);
  return kemKeypair;
}

export function keyInfo() {
  const { publicKey } = dsa();
  return {
    algorithm: "ML-DSA-65",
    standard: "FIPS 204",
    mode: KEY_MODE,
    public_key_bytes: publicKey.length,
    public_key_fingerprint: bytesToHex(digest32(publicKey)).slice(0, 32),
    kem: { algorithm: "ML-KEM-768", standard: "FIPS 203", ciphertext_bytes: 1088, shared_secret_bytes: 32 },
  };
}

export function signSeal(digestHex) {
  const signature = ml_dsa65.sign(dsa().secretKey, utf8ToBytes(digestHex));
  return {
    alg: "ML-DSA-65",
    standard: "FIPS 204",
    signature: Buffer.from(signature).toString("base64"),
    signature_bytes: signature.length,
  };
}

export function verifySeal(digestHex, signatureB64) {
  try {
    const signature = Buffer.from(signatureB64, "base64");
    return ml_dsa65.verify(dsa().publicKey, utf8ToBytes(digestHex), signature);
  } catch {
    return false;
  }
}

/**
 * One ML-KEM-768 encapsulation round trip, as the ingress handshake would run
 * it. Returns sizes and a digest of the shared secret, never the secret.
 */
let handshakeCache = { at: 0, value: null };

export function pqcHandshake() {
  if (Date.now() - handshakeCache.at < 60000 && handshakeCache.value) return handshakeCache.value;
  const started = performance.now();
  const keys = kem();
  const { cipherText, sharedSecret } = ml_kem768.encapsulate(keys.publicKey);
  const recovered = ml_kem768.decapsulate(cipherText, keys.secretKey);
  const equal = Buffer.compare(Buffer.from(sharedSecret), Buffer.from(recovered)) === 0;
  const value = {
    algorithm: "ML-KEM-768",
    standard: "FIPS 203",
    seed_bytes: MLKEM_SEED.length,
    ciphertext_bytes: cipherText.length,
    shared_secret_bytes: sharedSecret.length,
    roundtrip_ok: equal,
    shared_secret_digest: bytesToHex(digest32(sharedSecret)).slice(0, 32),
    handshake_ms: Number((performance.now() - started).toFixed(2)),
    mtu_note: "1,088-byte ciphertext; path MTU must allow it without fragmentation",
  };
  handshakeCache = { at: Date.now(), value };
  return value;
}
