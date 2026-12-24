/**
 * ATL lawful coverage and public-surface sensor plane (tab 12 only).
 *
 * This module is additive. It does not touch any other tab. It records:
 *   1. Five lawful resolution classes A-E.
 *   2. Seven public-surface feeds. The keyless ones are polled for real and
 *      report honest states (FRESH, ACCESS_GATED, UNAVAILABLE, DEGRADED).
 *   3. Six authorization-gated operator feeds. They stay NOT_DEPLOYED.
 *   4. A records ledger. Nothing here submits a request; it starts NOT_SUBMITTED.
 *   5. A resolution path for each of the 25 FBI-anchored indicators.
 *
 * Honesty rules:
 *   - No public feed resolves any of the 25 insider indicators. Class A feeds
 *     supply operational context only (weather, runway status, geometry, live
 *     traffic).
 *   - Class C feeds are NOT_DEPLOYED until the operator supplies a written,
 *     scoped authorization, endpoint, schema and credential.
 *   - Class E items are UNRESOLVED by design. They are not collected.
 *   - No admin protocol reverse engineering, no credential reuse, no bypass of
 *     access controls. REA is limited to code we own (this dashboard).
 *   - A failed or gated feed shows its true state. It never shows made-up data.
 */
import { performance } from "node:perf_hooks";

export const ATL_LAWFUL_VERSION = "atl.lawful.coverage/1";
export const ATL_LAWFUL_NOTE =
  "Lawful coverage plan and public-surface sensor plane. Seven public feeds are tracked; keyless feeds are polled for real and gated or unavailable feeds show that state. No public feed resolves any of the 25 insider indicators. Six operator feeds are NOT_DEPLOYED and require written authorization. The records ledger is NOT_SUBMITTED. Class E items are UNRESOLVED by design. No admin protocol reverse engineering and no unauthorized access.";

export const ATL_LAWFUL_SCOPE =
  "The 25 FBI-anchored indicators are addressed at component-class and data-source level only. Each row states which lawful path resolves it, if any: public feed (operational context only), Georgia Open Records Act (aggregate records), operator authorization (scoped read-only connector), TSA/FAA coordination, or UNRESOLVED by design. Device-level detail for SACS, SCADA, BHS, CCTV, badge events and network topology is not producible from open sources or from any lawful sensor plane. The TOP SECRET//STELLARWIND and PRESIDENTIAL DAILY BRIEF markings do not apply to open-source material and are omitted. No multiplier claim changes what the evidence supports.";

export const ATL_COVERAGE_CLASSES = [
  {
    id: "A",
    name: "Public feeds - live, keyless",
    path: "PUBLIC_FEED",
    state: "BUILDABLE_TODAY",
    resolves: "Operational anomaly classes: weather and visibility, runway status, airfield geometry, aggregate traffic, live traffic, public ATC page.",
    limit: "Resolves 0 of the 25 insider indicators. Gives operational context only. Gated pages stay ACCESS_GATED; they are not bypassed.",
  },
  {
    id: "B",
    name: "Georgia Open Records Act",
    path: "RECORDS_REQUEST",
    state: "NOT_SUBMITTED",
    resolves: "Capital-project status, aggregate security maintenance counts, incident summaries, financials and ACFR, vendor and contract audit reports.",
    limit: "Aggregate records only. No device-level detail is requested. The tenant submits the request; redaction is a finding.",
  },
  {
    id: "C",
    name: "Operator authorization required",
    path: "AUTHORIZATION",
    state: "NOT_DEPLOYED",
    resolves: "SACS, CCTV, badge, BHS, SCADA/OT and network telemetry at event level, only after a written scoped authorization.",
    limit: "NOT_DEPLOYED. No endpoint, schema, credential or data exists in this deployment. No reverse engineering of admin protocols.",
  },
  {
    id: "D",
    name: "TSA / FAA coordination",
    path: "FEDERAL_COORDINATION",
    state: "NOT_DEPLOYED",
    resolves: "TSA ASP-regulated boundary questions and FAA airfield/ATC-interface questions.",
    limit: "Not the operator alone. Not collected by this tab.",
  },
  {
    id: "E",
    name: "Not lawfully resolvable by any sensor plane",
    path: "UNRESOLVED",
    state: "UNRESOLVED_BY_DESIGN",
    resolves: "Nothing by sensor. Device-level SACS topology, alarm-point coordinates, reader placement, camera coverage maps, AI overlay model versions, SCADA setpoints, OT/IT boundary design, TSA ASP contents and per-facility generator, fuel or UPS detail.",
    limit: "Reaching these is unauthorized access. The refusal is the correct end state.",
  },
];

/* ---------------------------------------------------------------- */
/* Public-surface feeds (Class A)                                    */
/* ---------------------------------------------------------------- */

