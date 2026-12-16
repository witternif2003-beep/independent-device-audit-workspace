/** Georgia consumer protection register: live authority checks plus
 * public-record reference lanes for detected, undetected and absent records.
 * No person, business or county is accused by a record that does not name it
 * in a public source. Every county record is an exposure watch record.
 */
import { h256 } from "./util.mjs";
import { GEORGIA_COUNTIES } from "./georgia-counties.mjs";
import { mesh } from "./offices.mjs";
import { pad2, pad4, stamp, dateLine, batchReport } from "./georgia-undercover.mjs";
import {
  GC_VERSION, GC_BATCH_SIZE, GC_FIRST, GC_CLASSIFICATION, GC_SOURCES,
  GC_POPULATION, GC_PENALTIES, GC_ENFORCEMENT_NOTE, GC_DETECTED, GC_UNDETECTED,
  GC_ABSOLUTE_ABSENCES, GC_LANE_ABSENCES, GC_STATUTES, GC_REFERENCE_NOTE,
  GC_UNREPORTED_AUTHORITY, GC_ENTITY_UNIVERSE,
  GC_CONTAMINANT_CLASSES, GC_UNDETECTED_CONTAMINANTS,
} from "./georgia-consumer-data.mjs";
import {
  GC_CONTAMINANT_PRACTICE_VERSION,
  contaminantHazardMatches,
  publicContaminantPracticeLibrary,
} from "./georgia-contaminant-practices.mjs";

const LANES = ["DETECTED", "UNDETECTED", "ABSENCE"];
const LANE_LABEL = {
  DETECTED: "DETECTED — LOGGED PUBLIC RECORD",
  UNDETECTED: "UNDETECTED — SOURCE-REPORTED OMISSIONS + NO RECALL / NO SOURCE",
  ABSENCE: "ABSENCE — NO PUBLIC RECORD EXISTS",
};
const CYCLE = GEORGIA_COUNTIES.length * LANES.length;
const LIVE_TTL_MS = 4000;
let liveCache = { at: 0, key: "", data: null };

/* Extra official federal feeds that populate the contaminant watch in real
 * time. Biological and chemical recalls come from FDA; nuclear/radiological
 * events come from NRC. They are added here so the Georgia data file stays
 * unchanged. */
const LIVE_EXTRA_SOURCES = [
  {
    id: "GC-S05",
    short: "FDA Food Recalls",
    agency: "U.S. Food and Drug Administration",
    title: "FDA Food Safety Recalls RSS feed",
    url: "https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/food-safety-recalls/rss.xml",
    kind: "fda_recalls",
    role: "LIVE BIOLOGICAL / CHEMICAL FEED",
  },
  {
    id: "GC-S06",
    short: "FDA Recalls",
    agency: "U.S. Food and Drug Administration",
    title: "FDA Recalls, Market Withdrawals and Safety Alerts RSS feed",
    url: "https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/recalls/rss.xml",
    kind: "fda_recalls",
    role: "LIVE BIOLOGICAL / CHEMICAL FEED",
  },
  {
    id: "GC-S07",
    short: "NRC Events",
    agency: "U.S. Nuclear Regulatory Commission",
    title: "NRC Event Notification Reports (last month raw data)",
    url: "https://www.nrc.gov/sites/default/files/doc_library/reading-rm/doc-collections/event-status/event/event-notification-rpt-lastmonth.txt",
    kind: "nrc_events",
    role: "LIVE NUCLEAR / RADIOLOGICAL FEED",
  },
];

const clean = (text) => String(text ?? "")
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/<[^>]+>/g, " ")
  .replace(/&amp;/g, "&").replace(/&#039;|&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/\u0000/g, " ")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/\s+/g, " ").trim();
const usd = (v) => `$${Math.round(Number(v) || 0).toLocaleString("en-US")}`;
const streamFor = (serial) => ["a", "b", "c", "d", "e", "f"].map((s) => h256(`ga-consumer|${serial}|${s}`)).join("");
const byteOf = (seed) => (i) => parseInt(seed.slice(i * 2, i * 2 + 2), 16);
const titleOf = (html) => clean((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? "");

async function getText(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { accept: "text/html,application/xhtml+xml,application/xml,application/rss+xml,text/xml,text/plain,*/*", "user-agent": "IntegrityDesk/2.0 (public record monitor)" },
      cache: "no-store",
      signal: controller.signal,
    });
    const text = await response.text();
    return { ok: response.ok, status: response.status, text };
  } catch (error) {
    return { ok: false, status: 0, text: "", error: String(error?.message ?? error) };
  } finally {
    clearTimeout(timer);
  }
}

function parseAgPress(html) {
  const re = /<a[^>]+href="(\/press-releases\/\d{4}-\d{2}-\d{2}\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  const seen = new Set();
  const items = [];
  for (const match of String(html).matchAll(re)) {
    const title = clean(match[2]);
    if (!title || seen.has(match[1])) continue;
    seen.add(match[1]);
    items.push({ title, date: match[1].split("/")[2] ?? "", url: `https://consumer.georgia.gov${match[1]}` });
  }
  return items;
}

function parseGdaRecalls(html) {
  const re = /<h3[^>]*class="heading card__title[^"]*"[^>]*>([\s\S]*?)<\/h3>/g;
  const seen = new Set();
  const items = [];
  for (const match of String(html).matchAll(re)) {
    const title = clean(match[1]) || clean((match[0].match(/name="([^"]+)"/) ?? [])[1] ?? "");
    if (!title || seen.has(title)) continue;
    seen.add(title);
    items.push({ title, date: (title.match(/\((\d{2}\/\d{2}\/\d{4})\)\s*$/) ?? [])[1] ?? "", url: "https://agr.georgia.gov/recalls" });
  }
  return items;
}

