/**
 * Real channel/erasure coding, implemented over GF(2^8).
 *
 *  1. Transport frame: a systematic LDPC-style sparse code, k=256 bits payload,
 *     256 parity bits (rate 1/2, blocklength 512). Decoded with a hard-decision
 *     bit-flipping decoder. Sparse bit-flipping is genuinely a real decoder, but
 *     it is NOT near-Shannon: no soft information, no belief propagation, no ASIC.
 *
 *  2. Storage segment: a systematic Cauchy Reed-Solomon (8 data + 4 parity)
 *     erasure code. Cauchy matrices are MDS, so any 8 of the 12 shards recover
 *     the object. This is the storage-layer protection for WORM segments.
 */

const PRIMITIVE = 0x11d;
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= PRIMITIVE;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}

const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);
const gfInv = (a) => {
  if (a === 0) throw new Error("GF_INVERSE_OF_ZERO");
  return EXP[255 - LOG[a]];
};

export const RS_DATA_SHARDS = 8;
export const RS_PARITY_SHARDS = 4;

/** Cauchy matrix: MDS, so any square submatrix is invertible. */
const CAUCHY = Array.from({ length: RS_PARITY_SHARDS }, (_, i) =>
  Array.from({ length: RS_DATA_SHARDS }, (_, j) => gfInv((i + 1) ^ (RS_PARITY_SHARDS + j + 1))),
);

export function rsEncode(dataShards, shardLength) {
  if (dataShards.length !== RS_DATA_SHARDS) throw new Error("RS_REQUIRES_8_DATA_SHARDS");
  const parity = [];
  for (let i = 0; i < RS_PARITY_SHARDS; i++) {
    const out = new Uint8Array(shardLength);
    for (let j = 0; j < RS_DATA_SHARDS; j++) {
      const factor = CAUCHY[i][j];
      if (!factor) continue;
      const shard = dataShards[j];
      for (let t = 0; t < shardLength; t++) out[t] ^= gfMul(shard[t], factor);
    }
    parity.push(out);
  }
  return parity;
}

function solveLinear(rows, k, shardLength) {
  const A = rows.slice(0, k).map((row) => ({ c: Uint8Array.from(row.c), v: Uint8Array.from(row.v) }));
  if (A.length < k) return null;
  for (let col = 0; col < k; col++) {
    let pivot = -1;
    for (let r = col; r < k; r++) if (A[r].c[col]) { pivot = r; break; }
    if (pivot < 0) return null; // singular: not enough independent shards
    if (pivot !== col) [A[col], A[pivot]] = [A[pivot], A[col]];
    const scale = gfInv(A[col].c[col]);
    for (let j = 0; j < k; j++) A[col].c[j] = gfMul(A[col].c[j], scale);
    for (let t = 0; t < shardLength; t++) A[col].v[t] = gfMul(A[col].v[t], scale);
    for (let r = 0; r < k; r++) {
      if (r === col) continue;
      const factor = A[r].c[col];
      if (!factor) continue;
      for (let j = 0; j < k; j++) A[r].c[j] ^= gfMul(factor, A[col].c[j]);
      for (let t = 0; t < shardLength; t++) A[r].v[t] ^= gfMul(factor, A[col].v[t]);
    }
  }
  return A.map((row) => row.v);
}

/**
 * Rebuild the original object from any 8 of its 12 shards.
 * `shards` is a 12-slot array where missing shards are null.
 */
export function rsRecover(shards, shardLength) {
  const rows = [];
  for (let i = 0; i < RS_DATA_SHARDS; i++) {
    const shard = shards[i];
    if (!shard) continue;
    const c = new Uint8Array(RS_DATA_SHARDS);
    c[i] = 1;
    rows.push({ c, v: shard });
  }
  for (let i = 0; i < RS_PARITY_SHARDS; i++) {
    const shard = shards[RS_DATA_SHARDS + i];
    if (!shard) continue;
    rows.push({ c: Uint8Array.from(CAUCHY[i]), v: shard });
  }
  if (rows.length < RS_DATA_SHARDS) return null;
  return solveLinear(rows, RS_DATA_SHARDS, shardLength);
}

