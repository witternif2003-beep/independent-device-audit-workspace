/**
 * Live anomaly derivation.
 *
 * Every anomaly is a published CISA Known Exploited Vulnerabilities advisory,
 * scored only from the fields CISA and FIRST actually publish:
 *
 *   dateAdded, dueDate, knownRansomwareCampaignUse, forensicTriage
 *   + the current FIRST EPSS score for the CVE
 *
 * There is no synthetic office profile, no simulated vector, no random
 * per-office advisory assignment and no generated measurement. The 56 field
 * offices and 63 posts are public directory labels used as recipients of the
 * same source queue; no office sensor or incident feed exists in this desk.
 *
 * The one honest gap is stated in the payload: no signals-intelligence or
 * collection system is connected.
 */
import officesJson from "../../data/field-offices.json" with { type: "json" };
import postsJson from "../../data/intl-posts.json" with { type: "json" };
import { catalog, replaySet, epssFor } from "./kev.mjs";
import { currentSeq, TICK_MS } from "./ledger.mjs";
import { h256 } from "./util.mjs";

export const ANOMALY_VERSION = "omega.anomaly/1";

const DOMESTIC = officesJson.offices.map((office) => ({
  id: office.id,
  label: `${office.city}, ${office.state}`,
  region: office.region,
  scope: "DOMESTIC",
}));

const INTERNATIONAL = postsJson.posts.map((post) => ({
  id: post.id,
  label: `${post.city}, ${post.country}`,
  region: post.region,
  scope: "INTERNATIONAL",
}));

export const RECIPIENTS = [...DOMESTIC, ...INTERNATIONAL];

const SEVERITY_RANK = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const DAY_MS = 86400000;

const daysTo = (date, today) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
const pct = (value) => `${(value * 100).toFixed(1)}%`;

/**
 * Signals that come from a source field. Each one carries the action the desk
 * would take from that field alone; no score, rank or office profile is added.
 */
function signalsFor(entry, epssRow, today) {
  const signals = [];
  const dueIn = daysTo(entry.dueDate, today);
  const addedAgo = -daysTo(entry.dateAdded, today);

  if (entry.knownRansomwareCampaignUse === "Known") {
    signals.push({
      code: "RANSOMWARE_USE_KNOWN",
      label: "Known ransomware use",
      severity: "CRITICAL",
      action: "Isolate exposed hosts, apply the vendor fix, and verify offline backups before any recovery.",
    });
  }
  if (dueIn < 0) {
    signals.push({
      code: "KEV_DUE_OVERDUE",
      label: "Remediation overdue",
      severity: entry.knownRansomwareCampaignUse === "Known" ? "CRITICAL" : "HIGH",
      action: `CISA due date ${entry.dueDate} has passed; apply the vendor fix and record completion.`,
    });
  } else if (dueIn <= 14) {
    signals.push({
      code: "KEV_DUE_SOON",
      label: "Due within 14 days",
      severity: "HIGH",
      action: `CISA due date is ${dueIn} day(s) away (${entry.dueDate}); schedule the vendor fix now.`,
    });
  }
  if (epssRow && epssRow.epss >= 0.1) {
    signals.push({
      code: "EPSS_HIGH",
      label: "EPSS 10% or higher",
      severity: "HIGH",
      action: `EPSS ${pct(epssRow.epss)} 30-day exploitation probability; patch internet-facing instances first.`,
    });
  } else if (epssRow && epssRow.epss >= 0.01) {
    signals.push({
      code: "EPSS_ELEVATED",
      label: "EPSS 1% or higher",
      severity: "MEDIUM",
      action: `EPSS ${pct(epssRow.epss)} 30-day exploitation probability; include the product in the next patch window.`,
    });
  }
  if (entry.forensicTriage === "Yes") {
    signals.push({
      code: "FORENSIC_TRIAGE_REQUIRED",
      label: "Forensic triage required",
      severity: "MEDIUM",
      action: "Preserve logs and check for signs of exploitation before remediation; CISA marks this advisory for forensic triage.",
    });
  }
  if (addedAgo >= 0 && addedAgo <= 7) {
    signals.push({
      code: "NEWLY_ADDED",
      label: "Added in last 7 days",
      severity: "MEDIUM",
      action: `Added to KEV on ${entry.dateAdded}; confirm whether ${entry.vendorProject} ${entry.product} is exposed and patch.`,
    });
  }

  signals.sort((left, right) => SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity]);
  return signals;
}

