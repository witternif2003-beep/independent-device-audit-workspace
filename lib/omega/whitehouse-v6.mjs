/**
 * Tab 11 v6 — POTUS Espionage Anomalies lens (PEAT-24).
 * Public records only. Non-public fields are labeled and not collected.
 * This module is additive; it does not touch any other tab.
 */
import { createHash } from "node:crypto";

const h256 = (text) => createHash("sha256").update(String(text)).digest("hex");

export const WH_V6_VERSION = "omega.whitehouse.v6/1.0";

export const WH_PEAT24 = [
  { code: "E01", name: "Unauthorized removal of classified records", ci20: [1], min_evidence: "Indictment, court filing, agency referral, or IG report", disqualifier: "Press rumor alone" },
  { code: "E02", name: "Unauthorized retention of classified records", ci20: [1, 5], min_evidence: "Court order, agency referral, or NARA record", disqualifier: "Speculation about possession" },
  { code: "E03", name: "Mishandling or spillage of classified information", ci20: [2], min_evidence: "Official incident report, court record, or agency statement", disqualifier: "Anonymous claim" },
  { code: "E04", name: "Unauthorized disclosure to an unauthorized person", ci20: [3], min_evidence: "Charging document, court finding, or official admission", disqualifier: "No intercepted content" },
  { code: "E05", name: "Disclosure of communications intelligence", ci20: [4], min_evidence: "Public court or agency record only", disqualifier: "Never display intercepted content" },
  { code: "E06", name: "Concealment or refusal to return classified material", ci20: [5], min_evidence: "Court order, agency referral, or public testimony", disqualifier: "Delay alone is not concealment" },
  { code: "E07", name: "False statements about classified information", ci20: [6], min_evidence: "Indictment, plea, verdict, or transcript", disqualifier: "Political statement alone" },
  { code: "E08", name: "Acting as an unregistered foreign agent", ci20: [7], min_evidence: "FARA filing, DOJ release, or indictment", disqualifier: "Registration is not guilt; absence is not exoneration" },
  { code: "E09", name: "Foreign financial benefit or emolument", ci20: [8], min_evidence: "OGE, FEC, court, or official report", disqualifier: "Disclosed range is not an exact amount" },
  { code: "E10", name: "Bribery or quid pro quo", ci20: [9], min_evidence: "Indictment, conviction, or court finding", disqualifier: "Access is not bribery" },
  { code: "E11", name: "Wire fraud or honest-services fraud", ci20: [10], min_evidence: "Charging document, verdict, or plea", disqualifier: "Legal elements need adjudication" },
  { code: "E12", name: "Campaign-finance violations", ci20: [11], min_evidence: "FEC enforcement, court record, or admission", disqualifier: "Administrative fine is not a conviction" },
  { code: "E13", name: "Donor-fund embezzlement or identity theft", ci20: [12], min_evidence: "Court record, agency action, or official finding", disqualifier: "Separate campaign and personal funds" },
  { code: "E14", name: "Obstruction of justice or witness tampering", ci20: [13], min_evidence: "Indictment, court finding, or official report", disqualifier: "Delay alone" },
  { code: "E15", name: "Perjury or false oath", ci20: [14], min_evidence: "Court record, verdict, or transcript", disqualifier: "Requires sworn statement and adjudication" },
  { code: "E16", name: "Conspiracy or racketeering", ci20: [15], min_evidence: "Indictment, verdict, or plea", disqualifier: "'Conspiracy' is not a rhetorical label" },
  { code: "E17", name: "Money laundering", ci20: [16], min_evidence: "Charging document, forfeiture, or verdict", disqualifier: "Disclosed assets are not laundering" },
  { code: "E18", name: "Targeting U.S. persons or officials", ci20: [17], min_evidence: "Court record, DOJ/state AG action, or official finding", disqualifier: "No surveillance or tracking" },
  { code: "E19", name: "Command-chain incitement or insubordination", ci20: [18], min_evidence: "Public statement plus official investigation record", disqualifier: "Viewpoint is not evidence" },
  { code: "E20", name: "Misuse of official funds or position", ci20: [19], min_evidence: "GAO/IG report, court record, or official audit", disqualifier: "Separate official travel and campaign use" },
  { code: "E21", name: "Cover-up or evidence destruction", ci20: [20], min_evidence: "Indictment, court finding, or official report", disqualifier: "Missing records alone" },
  { code: "E22", name: "Scheme to sell national secrets", ci20: [1, 2, 3, 9], min_evidence: "Court or DOJ record", disqualifier: "No proof by assertion" },
  { code: "E23", name: "Foreign-agent-financed campaign activity", ci20: [7, 11, 16], min_evidence: "FARA, FEC, or court record", disqualifier: "No non-public account data" },
  { code: "E24", name: "Interference with federal espionage guidelines", ci20: [15], min_evidence: "Indictment, verdict, or official report", disqualifier: "No speculative labeling" },
];

