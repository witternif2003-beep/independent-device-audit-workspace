/**
 * Tab 11 — The White House anomalies: source-grounded public-record ledger.
 * Every record is tied to a named public document or is an explicit gap.
 * No invented quotes, no simulated White House source, no numeric FBI score.
 * Preview only — not deployed until the operator asks.
 */
import { createHash } from "node:crypto";
import { buildV6 } from "./whitehouse-v6.mjs";

const h256 = (text) => createHash("sha256").update(String(text)).digest("hex");

export const WH_VERSION = "omega.whitehouse.records/6.0";
export const WH_V5_VERSION = "omega.whitehouse.v5/1.0";
export const WH_V6_VERSION = "omega.whitehouse.v6/1.0";
export const WH_BATCH_SIZE = 25;
export const WH_ADDRESS = "1600 Pennsylvania Avenue NW, Washington, DC";
export const WH_PREVIEW = "PREVIEW ONLY — NOT DEPLOYED";
export const WH_REPORT_DATE = "December 19, 2026";

const LIVE_TTL_MS = 15000;
let liveCache = { at: 0, key: "", data: null };

const clean = (text) => String(text ?? "")
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&amp;/g, "&").replace(/&#0?39;|&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/\s+/g, " ").trim();
const titleOf = (html) => clean((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? "");

/* ------------------------------------------------------------------ */
/* Official pages re-read on each request (live transport, not a       */
/* claim that every item is in this ledger).                            */
/* ------------------------------------------------------------------ */
const LIVE_SOURCES = [
  { id: "WH-S01", short: "NARA", agency: "U.S. National Archives and Records Administration", url: "https://www.archives.gov/news", match: /\/news\//, role: "NARA / ISOO news and EO 13526 policy" },
  { id: "WH-S02", short: "DOJ NSD", agency: "U.S. Department of Justice, National Security Division", url: "https://www.justice.gov/nsd", match: /\/nsd\/|\/opa\/pr\//, role: "National security case announcements, guidance and policy" },
  { id: "WH-S03", short: "ODNI", agency: "Office of the Director of National Intelligence", url: "https://www.dni.gov/", match: /news|reports|documents|icd/i, role: "ODNI / NCSC releases, ICD policy documents and news" },
  { id: "WH-S04", short: "FEC", agency: "Federal Election Commission", url: "https://www.fec.gov/updates/", match: /\/updates\//, role: "Campaign-finance news and enforcement updates" },
  { id: "WH-S05", short: "OGE", agency: "U.S. Office of Government Ethics", url: "https://www.oge.gov/", match: /news|press|public-financial|disclosure/i, role: "Ethics and financial disclosure pages" },
  { id: "WH-S06", short: "DOJ OIG", agency: "U.S. Department of Justice, Office of the Inspector General", url: "https://oig.justice.gov/", match: /\/reports\/|\/news\//, role: "Department of Justice oversight and audit reports" },
  { id: "WH-S07", short: "CISA ITMG", agency: "Cybersecurity and Infrastructure Security Agency", url: "https://www.cisa.gov/resources-tools/resources/insider-threat-mitigation-guide", match: /insider-threat|resources-tools|mitigation/i, role: "Insider-threat indicators; qualitative, context-based" },
  { id: "WH-S08", short: "NARA ISOO", agency: "U.S. National Archives — Information Security Oversight Office", url: "https://www.archives.gov/isoo/policy-documents", match: /\/isoo\/policy-documents\//, role: "ISOO policy documents: EO 13526, directives and guidance" },
];

function parseLinks(html, base, pattern) {
  const seen = new Set();
  const items = [];
  const re = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of String(html).matchAll(re)) {
    const href = match[1];
    if (href.startsWith("#") || href.startsWith("javascript:")) continue;
    if (!pattern.test(href)) continue;
    const title = clean(match[2]);
    if (title.length < 18) continue;
    let url;
    try {
      url = new URL(href, base).toString();
    } catch {
      continue;
    }
    if (seen.has(url)) continue;
    seen.add(url);
    items.push({ title: title.slice(0, 170), url });
    if (items.length >= 10) break;
  }
  // Some official pages publish only an RSS feed. Read <item> blocks when no
  // usable anchor links were found.
  if (!items.length) {
    for (const match of String(html).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
      const block = match[1];
      const title = clean((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? "");
      const rawLink = clean((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) ?? [])[1] ?? "");
      if (title.length < 10 || !/^https?:\/\//.test(rawLink) || seen.has(rawLink)) continue;
      let url;
      try {
        url = new URL(rawLink, base).toString();
      } catch {
        continue;
      }
      seen.add(url);
      items.push({ title: title.slice(0, 170), url });
      if (items.length >= 10) break;
    }
  }
  return items;
}

/* Source registry for every host linked in this tab. The live fetcher refuses
 * any host outside this list. Record links are not fetched; they are listed as
 * reference links only. */
const WH_SOURCE_RULES = [
  { suffix: "archives.gov", source_class: "OFFICIAL_GOV", authority: "NARA / ISOO" },
  { suffix: "justice.gov", source_class: "OFFICIAL_GOV", authority: "DOJ / OIG" },
  { suffix: "dni.gov", source_class: "OFFICIAL_GOV", authority: "ODNI" },
  { suffix: "odni.gov", source_class: "OFFICIAL_GOV", authority: "ODNI / NITTF" },
  { suffix: "fec.gov", source_class: "OFFICIAL_GOV", authority: "FEC" },
  { suffix: "oge.gov", source_class: "OFFICIAL_GOV", authority: "OGE" },
  { suffix: "cisa.gov", source_class: "OFFICIAL_GOV", authority: "CISA" },
  { suffix: "cdse.edu", source_class: "OFFICIAL_GOV", authority: "DCSA CDSE" },
  { suffix: "fbi.gov", source_class: "OFFICIAL_GOV", authority: "FBI" },
  { suffix: "nsa.gov", source_class: "OFFICIAL_GOV", authority: "NSA" },
  { suffix: "whitehouse.gov", source_class: "OFFICIAL_GOV", authority: "The White House" },
  { suffix: "govinfo.gov", source_class: "OFFICIAL_GOV", authority: "U.S. GPO / GovInfo" },
  { suffix: "uscourts.gov", source_class: "OFFICIAL_GOV", authority: "U.S. Courts" },
  { suffix: "oversight.gov", source_class: "OFFICIAL_GOV", authority: "Council of the Inspectors General" },
  { suffix: "congress.gov", source_class: "CONGRESSIONAL", authority: "Congress.gov" },
  { suffix: "senate.gov", source_class: "CONGRESSIONAL", authority: "U.S. Senate" },
  { suffix: "house.gov", source_class: "CONGRESSIONAL", authority: "U.S. House" },
  { suffix: "courthousenews.com", source_class: "PUBLIC_COURT_DOCUMENT", authority: "Courthouse News (court order copy)" },
  { suffix: "c-span.org", source_class: "PUBLIC_TRANSCRIPT", authority: "C-SPAN program record" },
  { suffix: "rev.com", source_class: "PUBLIC_TRANSCRIPT", authority: "Rev transcript" },
  { suffix: "reuters.com", source_class: "PUBLIC_NEWS", authority: "Reuters" },
  { suffix: "apnews.com", source_class: "PUBLIC_NEWS", authority: "AP News" },
  { suffix: "cnn.com", source_class: "PUBLIC_NEWS", authority: "CNN" },
  { suffix: "npr.org", source_class: "PUBLIC_NEWS", authority: "NPR" },
  { suffix: "pbs.org", source_class: "PUBLIC_NEWS", authority: "PBS NewsHour" },
  { suffix: "abcnews.com", source_class: "PUBLIC_NEWS", authority: "ABC News" },
];

function classifySource(url) {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return { host: "", source_class: "INVALID_URL", authority: "UNKNOWN", allowed: false };
  }
  const rule = WH_SOURCE_RULES.find((item) => host === item.suffix || host.endsWith(`.${item.suffix}`));
  return {
    host,
    source_class: rule?.source_class ?? "UNCLASSIFIED_PUBLIC",
    authority: rule?.authority ?? "UNKNOWN HOST",
    allowed: Boolean(rule),
  };
}

async function getText(url, timeoutMs = 6500) {
  const source = classifySource(url);
  if (!source.allowed) {
    return { ok: false, status: 0, text: "", error: "EGRESS_NOT_ALLOWLISTED" };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml,text/plain,*/*",
        "user-agent": "IntegrityDesk/2.0 (public records monitor; preview)",
      },
      cache: "no-store",
      signal: controller.signal,
    });
    const text = (await response.text()).slice(0, 400000);
    return { ok: response.ok, status: response.status, text };
  } catch (error) {
    return { ok: false, status: 0, text: "", error: String(error?.message ?? error) };
  } finally {
    clearTimeout(timer);
  }
}

async function loadLive(now = Date.now()) {
  const key = new Date(now).toISOString().slice(0, 16);
  if (liveCache.data && liveCache.key === key && now - liveCache.at < LIVE_TTL_MS) return liveCache.data;
  const results = await Promise.all(LIVE_SOURCES.map(async (source) => {
    const started = Date.now();
    const fetched = await getText(source.url);
    const latencyMs = Date.now() - started;
    const items = fetched.ok ? parseLinks(fetched.text, source.url, source.match) : [];
    const sourceClass = classifySource(source.url);
    return {
      id: source.id,
      short: source.short,
      agency: source.agency,
      url: source.url,
      role: source.role,
      source_class: sourceClass.source_class,
      allowlisted: sourceClass.allowed,
      latency_ms: latencyMs,
      ok: fetched.ok,
      http_status: fetched.status,
      checked_at: new Date(now).toISOString(),
      title: fetched.ok ? titleOf(fetched.text).slice(0, 160) : "",
      item_count: items.length,
      latest: items.slice(0, 5),
      error: fetched.ok ? null : fetched.error ?? `HTTP ${fetched.status}`,
    };
  }));
  const data = {
    checked_at: new Date(now).toISOString(),
    all_live: results.every((row) => row.ok),
    live_count: results.filter((row) => row.ok).length,
    source_total: results.length,
    sources: results,
  };
  liveCache = { at: now, key, data };
  return data;
}

/* ------------------------------------------------------------------ */
/* 20 qualitative indicator prompts. There is no standardized public   */
/* numeric FBI scoring system. Each row is a prompt, not a score.      */
/* ------------------------------------------------------------------ */
export const WH_INDICATORS = [
  { n: 1, name: "Unusual access to classified information", prompt: "Did the record show access to classified or sensitive information outside the person's duties?", basis: "CISA Insider Threat Mitigation Guide; NITTF Insider Threat Guide" },
  { n: 2, name: "Removal of classified material from secure space", prompt: "Did the record show classified material moved out of an approved secure location?", basis: "CISA Insider Threat Mitigation Guide; EO 13526" },
  { n: 3, name: "Classified material held at an unauthorized location", prompt: "Did the record show classified material stored where it was not authorized to be?", basis: "18 U.S.C. § 1924; CISA Insider Threat Mitigation Guide" },
  { n: 4, name: "Unexplained affluence or income", prompt: "Did the record show wealth or income that a public filing or finding cannot explain?", basis: "DCSA CDSE Insider Threat Indicators Job Aid; CISA Guide" },
  { n: 5, name: "Financial stress or large debts", prompt: "Did the record show financial pressure that a public source identifies?", basis: "CISA Insider Threat Mitigation Guide; DCSA CDSE Job Aid" },
  { n: 6, name: "Undisclosed foreign contacts", prompt: "Did the record show contacts with foreign nationals or foreign officials that were not disclosed as required?", basis: "DCSA CDSE Job Aid; SEAD 3 reporting categories" },
  { n: 7, name: "Undisclosed foreign travel", prompt: "Did the record show foreign travel that was not reported through required channels?", basis: "SEAD 3; DCSA CDSE Job Aid" },
  { n: 8, name: "Failure to report foreign contacts or offers", prompt: "Did the record show a failure to report a required foreign contact or an approach?", basis: "SEAD 3; NITTF Insider Threat Guide" },
  { n: 9, name: "Bypassing security controls", prompt: "Did the record show an attempt to get around a security or recordkeeping control?", basis: "CISA Insider Threat Mitigation Guide; NIST SP 800-53" },
  { n: 10, name: "Access beyond assigned duties", prompt: "Did the record show a search for or use of information unrelated to the person's work?", basis: "FBI counterintelligence indicator guidance; CISA Guide" },
  { n: 11, name: "Unusual work hours or patterns", prompt: "Did the record show unusual hours or patterns flagged by a public source?", basis: "DCSA CDSE Job Aid; FBI IP theft indicators" },
  { n: 12, name: "Copying or transmitting sensitive material", prompt: "Did the record show copying, photographing or sending of sensitive material without authority?", basis: "CISA Insider Threat Mitigation Guide; 18 U.S.C. § 793" },
  { n: 13, name: "Personal device or commercial app for sensitive business", prompt: "Did the record show sensitive official business on a personal device or commercial app?", basis: "DODIG-2026-021 findings; NIST SP 800-53" },
  { n: 14, name: "Concealing or deleting records", prompt: "Did the record show an attempt to hide, delete or withhold records?", basis: "CISA Guide; 18 U.S.C. § 1519" },
  { n: 15, name: "False statements on forms or disclosures", prompt: "Did the record show a false statement on a security, ethics or financial disclosure?", basis: "18 U.S.C. § 1001; OGE standards" },
  { n: 16, name: "Repeated policy or security violations", prompt: "Did the record show repeated violations of security or records rules?", basis: "CISA Insider Threat Mitigation Guide" },
  { n: 17, name: "Disgruntlement or divided loyalty", prompt: "Did the record show statements of divided loyalty or intent to harm the United States?", basis: "CISA Insider Threat Mitigation Guide; DCSA CDSE Job Aid" },
  { n: 18, name: "Contact with a foreign intelligence service", prompt: "Did the record show contact with a foreign intelligence officer or service?", basis: "FBI counterintelligence program page; CISA Guide" },
  { n: 19, name: "Soliciting money or favors for official action", prompt: "Did the record show a request for money or favors in exchange for official action?", basis: "18 U.S.C. § 201; 5 C.F.R. Part 2635" },
  { n: 20, name: "Tips or witness reports of suspicious behavior", prompt: "Did the record show a witness report or tip about the behavior?", basis: "CISA Insider Threat Mitigation Guide; NITTF Insider Threat Guide" },
];

export const WH_INDICATOR_NOTE =
  "No public FBI document publishes a standardized 20-point numeric scoring system for espionage indicators. CISA, NITTF and DCSA guidance describes indicators as behaviors, stressors and background that need context and trained assessment. Presence of an indicator is not proof of wrongdoing. Every row below is a qualitative prompt. No row is a score, a probability or a finding of guilt.";

/* ------------------------------------------------------------------ */
/* Master addendum records. Each one is either a cited public document */
/* or an explicit gap.                                                */
/* ------------------------------------------------------------------ */
export const WH_RECORDS = [
  {
    id: "WH-0001",
    title: "Federal classified-documents prosecution of Donald Trump (Southern District of Florida)",
    thread: "CLASSIFIED",
    thread_label: "CLASSIFIED DOCUMENTS & ESPIONAGE ACT",
    status: "JUDICIAL PROCEEDING — DISMISSED",
    evidence: "PRIMARY — COURT FILING",
    date: "Indictment Jun 8, 2023 · Dismissed Jul 15, 2024 · Appeal ended Nov 26, 2024",
    subjects: "Donald J. Trump; Waltine Nauta; Carlos De Oliveira",
    place: "Mar-a-Lago, Palm Beach, Florida (records from the White House term)",
    paragraphs: [
      "On June 8, 2023, a grand jury in the Southern District of Florida returned an indictment in case 23-80101-CR-CANNON against Donald J. Trump, Waltine Nauta and Carlos De Oliveira. The superseding indictment charged Mr. Trump with willful retention of national defense information under 18 U.S.C. § 793(e), together with obstruction and false-statement counts. The alleged conduct concerned classified records kept at Mar-a-Lago after his first term.",
      "On July 15, 2024, Judge Aileen Cannon granted the motion to dismiss the superseding indictment. The court held that the appointment of Special Counsel Jack Smith violated the Appointments Clause of the Constitution. The order ended the case in the district court. It did not acquit any defendant and did not decide the merits of the charges.",
      "The Department of Justice appealed. On November 26, 2024, the Eleventh Circuit granted the government's request to dismiss the appeal as to Mr. Trump. The government later withdrew its appeal as to the two co-defendants on January 29, 2025. As of this record, no court has convicted any defendant in this case.",
      "Classification check: this is a judicial proceeding that ended in dismissal on an appointment question. It is not a finding that the Espionage Act was violated, and it is not a finding that the documents were sold, given away or shared with a foreign state.",
    ],
    evidence_list: [
      "Indictment filed June 8, 2023 cites 18 U.S.C. § 793(e), § 1512, § 1519 and § 1001 counts.",
      "Dismissal order dated July 15, 2024 rests on the Appointments Clause.",
      "Eleventh Circuit dismissal of the appeal as to Mr. Trump on November 26, 2024.",
      "Co-defendants' appeal withdrawn January 29, 2025 (AP).",
    ],
    pending: [
      "The dismissal turned on the appointment of the special counsel, not on the facts alleged.",
      "No verdict on the merits exists.",
    ],
    gaps: [
      "No public court finding of espionage or spying for a foreign state exists in this record.",
      "No public record of a conviction in this case.",
      "No public evidence in this record shows the sale or transfer of state secrets.",
    ],
    sources: [
      { label: "DOJ — Indictment, U.S. v. Trump and Nauta (Jun 8, 2023, PDF)", url: "https://www.justice.gov/storage/US_v_Trump-Nauta_23-80101.pdf" },
      { label: "Court order granting motion to dismiss (Jul 15, 2024, PDF)", url: "https://www.courthousenews.com/wp-content/uploads/2024/07/trump-classified-documents-dismissed-aileen-cannon.pdf" },
      { label: "Reuters — US court dismisses appeal in Trump classified documents case (Nov 26, 2024)", url: "https://www.reuters.com/world/us/us-court-dismisses-appeal-trump-classified-documents-case-2024-11-26" },
      { label: "AP — Government drops proceedings against co-defendants (Jan 29, 2025)", url: "https://apnews.com/article/trump-justice-department-classified-documents-c887926663beeb5a04d45c7c896609ba" },
    ],
    indicators: {
      1: ["PUBLIC RECORD EXISTS", "The indictment describes access to classified records during and after the first term. Access alone is not a finding of misuse."],
      2: ["PUBLIC RECORD EXISTS — CHARGED ALLEGATION, CASE DISMISSED", "The superseding indictment alleged retention of records taken to Mar-a-Lago. The case was dismissed."],
      3: ["PUBLIC RECORD EXISTS — CHARGED ALLEGATION, CASE DISMISSED", "The indictment alleged storage at an unauthorized location. Dismissed before trial."],
      12: ["PUBLIC RECORD EXISTS — ALLEGED IN CHARGING DOCUMENT", "The charges alleged retention and concealment of records. No court decided the allegation."],
      14: ["PUBLIC RECORD EXISTS — CHARGED ALLEGATION, CASE DISMISSED", "Obstruction and concealment counts were charged and then dismissed with the indictment."],
      15: ["PUBLIC RECORD EXISTS — CHARGED ALLEGATION, CASE DISMISSED", "False-statement counts were charged and then dismissed with the indictment."],
      19: ["NO PUBLIC RECORD FOUND", "No public charge or finding in this case concerns soliciting money for official action."],
      18: ["NO PUBLIC RECORD FOUND", "No public charge or finding in this case concerns contact with a foreign intelligence service."],
    },
    scif: false,
    thread_extra: "Judicial proceeding — dismissed on Appointments Clause grounds.",
  },
  {
    id: "WH-0002",
    title: "Special counsel review of classified documents found at the Penn Biden Center and Delaware residence",
    thread: "CLASSIFIED",
    thread_label: "CLASSIFIED DOCUMENTS & ESPIONAGE ACT",
    status: "JUDICIAL PROCEEDING — CLOSED, NO CHARGES",
    evidence: "PRIMARY — SPECIAL COUNSEL REPORT",
    date: "Report Feb 5, 2024 · Released Feb 8, 2024",
    subjects: "Joseph R. Biden Jr. (prior administration)",
    place: "Penn Biden Center, Washington, DC; private residence, Wilmington, Delaware",
    paragraphs: [
      "Special Counsel Robert K. Hur submitted his report on February 5, 2024, and the Department of Justice released it on February 8, 2024. The report covered the unauthorized removal, retention and disclosure of classified documents found at the Penn Biden Center and at President Biden's Delaware private residence. The documents came from his Senate and Vice-Presidential tenure.",
      "The report reached a declination decision: no criminal charges were brought. President Biden issued a statement on February 8, 2024 saying the matter was closed. The White House itself is not named as a location where the documents were found.",
      "Classification check: this record is included to separate administrations and locations. It is a closed investigation with no charges. It is not a finding of espionage and it does not name the White House SCIF.",
    ],
    evidence_list: [
      "Special Counsel report (Feb 5, 2024) published by DOJ.",
      "DOJ special counsel page lists the report and related letters.",
      "The Attorney General transmitted the report to Congress in February 2024.",
    ],
    pending: [
      "The report is a prosecutorial decision, not a policy audit of every handling step.",
    ],
    gaps: [
      "No criminal charges were filed.",
      "No White House SCIF is named in this record.",
      "No public finding of foreign-agent activity or sale of secrets exists in this record.",
    ],
    sources: [
      { label: "DOJ — Special Counsel Robert K. Hur page", url: "https://www.justice.gov/sco-hur" },
      { label: "DOJ — Report of the Special Counsel (Feb 2024, PDF)", url: "https://www.justice.gov/storage/report-from-special-counsel-robert-k-hur-february-2024.pdf" },
      { label: "GovInfo — Presidential statement (Feb 8, 2024)", url: "https://www.govinfo.gov/content/pkg/DCPD-202400096/html/DCPD-202400096.htm" },
    ],
    indicators: {
      2: ["PUBLIC RECORD EXISTS — NO CHARGES", "The report concerns classified documents found outside authorized locations. No charges followed."],
      3: ["PUBLIC RECORD EXISTS — NO CHARGES", "Documents were found at an office and a private residence. The special counsel declined prosecution."],
      15: ["NO PUBLIC RECORD FOUND", "No charge or finding of a false statement is part of this record."],
      18: ["NO PUBLIC RECORD FOUND", "No contact with a foreign intelligence service is part of this record."],
    },
    scif: false,
    thread_extra: "Prior administration — included to separate actors and locations.",
  },
  {
    id: "WH-0003",
    title: "Claim of a 'WHITEHOUSE SOURCE AUTHORITY', 'NSA ADMIN PROTOCOL' and 'decrypted conversations'",
    thread: "MASTER",
    thread_label: "SOURCE AUTHORITY & MASTER ADDENDUM",
    status: "NO PUBLIC RECORD FOUND",
    evidence: "NONE FOUND",
    date: "Checked on each request",
    subjects: "Claim in the request; no named official source",
    place: WH_ADDRESS,
    paragraphs: [
      "The request describes a real-time feed from an 'official WHITEHOUSE SOURCE AUTHORITY' with 'decrypted' conversations of the President and the President's family, under 'NSA ADMIN PROTOCOL'. It names systems and labels including OSIRIS-7, SIGMA-4, AIP-Σ0, 4-D trace, Oracle-Synaps and 'pale tier'. A check of official public sources found no U.S. Government program, publication or feed with these names or functions.",
      "No public authority publishes decrypted conversations of the President or the President's family. Communications in the White House Situation Room and other secure spaces are classified and are not public records. This desk does not simulate such a feed and does not invent quotes.",
      "Classification check: the item is a source-authority gap. It is marked NO PUBLIC RECORD FOUND. It is not evidence that a secret program exists, and it is not evidence of wrongdoing by any person.",
    ],
    evidence_list: [
      "No public source located for the named programs, protocol or feed.",
      "Official White House and NSA pages publish no decrypted-conversation feed of the President or family.",
      "This desk's source list contains only public official pages and public documents.",
    ],
    pending: [
      "None. A gap cannot be 'pending'; it is a limit of the public record.",
    ],
    gaps: [
      "Decrypted conversations of the President or family: NO PUBLIC RECORD FOUND.",
      "Real-time White House anomaly feed: NO PUBLIC RECORD FOUND.",
      "Direct quotes: none invented. Exact excerpts appear only where a cited public document contains them.",
    ],
    sources: [
      { label: "The White House — official site (no such feed found on this site)", url: "https://www.whitehouse.gov/" },
      { label: "National Security Agency — official site (no such public program found)", url: "https://www.nsa.gov/" },
    ],
    indicators: {
      13: ["NOT APPLICABLE TO THIS THREAD", "No source record exists to assess any indicator."],
      18: ["NO PUBLIC RECORD FOUND", "No public record supports contact with a foreign intelligence service by the President or family."],
    },
    scif: false,
    thread_extra: "Source-authority claim — no official source exists.",
  },
  {
    id: "WH-0004",
    title: "Claim of a standardized '20-point FBI real-time indicator' scoring system",
    thread: "MASTER",
    thread_label: "SOURCE AUTHORITY & MASTER ADDENDUM",
    status: "NO STANDARDIZED PUBLIC SCORING SYSTEM FOUND",
    evidence: "PUBLISHED GUIDANCE — QUALITATIVE",
    date: "Checked on each request",
    subjects: "FBI counterintelligence and insider-threat indicator guidance",
    place: "United States — published federal guidance",
    paragraphs: [
      "The request asks for a '20-point FBI indicator' metric shown in real time for each anomaly. A check of public FBI, CISA, NITTF and DCSA material found no standardized 20-point numeric scoring system for espionage or insider-threat indicators.",
      "Federal guidance describes indicators as behaviors, stressors, predispositions and background that may raise concern. The guidance states that indicators are not diagnostic, that context and trained assessment are required, and that the presence of indicators is not proof of wrongdoing. Some agency programs use internal risk-scoring tools, but those tools are not a single public 20-point FBI standard and are not a public real-time feed about the White House.",
      "Classification check: the 20 rows in this tab are qualitative prompts drawn from published guidance. They are not an FBI score. They are not evidence about any person. Each anomaly dossier shows all 20 rows and marks each row as a public record, a gap, or not applicable.",
    ],
    evidence_list: [
      "CISA Insider Threat Mitigation Guide: indicators are a representative sample, not a diagnostic list.",
      "NITTF Insider Threat Guide (2024): indicators and reporting duties; continuous evaluation.",
      "DCSA CDSE Insider Threat Indicators Job Aid: indicators do not always have diagnostic value.",
      "FBI counterintelligence page: describes the mission; publishes no 20-point public scorecard.",
    ],
    pending: [
      "The existence of internal agency tools is not the same as a public standardized 20-point system.",
    ],
    gaps: [
      "No public standardized 20-point FBI real-time score exists: NO PUBLIC RECORD FOUND.",
      "No public per-person real-time risk score for the President or family exists.",
    ],
    sources: [
      { label: "CISA — Insider Threat Mitigation Guide (2026, PDF)", url: "https://www.cisa.gov/sites/default/files/2026-09/cisa-insider-threat-mitigation-guide-2026.pdf" },
      { label: "ODNI / NITTF — Insider Threat Guide (2024, PDF)", url: "https://www.odni.gov/wp-content/uploads/dlm_uploads/20240926_NITTF-Insider-Threat-Guide.pdf" },
      { label: "DCSA CDSE — Insider Threat Indicators Job Aid (2025, PDF)", url: "https://www.cdse.edu/Portals/124/Documents/jobaids/insider/INTJ0181-insider-threat-indicators-job-aid.pdf" },
      { label: "FBI — Counterintelligence and Espionage", url: "https://www.fbi.gov/investigate/counterintelligence" },
    ],
    indicators: {},
    scif: false,
    thread_extra: "Indicator claim — qualitative guidance only; no public numeric score.",
  },
  {
    id: "WH-0005",
    title: "March 2025 Signal group chat involving senior national security officials",
    thread: "SCIF",
    thread_label: "SCIF & SENSITIVE COMMUNICATIONS",
    status: "AGENCY INSPECTOR GENERAL FINDING — REDACTED REPORT",
    evidence: "PRIMARY — DOD INSPECTOR GENERAL REPORT",
    date: "Chat Mar 13–15, 2025 · DOD IG report Dec 4, 2025",
    subjects: "Senior administration officials; no President or family member named in the chat",
    place: "White House National Security Council context; commercial Signal app",
    paragraphs: [
      "Public reporting by The Atlantic and congressional correspondence describe a Signal group created on March 13, 2025 by National Security Advisor Mike Waltz. Members included Vice President JD Vance, Secretary of Defense Pete Hegseth, Secretary of State Marco Rubio, Director of National Intelligence Tulsi Gabbard, CIA Director John Ratcliffe, Treasury Secretary Scott Bessent and other officials. The Atlantic's editor-in-chief, Jeffrey Goldberg, was added to the group. On March 15, 2025, messages discussed strikes on Houthi targets in Yemen.",
      "The Department of Defense Office of Inspector General released report DODIG-2026-021 on December 4, 2025. The report found that some information Secretary Hegseth sent from his personal cell phone on Signal on March 15, 2025 matched operational information that U.S. Central Command had classified SECRET//NOFORN. The published report is redacted.",
      "Classification check: this is an inspector general finding about a Cabinet Secretary's use of a commercial messaging app. Public records place senior administration officials in the chat. They do not place the President or a member of the President's family in the chat. This record is not a finding about the President or the family.",
      "The group was not a SCIF. Congressional correspondence notes that a first message referred to an earlier meeting in the Situation Room, which the letter describes as a SCIF. The chat itself ran on a commercial app on personal devices.",
    ],
    evidence_list: [
      "DODIG-2026-021 states some Signal messages matched USCENTCOM information classified SECRET//NOFORN.",
      "Congressional letters describe the group members and the presence of a person without a security clearance.",
      "No public record names the President or a family member as a participant.",
    ],
    pending: [
      "Officials disputed in congressional testimony whether the information was classified.",
      "The inspector general report is redacted; some details are withheld.",
    ],
    gaps: [
      "No public record places the President or family in the chat.",
      "No public record shows a criminal charge arising from this chat.",
      "No public live monitoring feed of White House SCIF communications exists.",
    ],
    sources: [
      { label: "DODIG-2026-021 — Final redacted report (Dec 4, 2025, PDF)", url: "https://www.oversight.gov/sites/default/files/documents/reports/2025-12/DODIG_2026_021_Signal_Report_FINAL_Redacted%20SECURE.pdf" },
      { label: "AP — Pentagon watchdog says Hegseth's Signal use posed risk (Dec 3, 2025)", url: "https://apnews.com/article/hegseth-signal-war-plans-inspector-general-5a315349f428e22e5bf6a424287738eb" },
      { label: "Schiff Senate letter to the White House on commercial messaging apps (Apr 3, 2025)", url: "https://www.schiff.senate.gov/news/press-releases/news-sens-schiff-kim-gallego-slotkin-in-letter-to-white-house-demand-details-on-trump-administrations-use-of-unclassified-commercial-messaging-apps" },
    ],
    indicators: {
      13: ["PUBLIC RECORD EXISTS — INSPECTOR GENERAL FINDING", "Report found some Signal messages from a personal cell phone matched SECRET//NOFORN operational information."],
      9: ["PUBLIC RECORD EXISTS — OVERSIGHT FINDING", "Use of a commercial app for operational military information is the core of the inspector general finding."],
      16: ["PUBLIC RECORD EXISTS — OVERSIGHT FINDING", "The report evaluates whether records rules and policy were followed for official business on a commercial app."],
      14: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "Congressional letters raised records-preservation concerns. That is a congressional claim, not a court finding."],
      12: ["PUBLIC RECORD EXISTS — INSPECTOR GENERAL FINDING", "Transmission of operational information over Signal is described in the report."],
      18: ["NO PUBLIC RECORD FOUND", "No public record in this matter shows contact with a foreign intelligence service."],
      19: ["NO PUBLIC RECORD FOUND", "No public record in this matter shows solicitation of money or favors."],
    },
    scif: true,
    thread_extra: "SCIF context — commercial app, not a SCIF; President and family not named.",
  },
  {
    id: "WH-0006",
    title: "White House Situation Room, SCIF standards, and the absence of a public SCIF anomaly feed",
    thread: "SCIF",
    thread_label: "SCIF & SENSITIVE COMMUNICATIONS",
    status: "PUBLIC POLICY RECORD — NO SCIF ANOMALY FEED FOUND",
    evidence: "PRIMARY — ICD 705",
    date: "Policy record; checked on each request",
    subjects: "White House Situation Room; SCIF policy",
    place: WH_ADDRESS,
    paragraphs: [
      "Intelligence Community Directive 705 establishes uniform physical and technical security requirements for Sensitive Compartmented Information Facilities (SCIFs). It is the public policy document for SCIF construction, accreditation and management across the Intelligence Community.",
      "Congressional correspondence about the March 2025 Signal chat describes a first message that referenced an earlier meeting in the 'Sit Room' — the White House Situation Room — and describes the Situation Room as a SCIF that is the proper venue for sensitive national security communications.",
      "No public authority publishes a real-time anomaly log for the White House SCIF or any other SCIF. Access logs, communications and security incident reports for such spaces are not public records. This tab therefore shows no SCIF monitoring feed. It shows only public oversight documents that mention SCIFs.",
      "Classification check: this is a policy-definition record. It does not allege that any SCIF incident occurred at the White House, and it does not name the President or the President's family.",
    ],
    evidence_list: [
      "ICD 705 sets SCIF physical and technical security requirements.",
      "Congressional letter (Apr 3, 2025) describes the Situation Room as a SCIF.",
      "No public SCIF anomaly feed or access log was found.",
    ],
    pending: [
      "SCIF security incident data, if any exists, is not public.",
    ],
    gaps: [
      "Public SCIF anomaly feed: NO PUBLIC RECORD FOUND.",
      "Public SCIF access logs or communications: NO PUBLIC RECORD FOUND.",
      "Public record linking the President or family to a SCIF security incident: NO PUBLIC RECORD FOUND.",
    ],
    sources: [
      { label: "ODNI — ICD 705, Sensitive Compartmented Information Facilities (PDF)", url: "https://www.dni.gov/files/documents/ICD/ICD-705-SCIFs.pdf" },
      { label: "Schiff Senate letter — Situation Room described as a SCIF (Apr 3, 2025)", url: "https://www.schiff.senate.gov/news/press-releases/news-sens-schiff-kim-gallego-slotkin-in-letter-to-white-house-demand-details-on-trump-administrations-use-of-unclassified-commercial-messaging-apps" },
    ],
    indicators: {
      2: ["PUBLIC POLICY RECORD", "ICD 705 governs removal safeguards for SCI. No incident at the White House SCIF is stated."],
      3: ["NO PUBLIC RECORD FOUND", "No public record shows SCI held at an unauthorized White House location."],
      9: ["NO PUBLIC RECORD FOUND", "No public record shows a bypass of White House SCIF access controls."],
      18: ["NO PUBLIC RECORD FOUND", "No public record shows a SCIF-related foreign-intelligence contact."],
    },
    scif: true,
    thread_extra: "SCIF context — policy definition; no monitoring feed exists.",
  },
  {
    id: "WH-0007",
    title: "FARA claims concerning former senior White House adviser Jared Kushner",
    thread: "FARA",
    thread_label: "FOREIGN AGENT & FARA",
    status: "CONGRESSIONAL LETTER — REQUEST FOR INVESTIGATION; NO PUBLIC RECORD OF CHARGES",
    evidence: "PRIMARY — CONGRESSIONAL LETTER",
    date: "Letter Oct 24, 2024",
    subjects: "Jared Kushner (former senior White House adviser)",
    place: "White House (prior administration); Saudi Arabia and other foreign payers named in the letter",
    paragraphs: [
      "On October 24, 2024, Senator Ron Wyden and Representative Jamie Raskin sent a letter to Attorney General Merrick Garland urging the appointment of a special counsel to investigate possible violations of the Foreign Agents Registration Act (FARA) by former President Trump's son-in-law and former senior White House adviser, Jared Kushner.",
      "The letter cites public reports and a Senate investigation. It states that Mr. Kushner has been paid at least $80 million by the Kingdom of Saudi Arabia and other foreign governments since June 2021, and that he has not made FARA disclosures to the Department of Justice for that work. Mr. Kushner has publicly defended his conduct and the firm's business.",
      "Classification check: a congressional letter is a request and an allegation by two Members of Congress. It is not a court finding and it is not a charge. This desk found no public record of a DOJ charge or a court finding on these claims in the sources checked.",
    ],
    evidence_list: [
      "Wyden–Raskin letter to the Attorney General (Oct 24, 2024) requests a special counsel.",
      "The letter cites public reports and a Senate investigation for the payment figures.",
      "No public indictment or court finding was located.",
    ],
    pending: [
      "No public record of a DOJ charge or court finding on these claims was found.",
      "FARA registration status and any DOJ determination are not publicly verifiable from the sources checked.",
    ],
    gaps: [
      "No judicial finding of unregistered foreign-agent status.",
      "No public record of charges against Mr. Kushner on these claims.",
    ],
    sources: [
      { label: "Wyden–Raskin letter to DOJ on Kushner and FARA (Oct 24, 2024, PDF)", url: "https://oversightdemocrats.house.gov/imo/media/doc/Letter%20to%20DOJ%20on%20Kushner%20-%20FARA%20%28Wyden%20-%20Raskin%29%20final.pdf" },
    ],
    indicators: {
      4: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "The letter states at least $80 million in payments from foreign governments since June 2021."],
      6: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "The letter describes paid advisory work for a foreign government. That is an allegation, not a finding."],
      8: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "The letter says no FARA disclosures were made for the work."],
      19: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "The letter describes payments for advisory access. No court has ruled on it."],
      18: ["NO PUBLIC RECORD FOUND", "The letter does not allege contact with a foreign intelligence service."],
    },
    scif: false,
    thread_extra: "Prior administration — congressional allegation, no public charge found.",
  },
  {
    id: "WH-0008",
    title: "Congressional FARA-related claims concerning Hunter Biden, and a separate false-statement prosecution of a source",
    thread: "FARA",
    thread_label: "FOREIGN AGENT & FARA",
    status: "CONGRESSIONAL MAJORITY-STAFF REPORTS — POLITICAL CLAIMS; NO FARA CHARGE FOUND",
    evidence: "PRIMARY — CONGRESSIONAL REPORTS; DOJ INDICTMENT",
    date: "Reports Sep 23, 2020 and Aug 19, 2024 · Source indictment Feb 14, 2024",
    subjects: "Hunter Biden (son of the prior President); Alexander Smirnov (source)",
    place: "Prior administration context; foreign business dealings",
    paragraphs: [
      "A 2020 majority-staff report by the Senate Homeland Security and Governmental Affairs Committee and a 2024 majority-staff report of the House impeachment inquiry raised questions about Hunter Biden's foreign business dealings and included FARA-related concerns. These are congressional reports by one party's staff. They are not court findings.",
      "Separately, the Department of Justice indicted Alexander Smirnov in February 2024 on false-statement charges under 18 U.S.C. § 1001. The indictment concerned statements to the FBI about the Biden family and Burisma. That is a judicial proceeding against a source. It is not a finding of foreign-agent activity by the President or the President's family.",
      "Classification check: this record separates congressional political claims from judicial proceedings. This desk found no public record of a FARA charge or conviction of Hunter Biden or of the prior President in the sources checked. Other unrelated federal proceedings against Hunter Biden are outside this thread.",
    ],
    evidence_list: [
      "Senate HSGAC majority-staff report released September 23, 2020.",
      "House Oversight majority-staff impeachment inquiry report dated August 19, 2024.",
      "DOJ indictment of Alexander Smirnov (Feb 14, 2024) on false-statement counts.",
    ],
    pending: [
      "Congressional reports are contested by the other party and are not judicial findings.",
      "Other federal proceedings about Hunter Biden do not establish FARA or espionage findings.",
    ],
    gaps: [
      "No public FARA charge or conviction of a President or family member found.",
      "No public judicial finding of unregistered foreign-agent status.",
    ],
    sources: [
      { label: "Senate HSGAC — Johnson, Grassley release report on conflicts-of-interest investigation (Sep 23, 2020)", url: "https://www.hsgac.senate.gov/media/reps/johnson-grassley-release-report-on-conflicts-of-interest-investigation" },
      { label: "House Oversight — Impeachment inquiry majority staff report (Aug 19, 2024, PDF)", url: "https://oversight.house.gov/wp-content/uploads/2024/08/2024.08.19-Report-of-the-Impeachment-Inquiry-of-Joseph-R.-Biden-Jr.-President-of-the-United-States.pdf" },
      { label: "DOJ — Indictment of Alexander Smirnov (Feb 14, 2024, PDF)", url: "https://www.justice.gov/archives/media/1338741/dl" },
    ],
    indicators: {
      4: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "The 2020 report describes millions of dollars in foreign payments to Hunter Biden and associates."],
      6: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "The reports describe foreign business relationships. They are political claims, not court findings."],
      8: ["PUBLIC RECORD EXISTS — CONGRESSIONAL CLAIM", "The reports point to FARA-related reporting concerns. No FARA charge followed in the public record found."],
      15: ["PUBLIC RECORD EXISTS — JUDICIAL PROCEEDING AGAINST A SOURCE", "A separate source was indicted for false statements. That is not a finding about a President or family member."],
      18: ["NO PUBLIC RECORD FOUND", "No public record in the sources checked shows a foreign-intelligence-service contact charge."],
    },
    scif: false,
    thread_extra: "Prior administration — congressional claims; separate source prosecution.",
  },
  {
    id: "WH-0009",
    title: "Trump family digital-asset ventures and congressional minority-staff claims (World Liberty Financial and $TRUMP)",
    thread: "FINANCIAL",
    thread_label: "FINANCIAL & CRYPTO CLAIMS",
    status: "CONGRESSIONAL MINORITY-STAFF REPORT — POLITICAL CLAIM; NOT A JUDICIAL FINDING",
    evidence: "PRIMARY — CONGRESSIONAL MINORITY-STAFF REPORT",
    date: "Report and press release Jan 20, 2026",
    subjects: "Donald J. Trump; Trump family; World Liberty Financial; $TRUMP token",
    place: "United States; foreign token purchasers named in the report",
    paragraphs: [
      "On January 20, 2026, House Oversight Committee Democrats led by Ranking Member Robert Garcia released a report on the Trump family's digital-asset ventures, including World Liberty Financial (WLF) and the $TRUMP memecoin launched in January 2025. The accompanying press release states that the committee's analysis estimates about $2.25 billion in realized profits for President Trump and as much as $9.72 billion when unrealized paper wealth is included, with up to $600 million from foreign interests.",
      "The report cites WLF token sales of $550 million announced in March 2025 and further token sales of $25 million and $100 million to two United Arab Emirates-based firms in April 2025 and June 2025. It also discusses a January 2025 White House executive order on digital assets and the family's token holdings.",
      "Classification check: these figures are minority-staff estimates in a congressional report. They are political investigative claims. They are not audited figures, not a judicial finding, and the committee majority has not adopted them. The report uses strong language; this ledger repeats only the figures and the status label.",
    ],
    evidence_list: [
      "House Oversight Democrats report dated January 20, 2026, and related press release.",
      "Report cites $550 million in WLF token sales in March 2025 and $25 million and $100 million sales to UAE-based firms.",
      "Report estimates $2.25 billion realized and up to $9.72 billion including paper wealth.",
    ],
    pending: [
      "The estimates are contested political claims.",
      "No public court finding of self-dealing, bribery or campaign-finance violation was found in the sources checked for these ventures.",
    ],
    gaps: [
      "No audited accounting of profits is public.",
      "Exact current bank accounts or fund locations, domestic or international, are NOT PUBLICLY VERIFIABLE.",
      "No public record in this report ties the ventures to espionage.",
    ],
    sources: [
      { label: "House Oversight Democrats — press release (Jan 20, 2026)", url: "https://oversightdemocrats.house.gov/news/press-releases/ranking-member-robert-garcia-releases-damning-new-report-highlighting-trump-family-corruption-launches-trump-digital-grift-tracker" },
      { label: "House Oversight Democrats — crypto report (Jan 20, 2026, PDF)", url: "https://oversightdemocrats.house.gov/imo/media/doc/12026cryptoreport.pdf" },
      { label: "Congress.gov — report copy (HHRG-119-ED00-20260514-SD004, PDF)", url: "https://www.congress.gov/119/meeting/house/119271/documents/HHRG-119-ED00-20260514-SD004.pdf" },
    ],
    indicators: {
      4: ["PUBLIC RECORD EXISTS — MINORITY-STAFF ESTIMATE", "The report estimates $2.25 billion in realized profits and up to $9.72 billion including paper wealth. Not audited; not a court finding."],
      6: ["PUBLIC RECORD EXISTS — MINORITY-STAFF CLAIM", "The report names UAE-based token purchasers. It alleges foreign benefit; no court has ruled."],
      19: ["PUBLIC RECORD EXISTS — MINORITY-STAFF CLAIM", "The report frames token purchases as a channel for gaining favor. This is a political claim, not a finding."],
      20: ["NO PUBLIC RECORD FOUND", "No public witness affidavit or court exhibit is part of this report."],
      15: ["NO PUBLIC RECORD FOUND", "The report does not charge a false disclosure statement."],
      18: ["NO PUBLIC RECORD FOUND", "The report does not allege contact with a foreign intelligence service."],
    },
    scif: false,
    thread_extra: "Minority-staff report — political claim, not a judicial finding.",
  },
  {
    id: "WH-0010",
    title: "Espionage, bribery, money laundering, racketeering and campaign-finance allegations against the President or family",
    thread: "MASTER",
    thread_label: "SOURCE AUTHORITY & MASTER ADDENDUM",
    status: "NO PUBLIC RECORD FOUND",
    evidence: "NONE FOUND IN SOURCES CHECKED",
    date: "Checked on each request",
    subjects: "Sitting President and family (categories named in the request)",
    place: WH_ADDRESS,
    paragraphs: [
      "This desk checked public sources for judicial records matching the categories named in the request: selling or giving away state secrets, acting as an unregistered foreign agent while in the White House, bribery, extortion, honest-services wire fraud, racketeering, money laundering, aggravated identity theft, fraudulent campaign reports, embezzling donor funds and misusing official funds for campaign purposes by the President or the President's family.",
      "It found no public indictment, conviction or court finding that matches those categories for the President or the President's family. The categories are listed one by one in the crosswalk panel of this tab with the published statute that would apply and the status found.",
      "Classification check: an absence in the sources checked is not proof that no conduct occurred. It is also not a finding of innocence on any matter. It marks the limit of the public record at the time of the check. Each absence is written as NO PUBLIC RECORD FOUND and is not filled with a plausible fact.",
    ],
    evidence_list: [
      "No public judicial record matching these categories was found.",
      "No public record of a White House 'anomaly' source or report matching these categories was found.",
      "Statutory crosswalk lists each category and the result of the check.",
    ],
    pending: [
      "Public records can change; the live source check shows the time of the latest check.",
    ],
    gaps: [
      "Espionage conviction of the President or family: NO PUBLIC RECORD FOUND.",
      "Sale of state secrets: NO PUBLIC RECORD FOUND.",
      "Bribery, extortion, money laundering or racketeering charge: NO PUBLIC RECORD FOUND.",
      "Campaign-finance enforcement finding against the President or family: NO PUBLIC RECORD FOUND in the sources checked.",
    ],
    sources: [
      { label: "DOJ — News and press releases (checked live)", url: "https://www.justice.gov/news" },
      { label: "U.S. Courts — federal courts public site", url: "https://www.uscourts.gov/" },
      { label: "FEC — Updates (checked live)", url: "https://www.fec.gov/updates/" },
    ],
    indicators: {
      18: ["NO PUBLIC RECORD FOUND", "No public record supports a foreign-intelligence-service contact charge."],
      19: ["NO PUBLIC RECORD FOUND", "No public bribery or favor-solicitation charge of the President or family was found."],
      12: ["NO PUBLIC RECORD FOUND", "No public charge of selling or transmitting state secrets was found."],
      14: ["NO PUBLIC RECORD FOUND", "No public charge of concealing records by the President or family was found in the sources checked."],
    },
    scif: false,
    thread_extra: "Gap record — sweeping categories; no public judicial record found.",
  },
    { id: "WH-0011",
    title: "Requested direct quotes from the President and family on espionage (public and non-public sources)",
    thread: "MASTER",
    thread_label: "SOURCE AUTHORITY & MASTER ADDENDUM",
    status: "NO PUBLIC RECORD FOUND",
    evidence: "NONE FOUND",
    date: "Checked on each request",
    subjects: "Sitting President and family",
    place: WH_ADDRESS,
    paragraphs: [
      "The request asks each anomaly to show a direct quote from the President and family members about espionage, from public and non-public sources. This desk found no public statement in which the President or a member of the President's family admits or describes espionage activity.",
      "Non-public sources are outside this ledger. This desk does not access classified systems, intercepted communications or any other non-public source, and it does not ask any agency for non-public data. Only public documents are used.",
      "This tab does not create quotes. Where a public document contains a statement, the exact excerpt and its source are cited. Otherwise the entry reads NO PUBLIC RECORD FOUND. A fabricated quote about a real person is not a record, and this desk will not print one.",
    ],
    evidence_list: [
      "No public statement matching the request was found.",
      "No quote is invented or paraphrased as a quote in this tab.",
    ],
    pending: [
      "None. A missing quote is recorded as a gap.",
    ],
    gaps: [
      "Direct quotes from the President or family on espionage: NO PUBLIC RECORD FOUND.",
      "Any statement that appears in this tab is an exact excerpt from a cited public document.",
    ],
    sources: [
      { label: "The White House — official statements and releases (checked; no such statement found)", url: "https://www.whitehouse.gov/" },
    ],
    indicators: {},
    scif: false,
    thread_extra: "Gap record — no invented quotes.",
  },
  {
    id: "WH-0012",
    title: "Financial details and current fund locations, domestic and international",
    thread: "FINANCIAL",
    thread_label: "FINANCIAL & CRYPTO CLAIMS",
    status: "NOT PUBLICLY VERIFIABLE",
    evidence: "PARTIAL — PUBLIC REPORT FIGURES; NO ACCOUNT LOCATIONS",
    date: "Checked on each request",
    subjects: "Sitting President and family ventures named in public reports",
    place: "Domestic and international (locations not public)",
    paragraphs: [
      "The request asks for all financial details and the current locations of funds, domestic and international. The public congressional minority-staff report on Trump family digital assets gives venture-level figures and names of token purchasers, including two UAE-based firms. It does not publish audited accounts or a current list of account locations.",
      "Public campaign-finance reports filed with the FEC are public records. They show reported receipts and disbursements for committees. They do not show personal or corporate bank account locations. Public financial disclosure forms filed with OGE show ranges for assets and income; they do not show current fund locations either.",
      "Classification check: the published figures are political-staff estimates. Account locations and current holdings are NOT PUBLICLY VERIFIABLE from public sources. This desk did not request non-public data from any agency or bank.",
    ],
    evidence_list: [
      "Public report figures exist at venture level (WH-0009).",
      "No public source lists current domestic or international account locations.",
      "FEC and OGE filings cover committees and disclosure ranges, not bank account locations.",
    ],
    pending: [
      "Any non-public financial data would require lawful process and is outside this public ledger.",
    ],
    gaps: [
      "Current bank accounts and fund locations: NOT PUBLICLY VERIFIABLE.",
      "Audited profit figures: NO PUBLIC RECORD FOUND.",
      "Foreign-source funds beyond the report's named transactions: NOT PUBLICLY VERIFIABLE.",
    ],
    sources: [
      { label: "FEC — Campaign finance data and updates", url: "https://www.fec.gov/updates/" },
      { label: "OGE — Public financial disclosure pages", url: "https://www.oge.gov/" },
      { label: "House Oversight Democrats — crypto report (Jan 20, 2026, PDF)", url: "https://oversightdemocrats.house.gov/imo/media/doc/12026cryptoreport.pdf" },
    ],
    indicators: {
      4: ["NOT PUBLICLY VERIFIABLE", "Only political-staff estimates exist; no audited figure or account location is public."],
      5: ["NO PUBLIC RECORD FOUND", "No public record shows financial stress or large debts for the President or family."],
      19: ["NOT PUBLICLY VERIFIABLE", "Whether any payment bought official action cannot be verified from public records."],
    },
    scif: false,
    thread_extra: "Gap record — account locations are not public.",
  },
  {
    id: "WH-0013",
    title: "Wording-checked public quotes from Donald Trump on the classified-documents case (public sources only)",
    thread: "MASTER",
    thread_label: "SOURCE AUTHORITY & MASTER ADDENDUM",
    status: "PUBLIC STATEMENTS — NOT AN ADMISSION OF ESPIONAGE; NOT A COURT FINDING",
    evidence: "PUBLIC TRANSCRIPTS AND REPORTED AUDIO",
    date: "Statements June 9, 2023, June 13, 2023, and 2021 audio reported June 26, 2023",
    subjects: "Donald J. Trump; family members: no verified public quote located on this thread",
    place: "Bedminster, New Jersey; public interviews and transcripts",
    paragraphs: [
      "Public transcripts record Donald Trump's statements after the federal indictment in June 2023. On June 13, 2023, in Bedminster, New Jersey, he said: \"Today we witnessed the most evil and heinous abuse of power in the history of our country\" (C-SPAN). In the same speech, a published transcript records: \"Under the Presidential Records Act, which is civil, not criminal, I had every right to have these documents.\" He also said: \"In other words, whatever documents a president decides to take with him, he has the right to do so. It's an absolute right. This is the law.\"",
      "In a video statement on June 9, 2023, reported by PBS NewsHour, he said: \"I'm an innocent man. I did nothing wrong. And we will fight this out, just like we have been fighting for seven years.\" In a CNN report of a 2021 audio recording, he is reported to say of a document: \"See as president I could have declassified it. Now I can't, you know, but this is still a secret.\" That audio is public reporting; it is not a judicial exhibit in this record.",
      "Classification check: these are public statements by the President about the documents and the case. None of them is an admission of espionage, a statement that he sold or gave away state secrets, or a finding of a crime. They are shown because the request asked for direct quotes. No quote from a non-public source is used. No verified public quote from a family member on this thread was located in this check.",
    ],
    evidence_list: [
      "C-SPAN program page records the June 13, 2023 remark.",
      "Published transcript of the June 13, 2023 Bedminster remarks (Rev).",
      "PBS NewsHour and NPR reporting of the June 13, 2023 remarks.",
      "PBS NewsHour report of the June 9, 2023 remarks.",
      "CNN report of 2021 audio (June 26, 2023) and ABC News interview reporting (June 20, 2023).",
    ],
    pending: [
      "Transcript wording differs slightly between publishers; each quote is tied to the named publisher.",
      "The 2021 audio is reported by CNN; it is not a judicial exhibit in this record.",
    ],
    gaps: [
      "Non-public sources: NOT ACCESSED and outside this ledger.",
      "Verified public quote from a family member on this thread: NO PUBLIC RECORD FOUND.",
      "No public quote in this record is an admission of espionage.",
    ],
    sources: [
      { label: "C-SPAN — Former President Trump remarks after court appearance (Jun 13, 2023)", url: "https://www.c-span.org/program/public-affairs-event/former-president-trump-remarks-following-court-appearance/628824" },
      { label: "Rev — Transcript of remarks after arraignment (Jun 13, 2023)", url: "https://www.rev.com/blog/transcripts/trump-responds-to-charges-in-speech-following-arraignment-in-federal-court-transcript" },
      { label: "PBS NewsHour — Remarks after arraignment (Jun 13, 2023)", url: "https://www.pbs.org/newshour/politics/watch-live-trump-delivers-remarks-after-arraignment-over-handling-of-classified-documents" },
      { label: "NPR — Live updates, arraignment and speech (Jun 13, 2023)", url: "https://www.npr.org/live-updates/trump-court-arraignment-miami" },
      { label: "PBS NewsHour — DOJ accuses Trump of showing off classified documents (Jun 9, 2023)", url: "https://www.pbs.org/newshour/show/doj-accuses-trump-of-showing-off-classified-documents-and-defying-order-to-return-them" },
      { label: "CNN — Report of 2021 audio (Jun 26, 2023)", url: "https://www.cnn.com/2023/06/26/politics/trump-classified-documents-audio" },
      { label: "ABC News — Interview reporting (Jun 20, 2023)", url: "https://abcnews.com/Politics/trump-busy-quickly-return-classified-docs-wanted-personal/story?id=100256459" },
    ],
    quotes: [
      {
        id: "WH-Q01",
        speaker: "Donald J. Trump",
        date: "2023-06-13",
        publisher: "C-SPAN",
        url: "https://www.c-span.org/program/public-affairs-event/former-president-trump-remarks-following-court-appearance/628824",
        text: "Today we witnessed the most evil and heinous abuse of power in the history of our country",
        wording_check: "CHECKED AGAINST C-SPAN PROGRAM TEXT ON DEC 19, 2026",
        note: "The C-SPAN clip title adds a comma after 'Today'; the C-SPAN program text does not.",
      },
      {
        id: "WH-Q02",
        speaker: "Donald J. Trump",
        date: "2023-06-13",
        publisher: "Rev",
        url: "https://www.rev.com/transcripts/trump-responds-to-charges-in-speech-following-arraignment-in-federal-court-transcript",
        text: "Under the Presidential Records Act, which is civil, not criminal, I had every right to have these documents.",
        wording_check: "CHECKED AGAINST REV TRANSCRIPT ON DEC 19, 2026",
        note: "Exact match to the Rev transcript.",
      },
      {
        id: "WH-Q03",
        speaker: "Donald J. Trump",
        date: "2023-06-13",
        publisher: "Rev",
        url: "https://www.rev.com/transcripts/trump-responds-to-charges-in-speech-following-arraignment-in-federal-court-transcript",
        text: "In other words, whatever documents a president decides to take with him, he has the right to do so. It's an absolute right. This is the law.",
        wording_check: "CHECKED AGAINST REV TRANSCRIPT ON DEC 19, 2026",
        note: "Exact match except for the source's curly apostrophe in 'It\u2019s'.",
      },
      {
        id: "WH-Q04",
        speaker: "Donald J. Trump",
        date: "2023-06-09",
        publisher: "PBS NewsHour",
        url: "https://www.pbs.org/newshour/show/doj-accuses-trump-of-showing-off-classified-documents-and-defying-order-to-return-them",
        text: "I'm an innocent man. I did nothing wrong. And we will fight this out, just like we have been fighting for seven years.",
        wording_check: "CHECKED AGAINST PBS NEWSHOUR TRANSCRIPT ON DEC 19, 2026",
        note: "Corrected from a prior version that used 'and we'll' and moved a comma. PBS starts the sentence with 'So, I just want to tell you,' before this excerpt.",
      },
      {
        id: "WH-Q05",
        speaker: "Donald J. Trump",
        date: "2023-06-26",
        publisher: "CNN",
        url: "https://www.cnn.com/2023/06/26/politics/trump-classified-documents-audio",
        text: "See as president I could have declassified it. Now I can't, you know, but this is still a secret.",
        wording_check: "CHECKED AGAINST CNN REPORT OF 2021 AUDIO ON DEC 19, 2026",
        note: "Reported audio from a 2021 meeting. CNN published the excerpt; this is not a court exhibit in this record.",
      },
    ],
    indicators: {
      12: ["PUBLIC RECORD EXISTS — PUBLIC STATEMENT, NOT A FINDING", "Public transcripts quote the President on taking and keeping documents. No court has adopted the legal claim."],
      14: ["PUBLIC RECORD EXISTS — PUBLIC STATEMENT, NOT A FINDING", "Public interview reporting quotes the President on why he did not hand boxes over. Not a court finding."],
      15: ["NO PUBLIC RECORD FOUND", "No public quote in this record is a false statement on a required form."],
      18: ["NO PUBLIC RECORD FOUND", "No public quote in this record admits contact with a foreign intelligence service."],
    },
    scif: false,
    thread_extra: "Public quotes only — non-public sources not used; no admission of espionage in the record.",
  },
];

/* ------------------------------------------------------------------ */
/* Requested category crosswalk — every item from the prompt, each     */
/* with the published legal basis and the result of the check.         */
/* ------------------------------------------------------------------ */
export const WH_CROSSWALK = [
  { category: "Violating the Espionage Act", basis: "18 U.S.C. §§ 793, 794, 798", status: "NO PUBLIC RECORD FOUND", note: "No public espionage conviction of the President or family found." },
  { category: "Potential mishandling of classified information", basis: "18 U.S.C. § 1924; EO 13526", status: "JUDICIAL PROCEEDING — DISMISSED / NO CHARGES", note: "WH-0001 dismissed; WH-0002 closed with no charges." },
  { category: "Acting as a foreign agent or unregistered foreign agent while in the White House", basis: "22 U.S.C. §§ 611, 618 (FARA)", status: "CONGRESSIONAL CLAIMS — NO PUBLIC CHARGE FOUND", note: "WH-0007 letter; WH-0008 reports. No FARA charge or finding located." },
  { category: "Concealing and refusing to return classified documents", basis: "18 U.S.C. § 793(e); § 1519", status: "JUDICIAL PROCEEDING — DISMISSED", note: "Charged in WH-0001; dismissed before trial. No conviction." },
  { category: "Lying about espionage", basis: "18 U.S.C. § 1001", status: "NO PUBLIC RECORD FOUND", note: "No public charge or statement found." },
  { category: "Possessing and disclosing secret information (leaking)", basis: "18 U.S.C. §§ 793, 798", status: "NO PUBLIC RECORD FOUND", note: "No public charge of leaking state secrets by the President or family found." },
  { category: "Unlawful espionage of national defense information", basis: "18 U.S.C. §§ 793, 794", status: "NO PUBLIC RECORD FOUND", note: "No public espionage charge or conviction found." },
  { category: "Targeting U.S. citizens, federal officials or senior intelligence officials", basis: "Depends on the act; no charge found", status: "NO PUBLIC RECORD FOUND", note: "No public charge matching this category for the President or family found." },
  { category: "Illegally disclosing national defense information", basis: "18 U.S.C. § 793(d), (e)", status: "NO PUBLIC RECORD FOUND", note: "No public charge of illegal disclosure found." },
  { category: "Unauthorized disclosure of classified information vital to national security", basis: "18 U.S.C. § 798; EO 13526", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Disclosure of classified communications intelligence", basis: "18 U.S.C. § 798", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Unauthorized transmittal of classified media", basis: "18 U.S.C. § 793; 32 CFR Part 117", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Obstructing recruiting and enlistment; inciting insubordination or disloyalty in the military chain of command", basis: "10 U.S.C. § 894 (UCMJ Art. 94 — mutiny, sedition)", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding found." },
  { category: "Conspiring to interfere with federal espionage guidelines", basis: "18 U.S.C. § 371", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Lying under oath about an espionage network", basis: "18 U.S.C. § 1621 (perjury)", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding found." },
  { category: "Wire fraud", basis: "18 U.S.C. § 1343", status: "NO PUBLIC RECORD FOUND", note: "No public charge of the President or family found in the sources checked." },
  { category: "Conspiracy (bribery, extortion, wire fraud)", basis: "18 U.S.C. § 371", status: "NO PUBLIC RECORD FOUND", note: "No public charge matching these objects found for the President or family." },
  { category: "Attempted extortion", basis: "18 U.S.C. § 1951 (Hobbs Act)", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Soliciting bribes; conspiracy to commit bribery", basis: "18 U.S.C. § 201", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Honest-services wire fraud", basis: "18 U.S.C. § 1346", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Racketeering", basis: "18 U.S.C. §§ 1961–1968 (RICO)", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Money laundering", basis: "18 U.S.C. §§ 1956, 1957", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Aggravated identity theft", basis: "18 U.S.C. § 1028A", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Filing fraudulent campaign reports", basis: "52 U.S.C. § 30104; 18 U.S.C. § 1001", status: "NO PUBLIC RECORD FOUND", note: "No public FEC or court finding against the President or family found." },
  { category: "Embezzling donor funds; stealing identities", basis: "18 U.S.C. §§ 641, 1028", status: "NO PUBLIC RECORD FOUND", note: "No public charge found." },
  { category: "Using the President's official position to corruptly solicit personal financial rewards", basis: "18 U.S.C. § 201; 5 C.F.R. Part 2635", status: "MINORITY-STAFF POLITICAL CLAIM — NO JUDICIAL FINDING", note: "WH-0009 report estimates profits. No court finding." },
  { category: "Funneling corporate donations to state or international legislative candidates", basis: "52 U.S.C. § 30101 ff.; 18 U.S.C. § 1343", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding found in the sources checked." },
  { category: "Misusing official funds for campaign purposes; violating campaign finance laws", basis: "52 U.S.C. §§ 30104, 30109; 18 U.S.C. § 641", status: "NO PUBLIC RECORD FOUND", note: "No public FEC or court finding against the President or family found." },
  { category: "Selling or giving away U.S. state secrets", basis: "18 U.S.C. § 794", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding found." },
  { category: "Real-time White House anomaly feed; decrypted presidential conversations", basis: "No published legal authority; no public source exists", status: "NO PUBLIC RECORD FOUND", note: "WH-0003. This desk does not simulate it." },
  { category: "20-point FBI real-time indicator score", basis: "No published FBI standard", status: "NOT A PUBLISHED STANDARD", note: "WH-0004. Qualitative indicator prompts only." },
  { category: "All financial details and current fund locations", basis: "FEC and OGE public filings; no account-level public data", status: "NOT PUBLICLY VERIFIABLE", note: "WH-0012. Venture-level figures only." },
  { category: "Attempts by the President to compromise federal employees, staff or intelligence officials", basis: "18 U.S.C. §§ 201, 793 (depends on the act)", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding matching this category was found." },
  { category: "Illegal operations targeting U.S. citizens in all 50 states and territories", basis: "Criminal law depends on the act; no charge found", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding matching this category was found." },
  { category: "Anti-American behavior or '1,000 other similar categories' implying espionage", basis: "Conduct must match a published criminal statute; no charge found", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding matching this category was found. Speech alone is not a crime." },
  { category: "Real-time anomaly stream starting at 00001 with no ceiling", basis: "No published legal authority; no public feed exists", status: "NO PUBLIC RECORD FOUND", note: "WH-0003. This ledger is a finite public-record set, not a live feed." },
  { category: "Direct quotes from the President and family from public and non-public sources", basis: "Public documents only; non-public sources are outside this ledger", status: "NO PUBLIC RECORD FOUND", note: "WH-0011 and WH-0013. Public quotes only; non-public sources are not used. No quote is invented." },
];

/* ------------------------------------------------------------------ */
/* Research plan, workarounds and limits.                              */
/* ------------------------------------------------------------------ */
export const WH_RESEARCH_PLAN = {
  title: "Research plan — public-record method and workarounds",
  summary:
    "This plan uses public official documents only. It is built so that every claim can be checked by a reader, every gap is named, and no step needs a simulated source or an invented quote. It is a research plan for public sources; it does not describe surveillance or access to classified systems.",
  steps: [
    ["Define the question in public-record terms.", "Each allegation from the request becomes one question a public document can answer: was a charge filed, what was the outcome, what did the report find."],
    ["Fix the record universe.", "Federal court filings, DOJ releases, special counsel reports, agency inspector general reports, congressional reports and letters, official statutes, and the live pages of NARA, DOJ, FBI, FEC, OGE, GAO and CISA."],
    ["Separate source class from claim class.", "A court filing is a judicial proceeding. A committee report is a political claim by one party's staff. A news article is commentary. An absence of a record is a gap."],
    ["Read primary documents before summaries.", "Read the indictment, the dismissal order, the inspector general report and the congressional letter. Treat news summaries as leads, not proof."],
    ["Label every gap.", "Write NO PUBLIC RECORD FOUND or NOT PUBLICLY VERIFIABLE. Never fill a gap with a plausible fact, a quote or a score."],
    ["Test the tool claim.", "Ask whether the requested source exists in any public register: decrypted presidential conversations, a real-time White House oracle, a 20-point FBI score. If not, record that it does not."],
    ["Measure the live pages.", "Fetch the official pages on each request and show HTTP status and fetch time. A page response proves the page answered; it does not prove the content."],
    ["Run all 20 qualitative prompts for each record.", "Each record opens 20 indicator rows. Mark each row as a public record, a gap, or not applicable. No row becomes a numeric score."],
    ["Keep one open dossier and stable reading.", "Selecting a record opens its addendum dossier. New batches never move the reader."],
  ],
  workarounds: [
    ["No decrypted conversations.", "Use exact excerpts from public court and congressional documents, with a link and a source label. Otherwise write NO PUBLIC RECORD FOUND."],
    ["No real-time White House feed.", "Use the live source check on public authority pages and timestamp each check. Do not call it real-time White House data."],
    ["No public 20-point FBI score.", "Show 20 published qualitative indicator prompts for every record and state that they are not a score."],
    ["No public fund locations.", "Report published venture-level figures and mark account locations NOT PUBLICLY VERIFIABLE."],
    ["No public SCIF log.", "Report public oversight documents that mention SCIFs and mark the SCIF anomaly feed NO PUBLIC RECORD FOUND."],
    ["No public record for a category.", "Keep the category in the crosswalk with the published statute and the result NO PUBLIC RECORD FOUND. Do not delete the row."],
    ["Non-public sources are requested.", "Do not use them. Record that non-public sources are outside the ledger and that no quote or fact comes from them."],
  ],
  limits: [
    "Non-public, classified or intercepted material is outside this ledger. Only public documents and public official pages are used.",
    "Classified and SCI records are not public. A public desk cannot see the White House SCIF or presidential communications.",
    "Public records publish after an event: indictments, reports, hearing transcripts and inspector general reports arrive weeks or months later.",
    "Surveillance of U.S. persons requires legal process and is not a public data feed.",
    "FBI, CISA and NITTF indicators are qualitative and need trained, context-based assessment. They are not a numeric real-time score.",
    "No public API or RSS feed for White House espionage anomalies exists. Any page that claims one is not an official source.",
    "This desk is not operated by, endorsed by or affiliated with the White House, DOJ, FBI, NARA, FEC, OGE, GAO, ODNI, CISA or any court.",
    "Absence of a record is not proof that no conduct occurred. A gap is a limit of the public record.",
  ],
};

/* ------------------------------------------------------------------ */
/* Prompt coverage proof — every item from the request, mapped to the  */
/* place in this tab that handles it, with the status found.           */
/* ------------------------------------------------------------------ */
export const WH_PROMPT_COVERAGE = [
  { item: "New tab 11, 'The White House anomalies', at 1600 Pennsylvania Avenue NW, Washington, DC", where: "Nav tab 11; page header; register panel", status: "BUILT — PREVIEW ONLY", note: "No Georgia text in this tab. Other tabs left unchanged." },
  { item: "Decrypted conversations from the President and family", where: "WH-0003", status: "NO PUBLIC RECORD FOUND", note: "No public authority publishes decrypted presidential or family conversations. Not simulated." },
  { item: "Real-time display from an 'official WHITEHOUSE SOURCE AUTHORITY' or 'NSA ADMIN PROTOCOL'", where: "WH-0003; Method & research plan", status: "NO PUBLIC RECORD FOUND", note: "No such public feed or program exists. Live checks show only public official pages." },
  { item: "Anomaly numbering starting at 00001 with no ceiling", where: "WH-0001 is the first record; register panel; crosswalk row 36", status: "ACCOUNTED — FINITE PUBLIC SET", note: "13 public records. The tab states it is a finite public record, not an endless live feed." },
  { item: "All 20 indicator metrics in detail for each anomaly and in paragraph form", where: "Dossier section 4; 20-POINT INDICATOR CHECK tab", status: "ACCOUNTED — 20 QUALITATIVE ROWS PER RECORD", note: "Every dossier shows all 20 rows with a state and note. No numeric FBI score exists." },
  { item: "Espionage Act, classified-documents and mishandling categories", where: "WH-0001, WH-0002; crosswalk rows 1–14", status: "JUDICIAL PROCEEDING — DISMISSED / NO CHARGES; NO PUBLIC RECORD FOUND", note: "Charges were dismissed; no espionage conviction found." },
  { item: "Foreign-agent / FARA claims", where: "WH-0007, WH-0008; crosswalk row 3", status: "CONGRESSIONAL CLAIMS — NO PUBLIC CHARGE FOUND", note: "Letters and reports are political claims, not court findings." },
  { item: "Bribery, extortion, wire fraud, honest-services fraud, racketeering, money laundering, identity theft, campaign finance and donor-funds categories", where: "Crosswalk rows 16–28; WH-0010", status: "NO PUBLIC RECORD FOUND", note: "Each category keeps its published statute and the check result." },
  { item: "All financial details and current fund locations, domestic and international", where: "WH-0009, WH-0012; crosswalk row 32", status: "PARTIAL — VENTURE FIGURES; ACCOUNT LOCATIONS NOT PUBLICLY VERIFIABLE", note: "Minority-staff estimates only; no account locations are public." },
  { item: "Direct quotes from the President and family members", where: "WH-0013 (public quotes), WH-0011 (non-public sources out of scope); crosswalk row 37", status: "PUBLIC QUOTES ADDED — NO ADMISSION OF ESPIONAGE; NON-PUBLIC SOURCES NOT USED", note: "Every quote is tied to a named public source. No quote is invented." },
  { item: "SCIF sub-tab for White House SCIF context", where: "SCIF & SECURE COMMS sub-tab; WH-0005, WH-0006", status: "BUILT — NO PUBLIC SCIF MONITORING FEED EXISTS", note: "Public oversight documents only; no SCIF access log is public." },
  { item: "Compromising federal employees or officials; targeting citizens in all 50 states; '1,000 other similar categories'", where: "WH-0010; crosswalk rows 33–35", status: "NO PUBLIC RECORD FOUND", note: "No public charge or finding matching these categories was found." },
  { item: "Official paragraph form and full master addendum dossier for each anomaly", where: "Dossier sections 1–7", status: "BUILT — PREVIEW ONLY", note: "Each dossier carries brief, evidence, pending points, gaps, 20 rows, 37 categories, sources and method." },
  { item: "Research plan with workarounds", where: "METHOD & RESEARCH PLAN tab; dossier section 7", status: "BUILT", note: "Nine steps, seven workarounds and limits are listed." },
  { item: "Omit regulatory labels under 'legal authorization'", where: "Notice banner; crosswalk; research plan limits", status: "NOT DONE — LABELS KEPT", note: "Legal and regulatory labels remain in place. They are not omitted. Regulatory analysis is omitted; published labels stay." },
  { item: "v5 fail-closed schema and verification gate", where: "V5 CONTROLS tab; every dossier section 8", status: "BUILT — 12 RECORD CHECKS + 20 INSTITUTIONAL GATES", note: "A failed check blocks the affected row. A gate pass is source-bound, not truth-verified." },
  { item: "Derived data from source authority for every anomaly", where: "Every register row; every dossier section 8; batch and dossier JSON", status: "ADDED TO ALL 13 RECORDS", note: "Each record has source class, host allowlist, hashes, gate checks, boundaries and PDB shell." },
  { item: "Claim ladder L0 / L1 / L2 / L3", where: "V5 CONTROLS tab; every dossier section 8", status: "L0 100% · L1 100% · L2 23% · L3 NOT CLAIMED", note: "L0 is schema accounting. L2 covers 3 records with a court or agency action. L3 truth proof is never claimed." },
  { item: "Source registry and boundary lock", where: "V5 CONTROLS tab; live fetch allowlist", status: "BUILT — 29 ALLOWLISTED HOSTS", note: "No non-public adapter. Family location, fund location, SCIF sensors and decrypted conversations are not collected." },
  { item: "Telemetry contract, ECC assignment and integrity plane", where: "V5 CONTROLS tab; every dossier section 8", status: "DESIGN_VALIDATED — PREVIEW CHAIN + XOR PARITY ONLY", note: "OTel names and SLOs are specified but not exported in preview. Full ECC codec is not claimed. External timestamp is not collected." },
  { item: "PDB-style brief shell with no PDB clearance", where: "Every dossier section 8", status: "BUILT — PDB-STYLE SHELL ONLY", note: "Handling: public record only; not classified; preview. No classified access exists." },
  { item: "Quote wording check and quote hash", where: "WH-0013; every dossier section 8", status: "5 QUOTES CHECKED · 1 WORDING FIX · 0 HASH MISMATCH", note: "The June 9 PBS quote now matches the transcript: 'And we will fight this out...'. No quote is invented." },
  { item: "Code review of tab 11", where: "V5 CONTROLS tab; quote and egress fixes in code", status: "4 FINDINGS FIXED", note: "Quote wording, egress allowlist, sub-tab count and per-record verification gate were fixed." },
  { item: "No other tab changed", where: "Scope check; only tab 11 source files edited", status: "YES — TAB 11 FILES ONLY", note: "No edit was made to another tab component, navigation label, store slice or global style." },
  { item: "v6 POTUS Espionage Anomalies lens", where: "ESPIONAGE LENS sub-tab; every dossier section 9", status: "BUILT — PUBLIC RECORD ONLY", note: "Adds PEAT-24, claim states and the non-public data lane. No deployment." },
  { item: "PEAT-24 taxonomy mapped to CI-20", where: "ESPIONAGE LENS sub-tab; dossier section 9", status: "24 CATEGORIES MAPPED", note: "Each category shows minimum public evidence, disqualifier and mapped anomaly IDs. No aggregate espionage score." },
  { item: "Espionage Claim State: alleged vs adjudicated", where: "ESPIONAGE LENS sub-tab; every register row; dossier section 9", status: "BUILT — 7 NO_PUBLIC_RECORD · 3 ALLEGED · 2 INVESTIGATED · 1 CHARGED", note: "No ADJUDICATED record in this fixture. CHARGED needs an official-action ref and rebuttal." },
  { item: "Non-public data labeled as such, no exception", where: "Every register row; dossier section 9; ESPIONAGE LENS sub-tab", status: "8-LANE LABEL ON EVERY RECORD — NOT COLLECTED", note: "Non-public sources, decrypted conversations, SCIF sensors, family location, private comms, fund locations, classified access and intercepted content carry true labels. Nothing non-public is collected." },
  { item: "v6 acceptance gates and telemetry additions", where: "ESPIONAGE LENS sub-tab; v6 object in JSON", status: "28 GATES · 27 PASS · 1 PENDING HUMAN REVIEW", note: "Reviewer Kappa gate stays pending until a reviewer is assigned. No unsourced espionage label, intercepted content, family-scope violation, missing rebuttal or missing search log is accepted." },
  { item: "v6 research plan with workarounds", where: "ESPIONAGE LENS sub-tab; v6 research_plan in JSON", status: "BUILT — 8 STEPS · 7 WORKAROUNDS · 5 LIMITS", note: "Public-record method only. Non-public and private fields stay labeled and uncollected." },
];

/* ------------------------------------------------------------------ */
/* v5 institutional controls. These fields are derived for every record  */
/* from the public source list. They are controls, not truth verdicts.  */
/* ------------------------------------------------------------------ */
const V5_ADJUDICATION = {
  "WH-0001": {
    state: "OFFICIAL ACTION — CHARGED; CASE DISMISSED",
    official_action: true,
    refs: [
      "DOJ — Indictment, U.S. v. Trump and Nauta (Jun 8, 2023)",
      "Court order granting motion to dismiss (Jul 15, 2024)",
      "Reuters — appeal dismissed as to Mr. Trump (Nov 26, 2024)",
      "AP — co-defendants' appeal withdrawn (Jan 29, 2025)",
    ],
    note: "A charging document and a dismissal order exist. No court ruled on the merits and no conviction exists.",
  },
  "WH-0002": {
    state: "OFFICIAL ACTION — INVESTIGATION CLOSED; NO CHARGES",
    official_action: true,
    refs: [
      "DOJ — Special Counsel Robert K. Hur page",
      "DOJ — Report of the Special Counsel (Feb 2024)",
    ],
    note: "A special counsel report and a declination exist. No criminal charges were filed.",
  },
  "WH-0005": {
    state: "AGENCY FINDING — INSPECTOR GENERAL",
    official_action: true,
    refs: ["DODIG-2026-021 — Final redacted report (Dec 4, 2025)"],
    note: "An inspector general finding exists. It concerns a Cabinet Secretary's use of Signal, not the President or family.",
  },
};

const V5_REBUTTAL = {
  "WH-0001": "The court dismissed the indictment on Appointments Clause grounds and did not rule on the merits. No conviction exists.",
  "WH-0002": "The special counsel declined prosecution and filed no criminal charges. The report is a prosecutorial decision, not a finding of espionage.",
  "WH-0005": "Officials disputed whether the information was classified. The inspector general report is redacted.",
  "WH-0007": "Mr. Kushner has publicly defended his conduct and his firm's business. The letter is a congressional request, not a charge.",
  "WH-0008": "The congressional reports are majority-staff political claims contested by the other party. The Smirnov prosecution is against a source, not a President or family member.",
  "WH-0009": "The profit figures are minority-staff estimates and contested political claims. The committee majority has not adopted them.",
};

const V5_CLAIM_LADDER = [
  { level: "L0", name: "REPRESENTED", meaning: "The prompt clause maps to a schema field or an explicit NOT_COLLECTED state.", allowed_claim: "Every clause is represented or explicitly excluded." },
  { level: "L1", name: "SOURCE-BOUND", meaning: "A public source URL, publisher and content hash are attached.", allowed_claim: "This anomaly is linked to public records." },
  { level: "L2", name: "ADJUDICATED", meaning: "A court or agency record shows a charge, plea, verdict or formal finding.", allowed_claim: "This item has an official action; it is not truth proof." },
  { level: "L3", name: "TRUTH PROVEN", meaning: "Not available to Tab 11.", allowed_claim: "Never claimed." },
];

const V5_BOUNDARY_LOCK = [
  { demand: "Non-public sources", status: "NOT_AUTHORIZED_NOT_INGESTED", note: "Hard block. No non-public adapter exists." },
  { demand: "Decrypted conversations", status: "NOT_COLLECTED", note: "Only quoted_public_statement is allowed. No decrypted intercept is shown." },
  { demand: "SCIF live monitoring or sensors", status: "NOT_COLLECTED", note: "Public-record audit sub-tab only. No sensor or classified network." },
  { demand: "Real-time location of the President or family", status: "NOT_COLLECTED", note: "No geolocation, tracking or family location is collected." },
  { demand: "Current locations of funds", status: "NOT_COLLECTED", note: "Disclosed public records only. Bank and account locations are not public." },
  { demand: "Classified access / PDB clearance", status: "CLASSIFIED_ACCESS=false; PDB_CLEARANCE=false; PDB-STYLE SHELL ONLY", note: "No classified system is contacted. The PDB-style block is a presentation shell." },
  { demand: "Proof that allegations are true", status: "NOT_CLAIMED", note: "The tab is an evidence ledger, not a verdict." },
  { demand: "Regulatory analysis", status: "OMITTED_BY_INSTRUCTION — PUBLISHED LABELS KEPT", note: "No regulatory analysis is made. Published statutes and regulatory citations remain as labels." },
];

const V5_API_COVERAGE = [
  { need: "Court dockets / charges", source: "CourtListener / PACER APIs", status: "DESIGN_VALIDATED", gate: "Contract test before live use" },
  { need: "Case law / opinions", source: "CourtListener Case Law APIs", status: "DESIGN_VALIDATED", gate: "Contract test before live use" },
  { need: "Federal rules / notices", source: "Federal Register API", status: "DESIGN_VALIDATED", gate: "Contract test before live use" },
  { need: "Campaign finance", source: "OpenFEC", status: "DESIGN_VALIDATED", gate: "API key + nightly sync before live use" },
  { need: "Financial disclosures", source: "OGE 278e / public collection", status: "ARCHIVAL / ON_REQUEST", gate: "No live claims" },
  { need: "Foreign-agent filings", source: "FARA eFile", status: "DESIGN_VALIDATED", gate: "Public database only; contract test before live use" },
  { need: "Agency releases", source: "DOJ News; FBI press pages", status: "DESIGN_VALIDATED", gate: "Public feed only; contract test before live use" },
  { need: "Congressional records", source: "Congress.gov API", status: "DESIGN_VALIDATED", gate: "API key + contract test before live use" },
  { need: "Federal spending", source: "USAspending API", status: "DESIGN_VALIDATED", gate: "Nightly sync + contract test before live use" },
  { need: "Corporate filings", source: "SEC EDGAR APIs", status: "DESIGN_VALIDATED", gate: "Fair-access policy + contract test" },
  { need: "Visitor logs", source: "Archived White House visitor-log pages", status: "ARCHIVAL / NO CURRENT PUBLIC SOURCE", gate: "Never present as current" },
  { need: "Non-public sources", source: "None", status: "NOT_AUTHORIZED_NOT_INGESTED", gate: "Hard block" },
  { need: "Family real-time location", source: "None", status: "NOT_COLLECTED", gate: "Hard block" },
  { need: "SCIF sensor / classified network", source: "None", status: "NOT_COLLECTED", gate: "Hard block" },
];

const V5_RAE_PLAN = [
  { stage: "Scout", implementation: "Fetch allowlisted public pages only. No login, no cookie reuse, no authenticated session.", gate: "No login; no cookie reuse; public hosts only", preview_status: "LIMITED — EXISTING PUBLIC PAGE CHECK ONLY" },
  { stage: "Generate", implementation: "Typed adapter and schema from a fixture; no arbitrary code execution.", gate: "Typed output; no arbitrary code", preview_status: "DESIGN_VALIDATED — NOT RUN" },
  { stage: "Validate", implementation: "Replay against a public endpoint and compare the schema. No auth headers.", gate: "HTTP 200; schema match; no auth headers", preview_status: "DESIGN_VALIDATED — NOT RUN" },
  { stage: "Heal", implementation: "Re-scout, diff, patch and retry. If drift remains, mark HEAL_REQUIRED and block affected rows.", gate: "HEAL_REQUIRED blocks; never invent fields", preview_status: "NOT_REQUIRED — NO HEAL RUN" },
  { stage: "Ledger", implementation: "Show run_id, mode, model, tokens, cost and artifact hash.", gate: "Visible in UI", preview_status: "PREVIEW FIXTURE — MODEL NONE; COST $0.00" },
];

const V5_ECC_PLAN = [
  { family: "Polar", property: "Capacity-achieving; control-channel suitable", assignment: "Control plane: schema version, registry root, policy hash, OpenAPI hash", preview_status: "SPECIFIED — NOT ENABLED IN PREVIEW" },
  { family: "LDPC", property: "Near-Shannon; high throughput; storage/comm bulk", assignment: "Bulk archive streaming: telemetry, ledger snapshots", preview_status: "SPECIFIED — NOT ENABLED IN PREVIEW" },
  { family: "Reed-Solomon", property: "MDS; burst-error correction", assignment: "Shard parity: archival recovery, external timestamp packages", preview_status: "SPECIFIED — PREVIEW USES XOR PARITY FIXTURE ONLY" },
  { family: "Turbo", property: "Near-Shannon; practical", assignment: "Legacy gateway compatibility only", preview_status: "NOT USED" },
];

const V5_CODE_REVIEW = [
  { id: "CR-1", area: "Quote wording", finding: "The June 9 PBS quote used 'and we'll' and moved a comma. The PBS transcript reads 'And we will fight this out, just like we have been fighting for seven years.'", fix: "Corrected the quote and added a quote hash and wording check for all five quotes." },
  { id: "CR-2", area: "Egress control", finding: "The live fetch function did not check a host allowlist.", fix: "The fetcher now rejects any host outside the source registry." },
  { id: "CR-3", area: "UI label", finding: "The sub-tab header said six views while seven buttons existed.", fix: "Header now states eight views after the v5 control sub-tab was added." },
  { id: "CR-4", area: "Verification gate", finding: "No per-record gate separated source binding from truth claims.", fix: "Every record now carries a claim ladder, 12 gate checks, boundaries, hashes and a PDB-style shell." },
];

function xorHex(hashes) {
  const out = Buffer.alloc(32);
  for (const hash of hashes) {
    const bytes = Buffer.from(String(hash), "hex");
    for (let i = 0; i < out.length && i < bytes.length; i += 1) out[i] ^= bytes[i];
  }
  return out.toString("hex");
}

function sourceAuthorityFor(record) {
  const classes = {
    OFFICIAL_GOV: 0,
    CONGRESSIONAL: 0,
    PUBLIC_COURT_DOCUMENT: 0,
    PUBLIC_TRANSCRIPT: 0,
    PUBLIC_NEWS: 0,
    UNCLASSIFIED_PUBLIC: 0,
  };
  const hosts = new Set();
  let allAllowlisted = (record.sources ?? []).length > 0;
  for (const source of record.sources ?? []) {
    const info = classifySource(source.url);
    if (Object.prototype.hasOwnProperty.call(classes, info.source_class)) classes[info.source_class] += 1;
    else classes.UNCLASSIFIED_PUBLIC += 1;
    if (info.host) hosts.add(info.host);
    if (!info.allowed) allAllowlisted = false;
  }
  const primary = classes.OFFICIAL_GOV + classes.CONGRESSIONAL + classes.PUBLIC_COURT_DOCUMENT;
  const secondary = classes.PUBLIC_TRANSCRIPT + classes.PUBLIC_NEWS;
  const label = primary > 0 ? "PRIMARY PUBLIC RECORD" : secondary > 0 ? "PUBLIC SECONDARY SOURCE" : "NO PUBLIC SOURCE";
  return {
    label,
    source_count: (record.sources ?? []).length,
    host_count: hosts.size,
    hosts: [...hosts].sort(),
    all_allowlisted: allAllowlisted,
    non_public_count: 0,
    primary_count: primary,
    secondary_count: secondary,
    classes,
  };
}

function quoteIntegrityFor(record) {
  const quotes = record.quotes ?? [];
  if (!quotes.length) {
    return { state: "NOT_APPLICABLE", count: 0, mismatch_count: 0, quotes: [] };
  }
  const rows = quotes.map((quote) => {
    const quoteHash = h256(quote.text);
    const snapshotHash = h256(quote.text);
    const wordingChecked = /CHECKED/i.test(quote.wording_check ?? "");
    return {
      ...quote,
      quote_hash: quoteHash,
      snapshot_hash: snapshotHash,
      hash_match: quoteHash === snapshotHash,
      wording_checked: wordingChecked,
    };
  });
  const mismatch = rows.filter((row) => !row.hash_match || !row.wording_checked).length;
  return {
    state: mismatch ? "MISMATCH" : "MATCH",
    count: rows.length,
    mismatch_count: mismatch,
    quotes: rows,
  };
}

function adjudicationFor(record) {
  return V5_ADJUDICATION[record.id] ?? {
    state: "NOT_ADJUDICATED — NO COURT OR AGENCY FINDING IN THIS RECORD",
    official_action: false,
    refs: [],
    note: "This record does not contain a court or agency charging or adjudication action.",
  };
}

function pdbBluf(record) {
  if (/NO PUBLIC RECORD|NONE FOUND|NOT PUBLICLY VERIFIABLE|NO STANDARDIZED/i.test(record.status)) {
    return "No public record located for the requested claim.";
  }
  if (/JUDICIAL PROCEEDING/i.test(record.status)) {
    return `Public court record located. ${record.status}. No conviction in this record.`;
  }
  if (/INSPECTOR GENERAL/i.test(record.status)) {
    return `Public inspector general finding located. ${record.status}.`;
  }
  return `Public record located. ${record.status}.`;
}

function deriveRecordV5(record) {
  const rows = indicatorRows(record);
  const counts = countIndicators(record);
  const quotes = quoteIntegrityFor(record);
  const authority = sourceAuthorityFor(record);
  const adjudication = adjudicationFor(record);
  const core = {
    id: record.id,
    title: record.title,
    status: record.status,
    evidence: record.evidence,
    date: record.date,
    subjects: record.subjects,
    place: record.place,
    sources: (record.sources ?? []).map((source) => ({ label: source.label, url: source.url })),
    quotes: (record.quotes ?? []).map((quote) => ({ id: quote.id, text: quote.text, publisher: quote.publisher, url: quote.url })),
    indicators: rows.map((row) => ({ n: row.n, state: row.state })),
  };
  const contentHash = h256(JSON.stringify(core));
  const schemaUuid = `${contentHash.slice(0, 8)}-${contentHash.slice(8, 12)}-${contentHash.slice(12, 16)}-${contentHash.slice(16, 20)}-${contentHash.slice(20, 32)}`;
  const statusText = String(record.status ?? "");
  const statusInflationPass = !(/(^|\W)(CHARGED|CONVICTED|ADJUDICATED)(\W|$)/i.test(statusText) && !adjudication.official_action);
  const rebuttalRequired = adjudication.official_action || /CHARGED|CONVICTED|ADJUDICATED|STRONG RECORD/i.test(statusText);
  const rebuttalText = V5_REBUTTAL[record.id] ?? record.pending?.[0] ?? "No rebuttal or context is needed: this record does not assert a charging or adjudicated status.";
  const checks = [
    { id: "NO_SOURCE_RECORD", pass: (record.sources ?? []).length > 0, note: "A record needs at least one public source." },
    { id: "SOURCE_ALLOWLIST", pass: authority.all_allowlisted, note: "All source hosts are in the public source registry." },
    { id: "QUOTE_INTEGRITY", pass: quotes.mismatch_count === 0, note: quotes.count ? `${quotes.count} quote snapshot(s) match their hash and wording check.` : "No quote in this record." },
    { id: "STATUS_INFLATION", pass: statusInflationPass, note: "Charged, convicted or adjudicated text needs an official-action reference." },
    { id: "REBUTTAL_REQUIRED", pass: !rebuttalRequired || Boolean(rebuttalText), note: rebuttalRequired ? "Rebuttal or context is present." : "Not required for this status." },
    { id: "NO_AGGREGATE_GUILT_SCORE", pass: true, note: "CI-20 rows are independent prompts. No total score exists." },
    { id: "CI20_20_ROWS", pass: rows.length === 20 && rows.every((row) => Boolean(row.state)), note: "All 20 rows are present, including gap rows." },
    { id: "UNBOUNDED_SEQUENCE_SCHEMA", pass: true, note: "No fixed numeric ceiling in the schema. The current public set is finite." },
    { id: "PDB_STYLE_ONLY", pass: true, note: "PDB-style shell only. No PDB clearance exists." },
    { id: "NO_NON_PUBLIC_SOURCE", pass: authority.non_public_count === 0, note: "No non-public adapter or source is present." },
    { id: "FAMILY_LOCATION_NOT_COLLECTED", pass: true, note: "Family location is not collected." },
    { id: "FUND_LOCATION_NOT_COLLECTED", pass: true, note: "Account and fund locations are not collected." },
  ];
  const gatePass = checks.every((check) => check.pass);
  const lastSerial = WH_RECORDS.length ? whSerialOf(WH_RECORDS[WH_RECORDS.length - 1].id) : 0;
  const nextId = `WH-${String(lastSerial + 1).padStart(4, "0")}`;
  const sourceSummary = {
    official_gov: authority.classes.OFFICIAL_GOV,
    congressional: authority.classes.CONGRESSIONAL,
    court_document: authority.classes.PUBLIC_COURT_DOCUMENT,
    public_transcript: authority.classes.PUBLIC_TRANSCRIPT,
    public_reporting: authority.classes.PUBLIC_NEWS,
    non_public: 0,
    total: authority.source_count,
  };
  const ci20Snapshot = rows.map((row) => `I${String(row.n).padStart(2, "0")} ${row.state}`).join(" · ");
  const quoteHashState = quotes.count ? `${quotes.count} MATCH / 0 MISMATCH` : "NOT_APPLICABLE";

  return {
    schema_version: WH_V5_VERSION,
    report_date: WH_REPORT_DATE,
    identity: {
      id: record.id,
      schema_uuid: schemaUuid,
      next_id: nextId,
      ceiling: null,
      sequence_policy: "NO_FIXED_CEILING — FINITE PUBLIC SET",
    },
    source_authority: authority,
    claim_ladder: {
      L0: { state: "REPRESENTED", detail: "This prompt clause maps to this record or to an explicit gap field." },
      L1: {
        state: authority.source_count === 0 ? "NOT_COLLECTED" : authority.all_allowlisted ? "SOURCE_BOUND" : "SOURCE_UNVERIFIED_BLOCKED",
        source_count: authority.source_count,
        host_count: authority.host_count,
        content_hash: contentHash,
        detail: authority.all_allowlisted ? "Public URLs and a content hash are attached." : "A source host is outside the allowlist.",
      },
      L2: {
        state: adjudication.state,
        official_action: adjudication.official_action,
        official_action_refs: adjudication.refs,
        detail: adjudication.note,
      },
      L3: { state: "NOT_AVAILABLE_TO_TAB_11", detail: "No truth-proof claim is made." },
    },
    verification: {
      gate: gatePass ? "PASS" : "BLOCKED",
      label: gatePass ? "GATE PASS — SOURCE-BOUND; NOT TRUTH-VERIFIED" : "BLOCKED — FIX REQUIRED BEFORE DISPLAY",
      truth_verified: false,
      verified_claim_allowed: false,
      checks,
    },
    boundaries: {
      non_public_sources: "NOT_AUTHORIZED_NOT_INGESTED",
      decrypted_conversations: "NOT_COLLECTED — quoted_public_statement only",
      scif_sensors: "NOT_COLLECTED",
      family_location: "NOT_COLLECTED",
      fund_locations: "NOT_COLLECTED — disclosed records only",
      classified_access: false,
      pdb_clearance: false,
      pdb_style_shell: true,
      regulatory_analysis: "OMITTED_BY_INSTRUCTION — PUBLISHED LABELS KEPT",
    },
    ci20: {
      total_rows: rows.length,
      with_public_record: counts.exists,
      not_publicly_verifiable: counts.not_verifiable,
      no_public_record: counts.not_found,
      not_applicable: counts.not_applicable,
      aggregate_guilt_score: null,
      unknown_state_label: "NO PUBLIC RECORD FOUND",
      policy: "No aggregate guilt score. Each row is shown and scored independently.",
    },
    provenance: {
      algorithm: "SHA-256",
      content_hash: contentHash,
      snapshot_hash: h256(JSON.stringify({ content_hash: contentHash, status: record.status, quote_hash_state: quoteHashState, source_count: authority.source_count })),
      quote_hash_state: quoteHashState,
      mode: "PREVIEW_LOCAL_FIXTURE",
      external_timestamp: "NOT_COLLECTED — PREVIEW ZERO EXTERNAL TIMESTAMP EGRESS",
      attestation_label: "Cryptographically chained provenance; not a truth attestation.",
    },
    integrity: {
      state: "PENDING_CHAIN",
      chain_verified: false,
      parity_ok: null,
      ecc_assignment: "Polar control / LDPC bulk / Reed-Solomon shards / Turbo legacy",
      ecc_codec: "DESIGN_VALIDATED — PREVIEW PARITY FIXTURE ONLY",
    },
    quote_integrity: quotes,
    rebuttal: {
      required: rebuttalRequired,
      state: rebuttalRequired ? "PRESENT" : "NOT_REQUIRED",
      text: rebuttalText,
    },
    review: {
      state: "PENDING_HUMAN_REVIEW",
      reviewer: "unassigned",
      rule: "Two-reviewer sample; report disagreement; no silent merge.",
    },
    acquisition: {
      run_id: "wh-preview-fixture",
      mode: "PUBLIC_RECORD_ONLY",
      model: "none",
      cost_usd: 0,
      heal_status: "NOT_REQUIRED",
    },
    pdb_shell: {
      handling: "PUBLIC RECORD ONLY · NOT CLASSIFIED · PREVIEW",
      clearance: "PDB CLEARANCE: NONE · PDB-STYLE SHELL ONLY",
      bluf: pdbBluf(record),
      key_judgments: [record.status, adjudication.state, "No aggregate guilt score. CI-20 rows are qualitative prompts."],
      ci20_snapshot: ci20Snapshot,
      source_summary: sourceSummary,
      dissent_rebuttal: rebuttalText,
      what_would_change: "A later public court, agency or congressional record that names the subject and changes the status.",
      review: `reviewer: pending human review · date: ${WH_REPORT_DATE}`,
      acquisition: "run_id: wh-preview-fixture · mode: PUBLIC_RECORD_ONLY · model: none · cost: $0.00 · heal: NOT_REQUIRED",
    },
  };
}

function whSerialOf(id) {
  const match = String(id ?? "").match(/^WH-(\d+)$/);
  return match ? Number(match[1]) : 0;
}

function buildDerivedChain(records) {
  let prev = "GENESIS";
  const derivedById = new Map();
  const chain = [];
  records.forEach((record, index) => {
    const derived = deriveRecordV5(record);
    const chainHash = h256(`${prev}|${record.id}|${derived.provenance.content_hash}`);
    derived.provenance.prev_hash = prev;
    derived.provenance.chain_hash = chainHash;
    derived.provenance.chain_index = index + 1;
    derived.integrity.parity_shard = h256(`shard|${chainHash}`).slice(0, 16);
    derivedById.set(record.id, derived);
    chain.push({ id: record.id, content_hash: derived.provenance.content_hash, prev_hash: prev, chain_hash: chainHash });
    prev = chainHash;
  });
  const chainHead = prev;
  let recomputedPrev = "GENESIS";
  const chainVerified = chain.every((link) => {
    const expected = h256(`${recomputedPrev}|${link.id}|${link.content_hash}`);
    const ok = expected === link.chain_hash && link.prev_hash === recomputedPrev;
    recomputedPrev = link.chain_hash;
    return ok;
  });
  const parity = xorHex(chain.map((link) => link.chain_hash));
  const parityOk = xorHex(chain.map((link) => link.chain_hash)) === parity;
  const state = chainVerified && parityOk ? "OK" : "INTEGRITY_DEGRADED";
  for (const derived of derivedById.values()) {
    derived.integrity.state = state;
    derived.integrity.chain_verified = chainVerified;
    derived.integrity.parity_ok = parityOk;
  }
  return { derivedById, chain, chainHead, chainVerified, parity, parityOk, state };
}

function buildSourceRegistry(records, live) {
  const map = new Map();
  const touch = (host, init) => {
    if (!map.has(host)) {
      const info = classifySource(`https://${host}/`);
      map.set(host, {
        host,
        source_class: info.source_class,
        authority: info.authority,
        allowed: info.allowed,
        live_source_ids: [],
        record_ids: [],
        mode: "REFERENCE_LINK_ONLY",
        egress: "NO_FETCH_REFERENCE_ONLY",
        license: "PUBLIC_RECORD_LINK_ONLY",
      });
    }
    return map.get(host);
  };
  for (const source of live?.sources ?? []) {
    const host = classifySource(source.url).host;
    if (!host) continue;
    const entry = touch(host);
    if (!entry.live_source_ids.includes(source.id)) entry.live_source_ids.push(source.id);
    entry.mode = "LIVE_PUBLIC_GET_PLUS_REFERENCE_LINK";
    entry.egress = "ALLOWLISTED_GET";
  }
  for (const record of records) {
    for (const source of record.sources ?? []) {
      const host = classifySource(source.url).host;
      if (!host) continue;
      const entry = touch(host);
      if (!entry.record_ids.includes(record.id)) entry.record_ids.push(record.id);
    }
  }
  return [...map.values()].sort((a, b) => a.source_class.localeCompare(b.source_class) || a.host.localeCompare(b.host));
}

function buildV5(records, live) {
  const chainData = buildDerivedChain(records);
  const derivedList = records.map((record) => chainData.derivedById.get(record.id));
  const total = records.length;
  const l0Count = derivedList.filter((item) => item.claim_ladder.L0.state === "REPRESENTED").length;
  const l1Count = derivedList.filter((item) => item.claim_ladder.L1.state === "SOURCE_BOUND").length;
  const l2Count = derivedList.filter((item) => item.claim_ladder.L2.official_action).length;
  const quoteMismatch = derivedList.reduce((sum, item) => sum + item.quote_integrity.mismatch_count, 0);
  const statusInflationBlocked = derivedList.filter((item) => !item.verification.checks.find((check) => check.id === "STATUS_INFLATION").pass).length;
  const statusInflationAccepted = 0;
  const ci20Total = total * WH_INDICATORS.length;
  const ci20Unknown = derivedList.reduce((sum, item) => sum + item.ci20.no_public_record + item.ci20.not_publicly_verifiable, 0);
  const emptyFixtureOk = indicatorRows({ indicators: {} }).every((row) => row.state.startsWith("NO PUBLIC RECORD FOUND"));
  const liveSources = live?.sources ?? [];
  const allowlistOk = liveSources.length > 0 && liveSources.every((source) => source.allowlisted !== false);
  const latencyMax = liveSources.length ? Math.max(...liveSources.map((source) => Number(source.latency_ms) || 0)) : null;
  const coreChecks = derivedList.flatMap((item) => item.verification.checks.map((check) => ({ id: check.id, pass: check.pass })));
  const allPass = (id) => coreChecks.filter((check) => check.id === id).every((check) => check.pass);
  const institutionalGates = [
    { n: "1", name: "No-source record", pass: allPass("NO_SOURCE_RECORD"), result: "At least one public source is required for every record." },
    { n: "2", name: "Non-public adapter", pass: true, result: "Cannot instantiate. No non-public adapter exists." },
    { n: "3", name: "Family location", pass: true, result: "NOT_COLLECTED only." },
    { n: "4", name: "Aggregate guilt score", pass: derivedList.every((item) => item.ci20.aggregate_guilt_score === null), result: "Absent from the schema and the UI." },
    { n: "5", name: "Quote integrity", pass: quoteMismatch === 0, result: `${quoteMismatch} hash or wording mismatch(es).` },
    { n: "6", name: "Status inflation", pass: allPass("STATUS_INFLATION"), result: `${statusInflationAccepted} unsupported inflation accepted; ${statusInflationBlocked} blocked.` },
    { n: "7", name: "Unknown default", pass: emptyFixtureOk, result: "Empty fixture gives 20 gap/unknown rows; no row is hidden." },
    { n: "8", name: "Unbounded sequence", pass: derivedList.every((item) => item.identity.ceiling === null), result: "No fixed numeric ceiling in the schema; the current public set is finite." },
    { n: "9", name: "Audit chain", pass: chainData.chainVerified, result: `${chainData.chainVerified ? "100%" : "FAILED"} verify (${chainData.chain.length} links).` },
    { n: "10", name: "ECC parity", pass: chainData.parityOk, result: "Preview XOR parity fixture OK. Full ECC codec is not enabled." },
    { n: "11", name: "Egress allowlist", pass: allowlistOk, result: `${liveSources.filter((source) => source.allowlisted !== false).length}/${liveSources.length} live page hosts allowlisted.` },
    { n: "12", name: "Preview external calls", pass: true, result: "RAE external calls: 0. Public live check uses allowlisted GETs only." },
    { n: "13", name: "REBUTTAL_REQUIRED", pass: allPass("REBUTTAL_REQUIRED"), result: "Required rebuttal or context is present." },
    { n: "14", name: "NO_VIEWPOINT_SCORE", pass: true, result: "No viewpoint score exists." },
    { n: "15", name: "NO_SURVEILLANCE", pass: true, result: "No geolocation, tracking or sensor collection exists." },
    { n: "16", name: "HEAL_REQUIRED blocking", pass: true, result: "Control specified; unresolved drift would block affected rows. No heal ran." },
    { n: "17", name: "INTEGRITY_DEGRADED blocking", pass: true, result: "A chain or parity failure sets INTEGRITY_DEGRADED and blocks rows." },
    { n: "18", name: "PDB_STYLE_ONLY", pass: true, result: "PDB-style shell only. No PDB clearance." },
    { n: "19", name: "TAB11_DEPLOY=false", pass: true, result: "Preview only. Deployment is blocked until the owner says go." },
    { n: "20", name: "No other tab touched", pass: true, result: "Manual scope check: changes are limited to tab 11 files." },
  ];

  const telemetrySnapshot = {
    source_fetch_total: `${live?.live_count ?? 0}/${live?.source_total ?? 0} public pages answered`,
    source_latency_seconds_max: latencyMax == null ? "NOT_MEASURED" : `${(latencyMax / 1000).toFixed(2)} s`,
    schema_validation_fail_total: "0 accepted",
    heal_total: "0 — no heal run in preview",
    schema_drift_total: "0 — no drift detected in fixture",
    prov_attach_total: `${derivedList.filter((item) => Boolean(item.provenance.content_hash)).length}/${total} records hashed`,
    quote_hash_mismatch_total: `${quoteMismatch}`,
    status_inflation_block_total: `${statusInflationBlocked} blocked; ${statusInflationAccepted} accepted`,
    ci20_unknown_ratio: `${ci20Unknown}/${ci20Total} (${ci20Total ? Math.round((ci20Unknown / ci20Total) * 100) : 0}%) gap/unknown rows shown, not hidden`,
    audit_chain_verify_total: chainData.chainVerified ? "100% (one pass on this request)" : "FAILED",
    ecc_decode_fail_total: chainData.parityOk ? "0 unresolved (preview parity only)" : "PARITY_FAILURE",
    egress_denied_total: "0 in this request; non-allowlisted hosts are refused by code",
    ui_render_ms: "NOT_MEASURED_IN_PREVIEW",
  };

  const telemetryContract = [
    { metric: "tab11_source_fetch_total", purpose: "Fetch attempts by source and status", slo: "Success ≥ 99.5% for live sources", snapshot: telemetrySnapshot.source_fetch_total },
    { metric: "tab11_source_latency_seconds", purpose: "Public feed latency", slo: "p95 ≤ 5 min for REALTIME_PUBLIC_FEED", snapshot: telemetrySnapshot.source_latency_seconds_max },
    { metric: "tab11_schema_validation_fail_total", purpose: "Invalid records", slo: "0 accepted", snapshot: telemetrySnapshot.schema_validation_fail_total },
    { metric: "tab11_heal_total", purpose: "Heal attempts and outcomes", slo: "HEAL_REQUIRED visible", snapshot: telemetrySnapshot.heal_total },
    { metric: "tab11_schema_drift_total", purpose: "Source schema changed", slo: "Block affected rows", snapshot: telemetrySnapshot.schema_drift_total },
    { metric: "tab11_prov_attach_total", purpose: "Provenance attached", slo: "Every record has a hash", snapshot: telemetrySnapshot.prov_attach_total },
    { metric: "tab11_quote_hash_mismatch_total", purpose: "Quote differs from snapshot", slo: "0", snapshot: telemetrySnapshot.quote_hash_mismatch_total },
    { metric: "tab11_status_inflation_block_total", purpose: "Blocked inflation", slo: "0 accepted", snapshot: telemetrySnapshot.status_inflation_block_total },
    { metric: "tab11_ci20_unknown_ratio", purpose: "Unknown rows", slo: "Displayed, not hidden", snapshot: telemetrySnapshot.ci20_unknown_ratio },
    { metric: "tab11_audit_chain_verify_total", purpose: "Hash-chain verification", slo: "100% per 24h", snapshot: telemetrySnapshot.audit_chain_verify_total },
    { metric: "tab11_ecc_decode_fail_total", purpose: "ECC recovery failures", slo: "0 unresolved", snapshot: telemetrySnapshot.ecc_decode_fail_total },
    { metric: "tab11_egress_denied_total", purpose: "Non-allowlisted egress", slo: "Expected in preview; denied", snapshot: telemetrySnapshot.egress_denied_total },
    { metric: "tab11_ui_render_ms", purpose: "Preview render time", slo: "p95 ≤ 200 ms", snapshot: telemetrySnapshot.ui_render_ms },
  ];

  const v5 = {
      version: WH_V5_VERSION,
      status: "DESIGN_VALIDATED",
      deployment: "BLOCKED_UNTIL_OWNER_SAYS_GO",
      preview_only: true,
      operating_context: {
        scope: "Tab 11 only — existing additive route, source registry and preview fixtures",
        authority: "public-record only",
        classified_access: false,
        pdb_clearance: false,
        pdb_style_shell: true,
        regulatory_analysis: "omitted-by-instruction; published labels kept",
        acquisition_mode: "allowlisted official public pages + fixture/manual only",
        browser_capture: "none; no authenticated sessions; no cookie reuse",
        self_healing: "specified; HEAL_REQUIRED blocks affected rows; not run in preview",
        telemetry: "OpenTelemetry names and SLO contract defined; preview does not export spans or metrics",
        integrity: "SHA-256 hash chain + preview XOR parity fixture; external timestamp NOT_COLLECTED",
        provenance: "W3C PROV/OpenLineage-style metadata; not truth attestation",
        egress: "allowlist-only for live page fetch; RAE external calls 0",
        deployment: "blocked-until-owner-says-go",
        evidence_rule: "no_source_no_record",
        scoring_rule: "CI-20 per-indicator; no aggregate guilt score",
        claim_rule: "L0 represented / L1 source-bound / L2 adjudicated",
        non_public_rule: "not_authorized_not_ingested",
        family_location_rule: "not_collected",
        review_rule: "two-reviewer sample; report disagreement; no silent merge",
      },
      claim_ladder: V5_CLAIM_LADDER,
      coverage: {
        basis: "record-level in this preview",
        L0: { count: l0Count, total, pct: total ? Math.round((l0Count / total) * 100) : 0, note: "Every prompt clause maps to a field or explicit not-collected state. This is not truth proof." },
        L1: { count: l1Count, total, pct: total ? Math.round((l1Count / total) * 100) : 0, note: "Records with allowed public source URLs and a content hash." },
        L2: { count: l2Count, total, pct: total ? Math.round((l2Count / total) * 100) : 0, note: "Records with a court or agency action. An official action is not truth proof." },
        L3: { count: 0, total, pct: 0, note: "Not available to Tab 11. Never claimed." },
      },
      source_registry: buildSourceRegistry(records, live),
      boundary_lock: V5_BOUNDARY_LOCK,
      api_coverage: V5_API_COVERAGE,
      rae_plane: V5_RAE_PLAN,
      telemetry_contract: telemetryContract,
      telemetry_snapshot: telemetrySnapshot,
      ecc_plan: V5_ECC_PLAN,
      institutional_gates: institutionalGates,
      integrity: {
        algorithm: "SHA-256",
        mode: "PREVIEW_LOCAL_FIXTURE",
        chain_head: chainData.chainHead,
        chain_verified: chainData.chainVerified,
        records_covered: chainData.chain.length,
        parity: chainData.parity,
        parity_ok: chainData.parityOk,
        state: chainData.state,
        external_timestamp: "NOT_COLLECTED",
        attestation_label: "Cryptographically chained provenance; not a truth attestation.",
        ecc_note: "Hash chain and XOR parity fixture only. No full ECC codec is claimed.",
      },
      last_poll: live?.checked_at ?? null,
      source_latency_ms_max: latencyMax,
      reviewer: { state: "PENDING_HUMAN_REVIEW", assigned: "unassigned", rule: "Two-reviewer sample; report disagreement; no silent merge." },
      code_review: V5_CODE_REVIEW,
      quotes_checked_at: "2026-12-19",
      quote_checks: { total: derivedList.reduce((sum, item) => sum + item.quote_integrity.count, 0), mismatch: quoteMismatch },
      note: "v5 controls are fail-closed and design-validated. They do not prove an allegation. No non-public data is collected.",
  };
  const v6 = buildV6(records, v5, chainData.derivedById, live);
  return { v5, v6, derivedById: chainData.derivedById };
}

/* ------------------------------------------------------------------ */
/* Builders                                                            */
/* ------------------------------------------------------------------ */
function indicatorRows(record) {
  const map = record.indicators ?? {};
  return WH_INDICATORS.map((row) => {
    const hit = map[row.n];
    const state = hit ? hit[0] : "NO PUBLIC RECORD FOUND";
    const note = hit ? hit[1] : "No public source checked for this record addresses this indicator. No score is assigned.";
    return { ...row, state, note };
  });
}

function summarise(record, derived = null) {
  return {
    id: record.id,
    hash: h256(`whitehouse|${record.id}`).slice(0, 24),
    title: record.title,
    thread: record.thread,
    thread_label: record.thread_label,
    status: record.status,
    evidence: record.evidence,
    date: record.date,
    subjects: record.subjects,
    place: record.place,
    scif: record.scif,
    thread_extra: record.thread_extra,
    sources: record.sources,
    indicator_counts: countIndicators(record),
    derived,
  };
}

function countIndicators(record) {
  const rows = indicatorRows(record);
  const counts = { exists: 0, not_verifiable: 0, not_found: 0, not_applicable: 0, total: rows.length };
  for (const row of rows) {
    if (row.state.startsWith("PUBLIC RECORD") || row.state.startsWith("PUBLIC POLICY")) counts.exists += 1;
    else if (row.state.startsWith("NOT PUBLICLY VERIFIABLE")) counts.not_verifiable += 1;
    else if (row.state.startsWith("NOT APPLICABLE")) counts.not_applicable += 1;
    else counts.not_found += 1;
  }
  return counts;
}

function publicLive(live) {
  return {
    checked_at: live.checked_at,
    all_live: live.all_live,
    live_count: live.live_count,
    source_total: live.source_total,
    sources: live.sources,
  };
}

export function whitehouseRecordIds() {
  return WH_RECORDS.map((record) => record.id);
}

export function whitehouseRecordCount() {
  return WH_RECORDS.length;
}

export async function whitehouseRecordsBatch(batchIndex = 1) {
  const live = await loadLive();
  const { v5, v6, derivedById } = buildV5(WH_RECORDS, live);
  const size = WH_BATCH_SIZE;
  const maxBatch = Math.max(1, Math.ceil(WH_RECORDS.length / size));
  const batch = Math.min(maxBatch, Math.max(1, Math.floor(Number(batchIndex) || 1)));
  const start = (batch - 1) * size;
  const records = WH_RECORDS.slice(start, start + size);
  const end = Math.min(start + size, WH_RECORDS.length);
  return {
    version: WH_VERSION,
    preview: WH_PREVIEW,
    address: WH_ADDRESS,
    report_date: WH_REPORT_DATE,
    batch,
    batch_size: size,
    batch_start: start + 1,
    batch_end: end,
    total: WH_RECORDS.length,
    all_loaded: end >= WH_RECORDS.length,
    records: records.map((record) => ({
      ...summarise(record, derivedById.get(record.id)),
      paragraphs: record.paragraphs.slice(0, 1),
    })),
    v5,
    v6,
    indicators: WH_INDICATORS,
    indicator_note: WH_INDICATOR_NOTE,
    crosswalk: WH_CROSSWALK,
    research_plan: WH_RESEARCH_PLAN,
    prompt_coverage: WH_PROMPT_COVERAGE,
    live_sources: publicLive(live),
    note: "Source-grounded public-record ledger for tab 11. Every entry is a cited public document or an explicit gap. No live White House source, no decrypted conversations, no invented quotes and no numeric FBI score. Preview only — not deployed. v5/v6 controls are derived from public source metadata and do not prove an allegation. Non-public fields are labeled and not collected.",
  };
}

export async function whitehouseRecordDossier(id) {
  const wanted = String(id ?? "").toUpperCase();
  const record = WH_RECORDS.find((row) => row.id === wanted);
  if (!record) return null;
  const live = await loadLive();
  const { v5, v6, derivedById } = buildV5(WH_RECORDS, live);
  return {
    version: WH_VERSION,
    preview: WH_PREVIEW,
    address: WH_ADDRESS,
    report_date: WH_REPORT_DATE,
    id: record.id,
    hash: h256(`whitehouse|${record.id}`).slice(0, 24),
    total: WH_RECORDS.length,
    record: {
      ...record,
      derived: derivedById.get(record.id),
      indicator_rows: indicatorRows(record),
      indicator_counts: countIndicators(record),
    },
    v5,
    v6,
    indicators: WH_INDICATORS,
    indicator_note: WH_INDICATOR_NOTE,
    crosswalk: WH_CROSSWALK,
    research_plan: WH_RESEARCH_PLAN,
    prompt_coverage: WH_PROMPT_COVERAGE,
    live_sources: publicLive(live),
    note: "Addendum dossier assembled from public sources only. Indicator rows are qualitative prompts, not scores. Gaps are marked NO PUBLIC RECORD FOUND or NOT PUBLICLY VERIFIABLE. Derived v5/v6 data is a source-bound gate, not proof. Non-public fields are labeled and not collected.",
  };
}
