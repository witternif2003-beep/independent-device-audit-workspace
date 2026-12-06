/**
 * Authority catalog: CISA's Known Exploited Vulnerabilities catalog.
 *
 * The bundled snapshot is the catalog of record so every stateless instance
 * derives an identical hash chain. `/api/authority` performs a live fetch and
 * reports drift against that snapshot; the snapshot is refreshed at build time.
 */
import snapshotJson from "../../data/kev-snapshot.json" with { type: "json" };

let cached = null;

export function catalog() {
  if (cached) return cached;
  const raw = snapshotJson;
  const entries = raw.vulnerabilities
    .map((v) => ({
      cveID: v.cveID,
      vendorProject: v.vendorProject,
      product: v.product,
      vulnerabilityName: v.vulnerabilityName,
      dateAdded: v.dateAdded,
      dueDate: v.dueDate,
      knownRansomwareCampaignUse: v.knownRansomwareCampaignUse,
      forensicTriage: v.forensicTriage,
      cwes: Array.isArray(v.cwes) ? v.cwes.slice(0, 8) : [],
    }))
    .sort((a, b) => (a.dateAdded === b.dateAdded ? a.cveID.localeCompare(b.cveID) : a.dateAdded < b.dateAdded ? 1 : -1));

  cached = {
    source_authority: "AUTH-CISA-KEV",
    publisher: "Cybersecurity and Infrastructure Security Agency",
    feed: "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
    title: raw.title,
    version: raw.catalogVersion,
    released: raw.dateReleased,
    count: raw.catalogCount ?? entries.length,
    snapshot_entries: entries.length,
    entries,
  };
  return cached;
}

const REPLAY_WINDOW = 240;
const REPLAY_DAYS = 120;

/**
 * The live replay window: the newest KEV advisories added inside the recent
 * window, so the stream shows current remediation deadlines rather than a
 * decade of already-expired ones. Documented verbatim in the UI.
 */
export function replaySet() {
  const entries = catalog().entries;
  const newest = entries[0]?.dateAdded ?? "1970-01-01";
  const cutoff = new Date(new Date(`${newest}T00:00:00Z`).getTime() - REPLAY_DAYS * 86400000)
    .toISOString()
    .slice(0, 10);
  const recent = entries.filter((entry) => entry.dateAdded >= cutoff);
  return (recent.length ? recent : entries).slice(0, REPLAY_WINDOW);
}

const HARDWARE_RULES = [
  [/router|switch|firewall|gateway|vpn|ivanti|pulse|fortinet|citrix|sonicwall|netscaler|zeek|load balancer|modem|access point/i, "NETWORK"],
  [/camera|printer|thermostat|sensor|hub|doorbell|nas|firmware|router os|smart/i, "IOT"],
  [/windows|macos|chrome|firefox|edge|safari|android|ios|outlook|office|workstation|laptop|desktop|browser/i, "ENDPOINT"],
];

export function classify(vendor, product) {
  const subject = `${vendor} ${product}`;
  for (const [pattern, klass] of HARDWARE_RULES) if (pattern.test(subject)) return klass;
  return "SERVER";
}

export function severityFor(entry, epss) {
  if (entry.knownRansomwareCampaignUse === "Known") return "CRITICAL";
  if (epss !== null && epss >= 0.1) return "HIGH";
  if (entry.forensicTriage === "Yes") return "HIGH";
  if (epss === null) return "UNSCORED";
  if (epss >= 0.01) return "MEDIUM";
  return "LOW";
}

export function statusFor(entry, epss, today = new Date().toISOString().slice(0, 10)) {
  if (entry.dueDate < today) return "OVERDUE";
  if (entry.knownRansomwareCampaignUse !== "Known" && epss !== null && epss < 0.01) return "CLEARED";
  return "OPEN";
}

/* EPSS enrichment (FIRST.org, public, keyless). Best-effort with a short cache. */
let epssCache = { at: 0, map: new Map(), ok: false, error: null };

export async function epssFor(cves) {
  const now = Date.now();
  if (now - epssCache.at < 10 * 60 * 1000 && epssCache.map.size > 0) return epssCache;
  const unique = [...new Set(cves)].slice(0, 100);
  try {
    const url = `https://api.first.org/data/v1/epss?cve=${encodeURIComponent(unique.join(","))}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`EPSS_HTTP_${response.status}`);
    const body = await response.json();
    const map = new Map();
    for (const row of body.data ?? []) {
      map.set(row.cve, { epss: Number(row.epss), percentile: Number(row.percentile), date: row.date });
    }
    epssCache = { at: now, map, ok: true, error: null };
    return epssCache;
  } catch (error) {
    epssCache = { at: now, map: epssCache.map, ok: false, error: String(error?.message ?? error) };
    return epssCache;
  }
}

/* Live drift check against the authority feed. */
let driftCache = { at: 0, value: null };

export async function authorityHealth() {
  if (Date.now() - driftCache.at < 5 * 60 * 1000 && driftCache.value) return driftCache.value;
  const local = catalog();
  const base = {
    publisher: local.publisher,
    feed: local.feed,
    snapshot_version: local.version,
    snapshot_released: local.released,
    snapshot_count: local.count,
    checked_at: new Date().toISOString(),
  };
  try {
    const response = await fetch(local.feed, { signal: AbortSignal.timeout(7000), headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`KEV_HTTP_${response.status}`);
    const body = await response.json();
    const liveEntries = body.vulnerabilities ?? [];
    const newestLocal = local.entries[0]?.dateAdded ?? "1970-01-01";
    // Drift = advisories the feed added after this snapshot's newest entry.
    const newOnFeed = liveEntries
      .filter((entry) => entry.dateAdded > newestLocal)
      .map((entry) => entry.cveID)
      .slice(0, 25);
    const value = {
      ...base,
      state: "LIVE_AUTHORITY_REACHABLE",
      live_version: body.catalogVersion,
      live_released: body.dateReleased,
      live_count: body.count ?? liveEntries.length,
      snapshot_newest: local.entries[0]?.dateAdded ?? null,
      snapshot_entries: local.snapshot_entries,
      drift: newOnFeed.length,
      drift_sample: newOnFeed,
      version_match: body.catalogVersion === local.version,
    };
    driftCache = { at: Date.now(), value };
    return value;
  } catch (error) {
    const value = {
      ...base,
      state: "SNAPSHOT_FALLBACK",
      error: String(error?.message ?? error),
      drift: null,
      drift_sample: [],
      version_match: null,
    };
    driftCache = { at: Date.now(), value };
    return value;
  }
}