function liveDateLabel(value) {
  const raw = String(value ?? "").trim();
  let date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
    if (match) date = new Date(Date.UTC(Number(match[3]), Number(match[1]) - 1, Number(match[2]), 12));
  }
  if (Number.isNaN(date.getTime())) return raw || "Live window";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function parseFdaRss(xml) {
  const items = [];
  for (const match of String(xml).matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const block = match[1];
    const field = (tag) => clean((block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i")) ?? [])[1] ?? "");
    const title = field("title");
    const url = field("link") || field("guid");
    if (!title || !url) continue;
    items.push({ title, url, date: liveDateLabel(field("pubDate")), summary: field("description").slice(0, 420) });
  }
  return items;
}

function parseNrcEvents(txt) {
  const lines = String(txt ?? "").split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines.shift().split("|").map((part) => part.trim());
  const at = (name) => header.indexOf(name);
  const stateAt = at("State Cd");
  const eventAt = at("Event Desc");
  const enAt = at("En No");
  const siteAt = at("Site Name");
  const licenseeAt = at("Licensee Name");
  const countyAt = at("County Name");
  const dateAt = at("Notification Dt");
  const textAt = at("Event Text");
  if (stateAt < 0 || dateAt < 0) return [];
  const items = [];
  for (const line of lines) {
    const row = line.split("|");
    if (String(row[stateAt] ?? "").trim() !== "GA") continue;
    const eventDesc = clean(row[eventAt] ?? "Event Notification");
    const site = clean(row[siteAt] ?? "");
    const licensee = clean(row[licenseeAt] ?? "");
    const county = clean(row[countyAt] ?? "");
    const enNo = clean(row[enAt] ?? "");
    const summary = clean(String(row[textAt] ?? "").replace(/<br\s*\/?>/gi, " ")).slice(0, 500);
    const entity = [site || licensee, licensee && site ? licensee : ""].filter(Boolean).join(" — ") || "Georgia NRC event";
    items.push({
      title: `EN ${enNo || "—"} — ${eventDesc}: ${entity}`,
      entity,
      url: "https://www.nrc.gov/reading-rm/doc-collections/event-status/event/index.html",
      date: liveDateLabel(row[dateAt] ?? ""),
      summary,
      county: county || "Georgia",
      event_desc: eventDesc,
      en_no: enNo,
    });
  }
  return items;
}

async function loadLive(now = Date.now()) {
  const key = new Date(now).toISOString().slice(0, 16);
  if (liveCache.data && liveCache.key === key && now - liveCache.at < LIVE_TTL_MS) return liveCache.data;
  const liveSources = [
    ...GC_SOURCES.filter((s) => ["home", "ag_press", "gda_recalls"].includes(s.kind)),
    ...LIVE_EXTRA_SOURCES,
  ];
  const results = await Promise.all(liveSources.map(async (source) => {
    const fetched = await getText(source.url);
    const items = !fetched.ok
      ? []
      : source.kind === "ag_press"
        ? parseAgPress(fetched.text)
        : source.kind === "gda_recalls"
          ? parseGdaRecalls(fetched.text)
          : source.kind === "fda_recalls"
            ? parseFdaRss(fetched.text)
            : source.kind === "nrc_events"
              ? parseNrcEvents(fetched.text)
              : [];
    return {
      id: source.id, short: source.short, agency: source.agency, url: source.url, role: source.role, kind: source.kind,
      ok: fetched.ok, http_status: fetched.status, checked_at: new Date(now).toISOString(),
      title: fetched.ok ? titleOf(fetched.text) : "",
      item_count: items.length, items: items.slice(0, 30), latest: items.slice(0, 8),
      error: fetched.ok ? null : fetched.error ?? `HTTP ${fetched.status}`,
    };
  }));
  const data = {
    checked_at: new Date(now).toISOString(),
    all_live: results.every((s) => s.ok),
    live_count: results.filter((s) => s.ok).length,
    source_total: results.length,
    sources: results,
  };
  liveCache = { at: now, key, data };
  return data;
}

function publicLive(live) {
  return {
    checked_at: live.checked_at,
    all_live: live.all_live,
    live_count: live.live_count,
    source_total: live.source_total,
    sources: live.sources.map((s) => ({
      id: s.id, short: s.short, agency: s.agency, url: s.url, role: s.role, kind: s.kind,
      ok: s.ok, http_status: s.http_status, checked_at: s.checked_at,
      item_count: s.item_count, latest: s.latest, error: s.error,
    })),
  };
}

function liveMatch(entity, live) {
  const raw = String(entity ?? "").split(/[—/(]/)[0].trim().toLowerCase();
  const words = raw.split(/\s+/).filter((w) => w.length >= 3);
  const ignore = new Set(["the", "inc", "llc", "national", "national", "statewide", "georgia", "county", "frozen", "organic", "fresh", "foods", "products", "company", "corporation", "matter", "lender", "based", "charity", "collector"]);
  const probes = [words.slice(0, 2).join(" "), words[0], words[words.length - 1]]
    .filter((p) => p && p.length >= 4 && !ignore.has(p) && !p.includes("debt collector"));
  if (!probes.length) return { matched: false, source: null, title: null };
  for (const source of live.sources) {
    const kind = source.id === "GC-S02" ? "ag_press" : source.id === "GC-S03" ? "gda_recalls" : "home";
    if (!["ag_press", "gda_recalls"].includes(kind)) continue;
    const hit = source.items.find((item) => probes.some((probe) => item.title.toLowerCase().includes(probe)));
    if (hit) return { matched: true, source: source.short, title: hit.title, url: hit.url };
  }
  return { matched: false, source: null, title: null };
}

const GC_PRIOR_SNAPSHOT_TOKENS = [
  "acima", "mv realty", "dollar general", "iba solutions", "sdg impact",
  "subprime auto", "home saver", "mercedes-benz", "23andme", "big tech",
];

function agReleaseKind(title) {
  const value = String(title ?? "").toLowerCase();
  if (/secures over \$50 million.*2025/.test(value)) return "RECAP";
  if (/investigat|failure to pass on gas tax/.test(value)) return "INVESTIGATION";
  if (/warns|alert|should stay alert|guide/.test(value)) return "ALERT";
  if (/settle|settlement|sues|suit|lawsuit|penaliz|shuts down|obtains|judgment|fine|court order|complaint/.test(value)) return "ENFORCEMENT";
  return "SOURCE RELEASE";
}

function agDateLabel(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  if (!match) return "Live window";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[Number(match[2]) - 1]} ${Number(match[3])}, ${match[1]}`;
}

function unreportedAuthority(live) {
  const ag = live.sources.find((source) => source.id === "GC-S02");
  const items = ag?.items ?? [];
  const curated = GC_UNREPORTED_AUTHORITY.map((entry) => {
    const url = `https://consumer.georgia.gov${entry.path}`;
    const hit = items.find((item) => item.url.endsWith(entry.path));
    return {
      ...entry,
      url,
      live_confirmed: Boolean(ag?.ok && hit),
      live_title: hit?.title ?? entry.source_title,
    };
  });
  const usedPaths = new Set(curated.map((entry) => entry.path));
  const usedTitles = new Set(curated.map((entry) => entry.source_title.toLowerCase()));
  const extra = items
    .filter((item) => {
      let path = "";
      try { path = new URL(item.url).pathname; } catch { path = item.url; }
      const title = String(item.title ?? "").toLowerCase();
      if (usedPaths.has(path) || usedTitles.has(title)) return false;
      return !GC_PRIOR_SNAPSHOT_TOKENS.some((token) => title.includes(token));
    })
    .map((item, index) => {
      let path = "";
      try { path = new URL(item.url).pathname; } catch { path = item.url; }
      const kind = agReleaseKind(item.title);
      const label = kind === "ENFORCEMENT"
        ? "SOURCE-REPORTED AUTHORITY MATTER"
        : kind === "INVESTIGATION"
          ? "SOURCE-REPORTED AUTHORITY INVESTIGATION"
          : kind === "RECAP"
            ? "SOURCE-REPORTED AUTHORITY RECAP"
            : "SOURCE-REPORTED CONSUMER ALERT / GUIDANCE";
      return {
        ref: `SA-${pad2(curated.length + index + 1)}`,
        entity: item.title,
        place: "All 159 Georgia counties",
        date: agDateLabel(item.date),
        kind,
        type: `${label} — ${item.title}`,
        source_title: item.title,
        issue: `Official Georgia AG Consumer Protection Division release: "${item.title}". This release is in the live AG feed and was omitted from the prior 64-item reference snapshot.`,
        action: kind === "ENFORCEMENT"
          ? "Enforcement release. Exact terms are in the official AG release."
          : kind === "INVESTIGATION"
            ? "Investigation or inquiry announced. The release title states no violation finding or penalty."
            : kind === "RECAP"
              ? "Annual recap release. It is not a single enforcement matter and states no violation finding."
              : "Consumer alert or guidance. It is not a finding that a violation occurred.",
        terms: `Exact release title: "${item.title}". Open the official AG release for the full terms.`,
        money: kind === "ENFORCEMENT" ? "See official release for exact monetary terms" : "No penalty stated in release title",
        statute: ["ALERT", "RECAP", "SOURCE RELEASE"].includes(kind) ? "No violation determination — source release" : "O.C.G.A. § 10-1-393 (FBPA); authority as stated in release",
        source: "GA AG CPD press release (live source authority)",
        url: item.url,
        path,
        absence: "No county-level allocation or entity-level finding is published in the release title. The item is applied to all 159 counties as an exposure watch, not a local violation finding.",
        live_confirmed: Boolean(ag?.ok),
        live_title: item.title,
        live_added: true,
      };
    });
  return [...curated, ...extra];
}