function anomalyFor(entry, epssRow, today) {
  const signals = signalsFor(entry, epssRow, today);
  if (!signals.length) return null;
  const cve = entry.cveID;
  const epss = epssRow
    ? { score: epssRow.epss, percentile: epssRow.percentile, date: epssRow.date }
    : null;
  return {
    cve_id: cve,
    vendor: entry.vendorProject.slice(0, 120),
    product: entry.product.slice(0, 160),
    title: entry.vulnerabilityName.slice(0, 220),
    severity: signals[0].severity,
    signals: signals.map((signal) => ({ code: signal.code })),
    action: signals[0].action,
    date_added: entry.dateAdded,
    due_date: entry.dueDate,
    days_to_due: daysTo(entry.dueDate, today),
    ransomware_use: entry.knownRansomwareCampaignUse,
    forensic_triage: entry.forensicTriage,
    epss,
  };
}

export async function anomalies(now = Date.now()) {
  const meta = catalog();
  const entries = replaySet();
  const today = new Date(now).toISOString().slice(0, 10);
  const epss = await epssFor(entries.map((entry) => entry.cveID));

  const rows = entries
    .map((entry) => anomalyFor(entry, epss.map.get(entry.cveID), today))
    .filter(Boolean)
    .sort((left, right) => {
      const bySeverity = SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity];
      if (bySeverity) return bySeverity;
      const byEpss = (right.epss?.score ?? -1) - (left.epss?.score ?? -1);
      if (byEpss) return byEpss;
      return right.due_date.localeCompare(left.due_date);
    });

  const fingerprint = h256(
    [
      meta.version,
      meta.released,
      ...rows.map(
        (row) => `${row.cve_id}:${row.severity}:${row.signals.map((signal) => signal.code).join(",")}:${row.epss?.score ?? "na"}`,
      ),
    ].join("|"),
  );

  const summary = {
    anomalies: rows.length,
    critical: rows.filter((row) => row.severity === "CRITICAL").length,
    high: rows.filter((row) => row.severity === "HIGH").length,
    medium: rows.filter((row) => row.severity === "MEDIUM").length,
    ransomware: rows.filter((row) => row.ransomware_use === "Known").length,
    overdue: rows.filter((row) => row.signals.some((signal) => signal.code === "KEV_DUE_OVERDUE")).length,
    recipients: RECIPIENTS.length,
  };

  const generatedAt = new Date(now).toISOString();
  return {
    version: ANOMALY_VERSION,
    generated_at: generatedAt,
    seq: currentSeq(now),
    tick_ms: TICK_MS,
    mode: "LIVE_SOURCE_ONLY",
    fingerprint,
    source: {
      authority: "CISA Known Exploited Vulnerabilities",
      publisher: meta.publisher,
      feed: meta.feed,
      catalog_version: meta.version,
      catalog_released: meta.released,
      catalog_count: meta.count,
      replay_window: entries.length,
      epss: {
        source: "https://api.first.org/data/v1/epss",
        ok: epss.ok,
        scored: epss.map.size,
        error: epss.error,
        note: "EPSS is a FIRST.org forecast shown as context, never as a finding.",
      },
      fields: ["dateAdded", "dueDate", "knownRansomwareCampaignUse", "forensicTriage", "epss", "epssPercentile"],
      basis: "LIVE_SOURCE_DATA",
      applies_to: { domestic: DOMESTIC.length, international: INTERNATIONAL.length, total: RECIPIENTS.length },
      sigint: {
        connected: false,
        note: "No signals-intelligence, intercept, collection or per-office sensor system is connected to this desk. No such data is present.",
      },
      collected_at: generatedAt,
    },
    coverage: {
      domestic: DOMESTIC.length,
      international: INTERNATIONAL.length,
      total: RECIPIENTS.length,
      basis: "PUBLIC_DIRECTORY_LABELS",
      note: "The 56 field-office and 63 post names are public directory labels. They are recipients of the same live source queue; no per-office telemetry or incident data exists here.",
      domestic_offices: DOMESTIC,
      international_posts: INTERNATIONAL,
    },
    summary,
    anomalies: rows,
  };
}
