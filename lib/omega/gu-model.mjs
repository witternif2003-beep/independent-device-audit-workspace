/** Constants, sources, 25 undercover indicators and 175 applied controls.
 * Every value attached to a record is a declared exercise narrative. */
export const GU_VERSION = "omega.georgia.undercover/1";
export const GU_BATCH_SIZE = 25;
export const GU_FIRST = 1;
export const GU_INDICATOR_COUNT = 25;
export const GU_PRACTICE_FAMILIES = 7;
export const GU_PRACTICES_PER_FAMILY = 25;
export const GU_PRACTICE_COUNT = GU_PRACTICE_FAMILIES * GU_PRACTICES_PER_FAMILY;
export const GU_CLASSIFICATION =
  "DECLARED EXERCISE — NOT AN UNDERCOVER RECORD — NO OFFICER, HOUSEHOLD OR ADDRESS IS REAL";
export const GU_NOTE =
  "Declared exercise register. The Georgia counties and seats are public data. The household, officer identification, current location, auxiliary support, missions, addresses, vehicles, transactions and indicator observations are synthetic exercise narrative dated to today. No GBI, FBI, NSA or other agency was queried, and no officer, household or person is described. The indicator definitions, control practices and authority names are published standards; the observations are not.";

export const GU_SOURCES = [
  { id: "GU-S01", short: "DOJ UC Guidelines", title: "Attorney General's Guidelines on FBI Undercover Operations; U.S. Attorney's Manual 9-7.000", version: "public guidance", url: "https://www.justice.gov/" },
  { id: "GU-S02", short: "GBI authority", title: "O.C.G.A. § 35-1-1 — Georgia Bureau of Investigation; GBI mission and operating authority", version: "Georgia statute", url: "https://gbi.georgia.gov/" },
  { id: "GU-S03", short: "28 CFR 0.85", title: "28 CFR 0.85 — general functions of the Federal Bureau of Investigation", version: "Code of Federal Regulations", url: "https://www.ecfr.gov/" },
  { id: "GU-S04", short: "28 CFR Part 23", title: "28 CFR Part 23 — criminal intelligence systems operating policies", version: "Code of Federal Regulations", url: "https://www.ecfr.gov/" },
  { id: "GU-S05", short: "NIST SP 800-53", title: "NIST SP 800-53 — security and privacy controls for information systems", version: "Rev. 5", url: "https://csrc.nist.gov/" },
  { id: "GU-S06", short: "NIST SP 800-86", title: "NIST SP 800-86 — guide to integrating forensic techniques into incident response", version: "publication", url: "https://csrc.nist.gov/" },
  { id: "GU-S07", short: "FBI CJIS Policy", title: "FBI Criminal Justice Information Services Security Policy", version: "current policy", url: "https://www.fbi.gov/" },
  { id: "GU-S08", short: "NSA admin guidance", title: "NSA cybersecurity guidance on administrator least privilege, separation of duties and logging", version: "public guidance", url: "https://www.nsa.gov/" },
  { id: "GU-S09", short: "31 CFR 1010.311", title: "31 CFR 1010.311 — Currency Transaction Report threshold and aggregation; 31 USC § 5324", version: "Code of Federal Regulations", url: "https://www.ecfr.gov/" },
  { id: "GU-S10", short: "18 USC 1028", title: "18 USC § 1028 — fraud and related activity in connection with identification documents", version: "United States Code", url: "https://www.law.cornell.edu/" },
];