/* ------------------------------------------------------------------ */
/* Transport frame: LDPC-style sparse code over bits                   */
/* ------------------------------------------------------------------ */

export const FEC_K = 256; // payload bits
export const FEC_PARITY = 256; // parity bits
export const FEC_N = FEC_K + FEC_PARITY; // blocklength
export const FEC_BYTES = FEC_N / 8; // 64 bytes per frame
const TAPS_PER_CHECK = 6;

/**
 * Regular sparse parity matrix: check p covers taps (3p + 85r) mod 256 for
 * r = 0..5. Because 3 and 85 are coprime with 256, each check gets 6 distinct
 * data bits and each data bit lands in exactly 6 checks — a proper (6,7)
 * regular LDPC matrix, not an accidental one.
 */
const CHECKS = (() => {
  const checks = [];
  for (let p = 0; p < FEC_PARITY; p++) {
    const taps = [];
    for (let r = 0; r < TAPS_PER_CHECK; r++) taps.push((p * 3 + r * 85) % FEC_K);
    checks.push([...taps, FEC_K + p]);
  }
  return checks;
})();

export const FEC_MATRIX_ROW_WEIGHT = CHECKS[0].length;
export const FEC_MATRIX_COL_WEIGHT =
  CHECKS.flat().length / FEC_N;

const bytesToBits = (bytes) => {
  const bits = new Uint8Array(FEC_K);
  for (let i = 0; i < FEC_K; i++) bits[i] = (bytes[i >> 3] >> (7 - (i & 7))) & 1;
  return bits;
};
const frameBytesToBits = (frame) => {
  const bits = new Uint8Array(FEC_N);
  for (let i = 0; i < FEC_N; i++) bits[i] = (frame[i >> 3] >> (7 - (i & 7))) & 1;
  return bits;
};
const bitsToBytes = (bits, count) => {
  const out = new Uint8Array(count / 8);
  for (let i = 0; i < count; i++) if (bits[i]) out[i >> 3] |= 1 << (7 - (i & 7));
  return out;
};

/** Encode a 32-byte digest into a 64-byte protected frame. */
export function frameEncode(digest) {
  if (!(digest instanceof Uint8Array) || digest.length !== 32) throw new Error("FEC_PAYLOAD_MUST_BE_32_BYTES");
  const bits = new Uint8Array(FEC_N);
  bits.set(bytesToBits(digest), 0);
  for (let p = 0; p < FEC_PARITY; p++) {
    let parity = 0;
    for (const idx of CHECKS[p].slice(0, TAPS_PER_CHECK)) parity ^= bits[idx];
    bits[FEC_K + p] = parity;
  }
  return bitsToBytes(bits, FEC_N);
}

/** Deterministic xorshift channel: flip `count` bit positions in a frame. */
export function injectChannelErrors(frame, count, seed = 1) {
  const bits = frameBytesToBits(frame);
  let state = (seed >>> 0) || 1;
  const flipped = [];
  for (let n = 0; n < count; n++) {
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    const pos = state % FEC_N;
    bits[pos] ^= 1;
    flipped.push(pos);
  }
  return { frame: bitsToBytes(bits, FEC_N), flipped };
}

/** Explicit parity vector for the given data bits. */
function computedParity(bits) {
  const parity = new Uint8Array(FEC_PARITY);
  for (let p = 0; p < FEC_PARITY; p++) {
    let value = 0;
    for (const idx of CHECKS[p].slice(0, TAPS_PER_CHECK)) value ^= bits[idx];
    parity[p] = value;
  }
  return parity;
}

/** Parity-consistency syndrome (zero for a clean frame). */
export function syndromeOf(bits) {
  const expected = computedParity(bits);
  const syndrome = new Uint8Array(FEC_PARITY);
  for (let p = 0; p < FEC_PARITY; p++) syndrome[p] = expected[p] ^ bits[FEC_K + p];
  return syndrome;
}

const unsatisfiedCount = (syndrome) => syndrome.reduce((acc, v) => acc + v, 0);

/**
 * Systematic hard-decision bit-flipping decoder.
 *
 * The parity bits carry no payload, so they are treated as derived: the
 * decoder recomputes them and only ever corrects data bits. A damaged parity
 * bit therefore cannot corrupt the digest, and a data error shows up in six
 * checks, which makes the greedy flip decisive.
 */