function contaminantClassOf(text) {
  const value = String(text ?? "").toLowerCase();
  if (/radiat|nuclear|cesium|iodine-131|strontium|uranium|plutonium|krypton|ir-192|radioactive|sealed source|brachytherapy|gamma/.test(value)) return "NUC";
  if (/listeria|salmonella|e\. coli|escherichia|allergen|undeclared|botulinum|clostridium|cyclospora|pathogen|microbial|mold|yeast|sprout|haccp|eviscerat|hepatitis|norovirus|bacteri|steril/.test(value)) return "BIO";
  if (/foreign material|metal|pesticide|heavy metal|lead|arsenic|mycotoxin|aflatoxin|additive|adulter|process authority|inspection|contamin|misbrand|equipment|plastic|glass|bone|foreign/.test(value)) return "CHEM";
  return null;
}

function contaminantRegister(live) {
  const labelFor = Object.fromEntries(GC_CONTAMINANT_CLASSES.map((item) => [item.id, item.label]));
  const classType = (prefix, classId) => `${prefix} ${classId === "BIO" ? "BIOLOGICAL" : classId === "NUC" ? "NUCLEAR / RADIOLOGICAL" : "CHEMICAL / PRODUCT"} RECALL / WARNING`;
  const detectedReference = GC_DETECTED
    .filter((event) => /RECALL/.test(event.type))
    .map((event) => {
      const classId = contaminantClassOf(`${event.type} ${event.issue}`);
      if (!classId) return null;
      return {
        class_id: classId, class_label: labelFor[classId],
        entity: event.entity, county: event.county || "Statewide / distribution area",
        date: event.date, type: event.type, issue: event.issue, action: event.action,
        statute: event.statute, source: event.source, live: false,
      };
    })
    .filter(Boolean)
    .map((row, index) => ({ ...row, ref: `CD-R${pad2(index + 1)}` }));

  const gda = live.sources.find((source) => source.id === "GC-S03");
  const detectedLiveGda = (gda?.items ?? [])
    .map((item) => {
      const classId = contaminantClassOf(item.title) ?? "CHEM";
      const head = item.title.split(/[–—-]/)[0].trim();
      const entity = /^voluntary recall|^recall|^safety warning/i.test(head) ? item.title : (head || item.title);
      return {
        class_id: classId, class_label: labelFor[classId],
        entity,
        county: "Georgia distribution",
        date: item.date || "Live window", type: classType("LIVE GDA", classId),
        issue: item.title, action: "Live item on the Georgia Department of Agriculture recall page.",
        statute: "FDA 21 U.S.C. § 331; O.C.G.A. § 10-1-393",
        source: "GDA Recalls (live)", source_short: "GDA", url: item.url, live: true, live_source: "GDA",
      };
    })
    .map((row, index) => ({ ...row, ref: `CD-L${pad2(index + 1)}` }));

  const fdaSources = live.sources.filter((source) => source.kind === "fda_recalls");
  const seenFda = new Set();
  const detectedLiveFda = fdaSources
    .flatMap((source) => (source.items ?? []).map((item) => ({ ...item, feed: source.short })))
    .filter((item) => {
      const key = String(item.url || item.title).replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "").toLowerCase();
      if (seenFda.has(key)) return false;
      seenFda.add(key);
      return true;
    })
    .map((item) => {
      const classId = contaminantClassOf(`${item.title} ${item.summary}`) ?? "CHEM";
      const head = item.title.replace(/\s+(Recalls?|Issues?|Is Recalling|Voluntarily|Expands?|Removes?|Announces?)\b[\s\S]*$/i, "").trim();
      const entity = head.length >= 3 && head.length < item.title.length ? head : item.title;
      return {
        class_id: classId, class_label: labelFor[classId],
        entity,
        county: "Georgia distribution / nationwide",
        date: item.date || "Live window", type: classType("LIVE FDA", classId),
        issue: item.summary ? `${item.title}. ${item.summary}` : item.title,
        action: "Live recall or safety alert on the official FDA feed. Check the linked source for distribution and recall status.",
        statute: "FDA 21 U.S.C. § 331; O.C.G.A. § 10-1-393",
        source: `${item.feed} (live)`, source_short: "FDA", url: item.url, live: true, live_source: "FDA",
      };
    })
    .map((row, index) => ({ ...row, ref: `CD-F${pad2(index + 1)}` }));

  const nrc = live.sources.find((source) => source.kind === "nrc_events");
  const detectedLiveNrc = (nrc?.items ?? [])
    .map((item) => ({
      class_id: "NUC", class_label: labelFor.NUC,
      entity: item.entity || item.title,
      county: item.county || "Georgia",
      date: item.date || "Live window", type: `LIVE NRC NUCLEAR / RADIOLOGICAL ANOMALY — ${item.event_desc || "Event Notification"}`,
      issue: item.summary || item.title,
      action: "Live NRC Event Notification Report. This is a radiological event notification, not a consumer-goods recall finding.",
      statute: "Atomic Energy Act; NRC event reporting; O.C.G.A. § 10-1-393 where deceptive conduct is alleged",
      source: "NRC Event Notification Reports (live)", source_short: "NRC", url: item.url, live: true, live_source: "NRC",
    }))
    .map((row, index) => ({ ...row, ref: `CD-N${pad2(index + 1)}` }));

  const detectedLive = [...detectedLiveGda, ...detectedLiveFda, ...detectedLiveNrc];

  const undetectedReference = GC_UNDETECTED
    .filter((event) => /salmonella|botulinum|haccp|sprout|pathogen|contamin/i.test(`${event.type} ${event.issue}`))
    .map((event) => {
      const classId = contaminantClassOf(`${event.type} ${event.issue}`) || "BIO";
      return {
        class_id: classId, class_label: labelFor[classId], ref: event.ref,
        subject: event.entity, entity: event.entity, county: event.county || "Statewide / multistate",
        date: event.date, type: event.type, issue: event.issue, action: event.action,
        statute: event.statute, source: event.source, absence: event.absence,
      };
    });
  const undetectedClasses = GC_UNDETECTED_CONTAMINANTS.map((event) => ({
    ...event, class_label: labelFor[event.class_id],
  }));
  const undetected = [...undetectedReference, ...undetectedClasses];
  const detected = [...detectedReference, ...detectedLive];
  const practiceText = (row) => `${row.entity ?? row.subject ?? ""} ${row.type ?? ""} ${row.issue ?? ""} ${row.source ?? ""}`;
  const detectedWithPractices = detected.map((row) => ({
    ...row,
    matched_hazards: contaminantHazardMatches(row.class_id, practiceText(row)),
    best_practices_as_of: live.checked_at,
  }));
  const undetectedWithPractices = undetected.map((row) => ({
    ...row,
    matched_hazards: contaminantHazardMatches(row.class_id, practiceText(row)),
    best_practices_as_of: live.checked_at,
  }));

  const byClass = Object.fromEntries(GC_CONTAMINANT_CLASSES.map((item) => [item.id, { detected: 0, undetected: 0 }]));
  for (const row of detected) byClass[row.class_id].detected += 1;
  for (const row of undetected) byClass[row.class_id].undetected += 1;

  return {
    label: "BIOLOGICAL, CHEMICAL AND NUCLEAR CONTAMINANT WATCH — ALL 159 COUNTIES / ALL ACTIVE STATE ENTITIES",
    source_authority: "Georgia Department of Agriculture; Georgia Attorney General — Consumer Protection Division; U.S. Food and Drug Administration; USDA FSIS; U.S. Environmental Protection Agency; U.S. Nuclear Regulatory Commission; Georgia Department of Public Health — Radiation Control Program",
    classes: GC_CONTAMINANT_CLASSES.map((item) => ({ ...item, counts: byClass[item.id] })),
    detected: detectedWithPractices,
    undetected: undetectedWithPractices,
    updated_at: live.checked_at,
    batch_size: 25,
    no_ceiling: true,
    batch_total: null,
    stream: `CONTINUOUS — NO CEILING · 25 CONTAMINANT ANOMALIES PER BATCH · ${detected.length} DETECTED · ${undetected.length} UNDETECTED · ${detected.length + undetected.length} TOTAL`,
    live_sources: live.sources
      .filter((source) => ["gda_recalls", "fda_recalls", "nrc_events"].includes(source.kind))
      .map((source) => ({ id: source.id, short: source.short, ok: source.ok, item_count: source.item_count, checked_at: source.checked_at })),
    best_practices: {
      version: GC_CONTAMINANT_PRACTICE_VERSION,
      title: "FULL ADDENDUM DOSSIER — BIOLOGICAL, CHEMICAL AND NUCLEAR INDUSTRY STANDARD BEST PRACTICES FROM SOURCE AUTHORITY",
      updated_at: live.checked_at,
      current_date: live.checked_at.slice(0, 10),
      source_note: "Each detected and undetected contaminant anomaly is clickable. The dossier shows the matched class and hazard controls, the official standards and references from FDA, USDA FSIS, EPA, NRC, Georgia GDA and Georgia DPH, and the verification and recordkeeping requirements for that anomaly.",
      classes: publicContaminantPracticeLibrary(),
    },
    counts: {
      detected: detected.length,
      undetected: undetected.length,
      detected_reference: detectedReference.length,
      detected_live: detectedLive.length,
      detected_live_gda: detectedLiveGda.length,
      detected_live_fda: detectedLiveFda.length,
      detected_live_nrc: detectedLiveNrc.length,
      by_class: byClass,
    },
    counties: GC_ENTITY_UNIVERSE.counties,
    entity_universe: GC_ENTITY_UNIVERSE,
    application_rule: "Every detected and undetected contaminant record is applied to all 159 counties and all 1,490,658 active state entities as an exposure watch. No county allocation, county violation count or entity-level contamination status is published. The application is not a finding that any county, entity or person violated the law.",
    limits: [
      "Public recalls name only a small set of products and firms. They do not list every contaminated product sold in Georgia.",
      "No public Georgia ledger maps biological, chemical or nuclear contaminants in consumer goods to all 159 counties or all active state entities.",
      "NRC event reports are radiological event notifications, not consumer-goods recall findings. No public Georgia consumer-goods radiological contamination ledger was found in the current source window. That absence is not a finding that no contamination occurred.",
      "A recall, warning or NRC event is not automatically a court finding of a consumer-protection violation, and no automatic penalty follows a recall.",
    ],
  };
}

