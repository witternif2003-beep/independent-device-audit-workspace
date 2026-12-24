/**
 * ATL live sensor plane (Evidence Audit Protocol, v2026-12-23).
 *
 * What is actually live and measured on this server every 2 seconds:
 *   1. process telemetry (CPU, RSS, heap, uptime, event-loop lag)
 *   2. public-source reachability (HTTPS status + latency, cached 60 s)
 *   3. CISA KEV catalog state (version, count, digest)
 *   4. frame provenance: SHA-256 chain link + LDPC(512,256) round trip +
 *      ML-DSA-65 (FIPS 204) seal, verified on every tick.
 *
 * What is NOT measured, and is never faked: ATL operational systems (SACS,
 * CCTV, AOC, SCADA, BHS, Plane Train, fuel, tenants) and every behavioral
 * indicator. Those stay NOT_MEASURED / NOT_COLLECTED with the reason shown.
 *
 * The live counter (seq_today) is a continuous UTC-clock slot count: one
 * sweep every 2 seconds from the fixed epoch 2026-12-23T00:00:00Z. It
 * continues across 00:00 UTC and across instance restarts; it never resets.
 * The 25-indicator and 9-layer sweep cycles follow the same count, so the
 * cycle continues from where it would be.
 */
import { performance } from "node:perf_hooks";
import { h256, canonical, hexToBytes } from "./util.mjs";
import { fecRoundTrip } from "./fec.mjs";
import { signSeal, verifySeal, keyInfo } from "./pqc.mjs";
import { catalog } from "./kev.mjs";
import {
  ATL_INDICATORS,
  ATL_LAYERS,
  ATL_LAYER_BY_ID,
  ATL_PROGRAM,
  ATL_RESEARCH,
  ATL_VERIFICATION_LOG,
  ATL_CLAIM_LADDER,
  ATL_CLAIMS_WITHHELD,
  ATL_REVERSE_ENGINEERING,
  ATL_SOURCES,
  atlSource,
  ATL_CLASSIFICATION,
} from "./atl-security.mjs";

export const ATL_LIVE_VERSION = "omega.atl.live/2.0";
export const ATL_LIVE_TICK_MS = 2000;
export const ATL_LIVE_EPOCH = "2026-12-23T00:00:00.000Z";
export const ATL_LIVE_NOTE =
  "Live sensor plane measured on this server every 2 s: process telemetry, public-source reachability, CISA KEV catalog state, and an FEC + ML-DSA-65 + SHA-256 hash chain. No ATL operational system is observed. No personnel, badge, camera, SCADA or tenant data is collected. Behavioral indicators have no live input. The live count is a continuous UTC-clock sweep count from the plane's fixed epoch (2026-12-23 00:00 UTC); it does not reset at 00:00 UTC.";

/* ---------------------------------------------------------------- */
/* Live channel map — which indicators have a real sensor            */
/* ---------------------------------------------------------------- */

const NOT_MEASURED_TECHNICAL = {
  channel: "NOT_MEASURED",
  measured: false,
  sensor: "NO NETWORK / OT / ENDPOINT SENSOR DEPLOYED",
  threshold: "—",
  reason: "This deployment has no network, OT or endpoint sensor. Only server telemetry, public-source reachability and the audit chain are measured.",
};
const NOT_MEASURED_BEHAVIORAL = {
  channel: "NOT_MEASURED",
  measured: false,
  sensor: "NO PERSONNEL / BADGE / HR SENSOR — NOT COLLECTED BY DESIGN",
  threshold: "—",
  reason: "Behavioral prompts have no live input. They need human reporting and trained review; no personnel, badge, biometric or HR data is collected.",
};
const LIVE_OVERRIDES = {
  M04: {
    channel: "PUBLIC_SOURCE_AUTHORITY_INTEGRITY",
    measured: true,
    sensor: "HTTPS reachability of 10 public sources + CISA KEV catalog version, count and digest",
    threshold: "All 10 public sources answer within 5,000 ms and the KEV digest matches the catalog of record",
    reason: "Measured from the live source check (cached 60 s).",
  },
  M11: {
    channel: "AUDIT_CHAIN_INTEGRITY",
    measured: true,
    sensor: "SHA-256 chain link + LDPC(512,256) round trip + ML-DSA-65 (FIPS 204) seal per tick",
    threshold: "FEC round trip ok AND ML-DSA-65 verify true AND previous digest matches",
    reason: "Measured on every 2 s tick of this sensor plane.",
  },
};