export const ATL_PUBLIC_FEEDS = [
  {
    id: "weather",
    name: "FAA Aviation Weather Center - KATL METAR",
    class: "A",
    endpoint: "aviationweather.gov/api/data/metar?ids=KATL&format=json",
    endpoint_url: "https://aviationweather.gov/api/data/metar?ids=KATL&format=json",
    auth: "none",
    cadence: "5 min (server caches 60 s)",
    confidence: "HIGH",
    resolves: "Class-A weather, visibility, ceiling and wind context.",
    workaround: "None needed. Public REST, no key.",
    note: "One current METAR for KATL. Not a forecast and not an ATL operational system.",
  },
  {
    id: "runway_status",
    name: "FAA NAS status (ATL filter)",
    class: "A",
    endpoint: "nasstatus.faa.gov/api/airport-status-information",
    endpoint_url: "https://nasstatus.faa.gov/api/airport-status-information",
    auth: "none",
    cadence: "15 min (server caches 60 s)",
    confidence: "HIGH",
    resolves: "Class-A ground stops, ground delays, arrival/departure delays and airport closures listed for ATL.",
    workaround: "The FAA NOTAM API needs a registered key and is not configured. This probe uses the keyless FAA NAS status API. NOTAM access needs an FAA account or a records request; no key is bypassed.",
    note: "Parses only entries whose ARPT is ATL.",
  },
  {
    id: "airfield_geometry",
    name: "ATL ArcGIS ATL_Airport FeatureServer",
    class: "A",
    endpoint: "services2.arcgis.com/VNo0ht0YPXJoI4oE/arcgis/rest/services/ATL_Airport/FeatureServer",
    endpoint_url: "https://services2.arcgis.com/VNo0ht0YPXJoI4oE/arcgis/rest/services/ATL_Airport/FeatureServer?f=json",
    auth: "none",
    cadence: "daily (server caches 60 s)",
    confidence: "HIGH",
    resolves: "Class-A public airfield reference layer information.",
    workaround: "The public service exposes one point layer in this check, not full airfield polygons. Use the FAA airport diagram (configured source) for layout context.",
    note: "Service metadata and layer-0 count only. No security geometry is requested.",
  },
  {
    id: "utility_layers",
    name: "ATL utility and reference layers",
    class: "A",
    endpoint: "ATL_Airport_Utilities; Atlanta_Hartsfield_Web_Map_WFL1; FAA_NAS_Airports",
    endpoint_url: "https://services2.arcgis.com/VNo0ht0YPXJoI4oE/arcgis/rest/services/ATL_Airport/FeatureServer?f=json",
    auth: "none",
    cadence: "daily (server caches 60 s)",
    confidence: "HIGH when present",
    resolves: "Class-A public utility and reference layer context.",
    workaround: "Named layers were not found in the public ArcGIS org at check time. Verify the layer name with the operator. Not deployed until a public service exists.",
    note: "Probes the three named services for a JSON error.",
  },
  {
    id: "traffic_monthly",
    name: "ATL monthly airport traffic reports",
    class: "A",
    endpoint: "atl.com/about-atl/airport-traffic/",
    endpoint_url: "https://www.atl.com/about-atl/airport-traffic/",
    auth: "none",
    cadence: "monthly (server caches 60 s)",
    confidence: "HIGH when reachable",
    resolves: "Class-A aggregate aircraft operations, passenger, freight and mail statistics.",
    workaround: "The operator site returned HTTP 403 (Cloudflare bot rule) from this host. Do not bypass it. Request the monthly reports through the records ledger (R1) or use an operator-supplied link. PDF parsing is not deployed.",
    note: "Page reachability only. No PDF is downloaded or parsed.",
  },
  {
    id: "live_traffic",
    name: "Public ADS-B live traffic (raced)",
    class: "A",
    endpoint: "api.adsb.lol and opendata.adsb.fi (raced); OpenSky fallback",
    endpoint_url: "https://api.adsb.lol/v2/point/33.64/-84.43/40",
    auth: "none",
    cadence: "1 min (server caches 60 s)",
    confidence: "MEDIUM",
    resolves: "Class-A live aircraft count within 40 nm of the ATL reference point.",
    workaround: "If both raced sources fail, OpenSky is tried. If all fail, the last good snapshot is shown for up to 90 s as DEGRADED, then UNREACHABLE.",
    note: "Crowd-sourced ADS-B. Not an authoritative traffic count.",
  },
  {
    id: "atc_audio",
    name: "LiveATC KATL public page",
    class: "A",
    endpoint: "liveatc.net/search/?icao=KATL",
    endpoint_url: "https://www.liveatc.net/search/?icao=KATL",
    auth: "none",
    cadence: "continuous (page checked with the 60 s feed cache)",
    confidence: "MEDIUM",
    resolves: "Class-A public ATC audio context.",
    workaround: "The page returned HTTP 403 from this host. Audio is not ingested or transcribed. No bypass is attempted.",
    note: "Page reachability only. No audio is recorded, stored or transcribed.",
  },
];

/* ---------------------------------------------------------------- */
/* Authorization-gated feeds (Class C)                               */
/* ---------------------------------------------------------------- */

export const ATL_GATED_FEEDS = [
  {
    id: "network_feed",
    name: "Operator IT network, identity and audit-log metadata",
    class: "C",
    status: "NOT_DEPLOYED",
    requires: "DOA CIO authorization; HR/Legal for identity data",
    resolves: "M01, M02, M04, M05, M06, M07, M11, M12, M13, M15, M17, M22, M24, M25",
    note: "Scope: flow, DNS, proxy, authentication, DLP and audit-log metadata. No packet content, no admin protocol access.",
  },
  {
    id: "badge_feed",
    name: "Badge and access event metadata",
    class: "C",
    status: "NOT_DEPLOYED",
    requires: "DOA Security + HR/Legal authorization",
    resolves: "M10, M13, M15, M17, M22",
    note: "Event-level access metadata only. No alarm-point maps, reader coordinates or personal files.",
  },
  {
    id: "sacs_feed",
    name: "SACS alarm and access-control events",
    class: "C",
    status: "NOT_DEPLOYED",
    requires: "DOA Security + TSA (ASP-adjacent) authorization",
    resolves: "M10",
    note: "Event metadata only. SACS topology, alarm-point coordinates and reader placement remain UNRESOLVED.",
  },
  {
    id: "cctv_feed",
    name: "CCTV health and management-log metadata",
    class: "C",
    status: "NOT_DEPLOYED",
    requires: "DOA Security authorization",
    resolves: "M11",
    note: "Health and management-log metadata only. Camera coverage maps, live video and AI model versions remain UNRESOLVED.",
  },
  {
    id: "scada_feed",
    name: "SCADA / OT telemetry and change logs",
    class: "C",
    status: "NOT_DEPLOYED",
    requires: "DOA Facilities + operator authorization",
    resolves: "M03",
    note: "Event and change-log metadata only. Setpoints, register maps and OT/IT boundary design remain UNRESOLVED.",
  },
  {
    id: "bhs_feed",
    name: "BHS conveyor telemetry",
    class: "C",
    status: "NOT_DEPLOYED",
    requires: "DOA Operations + contractor authorization",
    resolves: "None of the 25 indicators directly; operational context for L3 only",
    note: "No FBI indicator is resolved by BHS telemetry alone. Not deployed.",
  },
];

/* ---------------------------------------------------------------- */
/* Records ledger (Class B) - nothing is submitted by this module    */
/* ---------------------------------------------------------------- */