function pickEvent(list, countyName, offset) {
  const local = list.filter((e) => e.county === countyName);
  const pool = local.length ? local : list.filter((e) => !e.county);
  return pool[offset % pool.length];
}

function countyPopulation(countyName) {
  const known = GC_POPULATION.county_establishments[countyName];
  if (known) return { status: known.status, value: known.value, display: `${known.value.toLocaleString("en-US")} establishments (${known.period})`, note: known.note };
  return {
    status: "ABSENT — NOT IN VERIFIED SUBSET",
    value: null,
    display: "ABSENT — no confirmed county figure in this reference set",
    note: "Only Fulton, Gwinnett, Cobb and Taliaferro have confirmed county establishment figures here. Do not infer the other 155 counties.",
  };
}

function laneAbsences(lane, extra = []) {
  return [...GC_LANE_ABSENCES[lane], ...extra];
}

function entityMetrics(ctx) {
  const { subject, lane, countyName, population, live, match, liveOk, contaminants } = ctx;
  const liveValue = liveOk
    ? `LIVE — ${live.live_count}/${live.source_total} authority pages fetched at ${live.checked_at.slice(11, 19)} UTC`
    : `PARTIAL / UNREACHABLE — ${live.live_count}/${live.source_total} authority pages fetched at ${live.checked_at.slice(11, 19)} UTC`;
  return [
    { label: "DETECTION STATUS", value: lane === "DETECTED" ? "DETECTED — public record logged" : lane === "UNDETECTED" ? "UNDETECTED — no recall / no source named" : "ABSENCE — no public record", status: lane === "DETECTED" ? "LOGGED" : lane === "UNDETECTED" ? "UNRESOLVED" : "ABSENT" },
    { label: "SOURCE AUTHORITY", value: "Georgia Attorney General — Consumer Protection Division (Georgia Department of Law)", status: "PRIMARY" },
    { label: "LIVE SOURCE CHECK", value: liveValue, status: liveOk ? "LIVE" : "PARTIAL" },
    { label: "PUBLIC RECORD MATCH IN LIVE FEED", value: match.matched ? `YES — ${match.source}: ${match.title}` : "NO MATCH IN CURRENT PAGE WINDOW — reference snapshot only", status: match.matched ? "LIVE MATCH" : "REFERENCE" },
    { label: "RECORD TYPE", value: subject.type, status: lane },
    { label: "STATUTORY BASIS", value: subject.statute, status: lane === "ABSENCE" ? "NO DETERMINATION" : "PUBLISHED STANDARD" },
    { label: "BUSINESS / SUBJECT", value: subject.name, status: lane === "ABSENCE" ? "NO NAMED BUSINESS" : "NAMED IN SOURCE" },
    { label: "COUNTY / SEAT", value: `${countyName} County — ${ctx.seat}`, status: "PUBLIC GEOGRAPHY" },
    { label: "SOURCE DATE", value: subject.date, status: "REFERENCE SNAPSHOT" },
    { label: "ACTION / OUTCOME", value: subject.action, status: lane === "ABSENCE" ? "NONE RECORDED" : "PUBLIC RECORD" },
    { label: "MONEY / PENALTY", value: subject.money, status: /no linked FBPA penalty|no public|not quantifiable/i.test(subject.money) ? "ABSENT / NOT LINKED" : "RECORDED" },
    { label: "COUNTY ESTABLISHMENTS", value: population.display, status: population.status },
    { label: "STATE ESTABLISHMENTS (QCEW, MAR 2026)", value: `${GC_POPULATION.establishments.value.toLocaleString("en-US")} total; ${GC_POPULATION.establishments.change_pct}% annual increase`, status: "CONFIRMED" },
    { label: "ACTIVE STATE ENTITIES (DEC 9, 2026)", value: `${GC_POPULATION.entities.value.toLocaleString("en-US")} active; ${GC_POPULATION.entities.llcs.toLocaleString("en-US")} LLCs`, status: "CONFIRMED" },
    { label: "COUNTY ESTABLISHMENT MEDIAN", value: "536 — UNVERIFIED estimate; no full county distribution table retrieved", status: "UNVERIFIED" },
    { label: "SOURCE-REPORTED AUTHORITY COVERAGE", value: `${GC_ENTITY_UNIVERSE.counties}/159 counties · ${GC_ENTITY_UNIVERSE.active_entities.toLocaleString("en-US")} active state entities — exposure watch, not a local violation finding`, status: "EXPOSURE WATCH" },
    { label: "CONTAMINANT WATCH (BIO / CHEM / NUCLEAR)", value: `${contaminants.counts.detected} detected (${contaminants.counts.detected_live} live) · ${contaminants.counts.undetected} undetected — applied to all 159 counties and all active state entities`, status: "STROBE WATCH" },
    { label: "PUBLIC RECORD COMPLETENESS", value: "INCOMPLETE — see the absences below; not a census of all Georgia businesses", status: "ABSENCE" },
  ];
}