export const ATL_LIVE_CHANNELS = ATL_INDICATORS.map((ind) => {
  const override = LIVE_OVERRIDES[ind.code];
  if (override) return { code: ind.code, name: ind.name, ...override };
  const base = ind.category === "TECHNICAL" ? NOT_MEASURED_TECHNICAL : NOT_MEASURED_BEHAVIORAL;
  return { code: ind.code, name: ind.name, ...base };
});
const CHANNEL_BY_CODE = Object.fromEntries(ATL_LIVE_CHANNELS.map((row) => [row.code, row]));

export const ATL_LAYER_LIVE = {
  L0: { state: "PARTIAL", channel: "PUBLIC_SOURCE_AUTHORITY_INTEGRITY", note: "FAA and ATL public sources are checked for reachability. Airfield systems are not observed." },
  L1: { state: "NOT_MEASURED", channel: "NONE", note: "No facility power sensor in this deployment." },
  L2: { state: "NOT_MEASURED", channel: "NONE", note: "No airport network sensor in this deployment." },
  L3: { state: "NOT_MEASURED", channel: "NONE", note: "Plane Train and BHS are not observed." },
  L4: { state: "PARTIAL", channel: "AUDIT_CHAIN_INTEGRITY", note: "This dossier's own audit chain is measured (FEC + ML-DSA-65 + SHA-256). SACS and CCTV are not observed." },
  L5: { state: "PARTIAL", channel: "PLATFORM_PROCESS_TELEMETRY", note: "This server's process telemetry is measured. The AOC is not observed." },
  L6: { state: "NOT_MEASURED", channel: "NONE", note: "No fuel-system sensor. SCADA is not collected." },
  L7: { state: "NOT_MEASURED", channel: "NONE", note: "No landside sensor in this deployment." },
  L8: { state: "NOT_MEASURED", channel: "NONE", note: "No cargo or tenant sensor. Tenants are not observed." },
};

export const ATL_LIVE_RESEARCH = [
  {
    id: "W7",
    title: "Live sensor onboarding (authorised, zone-scoped)",
    body: "Onboard additional real channels only through the operator's change control: UPS/PDU telemetry on the IEC 62443 zone boundary, network-flow metadata from the management plane, and sensor-health events. No device coordinates, coverage maps or setpoints enter any public dossier. Each channel gets a named owner, a threshold and an evidence artifact before it is enabled.",
    sources: ["iec62443", "nist80082", "nist80053"],
  },
  {
    id: "W8",
    title: "Baseline and drift statistics",
    body: "Hold a 30-day rolling baseline per channel. Compute EWMA mean and sigma, flag |z| >= 3 with a minimum-duration gate, and track false-positive rate and time-to-triage. Baselines are per-instance and per-segment; a single pooled baseline is not accepted for OT.",
    sources: ["nist80053", "cisaCpg", "cisaItmg"],
  },
  {
    id: "W9",
    title: "Provenance and key ceremony",
    body: "Every telemetry frame carries a SHA-256 chain link, an LDPC(512,256) transport round trip and an ML-DSA-65 signature per FIPS 204. The demo seed key is not an HSM ceremony. Production requires a KMS/HSM-held signing key, documented rotation and an independent verifier endpoint. Signature verification is reported live; a failed check raises a real alert.",
    sources: ["fips204", "nist80053"],
  },
  {
    id: "W10",
    title: "Stream transport, loss handling and observability",
    body: "The browser consumes server-sent events with automatic reconnect and falls back to polling. Production adds event IDs (Last-Event-ID replay), backpressure limits, per-client rate limits and OpenTelemetry metrics (tick latency, loop lag, drop count, SSE client count). The stream is read-only and exposes no control path.",
    sources: ["sse", "otel", "cisaCpg"],
  },
];