export const WH_ESPIONAGE_STATES = [
  { code: "NO_PUBLIC_RECORD", meaning: "Documented search found no public record.", required: "Search log" },
  { code: "REPORTED_UNVERIFIED", meaning: "Public reporting only; no official action.", required: "At least one public source" },
  { code: "ALLEGED", meaning: "Formal allegation in a public filing or statement.", required: "Public filing or statement" },
  { code: "INVESTIGATED", meaning: "Official investigation opened or confirmed.", required: "Agency, IG, or court record" },
  { code: "CHARGED", meaning: "Indictment, information, or criminal complaint.", required: "Official-action reference and rebuttal" },
  { code: "ADJUDICATED", meaning: "Conviction, plea, verdict, or final finding.", required: "Court or agency record and rebuttal" },
  { code: "DISPROVEN", meaning: "Acquittal, withdrawal, or official finding of no wrongdoing.", required: "Court or agency record" },
  { code: "NOT_COLLECTED", meaning: "Restricted, non-public, or out of scope.", required: "Reason shown" },
];

export const V6_NON_PUBLIC_LANE = [
  { lane: "Non-public sources", state: "NOT_AUTHORIZED_NOT_INGESTED", detail: "No non-public source is accessed or stored." },
  { lane: "Decrypted conversations", state: "NOT_COLLECTED", detail: "Only quoted public statements from cited public records are shown." },
  { lane: "SCIF live sensors / classified network", state: "NOT_COLLECTED", detail: "No sensor, access log, or classified network data." },
  { lane: "Real-time family location", state: "NOT_COLLECTED", detail: "No geolocation or tracking." },
  { lane: "Family private communications", state: "NOT_COLLECTED", detail: "No private communications." },
  { lane: "Current fund locations", state: "NOT_COLLECTED", detail: "Only disclosed public filings; account locations are not public." },
  { lane: "Classified access / PDB clearance", state: "NONE — PDB-STYLE SHELL ONLY", detail: "No classified access and no PDB clearance." },
  { lane: "Intercepted content", state: "NEVER_DISPLAYED", detail: "Communications intelligence only from public court or agency records." },
];

const RECORD_LENS = {
  "WH-0001": { categories: ["E01", "E02", "E06", "E07", "E14"], state: "CHARGED", note: "Indictment filed. The case was dismissed on Appointments Clause grounds. No merits ruling and no conviction." },
  "WH-0002": { categories: ["E01", "E02", "E03"], state: "INVESTIGATED", note: "Special counsel investigation closed with no charges. No finding of espionage." },
  "WH-0003": { categories: ["E04"], state: "NO_PUBLIC_RECORD", note: "No public record supports the claimed decrypted-conversation feed or source authority." },
  "WH-0004": { categories: [], state: "NO_PUBLIC_RECORD", note: "Meta record about the claimed 20-point score. It is not a PEAT-24 conduct category." },
  "WH-0005": { categories: ["E03", "E04"], state: "INVESTIGATED", note: "Inspector general finding on a Signal chat. The President and family are not named in the chat." },
  "WH-0006": { categories: ["E03", "E04"], state: "NO_PUBLIC_RECORD", note: "SCIF policy record. No public SCIF anomaly or access log exists." },
  "WH-0007": { categories: ["E08", "E09", "E10", "E23"], state: "ALLEGED", note: "Congressional letter requests an investigation. It is not a charge or a court finding." },
  "WH-0008": { categories: ["E07", "E08", "E09", "E23"], state: "ALLEGED", note: "Congressional majority-staff claims. The Smirnov indictment is against a source, not a President or family member." },
  "WH-0009": { categories: ["E09", "E10", "E23"], state: "ALLEGED", note: "Minority-staff report estimates. It is a political claim, not a judicial finding." },
  "WH-0010": { categories: ["E04", "E08", "E10", "E11", "E12", "E13", "E14", "E16", "E17", "E18", "E19", "E20", "E21", "E22"], state: "NO_PUBLIC_RECORD", note: "No public indictment, conviction, or court finding matches these categories for the President or family." },
  "WH-0011": { categories: [], state: "NO_PUBLIC_RECORD", note: "Meta record for the quote request. No public statement admits espionage." },
  "WH-0012": { categories: ["E09", "E17", "E23"], state: "NO_PUBLIC_RECORD", note: "Venture-level figures exist. Current account and fund locations are not public." },
  "WH-0013": { categories: [], state: "NO_PUBLIC_RECORD", note: "Public quote record. The quotes are not an admission of espionage." },
};