export const ATL_RECORDS_LEDGER = {
  version: "atl.records.ledger/1",
  status: "NOT_SUBMITTED",
  submitted_by_this_deployment: false,
  note: "No records request is recorded as submitted by this deployment. The tenant sends the request. This ledger tracks dates and findings after the tenant records a submission. Contacts below are prompt-supplied and not re-verified by this build; verify them before use.",
  act: "Georgia Open Records Act (O.C.G.A. sec. 50-18-70 et seq.): production within three business days, or a written response with an anticipated date; a denial must state the legal authority for withholding. Redaction itself is a finding.",
  contacts: [
    { label: "DOA Open Records (email)", value: "openrecords-aviation@atlantaga.gov", verified: false },
    { label: "ATL 311 open-records portal (email)", value: "openrecordsatl@atl.com", verified: false },
    { label: "Phone", value: "404-215-6379", verified: false },
    { label: "eFax", value: "404-546-1042", verified: false },
    { label: "U.S. mail", value: "P.O. Box 162768, Atlanta, GA 30321", verified: false },
  ],
  items: [
    { id: "R1", target: "Monthly aircraft operations and passenger enplanements, most recent 24 months, by carrier where available", status: "NOT_SUBMITTED", submitted: null, due: null, response: null, redaction_finding: null },
    { id: "R2", target: "ATLNext capital project status (Concourse D widening, South Parking Deck, Plane Train vehicle/tunnel, CPTC elevator/escalator)", status: "NOT_SUBMITTED", submitted: null, due: null, response: null, redaction_finding: null },
    { id: "R3", target: "Aggregate security-system maintenance work-order counts, 12 months, by category (access control, CCTV, perimeter) - counts only, no device-level detail", status: "NOT_SUBMITTED", submitted: null, due: null, response: null, redaction_finding: null },
    { id: "R4", target: "Most recent Annual Comprehensive Financial Report (ACFR) and capital budget attachments", status: "NOT_SUBMITTED", submitted: null, due: null, response: null, redaction_finding: null },
    { id: "R5", target: "Aggregate incident counts, after-action status and vendor/contract audit reports (redacted where security-relevant)", status: "NOT_SUBMITTED", submitted: null, due: null, response: null, redaction_finding: null },
  ],
};

/* ---------------------------------------------------------------- */
/* Operational context events - prompt-supplied, not re-verified     */
/* ---------------------------------------------------------------- */

export const ATL_CONTEXT_EVENTS = [
  {
    id: "E1",
    title: "Nov 2026 Delta weight-and-balance automation failure",
    context: "Prompt-supplied: manual calculations slowed departures at the ATL hub; most delays attributed to the automation failure, the rest to weather.",
    detected_by: "live_traffic + runway_status delay signature",
    limit: "Root cause is airline-internal. Needs airline or operator records; no sensor resolves it.",
  },
  {
    id: "E2",
    title: "Dec 4, 2026 low-visibility ground stop",
    context: "Prompt-supplied: ATL-bound ground stop with extended delays.",
    detected_by: "weather + runway_status + live_traffic",
    limit: "Public feeds detect the signature. The order record belongs to FAA/ATL.",
  },
  {
    id: "E3",
    title: "Nov 13, 2026 national ground stop (FAA telecom)",
    context: "Prompt-supplied: connection flood on the FAA telecom network; ATL-side delays.",
    detected_by: "runway_status + live_traffic",
    limit: "Root cause is FAA-side and outside any airport sensor.",
  },
  {
    id: "E4",
    title: "FAA-flagged ATL collision hot spots",
    context: "Prompt-supplied: two locations between parallel runways with a short hold line and tilted hold bar.",
    detected_by: "airfield_geometry + runway_status context",
    limit: "The safety finding is FAA-documented. No hold-line geometry is collected here.",
  },
  {
    id: "E5",
    title: "Jul 27, 2026 runway-safety near-miss",
    context: "Prompt-supplied: two Delta aircraft; renewed scrutiny of surface-movement safety.",
    detected_by: "live_traffic + runway_status signature",
    limit: "Investigation record belongs to NTSB/FAA.",
  },
  {
    id: "E6",
    title: "RCC O&M oversight gap (City Auditor, Feb 5, 2026)",
    context: "Prompt-supplied: audit found Aviation staff lack independent read-only access to the contractor work-order system.",
    detected_by: "records_ledger (R5) and a future authorized read-only connector",
    limit: "Records-process finding. It closes only through the records path or authorized access.",
  },
];

/* ---------------------------------------------------------------- */
/* Upgrade stack disposition and Monday actions                      */
/* ---------------------------------------------------------------- */

export const ATL_UPGRADE_DISPOSITION = [
  ["Sensor-plane telemetry histograms (p50/p95/p99, provenance hashes)", "BOUNDED - per-sensor state, latency, checked_at and provenance hash are measured for this server and the public probes. Histogram buckets are not deployed. No ATL sensor data."],
  ["Records ledger", "DEPLOYED as NOT_SUBMITTED. No request is sent automatically. Tracks 3-business-day due dates and a redaction finding per item."],
  ["Authorization-gated connectors", "SPEC-READY - NOT_DEPLOYED. Six feeds wait for operator endpoint, schema, authentication, retention and written scope. No reverse engineering of admin protocols."],
  ["FEC families (LDPC / Polar / RS / Turbo)", "NOT ON THE CRITICAL PATH. The existing LDPC(512,256) round trip is kept for frame sealing. Public-feed latency is HTTP queueing, not link bit errors. No new FEC family is deployed."],
  ["'100% full operation', 'institutional-grade', 'max ceiling', 'certified Tier 1'", "NOT CLAIMED. No artifact supports it. 16 indicators are authorization-gated; 9 are unresolved by design. No sensor plane closes the protected classes."],
  ["REA (reverse engineering)", "OWN CODE ONLY. Legitimate only against code we own (integrity-desk-readonly), to audit data provenance and catch fabrication. Not against ATL endpoints. No admin protocol workaround."],
];

export const ATL_MONDAY_ACTIONS = [
  "1. Public-surface feeds: 7 tracked. Live keyless feeds report FRESH; gated or missing feeds report ACCESS_GATED, UNAVAILABLE or DEGRADED. No fabricated reading.",
  "2. Render statuses in tab 12 with freshness, provenance and confidence: Indicators, Sensors and Research panels.",
  "3. Render all Class C/D feeds as NOT_DEPLOYED - authorization required. Keep it that way until written authorization exists.",
  "4. Records ledger: NOT_SUBMITTED. The tenant sends the letter to DOA Open Records. Track the 3-business-day due date and record any redaction as a finding. Verify the contact first.",
  "5. Class C feed request: scope letter with exact fields, retention days, no PII, read-only, secret stored by name only, audit logs, immediate revocation. No admin protocol access.",
  "6. REA on our own dashboard code only: audit provenance and fabrication. Never point it at ATL systems.",
];