export function georgiaConsumerRecord(serial, live, now = Date.now()) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GC_FIRST) return null;
  const countyIndex = (number - 1) % GEORGIA_COUNTIES.length;
  const stratumIndex = Math.floor((number - 1) / GEORGIA_COUNTIES.length) % LANES.length;
  const round = Math.floor((number - 1) / CYCLE) + 1;
  const lane = LANES[stratumIndex];
  const [countyName, seat, lat, lon] = GEORGIA_COUNTIES[countyIndex];
  const seed = streamFor(number);
  const b = byteOf(seed);
  const id = `GC-${pad4(number)}`;
  const today = dateLine(now);
  const batch = batchReport(number);
  let subject;
  let extraAbsences = [];

  if (lane === "DETECTED") {
    const event = pickEvent(GC_DETECTED, countyName, countyIndex + (round - 1) * 7);
    const local = event.county === countyName;
    subject = {
      ref: event.ref, name: event.entity,
      place: local ? event.place : event.place || "Statewide / distribution area",
      source_county: event.county || "", date: event.date, type: event.type,
      issue: event.issue, action: event.action, statute: event.statute, money: event.money, source: event.source,
      scope: local ? "LOCAL PUBLIC RECORD" : "STATEWIDE / MULTISTATE PUBLIC RECORD",
      business_label: event.entity,
    };
    if (!local) extraAbsences.push("This is a statewide or distribution-area public record shown on a county exposure watch record. It does not state that the named business is located in this county.");
    extraAbsences.push("No county-level count of every affected transaction or consumer is published for this record.");
  } else if (lane === "UNDETECTED") {
    const liveUnreported = unreportedAuthority(live);
    const pool = [
      ...GC_UNDETECTED,
      ...liveUnreported.map((entry) => ({ ...entry, county: "", unreported: true })),
    ];
    const event = pickEvent(pool, countyName, countyIndex + (round - 1) * 3);
    const local = event.county === countyName;
    const isUnreported = Boolean(event.unreported);
    subject = {
      ref: event.ref, name: event.entity,
      place: isUnreported ? event.place : (local ? event.place : event.place),
      source_county: event.county || "", date: event.date, type: event.type,
      issue: event.issue, action: event.action, statute: event.statute,
      money: isUnreported ? event.money : "Not linked — no public penalty order",
      source: event.source, url: event.url ?? null,
      source_title: event.source_title ?? null,
      terms: isUnreported ? event.terms ?? event.action : null,
      kind: isUnreported ? event.kind ?? "ENFORCEMENT" : null,
      scope: isUnreported
        ? "SOURCE-REPORTED AUTHORITY MATTER — ALL 159 COUNTIES / ALL STATE ENTITIES EXPOSURE WATCH"
        : local ? "LOCAL PUBLIC RECORD" : "STATEWIDE / MULTISTATE PUBLIC RECORD",
      business_label: event.entity,
      unreported: isUnreported,
    };
    extraAbsences.push(event.absence);
    if (isUnreported) {
      extraAbsences.push("This release is reported by the official AG Consumer Protection Division but was omitted from the prior 64-item reference snapshot. It is applied to all 159 counties and all 1,490,658 active state entities as an exposure watch. It does not name a business in this county, and no county-level violation count is published.");
    } else if (!local) {
      extraAbsences.push("This undetected event is statewide or multistate in the public record. It is not shown as a local business event for this county.");
    }
  } else {
    const item = GC_ABSOLUTE_ABSENCES[countyIndex % GC_ABSOLUTE_ABSENCES.length];
    subject = {
      ref: `A-${pad2((countyIndex % GC_ABSOLUTE_ABSENCES.length) + 1)}`,
      name: `${countyName} County — ${item[0]}`,
      place: `${countyName} County`,
      source_county: countyName,
      date: today,
      type: `SOURCE ABSENCE — ${item[1]}`,
      issue: item[2],
      action: "No public record exists in the retrieved source set. This lane records the absence, not a finding that no violation occurred.",
      statute: "No determination — source absent",
      money: "Not quantifiable",
      source: "Source gap — Attorney General, GDA, county and federal records do not publish this dataset",
      scope: "COUNTY DATA-GAP RECORD",
      business_label: "No named business — source absent",
    };
  }

  const population = countyPopulation(countyName);
  const authorityUnreported = unreportedAuthority(live);
  let match = lane === "ABSENCE" ? { matched: false, source: null, title: null } : liveMatch(subject.name, live);
  if (subject.unreported && subject.url) {
    const entry = authorityUnreported.find((item) => item.url === subject.url);
    match = entry?.live_confirmed
      ? { matched: true, source: "AG CPD", title: entry.live_title, url: entry.url }
      : { matched: false, source: null, title: null };
  }
  const liveOk = live.all_live;
  const contaminants = contaminantRegister(live);
  const metrics = entityMetrics({ subject, lane, countyName, seat, population, live, match, liveOk, contaminants });
  const absences = laneAbsences(lane, extraAbsences);
  const brief = [
    lane === "DETECTED"
      ? `${subject.name} is named in a logged public record (${subject.ref}). Record type: ${subject.type}. The public record states: ${subject.issue}`
      : lane === "UNDETECTED"
        ? `${subject.name} appears in an undetected record (${subject.ref}). Record type: ${subject.type}. The public record states: ${subject.issue}`
        : `This is an absence record (${subject.ref}) for ${countyName} County. The missing dataset is: ${subject.name.replace(`${countyName} County — `, "")}. ${subject.issue}`,
    lane === "DETECTED"
      ? `Logged outcome: ${subject.action} Statutory cross-walk: ${subject.statute}. Money or penalty: ${subject.money}.`
      : lane === "UNDETECTED"
        ? `Outcome and gap: ${subject.action}${subject.terms ? ` Exact release terms: ${subject.terms}` : ""} Statutory cross-walk: ${subject.statute}. No public recall or penalty is linked unless the record states one.`
        : `Effect on this register: no violation finding is made. An absence is not proof that no violation occurred. It marks a limit of the public record.`,
    `County exposure watch: ${countyName} County (${seat}). ${population.display}. This county record does not allege that any unnamed local business violated the law.`,
    `Live authority check at ${live.checked_at}: ${live.live_count} of ${live.source_total} official source pages responded. Attorney General releases and GDA recalls are re-read on each batch; the named record above remains a reference entry unless the live match says otherwise.`,
  ];
  const addendum = {
    source_authority: "Georgia Attorney General — Consumer Protection Division (Georgia Department of Law)",
    label: "SOURCE-REPORTED BY AUTHORITY — OMITTED FROM PRIOR SNAPSHOT — APPLIED TO ALL 159 COUNTIES AND ALL ACTIVE STATE ENTITIES",
    entity_universe: GC_ENTITY_UNIVERSE,
    unreported_count: authorityUnreported.length,
    unreported_live_count: authorityUnreported.filter((item) => item.live_confirmed).length,
    unreported_matters: authorityUnreported,
    source_reported_count: authorityUnreported.length,
    source_reported_live_count: authorityUnreported.filter((item) => item.live_confirmed).length,
    source_reported_enforcement_count: authorityUnreported.filter((item) => item.kind === "ENFORCEMENT").length,
    source_reported_matters: authorityUnreported,
    current_matter_ref: subject.unreported ? subject.ref : null,
    current_county: countyName,
    counties: GEORGIA_COUNTIES.map(([name, seat]) => ({
      name, seat, applied: true, status: "EXPOSURE WATCH — NO COUNTY-SPECIFIC RECORD",
    })),
    contaminants,
    application_rule: "Each source-reported authority release omitted from the prior snapshot is applied to all 159 counties and all 1,490,658 active state entities as an exposure watch. No county allocation, county violation count or entity-level count is published. The application is not a finding that any county, entity or person violated the law.",
  };
  const legal = {
    primary: subject.statute,
    authority: "Georgia Attorney General — Consumer Protection Division, Department of Law",
    enforcement_note: GC_ENFORCEMENT_NOTE,
    penalty_matrix: GC_PENALTIES,
    statutes: GC_STATUTES,
  };
  const record = {
    serial: number, id, batch: batch.index, round,
    lane, lane_label: LANE_LABEL[lane],
    county: countyName, seat, coordinates: [lat, lon], date: today,
    sector: { key: "CONSUMER", short: "CP", label: "Consumer protection" },
    subject,
    term: lane === "DETECTED" ? `DETECTED — ${subject.name} — ${subject.type}` : lane === "UNDETECTED" ? `UNDETECTED — ${subject.name} — ${subject.type}` : `ABSENCE — ${subject.name}`,
    status: lane === "DETECTED" ? "LOGGED PUBLIC RECORD" : lane === "UNDETECTED" ? "UNDETECTED — NO RECALL / NO SOURCE NAMED" : "ABSENCE — NOT A FINDING",
    category: subject.type,
    brief,
    definition: `A ${LANE_LABEL[lane]} record for ${countyName} County (${seat}), Georgia, dated ${today}. It separates live authority checks from a public-record reference snapshot and states every missing fact in the absences block.`,
    metrics,
    population: {
      county: { name: countyName, seat, establishments: population },
      state: GC_POPULATION,
    },
    live_check: {
      checked_at: live.checked_at, all_live: liveOk, live_count: live.live_count, source_total: live.source_total,
      matched: match.matched, match_source: match.source, match_title: match.title,
    },
    absences,
    addendum,
    legal,
    occurred_at: new Date(now).toISOString(),
  };
  return record;
}