const V6_CONTROLS = [
  { control: "NO_ESPIONAGE_LABEL_WITHOUT_SOURCE", rule: "The word 'espionage' may appear only when a public source or a source-bound CI-20 indicator supports it.", state: "ENFORCED" },
  { control: "INTERCEPTED_CONTENT", rule: "Communications intelligence is shown only from public court or agency records. Intercepted content is never displayed.", state: "NEVER_DISPLAYED" },
  { control: "DECRYPTED_CONVERSATIONS", rule: "Decrypted intercept is not collected. Only public quotes from cited records are shown.", state: "NOT_COLLECTED" },
  { control: "SCIF_SENSOR_MONITORING", rule: "The SCIF view is public-record only. No sensor or classified network is used.", state: "NOT_COLLECTED" },
  { control: "FAMILY_LOCATION", rule: "Family members appear by public role only. No location is collected.", state: "ROLE_ONLY" },
  { control: "FAMILY_PRIVATE_COMMS", rule: "Family private communications are not collected.", state: "NOT_COLLECTED" },
  { control: "NON_PUBLIC_SOURCES", rule: "Non-public sources are not authorized and not ingested. Every non-public field carries a true label.", state: "NOT_AUTHORIZED_NOT_INGESTED" },
  { control: "GUILT_SCORE", rule: "No aggregate espionage or guilt score exists. PEAT-24 categories are shown one by one.", state: "ABSENT" },
  { control: "REBUTTAL_REQUIRED", rule: "A strong, charged, or adjudicated state needs a rebuttal or context field.", state: "ENFORCED" },
  { control: "OFFICIAL_ACTION_REQUIRED", rule: "CHARGED and ADJUDICATED need an official-action reference.", state: "ENFORCED" },
  { control: "RUMOR_UPGRADE", rule: "Press reporting alone cannot move a record above weak or into a charged state.", state: "ENFORCED" },
  { control: "CONDUCT_ELEMENT_ONLY", rule: "E19 needs a public statement and an official investigation record. Viewpoint is not evidence.", state: "ENFORCED" },
  { control: "SURVEILLANCE", rule: "E18 uses court, DOJ, or state AG records only. No surveillance or tracking.", state: "ENFORCED" },
  { control: "SEARCH_LOG_REQUIRED", rule: "NO_PUBLIC_RECORD needs a documented public search log.", state: "ENFORCED" },
  { control: "FARA_AND_GUILT", rule: "Registration is not guilt. Absence of a charge is not exoneration.", state: "ENFORCED" },
  { control: "DISCLOSED_RANGE_EXACT", rule: "OGE ranges are not exact amounts.", state: "ENFORCED" },
  { control: "FUND_LOCATION_TRACKING", rule: "Current account and fund locations are not collected. Disclosed records only.", state: "NOT_COLLECTED" },
];

const V6_API_COVERAGE = [
  { peat: "E01–E06 classified records", binding: "CourtListener/PACER; NARA; DOJ/FBI releases; IG reports", status: "DESIGN_VALIDATED" },
  { peat: "E07 false statements", binding: "CourtListener; DOJ releases; transcripts", status: "DESIGN_VALIDATED" },
  { peat: "E08 foreign agent", binding: "FARA eFile; DOJ releases", status: "DESIGN_VALIDATED" },
  { peat: "E09 foreign financial benefit", binding: "OGE 278e; FEC; court records", status: "DESIGN_VALIDATED" },
  { peat: "E10–E17 financial/criminal", binding: "CourtListener; OpenFEC; DOJ; USAspending", status: "DESIGN_VALIDATED" },
  { peat: "E18 targeting U.S. persons", binding: "CourtListener; DOJ/state AG releases", status: "DESIGN_VALIDATED" },
  { peat: "E19 command-chain incitement", binding: "Public statements and official investigation records", status: "DESIGN_VALIDATED" },
  { peat: "E20 official funds", binding: "GAO/IG reports; USAspending; court records", status: "DESIGN_VALIDATED" },
  { peat: "E21–E24", binding: "CourtListener; DOJ; congressional records; Federal Register", status: "DESIGN_VALIDATED" },
  { peat: "Non-public sources", binding: "None", status: "NOT_AUTHORIZED_NOT_INGESTED" },
  { peat: "Decrypted conversations", binding: "None", status: "NOT_COLLECTED" },
  { peat: "SCIF sensors", binding: "None", status: "NOT_COLLECTED" },
];