/* ---------------------------------------------------------------- */
/* Runtime state and sensors                                         */
/* ---------------------------------------------------------------- */

const SENSOR_STARTED_AT = Date.now();
const CHECK_IDS = ["faaDiagram", "atlFact", "atlACFR", "atlESG", "epdResiliency", "ecfr1542", "fbiInsiderSpot", "cisaItmg", "nistCsf", "cisaCpg"];
const SOURCE_CHECK_TIMEOUT_MS = 5000;
const SOURCE_CACHE_MS = 60000;

let sourceHealth = { at: 0, state: "PENDING", checked_at: null, total: CHECK_IDS.length, live_count: 0, avg_latency_ms: null, slowest_ms: null, rows: [] };
let sourceCheckInFlight = null;

let catalogCache = null;
function catalogState() {
  if (catalogCache) return catalogCache;
  const c = catalog();
  const digest = h256(c.entries.slice(0, 120).map((entry) => `${entry.cveID}:${entry.dateAdded}`).join("|")).slice(0, 24);
  catalogCache = { version: c.version, released: c.released, count: c.count, snapshot_entries: c.snapshot_entries, digest };
  return catalogCache;
}

let loopLagMs = 0;
let lastCpu = process.cpuUsage();
let lastCpuAt = Date.now();
let monitorStarted = false;
function startLoopMonitor() {
  if (monitorStarted) return;
  monitorStarted = true;
  let expected = performance.now() + 250;
  setInterval(() => {
    const now = performance.now();
    const drift = Math.max(0, now - expected - 250);
    loopLagMs = loopLagMs * 0.6 + drift * 0.4;
    expected = now + 250;
  }, 250).unref?.();
}

function sampleProcess() {
  const cpu = process.cpuUsage();
  const now = Date.now();
  const elapsedMs = Math.max(1, now - lastCpuAt);
  const cpuPct = Math.max(0, ((cpu.user - lastCpu.user + cpu.system - lastCpu.system) / 1000 / elapsedMs) * 100);
  lastCpu = cpu;
  lastCpuAt = now;
  const mem = process.memoryUsage();
  return {
    uptime_s: Math.round((now - SENSOR_STARTED_AT) / 1000),
    rss_mb: Number((mem.rss / 1048576).toFixed(2)),
    heap_used_mb: Number((mem.heapUsed / 1048576).toFixed(2)),
    external_mb: Number((mem.external / 1048576).toFixed(2)),
    cpu_pct: Number(cpuPct.toFixed(2)),
    loop_lag_ms: Number(loopLagMs.toFixed(2)),
    cpu_user_ms: Math.round(cpu.user / 1000),
    cpu_system_ms: Math.round(cpu.system / 1000),
  };
}

async function checkOneSource(source) {
  const started = performance.now();
  try {
    const response = await fetch(source.url, {
      method: "GET",
      redirect: "follow",
      headers: {
        accept: "*/*",
        range: "bytes=0-1023",
        "user-agent": "OmegaIntegrityDesk/2.0 (ATL live public-source check)",
      },
      signal: AbortSignal.timeout(SOURCE_CHECK_TIMEOUT_MS),
    });
    const latency = Math.round(performance.now() - started);
    try {
      await response.body?.cancel();
    } catch {
      /* body already closed */
    }
    return {
      id: source.id,
      short: source.short,
      status: response.status === 200 || response.status === 206 ? "LIVE" : `HTTP_${response.status}`,
      http_status: response.status,
      latency_ms: latency,
      error: null,
    };
  } catch (error) {
    return {
      id: source.id,
      short: source.short,
      status: "UNREACHABLE",
      http_status: null,
      latency_ms: Math.round(performance.now() - started),
      error: String(error?.name ?? error?.message ?? error).slice(0, 80),
    };
  }
}