/* [code, metric, category, standard, threshold, baseline, unit, definition] */
const IND = [
  ["UC-01", "Cover legend consistency", "COVER", "DOJ UC Guidelines § II.B", 95, 100, "%", "Rate at which cover-legend facts match the approved legend across tested touchpoints."],
  ["UC-02", "Cover identity document package", "COVER", "18 USC § 1028; DOJ UC Guidelines § III", 0, 1, "defects", "Open defects in the cover identity document set (licence, cards, records)."],
  ["UC-03", "Officer identification compartmentation", "IDENTITY", "NSA admin protocol AC-2; NIST SP 800-53 AC-2", 3, 1, "exposed identifiers", "Officer identifiers visible outside the need-to-know compartment."],
  ["UC-04", "Current-location reporting window", "LOCATION", "DOJ UC Guidelines § IV; GBI authority", 60, 30, "minutes", "Minutes between successive current-location check-ins."],
  ["UC-05", "Location precision and geofence drift", "LOCATION", "FBI CJIS Policy; NIST SP 800-53 PL-4", 500, 250, "metres", "Distance the reported location sits outside the approved mission geofence."],
  ["UC-06", "Auxiliary support ID registration", "SUPPORT", "GBI authority; DOJ UC Guidelines § V", 0, 1, "unregistered", "Auxiliary undercover support identifiers not in the support register."],
  ["UC-07", "Auxiliary mission log completeness", "SUPPORT", "DOJ UC Guidelines § V; NIST SP 800-53 AU-2", 5, 2, "% missing", "Share of auxiliary mission-log entries that are missing or late."],
  ["UC-08", "Address-to-mission linkage", "SUPPORT", "DOJ UC Guidelines § V.C; 28 CFR Part 23", 0, 1, "unlinked", "Support addresses with no recorded mission detail attached."],
  ["UC-09", "Cash funds custody variance", "FUNDS", "DOJ UC Guidelines § VI; 31 USC § 3301", 2500, 1000, "USD", "Difference between counted cash and the custody ledger at close."],
  ["UC-10", "Buy-money accounting", "FUNDS", "DOJ UC Guidelines § VI.C", 500, 200, "USD", "Buy money spent without a matching receipt or exhibit."],
  ["UC-11", "Monetary reporting threshold", "FUNDS", "31 CFR 1010.311; 31 USC § 5324", 25000, 9000, "USD", "Largest single-day cash amount placed against the reporting line."],
  ["UC-12", "Source payment documentation", "FUNDS", "28 CFR Part 23; DOJ UC Guidelines § VI.E", 1000, 500, "USD", "Auxiliary or source payments without a signed receipt."],
  ["UC-13", "Equipment and vehicle register", "SUPPORT", "NIST SP 800-53 CM-8; GBI authority", 2, 1, "unassigned", "Cover vehicles, plates or equipment not signed to an officer or auxiliary."],
  ["UC-14", "Vehicle telematics record", "LOCATION", "NIST SP 800-53 AU-2; FBI CJIS Policy", 120, 60, "minutes", "Longest gap in the cover-vehicle location record for the day."],
  ["UC-15", "Device compartmentation", "IDENTITY", "NSA admin protocol SC-7; NIST SP 800-53 SC-7", 0, 1, "shared devices", "Cover devices that share an identity or account with personal devices."],
  ["UC-16", "Officer addendum dossier completeness", "OVERSIGHT", "DOJ UC Guidelines § II.A; NIST SP 800-53 AU-2", 10, 5, "% missing", "Share of required officer addendum dossier fields not completed."],
  ["UC-17", "Supervisor approval chain", "OVERSIGHT", "DOJ UC Guidelines § II.C; 28 CFR 0.85", 0, 1, "missing steps", "Required operation approvals absent before the stated start time."],
  ["UC-18", "Legal sufficiency review age", "OVERSIGHT", "DOJ USAM 9-7.000; 28 CFR 0.85", 5, 2, "days past", "Days the operation plan has run past its last legal sufficiency review."],
  ["UC-19", "Risk assessment and safety plan", "OVERSIGHT", "DOJ UC Guidelines § II.D", 3, 1, "open items", "Open risk items in the officer and auxiliary safety plan."],
  ["UC-20", "Deep-cover duration review", "OVERSIGHT", "DOJ UC Guidelines § IV.C", 180, 90, "days since", "Days since the last duration and necessity review of the assignment."],
  ["UC-21", "Identity exposure incidents", "IDENTITY", "FBI CJIS Policy; NIST SP 800-53 IR-4", 1, 0, "incidents", "Credible cover-compromise incidents recorded in the last 30 days."],
  ["UC-22", "Audit-trail integrity", "OVERSIGHT", "NSA admin protocol AU-9; NIST SP 800-53 AU-9", 0, 1, "unsealed entries", "Administrative log entries without a valid seal or signature."],
  ["UC-23", "Least-privilege access review", "OVERSIGHT", "NSA admin protocol AC-6; NIST SP 800-53 AC-6", 2, 1, "standing accounts", "Standing administrator accounts holding access to the operation file."],
  ["UC-24", "Data minimisation review", "OVERSIGHT", "28 CFR Part 23; NIST SP 800-53 PT-3", 4, 2, "records outside scope", "Retained records that fall outside the stated operation purpose."],
  ["UC-25", "Evidence chain of custody", "OVERSIGHT", "NIST SP 800-86; DOJ UC Guidelines § VII", 0, 1, "custody gaps", "Exhibits with a break in the recorded chain of custody."],
];