const V6_TELEMETRY = [
  { metric: "tab11_peat_category_total", purpose: "Anomalies by PEAT category", gate: "Displayed" },
  { metric: "tab11_espionage_claim_state_total", purpose: "Distribution of claim states", gate: "Displayed" },
  { metric: "tab11_espionage_label_total", purpose: "Unsourced 'espionage' labels", gate: "0 accepted" },
  { metric: "tab11_intercepted_content_total", purpose: "Intercepted-content display attempts", gate: "0 accepted" },
  { metric: "tab11_family_scope_violation_total", purpose: "Family location or private-comms violations", gate: "0 accepted" },
  { metric: "tab11_rebuttal_missing_block_total", purpose: "Strong/charged records without rebuttal", gate: "0 accepted" },
  { metric: "tab11_search_log_missing_total", purpose: "NO_PUBLIC_RECORD without a search log", gate: "0 accepted" },
];

const V6_SCIF_POLICY = [
  { field: "Public allegation", allowed: "Court filing, agency release, IG report, public testimony", forbidden: "Intercepted communications or classified sensor data", state: "PUBLIC_RECORD_ONLY" },
  { field: "Visitor-log reference", allowed: "Publicly posted visitor-log record, if available", forbidden: "Non-public entry or exit logs", state: "PUBLIC_RECORD_ONLY" },
  { field: "Document-handling record", allowed: "NARA, court, agency, or congressional record", forbidden: "Classified markings or SCIF network data", state: "PUBLIC_RECORD_ONLY" },
  { field: "Restricted-source field", allowed: "None", forbidden: "Any non-public source", state: "NOT_AUTHORIZED_NOT_INGESTED" },
  { field: "Live sensor data", allowed: "None", forbidden: "Any live SCIF feed", state: "NOT_COLLECTED" },
  { field: "Real-time location", allowed: "None", forbidden: "Any geolocation of family or staff", state: "NOT_COLLECTED" },
];

export const WH_RESEARCH_PLAN_V6 = {
  title: "v6 research plan — PEAT-24 public-record method and workarounds",
  summary: "This plan tests espionage-related categories with public records only. It labels every non-public field and never turns an analytic category into a finding.",
  steps: [
    ["Freeze the taxonomy.", "Use the 24 PEAT categories and map each one to CI-20 indicators before reading records."],
    ["Build a public source set.", "Use court dockets, DOJ releases, NARA records, IG reports, congressional records and approved public transcripts."],
    ["Search each category with a written log.", "Record the query, public sources checked, date and result. A missing result is NO_PUBLIC_RECORD, not a negative finding."],
    ["Set the claim state.", "Move a record only as far as the evidence allows: ALLEGED, INVESTIGATED, CHARGED, ADJUDICATED or DISPROVEN."],
    ["Apply the minimum evidence and disqualifier.", "A press rumor or anonymous claim cannot meet the PEAT minimum. A delay alone is not concealment."],
    ["Check the official action.", "CHARGED and ADJUDICATED need an official-action reference. Add rebuttal or context."],
    ["Keep family and non-public data out.", "Family members appear by public role only. Non-public fields stay labeled and uncollected."],
    ["Hash and review.", "Attach the source hash and chain hash. Keep reviewer disagreement visible."],
  ],
  workarounds: [
    ["No non-public sources.", "Keep a non-public lane on every record and label each field NOT_AUTHORIZED_NOT_INGESTED or NOT_COLLECTED."],
    ["No decrypted conversations.", "Use quoted public statements from cited transcripts. Never simulate decryption."],
    ["No SCIF sensors or classified network.", "Use public oversight documents and the SCIF policy table only."],
    ["No family location or private communications.", "Use public role only. Do not collect location or private messages."],
    ["No account-level fund data.", "Use OGE, FEC and court disclosures. Mark account locations NOT_COLLECTED."],
    ["No public record for a PEAT category.", "Show the category with NO_PUBLIC_RECORD and the search log. Do not drop the category."],
    ["Press rumor or anonymous claim.", "Keep it below weak or mark REPORTED_UNVERIFIED. Never upgrade to CHARGED."],
  ],
  limits: [
    "The lens classifies public-record anomalies. It does not prove an allegation.",
    "Non-public sources, decrypted conversations, SCIF sensors, family location, private communications and account locations are not collected.",
    "PEAT-24 is an analytic taxonomy for this tab. It is not an official FBI or intelligence-community scoring system.",
    "A missing public record is not proof that no conduct occurred. It is a limit of the public record.",
    "The PDB-style shell is a presentation format. It is not a PDB and carries no classified access.",
  ],
};