/* ---------------------------------------------------------------- */
/* Per-indicator lawful resolution (all 25)                          */
/* ---------------------------------------------------------------- */

const AUTH = "NOT_DEPLOYED_AUTHORIZATION_REQUIRED";
const UNRES = "UNRESOLVED_BY_DESIGN";

const INDICATOR_COVERAGE = {
  M01: { class: "C", secondary: [], state: AUTH, gated: ["network_feed"], resolves_via: "Scoped read-only network metadata from DOA CIO: flow, DNS and proxy records with an egress baseline.", public_context: "Weather, NAS status and live traffic give operational baselines only.", action: "Request DOA CIO network metadata authorization." },
  M02: { class: "C", secondary: [], state: AUTH, gated: ["network_feed"], resolves_via: "Web-tier access and egress logs from DOA CIO for public-facing information services only.", public_context: "The source-authority check tests page reachability; it does not detect exfiltration.", action: "Request DOA CIO web-tier metadata authorization." },
  M03: { class: "C", secondary: [], state: AUTH, gated: ["scada_feed", "network_feed"], resolves_via: "OT historian export and conduit logs from DOA Facilities and the operator at component-class level.", public_context: "Public EPD air permits and the ACFR give aggregate power context.", action: "Request DOA Facilities + operator read-only OT metadata; setpoints stay out of scope." },
  M04: { class: "C", secondary: [], state: AUTH, gated: ["network_feed"], resolves_via: "Document and DLP transfer records from DOA CIO and Legal.", public_context: "The M04 live channel checks public authority URL reachability, not document movement.", action: "Request DLP transfer metadata; keep the own-chain reachability check separate." },
  M05: { class: "C", secondary: [], state: AUTH, gated: ["network_feed"], resolves_via: "Approved port/protocol baseline and configuration metadata from DOA CIO.", public_context: "No public host inventory exists.", action: "Request DOA CIO configuration-baseline metadata." },
  M06: { class: "C", secondary: [], state: AUTH, gated: ["network_feed"], resolves_via: "Network flow records for beacon candidates from DOA CIO.", public_context: "Public ADS-B aircraft are not host network traffic.", action: "Request DOA CIO flow metadata authorization." },
  M07: { class: "C", secondary: [], state: AUTH, gated: ["network_feed"], resolves_via: "Privileged-account and VPN/PAM egress logs from DOA CIO; HR/Legal for identity data.", public_context: "No public identity or egress data exists.", action: "Request DOA CIO + HR/Legal scoped metadata." },
  M08: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor plane. An authorised operator insider-threat program with legal/HR authority handles reports; this tab collects none.", public_context: "None.", unresolved: "Financial status, lifestyle and income are personal data and are not observed.", action: "No sensor action; leave unresolved." },
  M09: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor. Foreign-contact reporting through an authorised CI program only.", public_context: "None.", unresolved: "Personal contacts and affiliations are not collected.", action: "No sensor action; leave unresolved." },
  M10: { class: "C", secondary: ["B"], state: AUTH, gated: ["badge_feed", "sacs_feed"], resolves_via: "Access-denial events from DOA Security badge and SACS event metadata; event level, not alarm-point maps.", records: "DOA Open Records R5: aggregate denied-access or incident counts, not device-level.", public_context: "No badge or SACS data is public.", action: "Request DOA Security + HR/Legal authorization; file records item R5." },
  M11: { class: "C", secondary: [], state: AUTH, gated: ["network_feed", "cctv_feed"], resolves_via: "Operator audit-log and log-management metadata from DOA CIO; CCTV management logs from DOA Security.", public_context: "M11's live channel measures this dossier's own SHA-256/LDPC/ML-DSA-65 chain; it does not observe ATL audit logs.", action: "Request DOA CIO + DOA Security log-integrity metadata." },
  M12: { class: "C", secondary: [], state: AUTH, gated: ["network_feed"], resolves_via: "Repository access and DLP volume metadata from DOA CIO; HR/Legal for identity data.", records: "DOA Open Records R5: aggregate DLP or removable-media counts.", public_context: "No file content is public or collected.", action: "Request DOA CIO DLP and repository metadata authorization." },
  M13: { class: "C", secondary: ["B"], state: AUTH, gated: ["badge_feed", "network_feed"], resolves_via: "After-hours badge events (DOA Security) and VPN/remote-access metadata (DOA CIO), with HR/Legal.", records: "DOA Open Records R5: aggregate after-hours incident counts.", public_context: "Live traffic and NAS status show irregular operations, not staff identity.", action: "Request DOA Security + CIO + HR/Legal scoped metadata." },
  M14: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor. CI reporting channel and CI awareness training only.", records: "DOA Open Records R5: aggregate incident counts and after-action status, not identities.", public_context: "None.", unresolved: "Elicitation attempts are reported by people; no public feed observes them.", action: "No sensor action; use authorised CI reporting." },
  M15: { class: "C", secondary: ["B"], state: AUTH, gated: ["network_feed", "badge_feed"], resolves_via: "DLP and removal-audit metadata (DOA CIO) and removal-zone badge events (DOA Security).", records: "DOA Open Records R5: aggregate removal incidents.", public_context: "TSA ASP content is not present to remove and is not requested.", action: "Request DOA CIO + Security scoped metadata." },
  M16: { class: "E", secondary: ["B"], state: UNRES, gated: [], resolves_via: "No sensor. Authorised reporting and spill-response program; aggregate records only.", records: "DOA Open Records R5: aggregate spill reports and after-action status.", public_context: "None.", unresolved: "Individual handling events are not observable from public feeds or a lawful sensor plane.", action: "No sensor action; file aggregate records item R5." },
  M17: { class: "C", secondary: ["B"], state: AUTH, gated: ["badge_feed", "network_feed"], resolves_via: "Access-request and role-change metadata from DOA Security and HR/Legal.", records: "DOA Open Records R5: aggregate access recertification counts.", public_context: "Role details are internal.", action: "Request DOA Security + HR/Legal authorization." },
  M18: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor. CI reporting and continuous evaluation under an authorised program only.", public_context: "None.", unresolved: "Contacts and affiliations are personal and are not collected.", action: "No sensor action; leave unresolved." },
  M19: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor. Travel reporting under an authorised personnel-security program only.", public_context: "None.", unresolved: "Travel records are not collected.", action: "No sensor action; leave unresolved." },
  M20: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor. Reporting channel and insider-threat program only.", public_context: "None.", unresolved: "Personal circumstances are not collected.", action: "No sensor action; leave unresolved." },
  M21: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor. Operator TSCM inspection program only.", public_context: "None.", unresolved: "Room-level TSCM findings and accredited-space detail are internal.", action: "No sensor action; leave unresolved." },
  M22: { class: "C", secondary: [], state: AUTH, gated: ["badge_feed", "network_feed"], resolves_via: "Badge access events (DOA Security) and device-control metadata (DOA CIO).", public_context: "No room locations or device policy are public.", action: "Request DOA Security + CIO authorization." },
  M23: { class: "E", secondary: [], state: UNRES, gated: [], resolves_via: "No sensor. HR, insider-threat program and employee support only.", public_context: "None.", unresolved: "Individual behavioral data is not collected.", action: "No sensor action; leave unresolved." },
  M24: { class: "C", secondary: ["B"], state: AUTH, gated: ["network_feed"], resolves_via: "Repository search and web-browsing metadata from DOA CIO.", records: "DOA Open Records R5: aggregate log-review findings.", public_context: "No content is collected.", action: "Request DOA CIO repository metadata authorization." },
  M25: { class: "C", secondary: ["B"], state: AUTH, gated: ["network_feed"], resolves_via: "Authentication-failure metadata from DOA CIO.", records: "DOA Open Records R5: aggregate authentication-failure counts.", public_context: "No account detail is public.", action: "Request DOA CIO authentication metadata authorization." },
};