function rowOf(record, node) {
  return {
    serial: record.serial, anomaly_id: record.id, lane: record.lane, lane_label: record.lane_label,
    county: record.county, seat: record.seat,
    entity: record.subject.ref, entity_label: record.subject.name,
    place: record.subject.place, category: record.category, term: record.term,
    status: record.status, source: record.subject.source, date: record.subject.date,
    scope: record.subject.scope, money: record.subject.money, statute: record.subject.statute,
    unreported: Boolean(record.subject.unreported), authority_release: record.subject.url ?? null,
    source_reported: Boolean(record.subject.unreported), source_kind: record.subject.kind ?? null,
    live_ok: record.live_check.all_live, live_match: record.live_check.matched,
    absences: record.absences.length, metrics: record.metrics.length,
    batch: record.batch, state: node ? node.state : null, cve: node ? node.packet.cve_id : null,
    score: node ? node.score : null, band: node ? node.band : null, report_date: record.date,
  };
}

function gateOf(snapshot, node, record) {
  return {
    state: node.state, cve: node.packet.cve_id, vendor: node.packet.vendor, product: node.packet.product,
    date_added: node.packet.date_added, due_date: node.packet.due_date,
    status: node.disposition ? node.disposition.status : null,
    epss: node.disposition ? node.disposition.epss : null,
    days_remaining: node.disposition ? node.disposition.days_remaining : null,
    score: node.score, band: node.band, digest: node.packet.evidence_digest,
    fec: { ok: node.checks.fec, injected: node.checks.fec_injected, corrected: node.checks.fec_corrected, frame_bytes: node.checks.fec_frame_bytes },
    seal: node.seal, measured_at: snapshot.generated_at, tick_ms: snapshot.transport.tick_ms,
  };
}