export const GU_INDICATORS = IND.map(([code, metric, category, standard, threshold, baseline, unit, definition]) => ({
  code, metric, category, standard, threshold, baseline, unit, definition,
}));

const FAM = [
  ["COVER LEGEND & IDENTITY", "DOJ UC Guidelines § II–III", ["background", "employment", "residence", "vehicle", "wardrobe", "phone", "email", "social media", "documents", "licence", "credit story", "landlord", "neighbours", "co-workers", "family contacts", "mail drop", "storage unit", "bank story", "travel story", "speech pattern", "counter-surveillance", "alias signature", "emergency contact", "exit story", "legend review"]],
  ["OFFICER SAFETY & LOCATION", "DOJ UC Guidelines § IV", ["check-in window", "duress code", "dead-man timer", "geofence", "safe house", "meeting site", "extraction route", "backup team", "weapon control", "medical contact", "arrest protocol", "signal plan", "location log", "coverage gap", "night movement", "vehicle telematics", "body-worn device", "emergency beacon", "handler contact", "site risk score", "weather check", "backup vehicle", "hospital route", "command notification", "locate report"]],
  ["IDENTITY COMPARTMENTATION", "NSA admin protocol; NIST SP 800-53 AC", ["alias register", "identity compartment", "need-to-know list", "access review", "badge issue", "badge return", "device separation", "admin account", "least privilege", "separation of duties", "key custody", "password rotation", "journal seal", "log review", "alert routing", "media handling", "breach drill", "identifier masking", "redaction rule", "retention clock", "disposal log", "vetting file", "visitor log", "seal verification", "protocol audit"]],
  ["AUXILIARY UNDERCOVER SUPPORT", "GBI authority; DOJ UC Guidelines § V", ["aux register", "aux identity file", "aux location log", "mission brief", "mission close", "address linkage", "address mission", "support vehicle", "support kit", "safe-house upkeep", "interpreter", "transport cell", "landlord consent", "utility cover", "equipment issue", "equipment return", "expense receipt", "cash advance", "per diem", "time sheet", "task order", "supervisor sign-off", "aux training", "aux debrief", "aux archive"]],
  ["FUNDS & MONETARY TRANSACTIONS", "DOJ UC Guidelines § VI; 31 CFR 1010.311", ["cash custody", "imprest fund", "buy money", "receipt book", "bank deposit", "wire record", "reporting line", "split threshold", "agent expense", "source payment", "invoice match", "vendor check", "petty cash", "float count", "transfer log", "reconciliation", "variance note", "forfeiture hold", "evidence cash", "currency count", "chain receipt", "monthly close", "variance report", "audit sample", "ledger seal"]],
  ["OVERSIGHT & APPROVAL", "DOJ UC Guidelines § II; 28 CFR 0.85", ["operation plan", "approval chain", "supervisor review", "legal sufficiency", "prosecution memo", "risk assessment", "safety plan", "duration review", "extension request", "close-out review", "deconfliction", "inspector review", "complaint file", "misconduct check", "case review", "data minimisation", "privacy review", "records schedule", "retention hold", "sealed exhibit", "disclosure list", "external audit", "training record", "certification", "annual attestation"]],
  ["EVIDENCE & AUDIT TRAIL", "NIST SP 800-86; NSA admin protocol AU", ["chain of custody", "intake log", "photo record", "audio record", "video record", "evidence bag", "seal number", "hash digest", "signature check", "clock sync", "time zone", "transfer form", "exhibit list", "storage locker", "access roster", "tamper check", "disposal certificate", "lab request", "courier log", "court package", "redaction proof", "discovery index", "archive copy", "restore test", "final seal"]],
];
const VERBS = ["Verify", "Record", "Seal", "Review", "Reconcile"];

export const GU_PRACTICES = FAM.map(([key, standard, topics]) => ({
  key,
  standard,
  count: topics.length,
  items: topics.map((topic, index) => `${VERBS[index % VERBS.length]} ${topic} — ${standard}.`),
}));
export const GU_FAMILY_TOTAL = GU_PRACTICES.length;