export const ATL_INDICATOR_COVERAGE = Object.fromEntries(
  Object.entries(INDICATOR_COVERAGE).map(([code, row]) => [
    code,
    {
      ...row,
      version: ATL_LAWFUL_VERSION,
      records: row.records ?? null,
      unresolved: row.unresolved ?? null,
      workaround: row.workaround ?? null,
    },
  ]),
);

export function indicatorCoverage(code) {
  const row = ATL_INDICATOR_COVERAGE[code];
  return row ? { ...row } : null;
}

export function coverageSummary() {
  const rows = Object.values(ATL_INDICATOR_COVERAGE);
  const count = (cls) => rows.filter((row) => row.class === cls).length;
  const gated = ATL_GATED_FEEDS.length;
  return {
    indicators: rows.length,
    class_a_resolved: rows.filter((row) => row.class === "A").length,
    class_b_only: rows.filter((row) => row.class === "B").length,
    records_context: rows.filter((row) => (row.secondary ?? []).includes("B")).length,
    authorization_required: count("C"),
    unresolved_by_design: count("E"),
    class_d_resolved: rows.filter((row) => row.class === "D").length,
    gated_feeds: gated,
    gated_deployed: 0,
    public_feeds: ATL_PUBLIC_FEEDS.length,
    records_total: ATL_RECORDS_LEDGER.items.length,
    records_submitted: ATL_RECORDS_LEDGER.items.filter((item) => item.status !== "NOT_SUBMITTED").length,
    atl_systems_observed: false,
    non_public_lane: "NOT_COLLECTED",
  };
}

/* ---------------------------------------------------------------- */
/* Research items W13-W18 (additive)                                 */
/* ---------------------------------------------------------------- */

export const ATL_LAWFUL_RESEARCH = [
  {
    id: "W13",
    title: "Public-surface sensor plane (keyless)",
    body: "Poll seven public feeds with no key: KATL METAR, FAA NAS status (ATL filter), ATL ArcGIS ATL_Airport, named utility layers, ATL monthly traffic page, raced ADS-B (adsb.lol, adsb.fi) with OpenSky fallback, and the LiveATC public page. Each feed reports FRESH, ACCESS_GATED, UNAVAILABLE, DEGRADED or PENDING. No page is bypassed. No ATL operational system is contacted.",
    sources: [],
  },
  {
    id: "W14",
    title: "Lawful resolution matrix for all 25 indicators",
    body: "Class A public feeds resolve operational context only: 0 of the 25 indicators. Class B records yield aggregate context for 7 indicators, never device-level detail. 16 indicators need a scoped read-only operator feed (Class C) and stay NOT_DEPLOYED. 9 are UNRESOLVED by design (Class E) because no sensor plane can lawfully observe them. The matrix is shown in the 25 INDICATORS and SENSORS panels.",
    sources: [],
  },
  {
    id: "W15",
    title: "Georgia Open Records ledger",
    body: "Five record items (R1-R5): monthly traffic, ATLNext capital status, aggregate security maintenance counts, the ACFR and aggregate incident/audit status. The ledger starts NOT_SUBMITTED. The tenant sends the request. Track the three-business-day due date and record redaction as a finding. Contacts are prompt-supplied and must be verified first.",
    sources: [],
  },
  {
    id: "W16",
    title: "Authorization-gated connectors (NOT_DEPLOYED)",
    body: "Six operator feeds: network and audit metadata, badge events, SACS events, CCTV management logs, SCADA/OT change logs and BHS telemetry. Each needs a written scope: exact fields, retention days, no PII, read-only, audit logs, credential stored by name only, immediate revocation. Until then each row stays NOT_DEPLOYED - authorization required. No admin protocol reverse engineering.",
    sources: [],
  },
  {
    id: "W17",
    title: "Upgrade stack disposition and REA boundary",
    body: "Records ledger deployed; public feeds probed; gated connectors spec-ready only. FEC families (LDPC, Polar, RS, Turbo) are not on the critical path for an HTTP polling plane. '100% full operation', 'Tier 1' and 'max ceiling' are not claimed. REA is legitimate only against code we own (this dashboard) to audit provenance and catch fabrication; it is never pointed at ATL endpoints.",
    sources: [],
  },
  {
    id: "W18",
    title: "Workaround for gated or missing public feeds",
    body: "When a public feed is blocked (HTTP 401/403), missing (JSON error) or unreachable, show the true state and use a lawful alternative: an official keyless endpoint (FAA NAS status instead of keyed NOTAM), a records request (ATL monthly traffic via R1), or an operator-supplied endpoint. Never bypass a bot challenge, never reuse a credential, never fabricate a reading.",
    sources: [],
  },
];

