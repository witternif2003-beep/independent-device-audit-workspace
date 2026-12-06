/**
 * Field mesh directory and packet rules.
 *
 * Node labels come from the public field-office directory
 * (data/field-offices.json). The per-office platform profile is a declared
 * synthetic exercise profile: no FBI system is contacted and no packet here is
 * a Bureau finding.
 */
import officesJson from "../../data/field-offices.json" with { type: "json" };
import { catalog, replaySet, classify } from "./kev.mjs";
import { signSeal } from "./pqc.mjs";
import { h256, canonical } from "./util.mjs";

export const MESH_VERSION = "omega.mesh/1";

export const FAMILIES = [
  "Microsoft Windows",
  "Cisco IOS XE",
  "Fortinet FortiOS",
  "Ivanti Connect Secure",
  "Google Chrome",
  "VMware ESXi",
  "Apache Tomcat",
  "Oracle WebLogic Server",
  "SonicWall SonicOS",
  "Citrix NetScaler",
];

function declaredProfile(office) {
  const seed = h256(`mesh-profile|${office.id}`);
  const first = parseInt(seed.slice(0, 4), 16) % FAMILIES.length;
  const step = 1 + (parseInt(seed.slice(4, 8), 16) % (FAMILIES.length - 1));
  return [FAMILIES[first], FAMILIES[(first + step) % FAMILIES.length]];
}

export const OFFICES = officesJson.offices.map((office, index) => ({
  ...office,
  index,
  station: `${office.city}, ${office.state}`,
  profile: declaredProfile(office),
}));

export function officeCount() {
  return OFFICES.length;
}

export function offices() {
  return OFFICES.map(({ id, city, state, region, station, profile }) => ({ id, city, state, region, station, profile }));
}

/** The advisory this node holds on this tick. */
export function advisoryFor(office, seq) {
  const entries = replaySet();
  return entries[(office.index * 41 + seq * 7) % entries.length];
}

/** The sealed packet: authority facts plus the node and tick they were routed to. */
export function packetFor(office, seq) {
  const entry = advisoryFor(office, seq);
  const meta = catalog();
  const core = {
    schema_version: MESH_VERSION,
    office_id: office.id,
    seq,
    catalog_version: meta.version,
    catalog_released: meta.released,
    cve_id: entry.cveID,
    vendor: entry.vendorProject.slice(0, 120),
    product: entry.product.slice(0, 160),
    hardware_class: classify(entry.vendorProject, entry.product),
    date_added: entry.dateAdded,
    due_date: entry.dueDate,
    ransomware_use: entry.knownRansomwareCampaignUse,
  };
  core.evidence_digest = h256(canonical(core));
  return core;
}

/* Simulated transport impairment. The burst is injected deliberately so the
 * decoder's failure path runs for real; the FEC proof next to each rejection
 * is the executed decode, not a claim. */
export const isImpaired = (office, seq) => (office.index * 13 + seq) % 17 === 0;

const sealCache = new Map();

export function sealFor(digest) {
  const cached = sealCache.get(digest);
  if (cached) return cached;
  const seal = signSeal(digest);
  sealCache.set(digest, seal);
  if (sealCache.size > 160) sealCache.delete(sealCache.keys().next().value);
  return seal;
}

export function declaredMatch(office, entry) {
  const vendor = entry.vendorProject.toLowerCase().split(/[\s,]/)[0];
  return office.profile.some((family) => vendor.length > 2 && family.toLowerCase().includes(vendor));
}

const BANDS = [
  [85, "GUARDED"],
  [65, "WATCH"],
  [40, "ELEVATED"],
  [0, "CRITICAL"],
];

/** This desk's exposure formula, stated as such wherever it is shown. */
export function scoreFor({ status, ransomware, epss, matched }) {
  let score = 100;
  if (status === "OVERDUE") score -= 22;
  else if (status === "OPEN") score -= 8;
  if (ransomware === "Known") score -= 24;
  if (epss === null) score -= 4;
  else if (epss >= 0.1) score -= 12;
  if (matched) score -= 6;
  score = Math.max(0, Math.min(100, score));
  return { score, band: BANDS.find(([floor]) => score >= floor)[1] };
}
