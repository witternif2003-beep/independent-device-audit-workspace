#!/usr/bin/env node
/**
 * Refresh data/kev-snapshot.json from the CISA KEV feed.
 *
 *   node scripts/refresh-catalog.mjs [path-to-kev.json]
 *
 * With no argument the feed is fetched directly. Only the newest ENTRIES
 * advisories are kept, because the live replay window never reaches further
 * back; the full catalog size is preserved as `catalogCount`.
 */
import { readFile, writeFile } from "node:fs/promises";

const ENTRIES = Number(process.env.KEV_SNAPSHOT_ENTRIES ?? 120);
const FEED = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const TARGET = new URL("../data/kev-snapshot.json", import.meta.url);

async function load(source) {
  if (source) return JSON.parse(await readFile(source, "utf8"));
  const response = await fetch(FEED, { signal: AbortSignal.timeout(20000), headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`KEV feed returned HTTP ${response.status}`);
  return response.json();
}

const KEEP = [
  "cveID",
  "vendorProject",
  "product",
  "vulnerabilityName",
  "dateAdded",
  "dueDate",
  "knownRansomwareCampaignUse",
  "forensicTriage",
  "cwes",
];

const raw = await load(process.argv[2]);
const trimmed = raw.vulnerabilities.map((entry) => Object.fromEntries(KEEP.map((key) => [key, entry[key]])));
const sorted = [...trimmed].sort((a, b) =>
  a.dateAdded === b.dateAdded ? a.cveID.localeCompare(b.cveID) : a.dateAdded < b.dateAdded ? 1 : -1,
);
const subset = sorted.slice(0, ENTRIES);

const payload = {
  title: raw.title,
  catalogVersion: raw.catalogVersion,
  dateReleased: raw.dateReleased,
  catalogCount: raw.count ?? raw.vulnerabilities.length,
  subset: subset.length,
  note: "Newest advisories of the CISA KEV catalog, verbatim fields. Regenerate with scripts/refresh-catalog.mjs.",
  vulnerabilities: subset,
};

await writeFile(TARGET, JSON.stringify(payload));
console.log(
  `Wrote ${subset.length}/${payload.catalogCount} entries (catalog ${payload.catalogVersion}, ${subset.at(-1)?.dateAdded} to ${subset[0]?.dateAdded}).`,
);