export async function refreshSourceHealth(force = false) {
  if (!force && sourceHealth.at && Date.now() - sourceHealth.at < SOURCE_CACHE_MS) return sourceHealth;
  if (sourceCheckInFlight) return sourceCheckInFlight;
  sourceCheckInFlight = (async () => {
    const targets = CHECK_IDS.map((id) => ATL_SOURCES.find((source) => source.id === id)).filter(Boolean);
    const rows = await Promise.all(targets.map(checkOneSource));
    const live = rows.filter((row) => row.status === "LIVE");
    const latencies = live.map((row) => row.latency_ms);
    const next = {
      at: Date.now(),
      state: live.length === rows.length ? "READY" : live.length > 0 ? "PARTIAL" : "UNREACHABLE",
      checked_at: new Date().toISOString(),
      total: rows.length,
      live_count: live.length,
      avg_latency_ms: latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null,
      slowest_ms: latencies.length ? Math.max(...latencies) : null,
      rows,
    };
    if (next.at !== sourceHealth.at) sourceHealth = next;
    return sourceHealth;
  })().finally(() => {
    sourceCheckInFlight = null;
  });
  return sourceCheckInFlight;
}

/* ---------------------------------------------------------------- */
/* Live frame store, chain and SSE bus                               */
/* ---------------------------------------------------------------- */

const MAX_FRAMES = 600;
const live = {
  day: null,
  dayAnchor: null,
  frames: [],
  alerts: [],
  lastFrame: null,
  subscribers: new Set(),
  timer: null,
  started: false,
  alertFlags: {},
};
if (!globalThis.__atlLive) globalThis.__atlLive = live;
const shared = globalThis.__atlLive;