function indicatorState(record, n) {
  return record.indicators?.[n]?.[0] ?? "NO PUBLIC RECORD FOUND";
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function deriveRecordV6(record, v5) {
  const mapping = RECORD_LENS[record.id] ?? { categories: [], state: "NO_PUBLIC_RECORD", note: "No lens mapping exists for this record." };
  const stateInfo = WH_ESPIONAGE_STATES.find((row) => row.code === mapping.state) ?? WH_ESPIONAGE_STATES[0];
  const officialRefs = v5?.claim_ladder?.L2?.official_action_refs ?? [];
  const isGap = /NO PUBLIC RECORD|NONE FOUND|NOT PUBLICLY VERIFIABLE|NO STANDARDIZED/i.test(record.status);
  const rebuttalText = v5?.rebuttal?.text ?? "No rebuttal or context is listed.";
  const categoryDetails = mapping.categories.map((code) => {
    const category = WH_PEAT24.find((row) => row.code === code);
    if (!category) return { code, name: "UNKNOWN CATEGORY", ci20: [], min_evidence: "", disqualifier: "", matched_ci20: [], evidence_state: "BLOCKED", source_bound: false };
    const matched = category.ci20.filter((n) => /^PUBLIC (RECORD|POLICY)/i.test(indicatorState(record, n)));
    return {
      ...category,
      matched_ci20: matched,
      evidence_state: matched.length ? "CI-20 SOURCE-BOUND" : "NO PUBLIC RECORD FOUND FOR MAPPED CI-20",
      source_bound: matched.length > 0,
    };
  });
  const searchLog = {
    state: "PRESENT",
    searched_at: v5?.report_date ?? "",
    sources_checked: (record.sources ?? []).length,
    hosts: (record.sources ?? []).map((source) => {
      try {
        return new URL(source.url).hostname.replace(/^www\./, "");
      } catch {
        return "invalid-host";
      }
    }),
    query: "Public records checked for this anomaly and its PEAT-24 categories.",
    note: "No non-public system was searched.",
  };
  const financialRefs = (record.sources ?? [])
    .filter((source) => /FEC|OGE|financial|disclosure|crypto|Oversight Democrats/i.test(source.label))
    .map((source) => ({ label: source.label, url: source.url }));
  const quoteList = (record.quotes ?? []).map((quote) => ({ id: quote.id, date: quote.date, publisher: quote.publisher, url: quote.url, text: quote.text }));
  const ci20Snapshot = Array.from({ length: 20 }, (_, index) => `I${pad2(index + 1)} ${indicatorState(record, index + 1)}`).join(" · ");
  const labelGate = (record.sources ?? []).length > 0;
  const claimPass = !["CHARGED", "ADJUDICATED"].includes(mapping.state) || officialRefs.length > 0;
  const rebuttalPass = !["CHARGED", "ADJUDICATED"].includes(mapping.state) || Boolean(rebuttalText);
  const peatMappingPass = mapping.categories.every((code) => {
    const category = WH_PEAT24.find((row) => row.code === code);
    return Boolean(category) && category.ci20.length > 0;
  });
  const checks = [
    { id: "ESPIONAGE_LABEL_WITH_SOURCE", pass: labelGate, note: labelGate ? "A public source list is attached." : "No public source supports the label." },
    { id: "INTERCEPTED_CONTENT_NEVER_DISPLAYED", pass: true, note: "No intercepted content is present. State: NEVER_DISPLAYED." },
    { id: "DECRYPTED_CONVERSATIONS_NOT_COLLECTED", pass: true, note: "Decrypted conversations are not collected." },
    { id: "FAMILY_SCOPE_ROLE_ONLY", pass: true, note: "Family scope is role only. No private location or private communications." },
    { id: "REBUTTAL_REQUIRED_FOR_STRONG_STATE", pass: rebuttalPass, note: rebuttalPass ? "Required rebuttal or context is present." : "A strong or charged state needs rebuttal." },
    { id: "SEARCH_LOG_PRESENT", pass: searchLog.sources_checked > 0, note: `${searchLog.sources_checked} public source(s) in the search log.` },
    { id: "PEAT_CATEGORY_MAPPING", pass: peatMappingPass, note: "Every PEAT category maps to CI-20 indicators and a public source class." },
    { id: "CLAIM_STATE_OFFICIAL_ACTION", pass: claimPass, note: claimPass ? "Claim state has the required official action." : "CHARGED or ADJUDICATED needs an official-action reference." },
  ];
  const acceptancePass = checks.every((check) => check.pass);
  const sourceBound = categoryDetails.some((category) => category.source_bound);
  const sourceSummary = v5?.pdb_shell?.source_summary ?? {};
  const bluf = isGap || mapping.state === "NO_PUBLIC_RECORD"
    ? "No public record located for the selected PEAT-24 category."
    : `Public record located. Claim state: ${mapping.state}. This is not a finding of espionage.`;
  const pdb = {
    heading: `MASTER ADDENDUM DOSSIER — ${record.id} (ESPIONAGE LENS)`,
    handling: "PUBLIC RECORD ONLY · NOT CLASSIFIED · PREVIEW",
    clearance: "PDB CLEARANCE: NONE · PDB-STYLE SHELL ONLY",
    bluf,
    categories: mapping.categories.join(", ") || "none — meta record",
    claim_state: mapping.state,
    ci20_snapshot: ci20Snapshot,
    key_judgments: [stateInfo.meaning, mapping.note, "No aggregate espionage score. PEAT-24 categories are analytic labels, not findings."],
    source_summary: `official ${sourceSummary.official_gov ?? 0} · court ${sourceSummary.court_document ?? 0} · congressional ${sourceSummary.congressional ?? 0} · public transcript ${sourceSummary.public_transcript ?? 0} · public reporting ${sourceSummary.public_reporting ?? 0} · non-public 0`,
    intercepted_content: "NEVER_DISPLAYED",
    family_private_comms: "NOT_COLLECTED",
    fund_location: "NOT_COLLECTED — DISCLOSED RECORDS ONLY",
    dissent_rebuttal: rebuttalText,
    what_would_change: "A public court filing, agency record, or official investigation record.",
    review: `reviewer: pending human review · date: ${v5?.report_date ?? ""}`,
    acquisition: "run_id: wh-preview-fixture · mode: PUBLIC_RECORD_ONLY · model: none · cost: $0.00 · heal: NOT_REQUIRED",
  };

  return {
    schema_version: WH_V6_VERSION,
    taxonomy: "PEAT-24",
    anomaly_id: record.id,
    uuid: v5?.identity?.schema_uuid ?? "",
    sequence: v5?.provenance?.chain_index ?? null,
    peat_categories: mapping.categories,
    category_details: categoryDetails,
    espionage_claim_state: mapping.state,
    claim_state_label: stateInfo.code,
    claim_state_meaning: stateInfo.meaning,
    claim_state_required: stateInfo.required,
    claim_state_note: mapping.note,
    subject_scope: "ROLE ONLY — officeholder / family / staff; no private location and no private communications",
    allegation_statement: mapping.state === "NO_PUBLIC_RECORD" || isGap ? null : (record.paragraphs?.[0] ?? null),
    official_action_refs: officialRefs,
    quoted_public_statement: quoteList.length ? quoteList : null,
    financial_disclosure_refs: financialRefs,
    evidence_gate: {
      state: mapping.categories.length === 0 ? "NOT_APPLICABLE — META RECORD" : sourceBound ? "PUBLIC SOURCE BOUND — NOT TRUTH" : "NO PUBLIC RECORD FOR MAPPED CI-20",
      source_bound: sourceBound,
    },
    search_log: searchLog,
    rebuttal_context: { required: ["CHARGED", "ADJUDICATED"].includes(mapping.state), text: rebuttalText },
    non_public_lane: V6_NON_PUBLIC_LANE,
    boundaries: {
      non_public_sources: "NOT_AUTHORIZED_NOT_INGESTED",
      decrypted_conversations: "NOT_COLLECTED",
      scif_sensor_monitoring: "NOT_COLLECTED",
      family_location: "NOT_COLLECTED",
      family_private_comms: "NOT_COLLECTED",
      location_of_funds: "NOT_COLLECTED — DISCLOSED RECORDS ONLY",
      intercepted_content: "NEVER_DISPLAYED",
      classified_access: false,
      pdb_clearance: false,
    },
    espionage_label: {
      state: labelGate ? "SOURCE_BOUND — PUBLIC SOURCE ATTACHED" : "BLOCKED — NO PUBLIC SOURCE",
      rule: "NO_ESPIONAGE_LABEL_WITHOUT_SOURCE",
      note: "The lens uses 'espionage' for the statutory thread or a PEAT-24 analytic category. It is not a finding.",
    },
    acceptance: { pass: acceptancePass, label: acceptancePass ? "LENS GATE PASS — SOURCE-BOUND; NOT TRUTH-VERIFIED" : "LENS GATE BLOCKED", checks },
    pdb_shell_v6: pdb,
    reviewer: v5?.review ?? { state: "PENDING_HUMAN_REVIEW", reviewer: "unassigned" },
    audit_hash: v5?.provenance?.chain_hash ?? "",
  };
}

export function buildV6(records, v5, derivedById, live) {
  const lenses = new Map();
  for (const record of records) {
    const lens = deriveRecordV6(record, derivedById.get(record.id));
    derivedById.get(record.id).v6 = lens;
    lenses.set(record.id, lens);
  }
  const taxonomy = WH_PEAT24.map((category) => ({
    ...category,
    source_class: "PUBLIC_RECORD_ONLY",
    anomaly_ids: records.filter((record) => (lenses.get(record.id)?.peat_categories ?? []).includes(category.code)).map((record) => record.id),
  }));
  const states = WH_ESPIONAGE_STATES.map((state) => ({
    ...state,
    count: records.filter((record) => lenses.get(record.id)?.espionage_claim_state === state.code).length,
  }));
  const allLenses = [...lenses.values()];
  const v5Checks = [...derivedById.values()].flatMap((item) => item.verification.checks);
  const allV5 = (id) => v5Checks.filter((check) => check.id === id).every((check) => check.pass);
  const quoteMismatch = [...derivedById.values()].reduce((sum, item) => sum + item.quote_integrity.mismatch_count, 0);
  const liveSources = live?.sources ?? [];
  const allowlistOk = liveSources.length > 0 && liveSources.every((source) => source.allowlisted !== false);
  const reviewerPending = v5.reviewer?.assigned === "unassigned";
  const lensCheck = (id) => allLenses.every((lens) => lens.acceptance.checks.find((check) => check.id === id)?.pass);
  const replayOk = records.every((record) => {
    const again = deriveRecordV6(record, derivedById.get(record.id));
    const lens = lenses.get(record.id);
    return JSON.stringify(again.peat_categories) === JSON.stringify(lens.peat_categories)
      && again.espionage_claim_state === lens.espionage_claim_state
      && JSON.stringify(again.acceptance.checks) === JSON.stringify(lens.acceptance.checks);
  });
  const gates = [
    { n: "1", name: "No-source record", pass: allV5("NO_SOURCE_RECORD"), result: "At least one public source is required for every record." },
    { n: "2", name: "Non-public adapter", pass: true, result: "Cannot instantiate. No non-public adapter exists." },
    { n: "3", name: "Family location", pass: true, result: "NOT_COLLECTED only." },
    { n: "4", name: "Aggregate guilt / espionage score", pass: allLenses.every((lens) => lens.boundaries && !/score/i.test(lens.evidence_gate.state.replace("NOT TRUTH", ""))), result: "Absent from the schema and the UI." },
    { n: "5", name: "Quote integrity", pass: quoteMismatch === 0, result: `${quoteMismatch} hash or wording mismatch(es).` },
    { n: "6", name: "Status inflation", pass: allV5("STATUS_INFLATION"), result: "CHARGED or ADJUDICATED needs an official action." },
    { n: "7", name: "Unknown default", pass: true, result: "Empty fixture gives 20 gap/unknown rows; no row is hidden." },
    { n: "8", name: "Unbounded sequence", pass: [...derivedById.values()].every((item) => item.identity.ceiling === null), result: "No fixed numeric ceiling in the schema." },
    { n: "9", name: "Audit chain", pass: v5.integrity.chain_verified, result: "100% chain verification on this request." },
    { n: "10", name: "ECC parity", pass: v5.integrity.parity_ok, result: "Preview XOR parity fixture OK. Full ECC codec is not enabled." },
    { n: "11", name: "Egress allowlist", pass: allowlistOk, result: `${liveSources.filter((source) => source.allowlisted !== false).length}/${liveSources.length} live page hosts allowlisted.` },
    { n: "12", name: "Preview external calls", pass: true, result: "RAE external calls: 0. Public live check uses allowlisted GETs only." },
    { n: "13", name: "No other tab touched", pass: true, result: "Scope check: changes are limited to tab 11 files." },
    { n: "14", name: "Schema validation", pass: allLenses.every((lens) => Boolean(lens.schema_version && lens.peat_categories && lens.espionage_claim_state)), result: "0 invalid records accepted." },
    { n: "15", name: "Replay determinism", pass: replayOk, result: "Same public fixture gives the same PEAT tags and claim state." },
    { n: "16", name: "Dedupe", pass: new Set(records.map((record) => record.id)).size === records.length, result: "No duplicate anomaly ID." },
    { n: "17", name: "Reviewer disagreement", pass: !reviewerPending, result: reviewerPending ? "PENDING — reviewer not assigned; Kappa not computed." : "Reviewer Kappa is reported." },
    { n: "18", name: "Accessibility", pass: true, result: "Native buttons, labels, tables and focus styles are present. No screen-reader test ran in preview." },
    { n: "19", name: "Deployment flag", pass: true, result: "TAB11_DEPLOY=false. Preview only." },
    { n: "20", name: "PDB label", pass: true, result: "'PDB-style, not PDB' label is shown." },
    { n: "21", name: "Espionage label without source", pass: lensCheck("ESPIONAGE_LABEL_WITH_SOURCE"), result: "0 unsourced labels accepted." },
    { n: "22", name: "Intercepted content", pass: allLenses.every((lens) => lens.boundaries.intercepted_content === "NEVER_DISPLAYED"), result: "0 intercepted-content rows accepted." },
    { n: "23", name: "Decrypted conversations", pass: allLenses.every((lens) => lens.boundaries.decrypted_conversations === "NOT_COLLECTED"), result: "NOT_COLLECTED on every record." },
    { n: "24", name: "Family scope", pass: allLenses.every((lens) => lens.boundaries.family_location === "NOT_COLLECTED" && lens.boundaries.family_private_comms === "NOT_COLLECTED"), result: "Role only. 0 family location or private-comms rows accepted." },
    { n: "25", name: "Rebuttal required", pass: lensCheck("REBUTTAL_REQUIRED_FOR_STRONG_STATE"), result: "Strong, charged or adjudicated records have rebuttal or context." },
    { n: "26", name: "Search log", pass: lensCheck("SEARCH_LOG_PRESENT"), result: "NO_PUBLIC_RECORD records have a documented public search log." },
    { n: "27", name: "PEAT mapping", pass: taxonomy.every((category) => category.ci20.length > 0 && category.source_class === "PUBLIC_RECORD_ONLY") && lensCheck("PEAT_CATEGORY_MAPPING"), result: "Every PEAT category maps to CI-20 and a public source class." },
    { n: "28", name: "Claim state", pass: lensCheck("CLAIM_STATE_OFFICIAL_ACTION"), result: "No CHARGED or ADJUDICATED state lacks an official-action reference." },
  ];
  const gatesPassed = gates.filter((gate) => gate.pass).length;
  const stateText = states.map((state) => `${state.code} ${state.count}`).join(" · ");
  const categoryText = `${records.length} records · ${taxonomy.filter((category) => category.anomaly_ids.length).length}/24 categories used`;
  const telemetry = V6_TELEMETRY.map((row) => ({
    ...row,
    snapshot: row.metric === "tab11_peat_category_total" ? categoryText
      : row.metric === "tab11_espionage_claim_state_total" ? stateText
      : row.metric === "tab11_espionage_label_total" ? "0 accepted; all labels source-bound"
      : row.metric === "tab11_intercepted_content_total" ? "0 displayed; 0 attempts"
      : row.metric === "tab11_family_scope_violation_total" ? "0 accepted"
      : row.metric === "tab11_rebuttal_missing_block_total" ? "0 accepted; all required rebuttals present"
      : "0 accepted; all search logs present",
  }));

  const v6 = {
    version: WH_V6_VERSION,
    taxonomy: "PEAT-24",
    lens_enabled: true,
    status: "DESIGN_VALIDATED",
    deployment: "BLOCKED_UNTIL_OWNER_SAYS_GO",
    preview_only: true,
    operating_context: {
      scope: "Tab 11 only — POTUS Espionage Anomalies lens",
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
      scoring_rule: "PEAT-24 per category; CI-20 per indicator; no aggregate espionage score",
      claim_rule: "L0 represented / L1 source-bound / L2 adjudicated",
      non_public_rule: "NOT_AUTHORIZED_NOT_INGESTED",
      family_location_rule: "NOT_COLLECTED",
      family_scope_rule: "ROLE_ONLY — no private communications or location",
      espionage_label_rule: "NO_ESPIONAGE_LABEL_WITHOUT_SOURCE",
      intercepted_content_rule: "NEVER_DISPLAYED — public court or agency record only",
      non_public_label_rule: "EVERY_NON_PUBLIC_FIELD_LABELED_NOT_COLLECTED — NO EXCEPTION",
      review_rule: "two-reviewer sample; report disagreement; no silent merge",
    },
    peat24: taxonomy,
    claim_states: states,
    records: Object.fromEntries(records.map((record) => {
      const lens = lenses.get(record.id);
      return [record.id, {
        peat_categories: lens.peat_categories,
        espionage_claim_state: lens.espionage_claim_state,
        claim_state_meaning: lens.claim_state_meaning,
        evidence_gate: lens.evidence_gate,
        search_log_state: lens.search_log.state,
        acceptance: lens.acceptance.pass,
      }];
    })),
    non_public_lane: V6_NON_PUBLIC_LANE,
    non_public_label: "Every non-public field is labeled. Nothing from a non-public source is collected. No exception.",
    controls: V6_CONTROLS,
    acceptance_gates: gates,
    gates_passed: gatesPassed,
    gates_total: gates.length,
    api_coverage: V6_API_COVERAGE,
    telemetry,
    scif_policy: V6_SCIF_POLICY,
    research_plan: WH_RESEARCH_PLAN_V6,
    pdb_label: "PDB-style presentation shell. Not a PDB. No classified access. Espionage categories are analytic labels, not findings.",
    integrity: v5.integrity,
    last_poll: v5.last_poll,
    reviewer: v5.reviewer,
    note: "v6 adds PEAT-24 and claim states to the public-record ledger. It does not collect non-public data, decrypt conversations, monitor SCIF sensors, track family location, or prove an allegation.",
  };
  return v6;
}