/* ---------------------------------------------------------------- */
/* Public feed probes (real network calls, cached 60 s)              */
/* ---------------------------------------------------------------- */

const FEED_CACHE_MS = 60000;
const PROBE_TIMEOUT_MS = 6000;
const FEED_GLOBAL_KEY = "__atlPublicFeeds";

function feedStore() {
  if (!globalThis[FEED_GLOBAL_KEY]) {
    globalThis[FEED_GLOBAL_KEY] = {
      at: 0,
      checked_at: null,
      rows: [],
      in_flight: null,
      last_live_traffic: null,
    };
  }
  return globalThis[FEED_GLOBAL_KEY];
}

function feedHeaders(accept, extra = {}) {
  return {
    accept,
    "user-agent": "OmegaIntegrityDesk/2.0 (ATL public-surface check; no auth)",
    ...extra,
  };
}

async function request(url, { accept = "application/json, text/plain, */*", headers = {}, method = "GET" } = {}) {
  return fetch(url, {
    method,
    redirect: "follow",
    headers: feedHeaders(accept, headers),
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
  });
}

function failed(error) {
  const detail = String(error?.message ?? error?.name ?? error).slice(0, 180);
  return { status: "UNREACHABLE", latency_ms: null, summary_text: `Probe failed: ${detail}`, reading: null, error: detail };
}

function httpFailure(status, latency_ms, label) {
  if (status === 401 || status === 403) {
    return { status: "ACCESS_GATED", latency_ms, summary_text: `${label} returned HTTP ${status}: the publisher blocks automated clients. Not bypassed.`, reading: null, error: `HTTP ${status}` };
  }
  return { status: "UNREACHABLE", latency_ms, summary_text: `${label} returned HTTP ${status}.`, reading: null, error: `HTTP ${status}` };
}

async function probeWeather() {
  const started = performance.now();
  try {
    const res = await request("https://aviationweather.gov/api/data/metar?ids=KATL&format=json", { accept: "application/json" });
    const latency_ms = Math.round(performance.now() - started);
    if (!res.ok) return httpFailure(res.status, latency_ms, "aviationweather.gov");
    const data = await res.json();
    const metar = Array.isArray(data) ? data[0] : data?.metar ?? data;
    if (!metar || typeof metar !== "object") {
      return { status: "DEGRADED", latency_ms, summary_text: "The weather response carried no KATL METAR record.", reading: null, error: null };
    }
    const clouds = Array.isArray(metar.clouds) ? metar.clouds : [];
    const ceiling = clouds.find((layer) => (layer.cover === "BKN" || layer.cover === "OVC") && Number.isFinite(layer.base));
    const reading = {
      station: metar.icaoId ?? "KATL",
      flight_category: metar.fltCat ?? "UNKNOWN",
      wind_dir_deg: metar.wdir ?? null,
      wind_kt: metar.wspd ?? null,
      visibility_sm: metar.visib ?? null,
      ceiling_ft: ceiling?.base ?? null,
      weather: metar.wxString ?? null,
      temp_c: metar.temp ?? null,
      observed_at: metar.reportTime ?? null,
    };
    const summary_text = `${reading.station} ${reading.flight_category} - wind ${reading.wind_dir_deg ?? "calm"} deg ${reading.wind_kt ?? "0"} kt, visibility ${reading.visibility_sm ?? "n/a"} sm, ceiling ${reading.ceiling_ft ?? "none reported"} ft${reading.weather ? `, ${reading.weather}` : ""}; observed ${reading.observed_at ?? "n/a"}.`;
    return { status: "FRESH", latency_ms, summary_text, reading, error: null };
  } catch (error) {
    return failed(error);
  }
}

async function probeRunwayStatus() {
  const started = performance.now();
  try {
    const res = await request("https://nasstatus.faa.gov/api/airport-status-information", { accept: "application/xml, text/xml, */*" });
    const latency_ms = Math.round(performance.now() - started);
    if (!res.ok) return httpFailure(res.status, latency_ms, "FAA NAS status");
    const xml = await res.text();
    const update = (xml.match(/<Update_Time>([\s\S]*?)<\/Update_Time>/) || [])[1]?.trim() ?? null;
    const atlEvents = [...xml.matchAll(/<ARPT>\s*ATL\s*<\/ARPT>/g)].map((match) => {
      const around = xml.slice(Math.max(0, match.index - 140), Math.min(xml.length, match.index + 520));
      const reason = (around.match(/<Reason>([\s\S]*?)<\/Reason>/) || [])[1]?.replace(/\s+/g, " ").trim() ?? null;
      const avg = (around.match(/<Avg>([\s\S]*?)<\/Avg>/) || [])[1]?.trim() ?? null;
      const max = (around.match(/<Max>([\s\S]*?)<\/Max>/) || [])[1]?.trim() ?? null;
      return { reason, avg, max };
    });
    const reading = { update_time: update, atl_event_count: atlEvents.length, atl_events: atlEvents.slice(0, 5), source_note: "FAA NAS status API, ARPT=ATL filter. NOTAM API is keyed and not configured." };
    const summary_text = atlEvents.length
      ? `ATL has ${atlEvents.length} listed event(s): ${atlEvents.map((event) => event.reason ?? "delay/closure").join(" | ")}. FAA update: ${update ?? "n/a"}.`
      : `No ATL ground stop, ground delay, arrival/departure delay or airport closure is listed. FAA update: ${update ?? "n/a"}.`;
    return { status: "FRESH", latency_ms, summary_text, reading, error: null };
  } catch (error) {
    return failed(error);
  }
}