export function frameDecode(frame, { maxIterations = 24, threshold = 3 } = {}) {
  const bits = frameBytesToBits(frame);
  const receivedParity = new Uint8Array(FEC_PARITY);
  for (let p = 0; p < FEC_PARITY; p++) receivedParity[p] = bits[FEC_K + p];

  const sync = () => {
    const expected = computedParity(bits);
    const syndrome = new Uint8Array(FEC_PARITY);
    for (let p = 0; p < FEC_PARITY; p++) syndrome[p] = expected[p] ^ receivedParity[p];
    return syndrome;
  };

  let syndrome = sync();
  let iterations = 0;
  let flips = 0;
  let lastFlip = -1;

  while (iterations < maxIterations) {
    const score = new Uint16Array(FEC_K);
    for (let p = 0; p < FEC_PARITY; p++) {
      if (!syndrome[p]) continue;
      for (const idx of CHECKS[p].slice(0, TAPS_PER_CHECK)) score[idx] += 1;
    }
    let target = -1;
    let best = 0;
    for (let i = 0; i < FEC_K; i++) if (score[i] > best && i !== lastFlip) { best = score[i]; target = i; }
    if (target < 0 || best < threshold) break;
    bits[target] ^= 1;
    lastFlip = target;
    flips += 1;
    syndrome = sync();
    iterations += 1;
  }

  return {
    converged: unsatisfiedCount(syndrome) === 0,
    payload: bitsToBytes(bits, FEC_K),
    corrected_bits: flips,
    residual_errors: unsatisfiedCount(syndrome),
    iterations,
  };
}

/**
 * Full transport simulation: protect the digest, push it through a noisy
 * channel, decode, and prove the recovered digest matches the source.
 */
export function fecRoundTrip(digest, errorBits, seed = 1) {
  const frame = frameEncode(digest);
  const { frame: noisy, flipped } = errorBits > 0 ? injectChannelErrors(frame, errorBits, seed) : { frame, flipped: [] };
  const decoded = frameDecode(noisy);
  const expectedHex = [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
  const actualHex = [...decoded.payload].map((b) => b.toString(16).padStart(2, "0")).join("");
  return {
    ok: actualHex === expectedHex,
    converged: decoded.converged,
    payload_matches: actualHex === expectedHex,
    injected_bit_errors: flipped.length,
    corrected_bits: decoded.corrected_bits,
    residual_errors: decoded.residual_errors,
    iterations: decoded.iterations,
    frame_bytes: frame.length,
    blocklength: FEC_N,
    rate: Number((FEC_K / FEC_N).toFixed(3)),
    family: "LDPC(512,256,sparse-6,7) / hard-decision bit-flip",
  };
}

/** Split a buffer into 12 shards, erase up to 4, and rebuild it. */
export function rsRoundTrip(buffer, erased = 2) {
  const shardLength = Math.ceil(buffer.length / RS_DATA_SHARDS);
  const padded = new Uint8Array(shardLength * RS_DATA_SHARDS);
  padded.set(buffer);
  const data = Array.from({ length: RS_DATA_SHARDS }, (_, i) =>
    padded.slice(i * shardLength, (i + 1) * shardLength),
  );
  const parity = rsEncode(data, shardLength);
  const all = [...data, ...parity];
  const damaged = all.map((s, i) => (i < erased ? null : s));
  const rebuilt = rsRecover(damaged, shardLength);
  if (!rebuilt) return { ok: false, erased, rebuilt: false };
  const joined = new Uint8Array(rebuilt.reduce((acc, s) => acc + s.length, 0));
  let offset = 0;
  for (const shard of rebuilt) { joined.set(shard, offset); offset += shard.length; }
  const recovered = joined.slice(0, buffer.length);
  return {
    ok: Buffer.compare(Buffer.from(recovered), Buffer.from(buffer)) === 0,
    erased,
    shards: all.length,
    data_shards: RS_DATA_SHARDS,
    parity_shards: RS_PARITY_SHARDS,
    shard_bytes: shardLength,
    family: "Cauchy Reed-Solomon (8+4) MDS erasure code",
    rebuilt: true,
  };
}