export async function georgiaConsumerBatch(batch = 1, now = Date.now()) {
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  const first = GC_FIRST + (index - 1) * GC_BATCH_SIZE;
  const [snapshot, live] = await Promise.all([mesh(now), loadLive(now)]);
  const anomalies = [];
  for (let offset = 0; offset < GC_BATCH_SIZE; offset += 1) {
    const record = georgiaConsumerRecord(first + offset, live, now);
    anomalies.push(rowOf(record, snapshot.nodes[offset % snapshot.nodes.length]));
  }
  const sourcePublic = publicLive(live);
  const authorityUnreported = unreportedAuthority(live);
  const contaminants = contaminantRegister(live);
  return {
    consumer_version: GC_VERSION,
    scope: "GEORGIA_CONSUMER_PROTECTION_SOURCE_BOUNDED_REGISTER",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    tick_ms: snapshot.transport.tick_ms,
    report_date: dateLine(now),
    batch: index, batch_size: GC_BATCH_SIZE, batch_total: null, first, last: first + anomalies.length - 1,
    next_serial: first + anomalies.length, count: anomalies.length,
    county_total: GEORGIA_COUNTIES.length, source_ceiling: null, no_ceiling: true,
    stream: `CONTINUOUS — NO CEILING · 25 RECORDS PER BATCH · 159 COUNTIES · 3 LANES · ${GC_DETECTED.length} DETECTED REFERENCES · ${GC_UNDETECTED.length} UNDETECTED REFERENCES · ${authorityUnreported.length} SOURCE-REPORTED AUTHORITY RELEASES OMITTED FROM PRIOR SNAPSHOT · ${contaminants.counts.detected} DETECTED CONTAMINANTS (${contaminants.counts.detected_live} LIVE) · ${contaminants.counts.undetected} UNDETECTED CONTAMINANTS · ${GC_ABSOLUTE_ABSENCES.length} ABSENCES`,
    contaminants,
    unreported_count: authorityUnreported.length,
    unreported_enforcement_count: authorityUnreported.filter((item) => item.kind === "ENFORCEMENT").length,
    unreported_authority: authorityUnreported,
    source_reported_count: authorityUnreported.length,
    source_reported_enforcement_count: authorityUnreported.filter((item) => item.kind === "ENFORCEMENT").length,
    source_reported_matters: authorityUnreported,
    entity_universe: GC_ENTITY_UNIVERSE,
    classification: GC_CLASSIFICATION,
    note: GC_REFERENCE_NOTE,
    live_sources: sourcePublic,
    population: GC_POPULATION,
    penalties: GC_PENALTIES,
    statutes: GC_STATUTES,
    absences: GC_ABSOLUTE_ABSENCES.map(([title, status, note], index) => ({ number: index + 1, title, status, note })),
    jurisdiction: {
      authority: "Georgia Attorney General — Consumer Protection Division, Georgia Department of Law",
      address: "40 Capitol Square SW, Atlanta, GA 30334",
      phone: "(404) 651-8600 · toll-free in Georgia (800) 869-1123",
      counties: GEORGIA_COUNTIES.map(([name, seat]) => ({ name, seat })),
    },
    anomalies,
  };
}