async function probeAirfieldGeometry() {
  const started = performance.now();
  try {
    const serviceUrl = "https://services2.arcgis.com/VNo0ht0YPXJoI4oE/arcgis/rest/services/ATL_Airport/FeatureServer?f=json";
    const res = await request(serviceUrl, { accept: "application/json" });
    const latency_ms = Math.round(performance.now() - started);
    if (!res.ok) return httpFailure(res.status, latency_ms, "ATL ArcGIS service");
    const service = await res.json();
    if (service?.error) {
      return { status: "UNAVAILABLE", latency_ms, summary_text: `ArcGIS returned error ${service.error.code}: ${service.error.message}.`, reading: null, error: service.error.message ?? "ArcGIS error" };
    }
    const layer = Array.isArray(service.layers) ? service.layers[0] : null;
    let featureCount = null;
    if (layer?.id !== undefined) {
      try {
        const countRes = await request(`https://services2.arcgis.com/VNo0ht0YPXJoI4oE/arcgis/rest/services/ATL_Airport/FeatureServer/${layer.id}/query?where=1%3D1&returnCountOnly=true&f=json`, { accept: "application/json" });
        if (countRes.ok) {
          const countJson = await countRes.json();
          if (Number.isFinite(countJson?.count)) featureCount = countJson.count;
        }
      } catch {
        /* service metadata is still usable */
      }
    }
    const reading = {
      service: "ATL_Airport",
      version: service.currentVersion ?? null,
      layer: layer?.name ?? null,
      geometry_type: layer?.geometryType ?? null,
      feature_count: featureCount,
      max_record_count: service.maxRecordCount ?? null,
      layer_count: Array.isArray(service.layers) ? service.layers.length : 0,
      query_formats: service.supportedQueryFormats ?? null,
    };
    const summary_text = `ArcGIS ATL_Airport FeatureServer v${reading.version ?? "?"} - ${reading.layer_count} layer(s)${layer ? `, layer "${layer.name}" (${String(layer.geometryType ?? "unknown").replace("esriGeometry", "")})` : ""}${featureCount !== null ? `, ${featureCount} feature(s)` : ""}, maxRecordCount ${reading.max_record_count ?? "?"}.`;
    return { status: "FRESH", latency_ms, summary_text, reading, error: null };
  } catch (error) {
    return failed(error);
  }
}

async function probeUtilityLayers() {
  const started = performance.now();
  const names = ["ATL_Airport_Utilities", "Atlanta_Hartsfield_Web_Map_WFL1", "FAA_NAS_Airports"];
  const base = "https://services2.arcgis.com/VNo0ht0YPXJoI4oE/arcgis/rest/services";
  const results = await Promise.all(
    names.map(async (name) => {
      for (const type of ["FeatureServer", "MapServer"]) {
        try {
          const res = await request(`${base}/${name}/${type}?f=json`, { accept: "application/json" });
          if (!res.ok) continue;
          const json = await res.json();
          if (!json?.error) return { name, type, found: true };
        } catch {
          /* try the next service type */
        }
      }
      return { name, found: false };
    }),
  );
  const latency_ms = Math.round(performance.now() - started);
  const found = results.filter((row) => row.found);
  if (!found.length) {
    return {
      status: "UNAVAILABLE",
      latency_ms,
      summary_text: `None of the named layers (${names.join(", ")}) is present in the public ArcGIS org. Verify the layer name with the operator; no layer is invented.`,
      reading: { checked: names, found: [] },
      error: "Named layers not found",
    };
  }
  return {
    status: "FRESH",
    latency_ms,
    summary_text: `Found ${found.map((row) => `${row.name} (${row.type})`).join(", ")}.`,
    reading: { checked: names, found },
    error: null,
  };
}

async function probeTrafficMonthly() {
  const started = performance.now();
  try {
    const res = await request("https://www.atl.com/about-atl/airport-traffic/", { accept: "text/html, */*", headers: { range: "bytes=0-1023" } });
    const latency_ms = Math.round(performance.now() - started);
    try {
      await res.body?.cancel();
    } catch {
      /* body already closed */
    }
    if (res.status === 401 || res.status === 403) {
      return {
        status: "ACCESS_GATED",
        latency_ms,
        summary_text: `atl.com returned HTTP ${res.status} (publisher bot rule). Monthly report PDFs are not reachable from this host. Use records item R1 or an operator-supplied link; do not bypass.`,
        reading: null,
        error: `HTTP ${res.status}`,
      };
    }
    if (!res.ok) return httpFailure(res.status, latency_ms, "atl.com traffic page");
    return {
      status: "DEGRADED",
      latency_ms,
      summary_text: "ATL traffic page is reachable. The monthly PDF index is not parsed in this build, so no traffic numbers are claimed.",
      reading: null,
      error: null,
    };
  } catch (error) {
    return failed(error);
  }
}

async function probeLiveTraffic() {
  const started = performance.now();
  const errors = [];
  const attempt = async (label, url, extract) => {
    const res = await request(url, { accept: "application/json" });
    if (!res.ok) throw new Error(`${label} HTTP ${res.status}`);
    const data = await res.json();
    const reading = extract(data);
    if (!reading || !Number.isFinite(reading.aircraft_count)) throw new Error(`${label} returned no aircraft list`);
    return { source: label, reading: { ...reading, source: label } };
  };
  const raced = await Promise.any([
    attempt("adsb.lol", "https://api.adsb.lol/v2/point/33.64/-84.43/40", (data) => {
      const count = Array.isArray(data?.ac) ? data.ac.length : null;
      const stamp = data?.now ?? data?.ctime ?? null;
      return { aircraft_count: count, observed_at: stamp ? new Date(stamp).toISOString() : new Date().toISOString(), radius_nm: 40, center: "33.64, -84.43" };
    }),
    attempt("adsb.fi", "https://opendata.adsb.fi/api/v2/lat/33.64/lon/-84.43/dist/40", (data) => {
      const count = Array.isArray(data?.aircraft) ? data.aircraft.length : null;
      const stamp = data?.now ? data.now * 1000 : null;
      return { aircraft_count: count, observed_at: stamp ? new Date(stamp).toISOString() : new Date().toISOString(), radius_nm: 40, center: "33.64, -84.43" };
    }),
  ]).catch(() => null);
  let picked = raced;
  if (!picked) {
    errors.push("adsb.lol/adsb.fi failed");
    try {
      picked = await attempt("OpenSky", "https://opensky-network.org/api/states/all?lamin=33.4&lomin=-84.7&lamax=33.8&lomax=-84.2", (data) => {
        const count = Array.isArray(data?.states) ? data.states.length : null;
        const stamp = Number.isFinite(data?.time) ? data.time * 1000 : null;
        return { aircraft_count: count, observed_at: stamp ? new Date(stamp).toISOString() : new Date().toISOString(), bounds: "33.4,-84.7,33.8,-84.2" };
      });
    } catch (error) {
      errors.push(`OpenSky: ${String(error?.message ?? error).slice(0, 80)}`);
    }
  }
  const latency_ms = Math.round(performance.now() - started);
  if (!picked) {
    const detail = errors.join("; ") || "no ADS-B source answered";
    return { status: "UNREACHABLE", latency_ms, summary_text: `All live traffic sources failed (${detail}). No snapshot is shown.`, reading: null, error: detail };
  }
  const reading = picked.reading;
  const summary_text = `${reading.aircraft_count} aircraft within ${reading.radius_nm ?? "the"} ${reading.radius_nm ? "nm" : "bounding box"} of ATL; source ${reading.source} (public ADS-B, raced). Observed ${reading.observed_at}.`;
  return { status: "FRESH", latency_ms, summary_text, reading, error: null };
}