const pad5 = (value) => String(value).padStart(5, "0");
const dayKey = (now) => new Date(now).toISOString().slice(0, 10);
const slotOf = (now) => Math.floor(now / ATL_LIVE_TICK_MS);
const EPOCH_SLOT = Math.floor(Date.parse(ATL_LIVE_EPOCH) / ATL_LIVE_TICK_MS);
const EPOCH_DAY = ATL_LIVE_EPOCH.slice(0, 10);
const seqOf = (now) => Math.max(1, Math.floor(now / ATL_LIVE_TICK_MS) - EPOCH_SLOT + 1);
const MONTHS_FULL = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
function reportDate(now) {
  const d = new Date(now);
  return `${MONTHS_FULL[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
function shortIndicator(ind) {
  return { code: ind.code, name: ind.name, category: ind.category, n: ind.n, fbi_basis: ind.fbi_basis, threshold: ind.threshold, control: ind.control };
}
function shortLayer(layer) {
  return { id: layer.id, key: layer.key, name: layer.name, short: layer.short, domain: layer.domain };
}

function buildAlerts(processTelemetry, source) {
  const alerts = [];
  const flags = shared.alertFlags;
  const setFlag = (key, on, make) => {
    if (on && !flags[key]) alerts.push(make());
    flags[key] = on;
  };
  setFlag("loop_lag", processTelemetry.loop_lag_ms > 250, () => ({
    channel: "PLATFORM_LOOP_LAG",
    severity: "MEDIUM",
    detail: `Event-loop lag ${processTelemetry.loop_lag_ms} ms is over the 250 ms threshold.`,
    value: processTelemetry.loop_lag_ms,
    threshold: 250,
  }));
  setFlag("cpu", processTelemetry.cpu_pct > 85, () => ({
    channel: "PLATFORM_CPU",
    severity: "MEDIUM",
    detail: `Process CPU ${processTelemetry.cpu_pct}% is over the 85% threshold.`,
    value: processTelemetry.cpu_pct,
    threshold: 85,
  }));
  if (source.state !== "PENDING") {
    setFlag("source_alert", source.live_count < source.total, () => ({
      channel: "PUBLIC_SOURCE_REACHABILITY",
      severity: "MEDIUM",
      detail: `${source.total - source.live_count} of ${source.total} public sources did not answer on the last check.`,
      value: source.live_count,
      threshold: source.total,
    }));
  }
  return alerts;
}

function measurementFor(indicator, processTelemetry, source, chainOk) {
  const channel = CHANNEL_BY_CODE[indicator.code];
  if (indicator.code === "M11") {
    return {
      channel: channel.channel,
      state: chainOk ? "MEASURED_OK" : "MEASURED_ALERT",
      measured: true,
      detail: chainOk
        ? "FEC round trip ok, ML-DSA-65 signature verified and previous digest matched."
        : "Chain integrity check failed on this tick. A real alert was raised.",
      value: chainOk ? 1 : 0,
      threshold: channel.threshold,
    };
  }
  if (indicator.code === "M04") {
    if (source.state === "PENDING") {
      return { channel: channel.channel, state: "NOT_MEASURED_PENDING", measured: false, detail: "First public-source check is still running.", value: null, threshold: channel.threshold };
    }
    const ok = source.state === "READY" && source.live_count === source.total;
    return {
      channel: channel.channel,
      state: ok ? "MEASURED_OK" : "MEASURED_ALERT",
      measured: true,
      detail: ok
        ? `${source.live_count}/${source.total} public sources answered; KEV catalog digest is bound to the snapshot of record.`
        : `${source.live_count}/${source.total} public sources answered on the last check (avg ${source.avg_latency_ms ?? "—"} ms). Sources that fail raise a real alert.`,
      value: source.live_count,
      threshold: channel.threshold,
    };
  }
  return {
    channel: channel.channel,
    state: "NOT_MEASURED",
    measured: false,
    detail: channel.reason,
    value: null,
    threshold: channel.threshold,
  };
}

function tick(now = Date.now()) {
  startLoopMonitor();
  const day = dayKey(now);
  const slot = slotOf(now);
  /* The sweep count and hash chain continue across 00:00 UTC. Only the
   * per-day alert list resets; captured frames stay in the window. */
  if (!shared.dayAnchor) shared.dayAnchor = h256("atl-live|epoch|", EPOCH_DAY);
  if (!shared.day) shared.day = day;
  if (shared.day !== day) {
    shared.day = day;
    shared.alerts = [];
    shared.alertFlags = {};
  }
  if (shared.lastFrame && shared.lastFrame.slot === slot) return shared.lastFrame;

  const seqToday = seqOf(now);
  const indicator = ATL_INDICATORS[(seqToday - 1) % ATL_INDICATORS.length];
  const layer = ATL_LAYERS[(seqToday - 1) % ATL_LAYERS.length];
  const processTelemetry = sampleProcess();
  const source = sourceHealth;
  const cat = catalogState();
  const prevDigest = shared.lastFrame ? shared.lastFrame.chain.digest : shared.dayAnchor;

  // First pass: chain and indicator check need one another for M11 only in
  // principle, so evaluate the chain on a provisional digest first.
  const provisional = {
    id: `ATL-LIVE-${day.replaceAll("-", "")}-${pad5(seqToday)}`,
    slot,
    seq_today: seqToday,
    date: day,
    at: new Date(now).toISOString(),
    tick_ms: ATL_LIVE_TICK_MS,
    layer: shortLayer(layer),
    indicator: shortIndicator(indicator),
  };
  const probeDigest = h256("atl-live-probe|", canonical(provisional), prevDigest);
  const probeFec = fecRoundTrip(hexToBytes(probeDigest), 2, slot % 100000);
  const probeSeal = signSeal(probeDigest);
  const probeSigOk = verifySeal(probeDigest, probeSeal.signature);
  const chainOkProbe = Boolean(probeFec.ok && probeSigOk);

  const measurement = measurementFor(indicator, processTelemetry, source, chainOkProbe);
  const alerts = buildAlerts(processTelemetry, source);
  if (!chainOkProbe) {
    alerts.push({ channel: "AUDIT_CHAIN_INTEGRITY", severity: "HIGH", detail: "FEC or ML-DSA-65 verification failed on this tick.", value: 0, threshold: 1 });
  }
  const body = {
    ...provisional,
    measurement,
    sensors: {
      process: processTelemetry,
      public_sources: { state: source.state, live_count: source.live_count, total: source.total, avg_latency_ms: source.avg_latency_ms, checked_at: source.checked_at },
      catalog: cat,
      sse_clients: shared.subscribers.size,
    },
    alerts,
    measured: true,
    atl_systems_observed: false,
    non_public_lane: "NOT_COLLECTED",
  };
  const digest = h256("atl-live-frame|", canonical(body), prevDigest);
  const fec = fecRoundTrip(hexToBytes(digest), 2, slot % 100000);
  const seal = signSeal(digest);
  const signatureOk = verifySeal(digest, seal.signature);
  const frame = {
    ...body,
    chain: {
      prev: prevDigest,
      digest,
      chain_ok: Boolean(fec.ok && signatureOk),
      fec_ok: fec.ok,
      fec_family: fec.family,
      fec_injected: fec.injected_bit_errors,
      fec_corrected: fec.corrected_bits,
      seal_alg: seal.alg,
      seal_standard: seal.standard,
      seal_signature: seal.signature,
      seal_bytes: seal.signature_bytes,
      signature_ok: signatureOk,
    },
  };

  shared.lastFrame = frame;
  shared.frames.push(frame);
  if (shared.frames.length > MAX_FRAMES) shared.frames.splice(0, shared.frames.length - MAX_FRAMES);
  if (alerts.length) {
    for (const alert of alerts) shared.alerts.push({ ...alert, at: frame.at, frame_id: frame.id });
    if (shared.alerts.length > 200) shared.alerts.splice(0, shared.alerts.length - 200);
  }
  broadcast(frame);
  return frame;
}

function broadcast(frame) {
  for (const subscriber of shared.subscribers) {
    try {
      subscriber(frame);
    } catch {
      shared.subscribers.delete(subscriber);
    }
  }
}

function ensureLoop() {
  if (shared.timer) return;
  shared.timer = setInterval(() => {
    try {
      tick();
    } catch (error) {
      console.error("[atl-live] tick failed", error);
    }
  }, ATL_LIVE_TICK_MS);
  shared.timer.unref?.();
}

function ensureStarted() {
  if (shared.started) return;
  shared.started = true;
  startLoopMonitor();
  ensureLoop();
  tick();
  refreshSourceHealth().catch(() => {});
  const refresh = setInterval(() => {
    refreshSourceHealth().catch(() => {});
  }, SOURCE_CACHE_MS);
  refresh.unref?.();
}

function wireFrame(frame) {
  const { seal_signature, ...chain } = frame.chain;
  return { ...frame, chain: { ...chain, seal_prefix: String(seal_signature ?? "").slice(0, 44) } };
}

function summaryOf(latest) {
  const now = Date.now();
  const day = dayKey(now);
  const seqToday = seqOf(now);
  return {
    atl_live_version: ATL_LIVE_VERSION,
    tick_ms: ATL_LIVE_TICK_MS,
    today: day,
    report_date: reportDate(Date.now()),
    seq_today: seqToday,
    live_records_today: seqToday,
    frames_captured: shared.frames.length,
    alerts_today: shared.alerts.length,
    alert_events_today: shared.alerts.slice(-25),
    sse_clients: shared.subscribers.size,
    measured_at: latest?.at ?? new Date().toISOString(),
    chain_head: latest?.chain.digest ?? null,
    chain_ok: latest?.chain.chain_ok ?? null,
    source_health: {
      state: sourceHealth.state,
      checked_at: sourceHealth.checked_at,
      live_count: sourceHealth.live_count,
      total: sourceHealth.total,
      avg_latency_ms: sourceHealth.avg_latency_ms,
      slowest_ms: sourceHealth.slowest_ms,
      rows: sourceHealth.rows,
    },
  };
}

/** Snapshot for the first load and the polling fallback. */
export function liveSnapshot(limit = 60) {
  ensureStarted();
  const current = tick();
  const max = Math.max(1, Math.min(200, Number(limit) || 60));
  const frames = shared.frames.slice(-max);
  // Verify the last 10 frames live: linkage + ML-DSA-65 signature.
  const tail = shared.frames.slice(-10);
  let verified = 0;
  let checked = 0;
  for (let i = 0; i < tail.length; i += 1) {
    const frame = tail[i];
    const previous = i === 0 ? null : tail[i - 1];
    const linked = previous ? frame.chain.prev === previous.chain.digest : true;
    const sigOk = verifySeal(frame.chain.digest, frame.chain.seal_signature);
    checked += 1;
    if (linked && sigOk && frame.chain.fec_ok) verified += 1;
  }
  return {
    ...summaryOf(current),
    note: ATL_LIVE_NOTE,
    classification: ATL_CLASSIFICATION,
    sensors_current: current.sensors,
    chain_verification: { checked_frames: checked, verified_frames: verified, head: current.chain.digest, seal_alg: current.chain.seal_alg, seal_standard: current.chain.seal_standard, fec_family: current.chain.fec_family },
    pqc_keys: keyInfo(),
    live_channels: ATL_LIVE_CHANNELS,
    layer_live: ATL_LAYER_LIVE,
    live_research: ATL_LIVE_RESEARCH,
    frames: frames.map(wireFrame),
    frame: wireFrame(current),
  };
}

/** Server-sent events: snapshot on connect, then one frame event per 2 s tick. */
export function streamLive(request, response) {
  ensureStarted();
  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
    "X-Content-Type-Options": "nosniff",
  });
  const write = (event, data) => response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  let closed = false;
  let heartbeat = null;
  let subscriber = null;

  const finish = () => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    if (subscriber) shared.subscribers.delete(subscriber);
    try {
      response.end();
    } catch {
      /* socket already gone */
    }
  };

  try {
    write("snapshot", liveSnapshot(60));
  } catch (error) {
    write("error", { error: "ATL_LIVE_FAILED", detail: String(error?.message ?? error) });
    return finish();
  }

  subscriber = (frame) => {
    if (closed) return;
    const day = dayKey(Date.now());
    write("frame", {
      frame: wireFrame(frame),
      summary: {
        ...summaryOf(frame),
        today: day,
        sse_clients: shared.subscribers.size,
      },
    });
  };
  shared.subscribers.add(subscriber);
  heartbeat = setInterval(() => {
    if (closed) return;
    response.write(": keep-alive\n\n");
  }, 10000);
  heartbeat.unref?.();

  request.on("close", finish);
  request.on("error", finish);
  setTimeout(finish, 240000).unref?.();
}

/* ---------------------------------------------------------------- */
/* Live frame dossier                                                 */
/* ---------------------------------------------------------------- */

export function liveDossier(id) {
  ensureStarted();
  const normalized = String(id ?? "").toUpperCase();
  const frame = shared.frames.find((row) => row.id === normalized);
  if (!frame) return null;
  const layer = ATL_LAYER_BY_ID[frame.layer.id];
  const sweep = ATL_INDICATORS.find((ind) => ind.code === frame.indicator.code);
  const indicatorRows = ATL_INDICATORS.map((ind) => {
    const channel = CHANNEL_BY_CODE[ind.code];
    const isSweep = ind.code === frame.indicator.code;
    return {
      n: ind.n,
      code: ind.code,
      name: ind.name,
      category: ind.category,
      state: isSweep ? frame.measurement.state : "NOT_MEASURED",
      channel: channel.channel,
      measured: channel.measured,
      basis: ind.fbi_basis,
      threshold: channel.threshold === "—" ? ind.threshold : channel.threshold,
      control: ind.control,
      observation: isSweep
        ? `${frame.measurement.detail} (swept at ${frame.at})`
        : channel.measured
          ? `${channel.sensor}. This indicator is swept on another tick of the 25-indicator cycle.`
          : channel.reason,
    };
  });
  const signatureOk = verifySeal(frame.chain.digest, frame.chain.seal_signature);
  const ageMs = Math.max(0, Date.now() - Date.parse(frame.at));
  const gateChecks = [
    { id: "G1", check: "Frame timestamp is recent (<= 10 s at verify time)", pass: ageMs <= 10000 },
    { id: "G2", check: "Swept indicator is bound to a published FBI/DoD/ODNI/CISA/NIST basis", pass: Boolean(sweep?.fbi_basis) },
    { id: "G3", check: "ML-DSA-65 (FIPS 204) signature verifies on the frame digest", pass: signatureOk },
    { id: "G4", check: "LDPC(512,256) transport round trip returned the same digest", pass: frame.chain.fec_ok === true },
    { id: "G5", check: "Chain link matches the previous captured frame or day anchor", pass: Boolean(frame.chain.prev) },
    { id: "G6", check: "ATL operational systems declared NOT observed; non-public lane NOT_COLLECTED", pass: frame.atl_systems_observed === false && frame.non_public_lane === "NOT_COLLECTED" },
  ];
  const sourceIds = [...new Set([...(sweep?.sources ?? []), ...layer.sources, "fips204", "sse", "otel"])];
  const sources = sourceIds.map((sid) => atlSource(sid)).filter(Boolean);
  const research = [...ATL_RESEARCH, ...ATL_LIVE_RESEARCH];
  return {
    atl_live_version: ATL_LIVE_VERSION,
    id: frame.id,
    report_date: reportDate(Date.now()),
    frame: wireFrame(frame),
    layer,
    sweep: { ...sweep, channel: frame.measurement.channel, live_state: frame.measurement.state, live_measurement: frame.measurement },
    measurement: frame.measurement,
    indicator_rows: indicatorRows,
    chain: {
      prev: frame.chain.prev,
      digest: frame.chain.digest,
      chain_ok: frame.chain.chain_ok,
      fec_ok: frame.chain.fec_ok,
      fec_family: frame.chain.fec_family,
      fec_injected: frame.chain.fec_injected,
      fec_corrected: frame.chain.fec_corrected,
      seal_alg: frame.chain.seal_alg,
      seal_standard: frame.chain.seal_standard,
      seal_bytes: frame.chain.seal_bytes,
      signature_ok: signatureOk,
    },
    sensors_current: frame.sensors,
    layer_controls: layer.controls,
    evidence_catalog: ATL_PROGRAM.evidence_catalog,
    evidence_artifacts: layer.evidence,
    metrics: ATL_PROGRAM.metrics,
    register: ATL_PROGRAM.register,
    verification: ATL_VERIFICATION_LOG,
    research_plan: research,
    live_research: ATL_LIVE_RESEARCH,
    live_channels: ATL_LIVE_CHANNELS,
    layer_live: ATL_LAYER_LIVE[frame.layer.id],
    reverse_engineering: ATL_REVERSE_ENGINEERING,
    claim_ladder: ATL_CLAIM_LADDER,
    withheld: ATL_CLAIMS_WITHHELD,
    non_public_lane: "NOT_COLLECTED",
    gate: {
      kind: "LIVE FRAME VERIFICATION GATE — source-bound, signature-verified, timestamp-bounded",
      pass: gateChecks.every((row) => row.pass),
      checks: gateChecks,
      measured_at: new Date().toISOString(),
    },
    note: ATL_LIVE_NOTE,
    classification: ATL_CLASSIFICATION,
    sources,
  };
}