export async function georgiaConsumerDossier(serial, now = Date.now()) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GC_FIRST) return null;
  const [snapshot, live] = await Promise.all([mesh(now), loadLive(now)]);
  const node = snapshot.nodes[(number - 1) % snapshot.nodes.length];
  if (!node) return null;
  const record = georgiaConsumerRecord(number, live, now);
  if (!record) return null;
  const batch = batchReport(number);
  const dataAsOf = stamp(new Date(now));
  return {
    consumer_version: GC_VERSION,
    scope: "GEORGIA_CONSUMER_PROTECTION_SOURCE_BOUNDED_REGISTER",
    generated_at: snapshot.generated_at, seq: snapshot.transport.seq, anomaly_id: record.id,
    report_date: dateLine(now),
    header: {
      addendum: pad4(number), report: `GEORGIA CONSUMER PROTECTION SOURCE-BOUNDED REPORT — ${dateLine(now).toUpperCase()}`,
      batch_line: `BATCH ${batch.index} · RECORDS ${pad4(batch.first)}–${pad4(batch.last)} · 159 COUNTIES · 3 LANES · NO CEILING`,
      subject: `UNDETECTED GEORGIA STATE CONSUMER VIOLATIONS — ${record.county.toUpperCase()} COUNTY (${record.seat.toUpperCase()}) — ${record.lane} — ${record.subject.name.toUpperCase()} — ${record.subject.type.toUpperCase()} — DATA AS OF ${dataAsOf}`,
      data_as_of: dataAsOf, classification: GC_CLASSIFICATION,
      marking_note: "Public record ledger with live authority checks and a reference snapshot. Not a census of Georgia businesses. Not an allegation against any business not named in a public source. Absence is not a finding that no violation occurred.",
      distribution: `CP / GA-AG-CPD / ${record.id} (PUBLIC RECORD — SOURCE-BOUNDED)`,
      priority: record.lane === "DETECTED" ? "P1 — LOGGED PUBLIC RECORD" : record.lane === "UNDETECTED" ? "P2 — UNRESOLVED GAP" : "P3 — DATA ABSENCE",
      window: `${stamp(new Date(now))} 0000Z – ${stamp(new Date(now))} 2400Z`,
      detail_scale: "Full brief per record: live source status, 18 metrics, explicit absences, penalty matrix, all 11 statutory authorities, the source-reported authority addendum with exact release terms and section 9 contaminant addendum covering biological, chemical and nuclear contaminants across all 159 counties and all active state entities.",
    },
    authority: {
      agency: "Georgia Attorney General — Consumer Protection Division",
      parent: "Georgia Department of Law",
      address: "40 Capitol Square SW, Atlanta, GA 30334",
      phone: "(404) 651-8600 · toll-free in Georgia (800) 869-1123",
      hours: "Monday–Friday, 8:00 a.m.–5:00 p.m. Eastern",
      website: "https://consumer.georgia.gov/",
      scope: "Protects Georgia consumers and legitimate businesses from unfair and deceptive practices in consumer transactions through complaint investigation, marketplace monitoring, law enforcement, consumer education and civil suits under the FBPA and related statutes.",
      limits: "The Division does not represent individual consumers in every dispute. It prioritizes complaints that show a pattern affecting the public good and refers matters within another agency's specific jurisdiction.",
    },
    detection: {
      source: "Live authority checks plus public-record reference snapshot",
      live_checked_at: live.checked_at,
      basis: record.lane === "DETECTED"
        ? "The named record is a logged public enforcement, recall or warning record. It is not automatically a court finding of an FBPA violation."
        : record.lane === "UNDETECTED"
          ? "The record documents a failure to report or respond, or an outbreak without a recall. No public violation finding or penalty is linked unless stated."
          : "The record documents the absence of a public dataset. It is not a finding that no violation occurred.",
    },
    live_gate: gateOf(snapshot, node, record),
    live_sources: publicLive(live),
    population: GC_POPULATION,
    penalties: GC_PENALTIES,
    enforcement_note: GC_ENFORCEMENT_NOTE,
    statutes: GC_STATUTES,
    unreported_addendum: record.addendum,
    record,
    note: GC_REFERENCE_NOTE,
  };
}

export function georgiaConsumerIds() {
  return { first: GC_FIRST, batch_size: GC_BATCH_SIZE, county_total: GEORGIA_COUNTIES.length, lanes: LANES, cycle: CYCLE };
}