async function probeAtcAudio() {
  const started = performance.now();
  try {
    const res = await request("https://www.liveatc.net/search/?icao=KATL", { accept: "text/html, */*", headers: { range: "bytes=0-1023" } });
    const latency_ms = Math.round(performance.now() - started);
    try {
      await res.body?.cancel();
    } catch {
      /* body already closed */
    }
    if (res.status === 401 || res.status === 403) {
      return { status: "ACCESS_GATED", latency_ms, summary_text: `LiveATC returned HTTP ${res.status} to this host. Page only; audio is not ingested or transcribed. Not bypassed.`, reading: null, error: `HTTP ${res.status}` };
    }
    if (!res.ok) return httpFailure(res.status, latency_ms, "LiveATC");
    return { status: "DEGRADED", latency_ms, summary_text: "LiveATC KATL page is reachable. Audio is not ingested or transcribed by this tab.", reading: null, error: null };
  } catch (error) {
    return failed(error);
  }
}

const FEED_PROBES = {
  weather: probeWeather,
  runway_status: probeRunwayStatus,
  airfield_geometry: probeAirfieldGeometry,
  utility_layers: probeUtilityLayers,
  traffic_monthly: probeTrafficMonthly,
  live_traffic: probeLiveTraffic,
  atc_audio: probeAtcAudio,
};

function pendingRow(feed) {
  return {
    ...feed,
    status: "PENDING",
    latency_ms: null,
    summary_text: "First public-surface check is pending.",
    reading: null,
    checked_at: null,
    error: null,
  };
}

export function publicFeedsSnapshot() {
  const store = feedStore();
  const rows = ATL_PUBLIC_FEEDS.map((feed) => {
    const live = store.rows.find((row) => row.id === feed.id);
    return live ? { ...feed, ...live, ...feed, checked_at: live.checked_at } : pendingRow(feed);
  });
  const statuses = Object.fromEntries(rows.map((row) => [row.id, row.status]));
  const fresh = rows.filter((row) => row.status === "FRESH").length;
  const gated = rows.filter((row) => row.status === "ACCESS_GATED").length;
  const unavailable = rows.filter((row) => row.status === "UNAVAILABLE" || row.status === "UNREACHABLE" || row.status === "DEGRADED").length;
  const pending = rows.filter((row) => row.status === "PENDING").length;
  return {
    state: pending === rows.length ? "PENDING" : fresh === rows.length ? "READY" : fresh > 0 ? "PARTIAL" : "NO_LIVE_FEEDS",
    total: rows.length,
    fresh,
    gated,
    unavailable,
    pending,
    checked_at: store.checked_at,
    rows,
  };
}

export function publicSurfaceSummary() {
  const snap = publicFeedsSnapshot();
  return {
    state: snap.state,
    total: snap.total,
    fresh: snap.fresh,
    gated: snap.gated,
    unavailable: snap.unavailable,
    pending: snap.pending,
    checked_at: snap.checked_at,
    statuses: Object.fromEntries(snap.rows.map((row) => [row.id, row.status])),
  };
}

export async function refreshPublicFeeds(force = false) {
  const store = feedStore();
  if (!force && store.at && Date.now() - store.at < FEED_CACHE_MS) return publicFeedsSnapshot();
  if (store.in_flight) return store.in_flight;
  store.in_flight = (async () => {
    const checked_at = new Date().toISOString();
    const rows = await Promise.all(
      ATL_PUBLIC_FEEDS.map(async (feed) => {
        let result;
        try {
          result = await FEED_PROBES[feed.id](feed);
        } catch (error) {
          result = failed(error);
        }
        if (feed.id === "live_traffic") {
          if (result.status === "FRESH" && result.reading) {
            store.last_live_traffic = { result, at: Date.now() };
          } else if (store.last_live_traffic && Date.now() - store.last_live_traffic.at <= 90000) {
            const good = store.last_live_traffic.result;
            result = {
              ...result,
              status: "DEGRADED",
              summary_text: `Last-good snapshot for up to 90 s: ${good.summary_text} Live sources failed on this check.`,
              reading: good.reading,
            };
          }
        }
        return {
          id: feed.id,
          status: result.status,
          latency_ms: result.latency_ms ?? null,
          summary_text: result.summary_text ?? "",
          reading: result.reading ?? null,
          error: result.error ?? null,
          checked_at,
        };
      }),
    );
    store.rows = rows;
    store.checked_at = checked_at;
    store.at = Date.now();
    return publicFeedsSnapshot();
  })().finally(() => {
    store.in_flight = null;
  });
  return store.in_flight;
}

export async function warmPublicFeeds(maxMs = 2500) {
  let timer = null;
  try {
    await Promise.race([
      refreshPublicFeeds().catch(() => null),
      new Promise((resolve) => {
        timer = setTimeout(resolve, maxMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function lawfulCoveragePayload() {
  return {
    version: ATL_LAWFUL_VERSION,
    note: ATL_LAWFUL_NOTE,
    scope: ATL_LAWFUL_SCOPE,
    classes: ATL_COVERAGE_CLASSES,
    feeds: publicFeedsSnapshot().rows,
    public_surface: publicSurfaceSummary(),
    gated_feeds: ATL_GATED_FEEDS,
    indicator_coverage: ATL_INDICATOR_COVERAGE,
    summary: coverageSummary(),
    ledger: ATL_RECORDS_LEDGER,
    events: ATL_CONTEXT_EVENTS,
    upgrade: ATL_UPGRADE_DISPOSITION,
    actions: ATL_MONDAY_ACTIONS,
  };
}
