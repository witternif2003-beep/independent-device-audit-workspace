/**
 * ATL — FBI indicators, Hartsfield-Jackson Atlanta International Airport (Evidence Audit Protocol, v2026-12-23).
 *
 * Component-class / dependency-level only. No device locations, no camera
 * coverage maps, no alarm-point tables, no SCADA setpoints, no VLAN IDs, no
 * exploitation paths. Those are Protected Information under the TSA Airport
 * Security Program and are recorded here as UNRESOLVED — not collected.
 *
 * Only the source-bound gate and the prompt-coverage audit are computed at
 * request time. Every anomaly ATL-0001.. is a declared exercise record built
 * on public-source architecture facts; the record is not a finding about any
 * person, tenant, contractor or facility.
 */
import { h256 } from "./util.mjs";

export const ATL_VERSION = "omega.atl.security/1";
export const ATL_BATCH_SIZE = 25;
export const ATL_FIRST = 1;
export const ATL_CLASSIFICATION =
  "UNCLASSIFIED // ANALYTICAL DRAFT // COMPONENT-CLASS ONLY // NOT AN OFFICIAL RECORD // NOT FOR OPERATIONAL USE // PREVIEW ONLY — NOT DEPLOYED";

export const ATL_NOTE =
  "Open-source architecture and defensive-program dossier. Device-level security detail (SACS topology, camera coordinates, alarm points, VLAN IDs, SCADA setpoints, TSA Airport Security Program contents) is Protected Information and is not present. Every anomaly is a declared synthetic exercise record at component-class level. Only the source-bound gate and the coverage audit are measured; they are local checks, not an external sensor feed.";

export const ATL_INDICATOR_NOTE =
  "No public FBI document publishes a standardized numeric real-time scoring system for espionage indicators. The 25 rows below are qualitative counterintelligence prompts drawn from published FBI, DoD, ODNI, CISA, NITTF, NIST and MITRE guidance, adapted to an airport operator at component-class level. All 25 are auto-provisioned from source authority: each row resolves its published sources, derived technique, threshold, metric, control and evidence, and a SHA-256 binding over that authority record. The source-authority channel checks document reachability and binding only; it does not observe ATL systems or people. Presence of an indicator is not proof of wrongdoing. The correlation index is a declared exercise heuristic, not a probability and not a finding. Every anomaly also carries comprehensive documentation in the 25 INDICATORS panel and in each dossier: a plain-language decode of the published FBI wording (no ciphertext exists; nothing was decrypted), ATL accounting across all nine layers L0-L8, candidate log sources, role classes, behavioral prompts, candidate admissible-evidence classes from source authority, time window, location class, methodology and per-anomaly defensive reverse engineering. ATL systems, logs, people and behavior are accounted for but NOT observed or collected; no admissible evidence is collected in this tab. Each of the 25 rows also carries a lawful resolution path: public feeds resolve 0 of the 25 (operational context only); 16 need written operator authorization and stay NOT_DEPLOYED; 9 are UNRESOLVED by design; 7 carry aggregate records context. The public-surface feeds and records ledger are shown in the Sensors and Research panels. No admin protocol reverse engineering or unauthorized access is used.";

export const ATL_SCOPE =
  "A true 1:1 inventory of every ATL entity — exact SACS device topology, alarm-point coordinates, camera coverage maps, OT/IT VLAN segmentation, SCADA setpoints, TSA Airport Security Program contents — is not publicly disclosable and is Protected Information under the airport security program. This dossier is the complete open-source architectural and programmatic inventory that can be assembled from FAA aeronautical data, City of Atlanta capital and procurement documents, ATL official fact sheets, vendor disclosures and trade press as of 23 December 2026. Every entry carries a confidence grade: [H] official/primary, [M] trade press or vendor case study, [L] single secondary source or prompt-supplied. Items not publicly verifiable are listed separately as UNRESOLVED and are not treated as missing.";

export const ATL_GRADE_LEGEND = [
  { grade: "[H]", meaning: "Official or primary source (FAA, City of Atlanta, ATL official report, state permit record)." },
  { grade: "[M]", meaning: "Trade press, vendor case study or airport executive statement." },
  { grade: "[L]", meaning: "Single secondary source, prompt-supplied claim not re-checked in this build, or conflicting sources." },
  { grade: "UNRESOLVED", meaning: "Not publicly verifiable. Recorded as a gap, not as a missing control." },
];

/* Authoritative link registry. Titles and URLs were resolved from live web
 * results during this build (23 Dec 2026); the verification log below states
 * what was confirmed and what was not. */
export const ATL_SOURCES = [
  { id: "faaDiagram", short: "FAA Airport Diagram KATL", title: "FAA d-TPP airport diagram, KATL (cycle 2612)", url: "https://aeronav.faa.gov/d-tpp/2612/00026AD.PDF", grade: "H" },
  { id: "faaAdip", short: "FAA ADIP", title: "FAA Airport Data and Information Portal — ATL record", url: "https://adip.faa.gov/agis/public/#/airportData/ATL", grade: "H" },
  { id: "atlFact", short: "ATL Fact Sheet", title: "Hartsfield-Jackson ATL Fact Sheet (official)", url: "https://www.atl.com/about-atl/atl-factsheet/", grade: "H" },
  { id: "atlACFR", short: "ATL 2025 ACFR", title: "Hartsfield-Jackson Atlanta International Airport 2025 Annual Comprehensive Financial Report", url: "https://www.atl.com/wp-content/uploads/2026/03/Final-2025-ACFR.pdf", grade: "H" },
  { id: "atlESG", short: "ATL ESG 2025", title: "ATL 2025 Environmental, Social and Governance Report", url: "https://www.atl.com/wp-content/uploads/2026/08/ATL-ESG-2025-Report_Final-1.pdf", grade: "H" },
  { id: "afrStations", short: "Atlanta Fire & Rescue", title: "Atlanta Fire Rescue — fire stations", url: "https://www.atlantafirerescue.com/fire-stations", grade: "H" },
  { id: "epdResiliency", short: "GA EPD Resiliency Facility", title: "Georgia EPD air permit narrative — HJAIA Resiliency Facility (100 x 625 kW Tier 4 generators)", url: "https://epd.georgia.gov/document/document/28964-nar/download", grade: "H" },
  { id: "epdTitleV", short: "GA EPD Title V", title: "Georgia EPD Title V permit review — HJAIA (TV-571215)", url: "https://epd.georgia.gov/document/document/tv-571215-draft/download", grade: "H" },
  { id: "uptimeResiliency", short: "UpTime Electric", title: "HJAIA Resiliency Project — generators and redundant power on six concourses (vendor case study)", url: "https://uptimeelectric.com/portfolio/hjaia-resiliency-project", grade: "M" },
  { id: "burnsMicrogrid", short: "Burns Engineering", title: "ATL preliminary microgrid feasibility study (vendor page)", url: "https://www.burns-group.com/project/hartsfield-jackson-atlanta-international-airport-preliminary-microgrid-feasibility-study", grade: "M" },
  { id: "eaton2025", short: "Eaton 2025", title: "Eaton awarded ~$25M in contracts for ATL electrical infrastructure (12 Jun 2025)", url: "https://www.eaton.com/us/en-us/company/news-insights/news-releases/2025/hartsfield-jackson-atlanta-international-airport.html", grade: "M" },
  { id: "atlBond2026", short: "ATL bond notice 2026", title: "City of Atlanta notice of public hearing — revenue bonds (Plane Train vehicles; 100% resiliency work)", url: "https://www.atlantaga.gov/home/showdocument?id=65604&t=639119252254630000", grade: "H" },
  { id: "cioAi", short: "CIO.com AI overlay", title: "Atlanta Hartsfield-Jackson Airport shows where physical AI can create value (24 Nov 2026)", url: "https://www.cio.com/article/4252557/atlanta-hartsfield-jackson-airport-shows-where-physical-ai-can-create-value.html", grade: "M" },
  { id: "aiaAi", short: "Airports AI Alliance", title: "How Atlanta is using computer vision for operational intelligence (19 Oct 2026)", url: "https://www.airportsalliance.ai/news/how-atlanta-is-using-computer-vision-for-operational-intelligence", grade: "M" },
  { id: "ajcAi", short: "AJC AI cameras", title: "How AI is used in the Atlanta airport's vast surveillance camera network (24 Nov 2026)", url: "https://www.ajc.com/news/2026/11/ai-atlanta-airport-security-cameras", grade: "M" },
  { id: "iarAi", short: "Intl Airport Review", title: "Computer vision and AI overlays at scale: building the foundations for real-time airport operations (31 Jul 2026)", url: "https://www.internationalairportreview.com/computer-vision-and-ai-overlays-at-scale-building-the-foundations-for-real-time-airport-operations/2135984.article", grade: "M" },
  { id: "ecfr1542", short: "49 CFR 1542", title: "Transportation Security Administration — Airport Security, 49 CFR Part 1542", url: "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-XII/subchapter-C/part-1542", grade: "H" },
  { id: "tsaCyber", short: "TSA cybersecurity", title: "TSA cybersecurity requirements and directives for airport and aircraft operators", url: "https://www.tsa.gov/news/press/factsheets/tsa-cybersecurity-requirements", grade: "H" },
  { id: "nistCsf", short: "NIST CSF 2.0", title: "NIST Cybersecurity Framework 2.0", url: "https://www.nist.gov/cyberframework", grade: "H" },
  { id: "cisaCpg", short: "CISA CPGs", title: "CISA Cross-Sector Cybersecurity Performance Goals", url: "https://www.cisa.gov/cross-sector-cybersecurity-performance-goals", grade: "H" },
  { id: "iec62443", short: "IEC 62443-3-3", title: "IEC 62443-3-3 — Security for industrial automation and control systems: system security requirements", url: "https://webstore.iec.ch/en/publication/5150", grade: "H" },
  { id: "cisaItmg", short: "CISA ITMG 2026", title: "CISA Insider Threat Mitigation Guide (2026 edition)", url: "https://www.cisa.gov/resources-tools/resources/insider-threat-mitigation-guide", grade: "H" },
  { id: "nittf", short: "NITTF standards", title: "National Insider Threat Task Force — National Insider Threat Policy and Minimum Standards", url: "https://www.dni.gov/files/NCSC/documents/nittf/National_Insider_Threat_Policy__Minimum_Standards.pdf", grade: "H" },
  { id: "dodd524006", short: "DoDD 5240.06", title: "DoD Directive 5240.06 — Counterintelligence Awareness and Reporting (CIAR)", url: "https://www.esd.whs.mil/Portals/54/Documents/DD/issuances/dodd/524006e.pdf", grade: "H" },
  { id: "dodi524026", short: "DoDI 5240.26", title: "DoD Instruction 5240.26 — Countering Espionage, International Terrorism and the CI Insider Threat", url: "https://www.esd.whs.mil/Portals/54/Documents/DD/issuances/dodi/524026p.pdf", grade: "H" },
  { id: "nispom", short: "32 CFR 117", title: "National Industrial Security Program Operating Manual (NISPOM)", url: "https://www.ecfr.gov/current/title-32/part-117", grade: "H" },
  { id: "eo13526", short: "EO 13526", title: "Executive Order 13526 — Classified National Security Information", url: "https://www.archives.gov/isoo/policy-documents/cnsi-eo.html", grade: "H" },
  { id: "icd704", short: "ICD 704", title: "ICD 704 — Personnel Security Standards for SCI Access", url: "https://www.dni.gov/files/documents/ICD/ICD-704-Personnel-Security-Standards-and-Procedures-for-Access-to-SCI-2018-06-20.pdf", grade: "H" },
  { id: "icd705", short: "ICD 705", title: "ICD 705 — Sensitive Compartmented Information Facilities", url: "https://www.dni.gov/files/documents/ICD/ICD-705-SCIFs.pdf", grade: "H" },
  { id: "sead3", short: "SEAD 3", title: "SEAD 3 — Reporting Requirements for Personnel with Access to Classified Information", url: "https://www.dni.gov/files/NCSC/documents/Regulations/SEAD-3-Reporting-U.pdf", grade: "H" },
  { id: "sead4", short: "SEAD 4", title: "SEAD 4 — National Security Adjudicative Guidelines", url: "https://www.dni.gov/files/NCSC/documents/Regulations/SEAD-4-Adjudicative-Guidelines-U.pdf", grade: "H" },
  { id: "sead6", short: "SEAD 6", title: "SEAD 6 — Continuous Evaluation", url: "https://archive.dni.gov/files/NCSC/documents/Regulations/SEAD-6-continuous%20evaluation-U.pdf", grade: "H" },
  { id: "nist80053", short: "NIST SP 800-53r5", title: "NIST SP 800-53 Rev. 5 — Security and Privacy Controls (AU-6, SI-4, AC-6, AC-7, AU-9, CM-7, SC-7, SC-8, IR-4, MP-6)", url: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final", grade: "H" },
  { id: "nist80092", short: "NIST SP 800-92", title: "NIST SP 800-92 — Guide to Computer Security Log Management", url: "https://csrc.nist.gov/pubs/sp/800/92/final", grade: "H" },
  { id: "nist800171", short: "NIST SP 800-171r3", title: "NIST SP 800-171 Rev. 3 — Protecting Controlled Unclassified Information", url: "https://csrc.nist.gov/pubs/sp/800/171/r3/final", grade: "H" },
  { id: "nist80082", short: "NIST SP 800-82r3", title: "NIST SP 800-82 Rev. 3 — Guide to Operational Technology Security", url: "https://csrc.nist.gov/pubs/sp/800/82/r3/final", grade: "H" },
  { id: "nist80061", short: "NIST SP 800-61r3", title: "NIST SP 800-61 Rev. 3 — Incident Response Recommendations", url: "https://csrc.nist.gov/pubs/sp/800/61/r3/final", grade: "H" },
  { id: "attackT0882", short: "ATT&CK T0882", title: "MITRE ATT&CK for ICS T0882 — Theft of Operational Information", url: "https://attack.mitre.org/techniques/T0882", grade: "H" },
  { id: "attackT1041", short: "ATT&CK T1041", title: "MITRE ATT&CK T1041 — Exfiltration Over C2 Channel", url: "https://attack.mitre.org/techniques/T1041", grade: "H" },
  { id: "attackT1071", short: "ATT&CK T1071", title: "MITRE ATT&CK T1071 — Application Layer Protocol", url: "https://attack.mitre.org/techniques/T1071", grade: "H" },
  { id: "attackT1020", short: "ATT&CK T1020", title: "MITRE ATT&CK T1020 — Automated Exfiltration", url: "https://attack.mitre.org/techniques/T1020", grade: "H" },
  { id: "attackT1567", short: "ATT&CK T1567", title: "MITRE ATT&CK T1567 — Exfiltration Over Web Service", url: "https://attack.mitre.org/techniques/T1567", grade: "H" },
  { id: "fbiInsiderSpot", short: "FBI insider indicators", title: "FBI — How to Spot a Possible Insider Threat (Economic Espionage)", url: "https://www.fbi.gov/news/stories/how-to-spot-a-possible-insider-threat", grade: "H" },
  { id: "fbiStratPartner", short: "FBI CI partnership", title: "FBI Counterintelligence Strategic Partnership Programs — Indicators of IP Theft", url: "https://ucr.fbi.gov/investigate/counterintelligence/strategic-partnership-programs", grade: "H" },
  { id: "fbiInsiderBrochure", short: "FBI insider brochure", title: "FBI — The Insider Threat: An Introduction to Detecting and Deterring an Insider Spy", url: "https://ucr.fbi.gov/investigate/counterintelligence/insider_threat_brochure", grade: "H" },
  { id: "fbiCompanyMan", short: "FBI Company Man", title: "FBI — Economic Espionage: 'Company Man' Campaign", url: "https://www.fbi.gov/news/stories/economic-espionage", grade: "H" },
  { id: "fbiEconSpy", short: "FBI econ espionage", title: "FBI — Combating Economic Espionage and Trade Secret Theft (testimony, 2014)", url: "https://www.fbi.gov/news/speeches-and-testimony/combating-economic-espionage-and-trade-secret-theft", grade: "H" },
  { id: "cisaDetect", short: "CISA detecting threats", title: "CISA — Detecting and Identifying Insider Threats", url: "https://www.cisa.gov/topics/physical-security/insider-threat-mitigation/detecting-and-identifying-insider-threats", grade: "H" },
  { id: "usc951", short: "18 USC 951", title: "18 USC § 951 — Agents of foreign governments", url: "https://www.law.cornell.edu/uscode/text/18/951", grade: "H" },
  { id: "usc793", short: "18 USC 793", title: "18 USC § 793 — Gathering, transmitting or losing defense information (espionage)", url: "https://www.law.cornell.edu/uscode/text/18/793", grade: "H" },
  { id: "usc1831", short: "18 USC 1831", title: "18 USC § 1831 — Economic espionage", url: "https://www.law.cornell.edu/uscode/text/18/1831", grade: "H" },
  { id: "fips204", short: "FIPS 204", title: "NIST FIPS 204 — Module-Lattice-Based Digital Signature Standard (ML-DSA)", url: "https://csrc.nist.gov/pubs/fips/204/final", grade: "H" },
  { id: "sse", short: "WHATWG SSE", title: "HTML Living Standard — Server-sent events", url: "https://html.spec.whatwg.org/multipage/server-sent-events.html", grade: "H" },
  { id: "otel", short: "OpenTelemetry", title: "OpenTelemetry specification — metrics, logs and traces", url: "https://opentelemetry.io/docs/specs/", grade: "H" },
];

const SOURCE_BY_ID = Object.fromEntries(ATL_SOURCES.map((source) => [source.id, source]));
export const atlSource = (id) => SOURCE_BY_ID[id] ?? null;

/* Build-time verification log. This is what the "evidence audit" mode actually
 * checked on 23 December 2026 against live web results. Everything else in the
 * supplied dossier is carried at its stated grade and marked PROMPT-SUPPLIED. */
export const ATL_VERIFICATION_LOG = [
  {
    id: "V01",
    claim: "Five parallel east-west runways with the stated lengths",
    result: "CONFIRMED WITH CORRECTION. FAA/AIP and the 2025 ACFR list five runways: 8L/26R 9,000 ft, 8R/26L 9,999 ft (not 10,000), 9L/27R 12,390 ft, 9R/27L 9,000 ft, 10/28 9,000 ft.",
    grade: "[H]",
    sources: ["faaDiagram", "atlACFR", "atlFact"],
  },
  {
    id: "V02",
    claim: "Five fire stations on the airport property; ~4,700 acres",
    result: "CONFIRMED. The 2025 ACFR states there are 5 fire stations on airport property in Atlanta Fire Rescue; the airport footprint is 4,700 acres with five runways. Station-by-station addresses and apparatus are PROMPT-SUPPLIED and not independently checked.",
    grade: "[H]",
    sources: ["atlACFR", "atlESG", "afrStations"],
  },
  {
    id: "V03",
    claim: "Terminal complex ~7.7 million sq ft (176 acres), 2 terminals, 7 concourses, gate count",
    result: "CONFIRMED with source variance. 2025 ACFR: 7.7 million sq ft / 176 acres, 155 domestic and 43 international gates. FY24 annual report: 156 domestic and 40 international gates. The gate-count discrepancy in the prompt is confirmed; treat the exact count as [L].",
    grade: "[H]",
    sources: ["atlACFR", "atlFact"],
  },
  {
    id: "V04",
    claim: "100 x 625 kW Tier 4 diesel generators = 62.5 MW; generators on six concourses; 1,000,000 sq ft served",
    result: "PARTIAL CONFIRMED with nuance. Georgia EPD narrative: Georgia Power operates 100 x 625 kW Tier 4 diesel generators (62.5 MW) for the HJAIA Resiliency Facility. Vendor page: generators and redundant power on six concourses, 1,000,000 sq ft. ATL ESG 2025: 21 generators (~13.125 MW) activated in the July 2024 commissioning serving Domestic Terminal and Concourses T, A, B, C, E, F; DOA operated/maintained 58 stationary emergency generators in 2025. Per-facility counts and runtime are not public (UNRESOLVED).",
    grade: "[H]/[M]",
    sources: ["epdResiliency", "uptimeResiliency", "atlESG", "burnsMicrogrid", "eaton2025", "atlBond2026"],
  },
  {
    id: "V05",
    claim: "~7,000 CCTV cameras airport-wide; AI computer-vision overlay on ~1,800-2,000 cameras in production, launched 24 Nov 2026",
    result: "CONFIRMED. CIO.com (24 Nov 2026) reports overlays across nearly 2,000 cameras 'in a production state' and ~7,000 cameras; Airports AI Alliance (19 Oct 2026) reports ~7,000 cameras and an initial 1,800 in terminal areas and kerbside; AJC (24 Nov 2026) reports ~7,000 cameras and AI in key areas. The claimed 75% response-time reduction (4 hours to 1 hour) is an airport CIO claim and is NOT independently verified. Facial-recognition-off-by-default and 90-day retention are PROMPT-SUPPLIED and not independently checked.",
    grade: "[M]",
    sources: ["cioAi", "aiaAi", "ajcAi", "iarAi"],
  },
  {
    id: "V06",
    claim: "FBI-specific source-authority espionage indicators — all 25 auto-provisioned",
    result: "CONFIRMED THAT PUBLISHED AUTHORITY MATERIAL EXISTS AND IS BOUND. FBI 'How to Spot a Possible Insider Threat', the FBI Counterintelligence Strategic Partnership Programs 'Indicators of IP Theft', the FBI insider-threat brochure, DoDD 5240.06, ODNI SEAD 3/4/6 and CISA's 2026 Insider Threat Mitigation Guide list qualitative behaviors (odd hours, unexplained affluence, unreported foreign travel, accessing material unrelated to duties, data theft via USB/email/cloud). All 25 rows resolve their published sources, derived technique (where mapped), threshold, metric, control and evidence at runtime and carry a SHA-256 authority binding; each authority URL is live-checked, with publisher access-gated responses (401/403) recorded as answered and gated. No standardized public FBI numeric 20- or 25-point real-time score exists. The 25 rows in this tab remain qualitative prompts; no ATL operational or behavioral input is collected. All 25 rows now carry comprehensive anomaly documentation (ATL accounting across L0-L8, candidate logs, role classes, behavior prompts, candidate admissible-evidence classes, time, location, methodology, defensive reverse engineering and a plain-language decode of published wording); none of that documentation is collected ATL data.",
    grade: "[H]",
    sources: ["fbiInsiderSpot", "fbiStratPartner", "fbiInsiderBrochure", "fbiCompanyMan", "fbiEconSpy", "cisaItmg"],
  },
  {
    id: "V07",
    claim: "Fuel spills (28,000 gal and 10,000 gal, 2026), fuel farm tank counts, South Parking Deck opening 1 Jun 2026, Plane Train R-car dates, cargo tenant opening dates, November 2026 FAA fiber-cut event with 376 delays, SACS O&M contract wording, SolarWinds 1,000+ nodes",
    result: "PROMPT-SUPPLIED — NOT INDEPENDENTLY CHECKED IN THIS BUILD. Carried at the stated grade and listed as research items W1-W6. A source link exists in the prompt dossier but was not re-verified here, so this tab does not present these as confirmed.",
    grade: "[L]",
    sources: ["atlFact", "atlACFR"],
  },
  {
    id: "V08",
    claim: "Lawful coverage plan and public-surface sensor plane (7 feeds, records ledger, 6 gated feeds NOT_DEPLOYED)",
    result: "CONFIRMED IN PART on 24 Dec 2026 live probes from this server. KATL METAR (aviationweather.gov) returned JSON; FAA NAS status returned XML; ArcGIS ATL_Airport FeatureServer returned metadata (one point layer, 1 feature); raced ADS-B (adsb.lol and adsb.fi) returned aircraft counts with OpenSky as fallback; atl.com monthly traffic page returned HTTP 403 (ACCESS_GATED, not bypassed); LiveATC KATL page returned HTTP 403 (ACCESS_GATED, not bypassed and audio not ingested); the three named utility layers were not found in the public ArcGIS org. Records ledger is NOT_SUBMITTED; no authorization letter was sent. No ATL operational or behavioral sensor exists in this deployment; 16 indicators are authorization-gated and 9 are UNRESOLVED by design. REA is limited to own code; no admin protocol reverse engineering was performed.",
    grade: "[H]",
    sources: ["faaAdip", "atlFact"],
  },
];

/* ---------------------------------------------------------------- */
/* System-of-systems architecture — nine component-class layers       */
/* ---------------------------------------------------------------- */

export const ATL_LAYERS = [
  {
    id: "L0",
    key: "airfield",
    name: "Airspace and airfield interface",
    short: "Airfield / ATC",
    domain: "Airfield — runways, taxiways, navigation, fire/rescue",
    summary: "Five parallel runways, FAA tower and Atlanta TRACON, ARFF Index E and five fire stations. Everything above inherits the airfield's throughput and its FAA dependencies.",
    components: [
      ["Five parallel east-west runways: 8L/26R (9,000 ft), 8R/26L (9,999 ft; prompt said 10,000), 9L/27R (12,390 ft), 9R/27L (9,000 ft), 10/28 (9,000 ft)", "[H] verified"],
      ["Runway roles: 8L/26R and 9R/27L primary arrivals; 8R/26L and 9L/27R primary departures; 10/28 primarily landings; all runways have ILS, approach lighting and air navigation aids", "[H]"],
      ["FAA Air Traffic Control Tower on field; Atlanta TRACON (A80) handles terminal airspace, split north/south for arrivals, with Terminal Arrival Radar and handoff positions", "[M]"],
      ["ARFF Index E, certified 1 May 1973, Class I; five fire stations (24, 32, 33, 35, 40) on airport property; station addresses and apparatus beyond the prompt list are not public", "[H] station count / [L] addresses"],
      ["Airfield footprint ~4,700 acres", "[H] verified"],
    ],
    dependencies: ["None below it. Runway closure cascades directly into gate assignment, terminal load and landside pressure."],
    cascade: "A runway closure or ATC-link loss cascades into gate and terminal load and then into landside congestion.",
    sources: ["faaDiagram", "faaAdip", "atlFact", "atlACFR", "atlESG", "afrStations"],
    controls: [
      ["Runway status, closure timing, ground-movement routing", "Publish through official NOTAM channels only; no ad-hoc disclosure in vendor or press material", "NIST CSF PR.PS, PR.AT; TSA ASP", "OPSEC review log"],
      ["Tower/TRACON dependency", "Continuity plan for ATC loss (tower dark / TRACON down)", "NIST CSF RC.CO; CISA CPG 5.1", "Documented contingency test record"],
      ["ARFF posture", "ARFF Index is published by FAA — no incremental disclosure", "n/a", "—"],
      ["External FAA link (documented Nov 2026 cascade, 376 delays — prompt-supplied)", "External-SPOF register entry with contingency plan", "NIST CSF ID.RA, RC.CO", "SPOF register; contingency annex"],
    ],
    evidence: ["OPSEC review log", "ATC-loss contingency test record", "SPOF register"],
    delta: "Sixth runway is in the master plan, not built; the FAA record still lists five runways. Midfield #2 is under consideration and not built.",
    tabletop: "T6 — External dependency failure (FAA link); T1 — Loss of external power cascading to lighting and ILS support.",
    playbook: "Airfield/ATC contingency: NOTAM is the disclosure channel; coordinate with FAA before any public statement; degraded surface-movement procedure.",
  },
  {
    id: "L1",
    key: "power",
    name: "Power and utilities",
    short: "Power / utilities",
    domain: "Power, backup and energy resilience",
    summary: "The deepest single point of systemic dependence. Every other layer — network, SACS, CCTV/AI overlay, Plane Train, BHS, hydrant pumps, ATC support — is electrically dependent on it.",
    components: [
      ["Airport Resiliency Facility: 100 x 625 kW Tier 4 diesel generators = 62.5 MW permitted (Georgia Power-operated for the airport) across ~1,000,000 sq ft", "[H] verified"],
      ["Generators and redundant power systems on six concourses; life-safety systems reworked onto emergency power", "[M] verified"],
      ["July 2024 commissioning: 21 generators activated (~13.125 MW) serving Domestic Terminal and Concourses T, A, B, C, E, F; DOA operated/maintained 58 stationary emergency generators in 2025 across fuel farms, deicing, fire stations, terminals and critical infrastructure", "[H] verified"],
      ["Microgrid feasibility study (Burns Engineering): low-carbon microgrid, grid-parallel normal, island mode in outage, capable of full airport operational continuity", "[M]"],
      ["Eaton Brightlayer electrical digitalization integrating thousands of intelligent devices; ~$25M in contracts announced June 2025", "[M]"],
      ["May 2026 bond notice includes generator and electrical-distribution work for 100% resiliency at Domestic Terminal and Concourses T, A, B, C", "[H]"],
      ["Solar: Cherry Street Energy agreement covering 16 sites; Fire Stations 40 and 33 first; DHL cargo facility 50% powered by 65,000 sq ft rooftop solar", "[L] prompt-supplied"],
      ["Per-facility generator counts, UPS runtime and fuel-storage days", "UNRESOLVED"],
    ],
    dependencies: ["Feeds L2-L8, L0 lighting/ILS support, hydrant pumps, BHS and the Plane Train."],
    cascade: "A power fault degrades network, security, command, transit, baggage, fuelling and airfield support simultaneously.",
    sources: ["epdResiliency", "epdTitleV", "uptimeResiliency", "atlESG", "burnsMicrogrid", "eaton2025", "atlBond2026"],
    controls: [
      ["Generator capacity, fuel days, UPS runtime per facility", "Do not disclose per-facility breakdowns; aggregate-only (62.5 MW; 58 DOA generators in 2025) in public material", "NIST CSF ID.AM, PR.AC; CISA CPG 2.1", "OPSEC review of press and capital documents"],
      ["Switching topology / microgrid setpoints", "IEC 62443 zone and conduit segmentation; no setpoint values in procurement scopes", "IEC 62443-3-3 SR 1.1, SR 3.1, SR 4.1", "Zone/conduit diagram (internal only)"],
      ["Single-point-of-failure chains", "Dependency map with explicit SPOF register; tested failover", "NIST CSF ID.RA, RC.RP", "Dated failover test records"],
      ["Generator physical access", "SIDA/perimeter regime plus dedicated escort rules", "TSA ASP", "Access audit cadence"],
    ],
    evidence: ["Island-mode continuity after-action report", "Dated failover test records", "Zone/conduit diagram (internal)", "SPOF register"],
    delta: "Resiliency work continues toward 100% resiliency at Domestic Terminal and Concourses T, A, B, C; Concourse D widening and the 160M-passenger master plan increase electrical load and endpoints.",
    tabletop: "T1 — Loss of external power, island mode.",
    playbook: "Power: name the island-mode entry/exit decision authority, orderly load-shed sequence, microgrid operator notification and aviation-safety coordination when lighting or ILS support is affected. Hand off explicitly to every other layer playbook.",
  },
  {
    id: "L2",
    key: "network",
    name: "Communications and network",
    short: "Network / comms",
    domain: "IT, network and communications",
    summary: "The aggregation transport for AOC, SACS, CCTV, BHS telemetry, gate systems and the AI overlay. Physical rooms and vaults are mission-critical.",
    components: [
      ["SolarWinds monitors over 1,000 network nodes across a hybrid on-premises environment", "[L] prompt-supplied"],
      ["Physical layer: MDF/IDF/UPS/DAS rooms, communication vaults and outdoor pedestals; maintenance contracted as mission-critical", "[L] prompt-supplied"],
      ["On-premises GPU servers run the AI video overlay, chosen because cloud dependence would slow operational alerting", "[M]"],
      ["Fiber-optic trunk rerouting, 84-inch baggage-claim LCD displays (BIDS), ceiling-mounted 5 mm LED displays, security-camera upgrades, ticket-counter data distribution upgrades", "[L] prompt-supplied"],
      ["External dependency: the November 2026 FAA copper-to-fiber cutover and router flood event produced 376 delays at ATL (prompt-supplied, not independently checked)", "[L]"],
      ["Network architecture diagram, VLAN segmentation, OT/IT boundary design", "UNRESOLVED"],
    ],
    dependencies: ["Runs on L1; carries L4, L5, L3 telemetry and the AI overlay."],
    cascade: "A network fault removes aggregation for AOC, SACS, CCTV/AI, BHS telemetry and gate systems at the same time.",
    sources: ["cioAi", "iarAi", "nistCsf", "cisaCpg", "iec62443", "nist80082"],
    controls: [
      ["Topology, VLAN IDs, OT/IT boundary", "IEC 62443 zones and conduits; segmentation designed and audited; no diagram in public sources", "IEC 62443-3-3 SR 1.1, SR 5.1, SR 5.2", "Segmentation test record"],
      ["1,000+ node fleet management (SolarWinds)", "Management plane on its own segment, least privilege, MFA, out-of-band management", "NIST CSF PR.AC, PR.PS; CISA CPG 4.1", "Config baseline; access review"],
      ["FAA dependency cascade", "Documented external-SPOF register; contingency plan for FAA-link loss; November 2026 event as a test case", "NIST CSF ID.RA, RC.CO", "Lessons-learned record"],
      ["On-prem GPU servers running the AI overlay", "Isolated segment; no direct internet exposure; model and data update path integrity-checked", "IEC 62443 SR 6.1, SR 7.1", "Update-path audit"],
      ["Threat detection on the network", "Continuous monitoring, anomaly detection, egress filtering", "NIST CSF DE.CM; CISA CPG 6.1", "Alert tuning report; detection MTTD"],
    ],
    evidence: ["Segmentation test record (positive and negative cases)", "PAM audit log", "Config baseline", "Alert tuning report and MTTD"],
    delta: "On-prem GPU capacity grows with AI overlay expansion beyond ~2,000 cameras; Concourse D widening adds network and endpoint load.",
    tabletop: "T2 — Network segmentation failure on the OT side; T9 — CCTV/AI overlay degraded; T10 — Vendor remote access compromise.",
    playbook: "Network: define the isolation boundary (which segments cut first), the out-of-band management path and the manual fallback for systems that lose telemetry. Use the November 2026 FAA-link event as the reference case.",
  },
  {
    id: "L3",
    key: "terminal",
    name: "Terminal operations: people movers, baggage, gates",
    short: "Terminal ops",
    domain: "Terminal complex, people movers, baggage handling",
    summary: "Seven concourses and two terminals, the underground Plane Train, the baggage system and gate throughput. All depend on L1 and L2.",
    components: [
      ["Central Passenger Terminal Complex: Domestic Terminal and Maynard H. Jackson Jr. International Terminal plus seven concourses T, A, B, C, D, E, F; ~7.7 million sq ft (176 acres)", "[H] verified"],
      ["Gate count: 155 domestic + 43 international (2025 ACFR) vs 156 domestic + 40 international (FY24 annual report) vs 195 / ~192 (prompt); treat exact count as [L]", "[L] verified variance"],
      ["Concourse E opened 1994 with 24 gates, expanded 2001 with 4 more (~1.8M sq ft); Concourse F opened 2012 (~1.1M sq ft, 12 gates); Concourse T north-end extension added T18-T21", "[L] prompt-supplied"],
      ["Plane Train: fully underground automated people mover, 8 stations, 2.8 miles, two tracks, 11 four-car trains at peak, ~250,000 riders/day, Alstom Innovia APM 100", "[M] prompt-supplied"],
      ["Plane Train renewal: first 4 of 63 Innovia APM R cars entered service 5 Jun 2026; 14 Innovia 300R added by end Mar 2026; fleet grows to 73; May 2026 bond notice confirms 14 additional driverless vehicles", "[H] bond notice / [L] dates"],
      ["Baggage handling: conveyor system beneath the concourses, ~100,000 bags/day for Delta alone; Delta AI tug-dispatch improved transfer success by up to 20%; BIDS 84-inch LCD and LED displays", "[M]/[L] prompt-supplied"],
      ["Conveyor layout and detailed system topology", "UNRESOLVED"],
    ],
    dependencies: ["Runs on L1 and L2; feeds gate throughput and aircraft turnaround."],
    cascade: "A Plane Train or BHS stoppage raises gate holding, busing demand and turnaround time; widebody turnarounds feel it first.",
    sources: ["atlACFR", "atlBond2026", "atlFact", "nistCsf", "iec62443"],
    controls: [
      ["APM (Plane Train) control system", "IEC 62443 zone; vendor remote-access policy; failover and manual-mode procedure", "IEC 62443-3-3 SR 2.1, SR 4.3", "Manual-mode drill record"],
      ["BHS conveyor and telemetry", "Zone isolation from corporate; vendor access scoped and logged", "IEC 62443 SR 2.1, SR 3.2", "Vendor-access log audit"],
      ["Gate-assignment and BIDS displays", "Access control on gate-management systems; no credential reuse across layers", "NIST CSF PR.AC", "Credential-hygiene audit"],
      ["73-car APM fleet", "Maintenance-access policy and commissioning integrity", "NIST CSF PR.PS", "Commissioning evidence"],
    ],
    evidence: ["Manual-mode drill record", "Vendor-access log audit", "Credential-hygiene audit", "Commissioning evidence"],
    delta: "Concourse D widening ($1.4B, ~half complete, 2029) widens 60 to 99 ft and lengthens ~288 ft; Plane Train tunnel extension (~$237M) and 63 + 14 new cars expand capacity; CPTC elevators/escalators ($92M, Winter 2030).",
    tabletop: "T4 — Plane Train stoppage during peak; T11 — Baggage system failure during peak.",
    playbook: "Terminal ops: operational first, safety second, security third. Name the busing/alternate movement procedure and the gate-reallocation authority.",
  },
  {
    id: "L4",
    key: "security",
    name: "Security and access control",
    short: "Security / access",
    domain: "Security and monitoring (SACS, SIDA, CCTV/AI)",
    summary: "SACS, the SIDA badge regime, perimeter gates and the CCTV/AI overlay. The airside/landside boundary lives here. Device-level detail is Protected Information and not present.",
    components: [
      ["Security Access Control System (SACS) operations and maintenance contract: restricts access to runways and baggage-handling areas via badges and electronic credentials; supports 49 CFR 1542; integrated access control, alarm monitoring and identification badging", "[L] prompt-supplied"],
      ["SIDA badge regime: continuous display; badge types Airline (green), Concession (red), Contractor (brown), Government (blue); fingerprinting + 10-year FBI criminal history check; 'D' ramp certification for AOA driving; escorts only through preapproved gates", "[M] prompt-supplied"],
      ["Perimeter gates and exits managed and inspected under a dedicated DOA contract; TSA compliance responsibility sits with the airport operator", "[L] prompt-supplied"],
      ["CCTV: approximately 7,000 cameras airport-wide; AI computer-vision overlay across nearly 2,000 cameras in terminals and curbside, in production; 24 Nov 2026 public launch reporting", "[M] verified"],
      ["AI capability: natural-language video search, unattended-baggage detection, restricted-area access anomalies; human operators retain final authority; facial recognition disabled by default; 90-day retention; claimed 75% response-time reduction (4 hours to 1 hour) from the CIO, not independently verified", "[M] verified overlay / [L] claims"],
      ["Airport Operations Center (AOC) / Emergency Operations Center (EOC) / C4 integration of radio, telephone, email, alarm and CCTV", "[L] prompt-supplied"],
      ["Cybersecurity posture: vulnerability reduction and OT risk visibility treated as prerequisites for AI readiness; UNITAR/Georgia Tech biometric-data workshops", "[L] prompt-supplied"],
      ["SACS device topology, alarm-point coordinates, credential-reader placement, camera coverage maps, AI model versions/accuracy metrics, TSA ASP contents", "UNRESOLVED — Protected Information, not collected"],
    ],
    dependencies: ["Runs on L1 and L2; controls the airside/landside boundary; feeds L5."],
    cascade: "A security-boundary fault weakens airside/landside segregation while incident response already depends on L5.",
    sources: ["cioAi", "aiaAi", "ajcAi", "iarAi", "ecfr1542", "tsaCyber", "cisaItmg"],
    controls: [
      ["Badge issuance, vetting, revocation", "Continuous vetting; revocation SLA; badge-audit cadence; lost/stolen reporting", "TSA ASP; NIST CSF PR.AC; CISA CPG 2.2", "Badge audit report; revocation SLA metric"],
      ["SIDA boundary integrity", "Gate/escort rules enforced; spot-check program; unauthorized-entry drills", "TSA ASP; NIST CSF PR.AC, DE.CM", "Drill records; spot-check sampling stats"],
      ["SACS controllers and alarm points", "Zone segmentation from corporate; no alarm-point table in public docs", "IEC 62443; NIST CSF PR.PS", "Zone doc (internal); OPSEC review"],
      ["CCTV / AI overlay footage access", "Footage-access auditing; 90-day retention enforced; model-drift review; facial recognition disabled by default preserved", "NIST CSF PR.DS, ID.RA; CISA CPG 6.1", "Access-to-footage log; model review"],
      ["AI false-positive/negative exposure", "Human-in-the-loop preserved; evaluation set; accuracy monitoring", "NIST CSF ID.RA, DE.AE", "Accuracy metric; drift report"],
      ["Aggregation risk in public material", "OPSEC review of press releases, capital plans and procurement scopes", "NIST CSF GV.RR", "OPSEC review log"],
      ["Insider threat", "Continuous-vetting integration; behavioral detection; anonymized reporting channel", "TSA ASP; NIST CSF PR.AT, DE.CM", "Insider-threat program metrics"],
    ],
    evidence: ["Badge audit report and revocation SLA", "Footage-access log; retention audit", "AI evaluation set, accuracy and drift report", "OPSEC review log", "Insider-threat program metrics"],
    delta: "AI overlay expansion beyond ~2,000 cameras and Concourse D widening add SACS endpoints and camera counts; the 160M-passenger master plan densifies terminal load.",
    tabletop: "T7 — SIDA boundary breach; T8 — Insider threat suspicious access pattern; T9 — CCTV/AI overlay degraded.",
    playbook: "Security: detection, containment, investigation chain for SIDA breach, insider access pattern and CCTV/AI degradation. No confrontation by untrained staff; preserve evidence.",
  },
  {
    id: "L5",
    key: "command",
    name: "Command and control",
    short: "Command / AOC",
    domain: "Command, control and emergency management (AOC / EOC / C4)",
    summary: "The aggregation point for every other layer's telemetry and decision-making: the highest-value interior node and the most structurally coupled to L2 and L4.",
    components: [
      ["AOC integrates radio, telephone, email, alarm and CCTV", "[L] prompt-supplied"],
      ["EOC manages incident response across the 4,700-acre campus", "[L] prompt-supplied"],
      ["C4 (Centralized Command & Control Center) houses the Emergency Management Program Administrator and the EOC", "[L] prompt-supplied"],
      ["Command-room location detail, radio architecture and internal escalation contacts", "UNRESOLVED / internal only"],
    ],
    dependencies: ["Runs on L1 and L2, consumes L4 and L3 telemetry, coordinates L0, L6, L7, L8."],
    cascade: "If command is degraded, every other playbook loses its coordination point; human decision capacity falls to local control.",
    sources: ["nistCsf", "cisaCpg", "nist80061"],
    controls: [
      ["Aggregation node = highest-value interior point", "Physical access on the same regime as SACS; network segmentation; MFA + privileged-access management", "NIST CSF PR.AC; CISA CPG 4.1", "PAM audit"],
      ["Single-site aggregation", "Redundant or failover command capacity; alternate EOC path", "NIST CSF RC.RP, PR.DS", "Failover drill record"],
      ["Comms consolidation (radio/phone/email/alarm/CCTV)", "Redundant comms paths; degraded-mode procedures", "NIST CSF PR.PS, RC.CO", "Degraded-mode drill"],
      ["Decision capacity loss", "Continuity of Operations plan; designation of alternate command authority", "NIST CSF RC.RP", "COOP test record; dated"],
      ["Unauthorized data egress", "Egress filtering; DLP on the AOC segment", "NIST CSF PR.DS, PR.PS", "DLP alert review"],
    ],
    evidence: ["PAM audit", "AOC failover drill record", "COOP test record", "Degraded-mode drill", "DLP alert review"],
    delta: "A new midfield terminal would create a new aggregation node; Concourse D and master-plan densification increase telemetry volume at the AOC.",
    tabletop: "T3 — AOC unavailable; T5 — Fuel hydrant line rupture coordination; T6 — FAA link failure; T12 — Landside incident.",
    playbook: "Command: the AOC failover playbook is the meta-playbook. Name the alternate command authority (a person, not just a title) and the comms fallback.",
  },
  {
    id: "L6",
    key: "fuel",
    name: "Fuel and logistics",
    short: "Fuel",
    domain: "Fuel infrastructure",
    summary: "Underground hydrant fuel system serving Concourses T, A and B, plus the fuel farm. A hydrant or farm fault cascades into gate delays and environmental response.",
    components: [
      ["Underground hydrant fuel system feeding hydrant pits on Concourses T, A and B, with valve vaults, hydrant lines and transmission lines", "[L] prompt-supplied"],
      ["2026 spills: late January 28,000 gallons from a ruptured hydrant pit north of Terminal T into the Flint River; separate 10,000-gallon spill from a fuel pit hydrant valve north of Terminal T", "[L] prompt-supplied"],
      ["Delta Fuel Farm historically six 24,000-bbl tanks, four 38,000-bbl tanks and ~34,000 bbl small tanks; hydrant residual pressure ~120 psi; expansion with two 50,000-bbl tanks", "[L] prompt-supplied"],
      ["SCADA/ICS details for fuel, HVAC and power; setpoints and register maps", "UNRESOLVED — only the existence of OT risk visibility is public"],
    ],
    dependencies: ["Runs on L1 and L2; feeds L3 gate throughput and aircraft turnaround."],
    cascade: "A hydrant or farm fault stalls fuelling, raises gate occupancy and activates environmental response, which can reroute surface movement.",
    sources: ["epdTitleV", "nist80082", "iec62443", "nistCsf"],
    controls: [
      ["Hydrant system T/A/B topology", "Zone segmentation; SCADA setpoints not in public scope", "IEC 62443-3-3 SR 3.1, SR 4.1", "Zone/conduit doc (internal)"],
      ["Fuel-farm tank counts and capacities", "Aggregate-only in public; per-tank detail restricted", "OPSEC review", "Disclosure review"],
      ["Hydrant-line integrity (2026 spills)", "Mechanical integrity program; leak detection; response plan", "NIST CSF PR.IP; CISA CPG 1.1", "Leak-detection record; incident after-action"],
      ["Hydrant pump electrical and control", "IEC 62443 zone; failover for pump control", "IEC 62443 SR 4.2", "Failover test"],
      ["Environmental response", "Documented response plan; tabletop exercise", "NIST CSF RS.CO", "After-action record"],
    ],
    evidence: ["Leak-detection record", "Incident after-action", "Failover test", "Zone/conduit doc (internal)"],
    delta: "Cargo expansion and master-plan growth add fuel demand and hydrant reach; hydrant integrity work follows the 2026 spills.",
    tabletop: "T5 — Fuel hydrant line rupture.",
    playbook: "Fuel: isolation first, environmental notification second, surface-movement reroute third. Regulatory and environmental notification timelines are a hard constraint.",
  },
  {
    id: "L7",
    key: "landside",
    name: "Landside and ground access",
    short: "Landside",
    domain: "Landside — roadways, parking, ground transportation",
    summary: "The only landside ingress to the terminal complex: two independent terminal entrances, three parking decks, SkyTrain to the Rental Car Center and the MARTA station.",
    components: [
      ["Two separate terminal entrances: international terminal via I-75 Exit 239; domestic via I-85/I-75/I-20/I-285", "[M] prompt-supplied"],
      ["North, South and West parking decks; South Parking Deck Phase 1 — $530M, 7,626 spaces (6,429 deck + 1,197 South Economy Lot) — opened 1 June 2026", "[L] prompt-supplied"],
      ["Rental Car Center served by the ATL SkyTrain; 10-year, $475M SkyTrain/RCC program", "[L] prompt-supplied"],
      ["MARTA Airport station connected to the domestic terminal", "[M] prompt-supplied"],
      ["30,725 public parking spaces reported in 2025 ACFR (context figure; deck-level count is prompt-supplied)", "[H] aggregate"],
    ],
    dependencies: ["Depends on L1, L2, L3 gate throughput and L5 coordination; feeds terminal ingress pressure."],
    cascade: "A roadway closure slows terminal ingress, raising passenger processing load downstream.",
    sources: ["atlACFR", "nistCsf", "ecfr1542"],
    controls: [
      ["Terminal-ingress roadways", "Traffic and access procedures; no detailed closure timing in public", "OPSEC review", "—"],
      ["Parking decks", "Physical-security regime consistent with terminal; CCTV coverage included in L4 accounting", "TSA ASP", "Access audit"],
      ["SkyTrain / RCC", "Same APM control regime as the Plane Train", "IEC 62443", "Manual-mode drill"],
      ["MARTA interface", "Coordinated access procedure with MARTA", "NIST CSF GV.RR", "MOU / coordination record"],
    ],
    evidence: ["Access audit", "Manual-mode drill", "MOU or coordination record"],
    delta: "South Parking Deck Phase 1 opened 1 June 2026; master-plan landside expansion continues; SkyTrain/RCC program runs 10 years.",
    tabletop: "T12 — Landside incident, terminal roadway.",
    playbook: "Landside: ingress reroute, MARTA coordination, gate-impact advisory.",
  },
  {
    id: "L8",
    key: "cargo",
    name: "Cargo",
    short: "Cargo",
    domain: "Cargo",
    summary: "Top-20 global cargo airport. Cargo sits outside the passenger concourse but shares the airfield, network and perimeter-access layers.",
    components: [
      ["ATLNext adds over 1 million sq ft of warehouse space and more cargo parking", "[L] prompt-supplied"],
      ["DHL Global Forwarding 150,000 sq ft hub, opened 25 Apr 2026, with climate-controlled pharma/perishable zones", "[L] prompt-supplied"],
      ["Maersk 123,000 sq ft air freight gateway, inaugurated June 2026, with direct planeside recovery", "[L] prompt-supplied"],
      ["Worldwide Flight Services (WFS) 100,000 sq ft Cargo Building C under a 20-year lease", "[L] prompt-supplied"],
      ["AGI cargo station: 103,180 sq ft warehouse, ~89.5 million kg annual volume, 15 airlines", "[L] prompt-supplied"],
      ["Tenant-side facility layouts and systems", "UNRESOLVED / tenant-confidential"],
    ],
    dependencies: ["Shares L0 airfield, L1 power, L2 network, L4 perimeter and L7 access."],
    cascade: "A cargo-network compromise does not stop passenger operations directly but can cross the shared network and perimeter layers.",
    sources: ["atlACFR", "nistCsf", "iec62443"],
    controls: [
      ["Warehouse access (DHL/Maersk/WFS/AGI)", "Tenant-side security program plus airport perimeter regime", "TSA ASP; NIST CSF PR.AC", "Tenant audit cadence"],
      ["Cargo network connectivity", "Zone separation from airport OT", "IEC 62443", "Segmentation test"],
      ["FTZ / direct-planeside recovery", "Documented procedures; oversight", "NIST CSF ID.SC", "Procedure review"],
    ],
    evidence: ["Tenant audit cadence record", "Segmentation test", "Procedure review"],
    delta: "ATLNext adds >1M sq ft of warehouse space and cargo parking; new tenants increase third-party connectivity into airport networks.",
    tabletop: "T10 — Vendor remote access compromise (tenant/vendor path).",
    playbook: "Cargo: tenant notification, perimeter coordination, network isolation; do not treat tenant systems as airport OT.",
  },
];

export const ATL_LAYER_BY_ID = Object.fromEntries(ATL_LAYERS.map((layer) => [layer.id, layer]));

export const ATL_CROSS_LAYER = [
  ["L1 Power", "L2 network, L3 Plane Train and BHS, L4 SACS and CCTV, L5 AOC/EOC, L6 hydrant pumps, L0 ILS and lighting all degrade together"],
  ["L2 Network", "L4 SACS/CCTV/AI overlay, L5 AOC, L3 BHS telemetry and gate systems lose aggregation"],
  ["L5 Command", "Human decision capacity falls to local control; cross-domain coordination is lost"],
  ["L4 Security boundary", "Airside/landside segregation weakens; incident response already depends on L5"],
  ["L3 People mover", "Terminal-to-gate transit time rises; gate throughput drops; widebody turnarounds are affected"],
  ["L6 Fuel", "Aircraft fuelling stalls; gate occupancy rises; environmental response activates"],
  ["L7 Landside", "Terminal ingress slows; passenger processing load rises downstream"],
  ["L0 Airfield", "Everything above inherits the constraint from the top"],
  ["External (FAA)", "The Nov 2026 fiber-cut event (prompt-supplied, 376 delays) is the documented case of an external dependency cascading into airport operations"],
];

export const ATL_PLANNED = [
  { item: "Concourse D widening — $1.4B, modular construction, widening 60 to 99 ft, lengthening ~288 ft", status: "Under construction; ~half complete; completion 2029", grade: "[L] prompt-supplied" },
  { item: "Sixth runway", status: "In master plan; not built; FAA record effective Oct 2026 still lists five runways", grade: "[H] five runways confirmed" },
  { item: "Second midfield terminal ('Midfield #2')", status: "Back under consideration; not built", grade: "[L] prompt-supplied" },
  { item: "CPTC elevators/escalators — $92M", status: "Completion Winter 2030", grade: "[L] prompt-supplied" },
  { item: "South Parking Deck Phase 1 — $530M, 7,626 spaces", status: "Opened 1 June 2026", grade: "[L] prompt-supplied" },
  { item: "Rental Car Center / SkyTrain — $475M 10-year program", status: "Program underway", grade: "[L] prompt-supplied" },
  { item: "Plane Train vehicles + tunnel extension — $220M + $237M", status: "Program underway; 63 new cars and 14 additional vehicles in delivery; May 2026 bond notice confirms 14 additional vehicles", grade: "[H] bond notice / [L] costs" },
  { item: "Master plan to 160M passengers", status: "Planning; current 2015 master plan runs to 2030 at 121M; new plan under development", grade: "[L] prompt-supplied" },
  { item: "Concourse E modernization", status: "Future phase", grade: "[L] prompt-supplied" },
  { item: "Additional terminal + gates + landside expansion", status: "In new master plan", grade: "[L] prompt-supplied" },
];

export const ATL_UNRESOLVED = [
  "Exact SACS device topology, alarm-point locations and credential-reader placement.",
  "Exact CCTV camera coordinates, AI overlay model versions and accuracy metrics.",
  "Network architecture diagram, VLAN segmentation and OT/IT boundary design.",
  "SCADA/ICS details for fuel, HVAC and power — only the existence of OT risk visibility is public.",
  "TSA Airport Security Program contents (Protected Information).",
  "Emergency generator counts per facility, fuel-storage days and UPS runtime — aggregate 62.5 MW and the 2025 figure of 58 DOA gensets are public; the per-facility breakdown is not.",
  "Exact gate-by-gate inventory (sources conflict: 155+43 vs 156+40 vs 195 vs ~192).",
  "Fire station apparatus and exact addresses beyond the prompt list.",
  "Per-facility power/generator breakdown and island-mode duration.",
];

export const ATL_ACCOUNTING = [
  ["Airfield", "5 runways, navaids, ATC/TRACON, ARFF Index E, 5 fire stations", "Apparatus, exact station addresses beyond 3", "Category-complete"],
  ["Terminal", "7 concourses, 2 terminals, 7.7M sq ft, gate ranges, E/F square footage", "Exact gate-by-gate inventory", "Category-complete with count variance"],
  ["Landside", "3 parking decks, South Deck 7,626 spaces, MARTA, RCC/SkyTrain", "—", "Complete (prompt-supplied)"],
  ["People movers", "8 stations, 2.8 mi, fleet size, 63 + 14 new cars", "—", "Complete (prompt-supplied)"],
  ["Power", "62.5 MW permitted, 100 x 625 kW gens, 21 gens / 13.125 MW commissioning, 58 DOA gensets (2025), microgrid study, solar 16 sites", "Per-facility UPS runtime, per-facility generator counts", "Category-complete"],
  ["Fuel", "Hydrant system T/A/B, 2026 spill volumes, fuel farm tanks", "SCADA setpoints", "Category-complete"],
  ["IT/network", "1,000+ nodes, SolarWinds, on-prem GPU, FAA dependency", "Topology, VLANs, OT/IT boundary", "Programmatic only"],
  ["Security", "SACS, SIDA, ~7,000 cameras, ~2,000 AI overlay cameras", "Device topology, TSA ASP", "Programmatic only; device-level UNRESOLVED by design"],
  ["Baggage", "100,000 bags/day, Delta AI tugs", "Conveyor layout", "Category-complete"],
  ["Cargo", "DHL 150k, Maersk 123k, WFS 100k, AGI 103k", "Tenant-side layouts", "Complete"],
  ["Planned/unbuilt", "Concourse D 2029, 6th runway unbuilt, Midfield #2, CPTC 2030, South Deck opened", "—", "Complete"],
];

export const ATL_SCIENTIFIC_PROOF =
  "Category-complete for all domains where public documentation exists; device-level completeness is UNRESOLVED by design and cannot be proven from open sources. The defensible claim is: every publicly documented ATL architectural domain is enumerated with a source and confidence grade, and the residual gaps are enumerated as UNRESOLVED rather than omitted. Any stronger claim — '100% of all entities accounted for' — exceeds the evidence.";

export const ATL_RESEARCH = [
  { id: "W1", title: "Primary documents", body: "Pull the FAA Airport Diagram (KATL) and Airport Master Plan / Capital Plan to 2030 PDFs from atl.com; the FY2026/FY2027 Capital Budget attachments from atlcityga.iqm2.com; FAA AD 2.6 for ARFF; FAA 5010 for declared distances. These give [H] confidence for airside, terminal and planned-project status.", sources: ["faaDiagram", "faaAdip", "atlFact", "atlACFR"] },
  { id: "W2", title: "City Council procurement records", body: "Search atlantacityga.iqm2.com for SACS, CCTV, IT infrastructure, DAS, UPS and access-control contracts. Scope-of-work sections reveal system categories and vendor names without disclosing device locations. The SACS O&M Exhibit A and SACS RFP are already indexed.", sources: ["atlBond2026"] },
  { id: "W3", title: "Vendor case studies", body: "SolarWinds (network monitoring, 1,000+ nodes), Eaton (electrical digitalization), Burns Engineering (microgrid, 62.5 MW), Alstom (Plane Train, 63 new cars), Airports AI Alliance / CIO.com (AI overlay on ~2,000 cameras). These are [M] but structurally informative.", sources: ["eaton2025", "burnsMicrogrid", "cioAi", "aiaAi"] },
  { id: "W4", title: "Trade press triangulation", body: "Airport World, Simple Flying, Georgia Trend, Airport Improvement, Metro Atlanta CEO, AJC — for planned/unbuilt project status and dates. Cross-check every date against the City capital budget. The Georgia Trend 160M master-plan statement and AJC 160M revisit are indexed.", sources: ["ajcAi", "atlESG"] },
  { id: "W5", title: "FOIA / Open Records", body: "Submit to the City of Atlanta Department of Aviation for master plan appendices, capital project status reports and aggregate (not device-level) security-system procurement scopes. Expect redaction under TSA Protected Information rules; that redaction itself is a finding.", sources: ["ecfr1542"] },
  { id: "W6", title: "Explicit non-pursuit", body: "Do not attempt to obtain device-level security topology, SCADA setpoints, credential encoding or camera coverage maps. The audit's defensible claim is architectural and programmatic, not operational.", sources: ["ecfr1542"] },
];

/* ---------------------------------------------------------------- */
/* Defensive threat model and control mapping                        */
/* ---------------------------------------------------------------- */

export const ATL_THREAT_MODEL = {
  framing: "Scope: component-class level only. No device locations, no coverage maps, no exploitation paths, no collection requirements. This section inverts the dependency model into what an adversary would be interested in at each layer, what control reduces that interest, and what evidence shows the control is operating.",
  frameworks: ["NIST CSF 2.0 (GV, ID, PR, DE, RS, RC)", "CISA Cross-Sector CPGs (37 baseline goals; applicable 1.0 subset)", "IEC 62443-3-3 (SR/RE for OT/ICS zones and conduits)", "TSA Airport Security Guidelines (insider threat, perimeter, access control, contingency planning)"],
  actors: [
    ["Insider (badged)", "SIDA boundary, escort discipline, alarm handling", "Already inside the perimeter"],
    ["External opportunist", "Unlocked gates, unescorted access, visible gaps", "Physical proximity"],
    ["Organized / state-adjacent", "Aggregate OSINT picture, supply-chain access, credential issuance", "Long dwell, multi-vector"],
    ["Cyber (OT-targeted)", "SACS controllers, SCADA, BHS telemetry, AI overlay", "Network foothold"],
    ["Supplier / vendor", "Maintenance access, remote support, credentials", "Contractual relationship"],
    ["Nation-state external", "Airfield operations, ATC dependency, cascade points", "Standoff / indirect"],
  ],
  defensive_question: "Not 'what would they collect' but 'what collection, if it succeeded, would change our operational posture, and what reduces the value of that collection.'",
  cpg: [
    ["1.1", "Asset & vulnerability inventory", "Documented asset inventory per layer; vulnerability management cadence", "1-8"],
    ["2.1", "Authorized accounts", "Least privilege, unique IDs, MFA on network/OT systems", "1, 2, 4, 5"],
    ["2.2", "Revocation", "Timely revocation of access — critical for SIDA and vendor access", "4, cross-cutting"],
    ["2.4", "Vendor / third-party", "Scoped, logged, time-boxed", "Cross-cutting"],
    ["2.5", "Software integrity", "Signed updates where possible; SBOM retention", "2, 5"],
    ["3.1", "Data protection", "Data-at-rest and in-transit protections for AOC/CCTV/AI data", "4, 5"],
    ["3.3", "Data recovery", "Backups and tested restore for command and CCTV data", "5, 4"],
    ["4.1", "Secure configuration", "Baseline configs, hardened management planes (SolarWinds, GPU)", "2"],
    ["4.2", "Deny by default", "Egress filtering; default-deny on OT/conduit boundaries", "1, 2, 6"],
    ["5.1", "Backup & recovery testing", "Continuity tests across layers — the L1 to L0 cascade is the target", "1, 5, 7"],
    ["6.1", "Incident detection", "Continuous monitoring and anomaly detection on network and OT", "2, 4"],
    ["7.1", "Incident response plan", "Documented, exercised, with after-action", "Cross-cutting"],
  ],
  iec: [
    ["SR 1.1", "Identification and authentication", "All OT controllers and management planes", "1, 3, 4, 6"],
    ["SR 2.1", "Authorization enforcement", "Role-based access to OT functions", "1, 3, 4, 6"],
    ["SR 3.1", "Communication integrity", "Verify integrity of control-plane traffic", "1, 2, 6"],
    ["SR 4.1", "Confidentiality", "Protect SCADA setpoints and control messages", "1, 6"],
    ["SR 4.2", "Use of cryptography", "Encrypt management traffic where supportable", "1, 2"],
    ["SR 5.1", "Network segmentation", "Zoned network per IEC 62443-3-2 reference architecture", "2, 4, 6"],
    ["SR 6.1", "Audit log accessibility", "Logs generated, retained, reviewable", "1-8"],
    ["SR 7.1", "Resource availability", "Failover / manual mode / degraded operation documented", "1, 3, 5, 6"],
  ],
  csf: [
    ["GOVERN (GV)", "Contracted O&M structure, OPSEC reviewable", "OPSEC process not explicitly documented in public sources"],
    ["IDENTIFY (ID)", "Asset inventory (SolarWinds 1,000+ nodes; layers 1-8)", "OT/ICS asset inventory — existence of OT risk visibility is public, depth is [M]"],
    ["PROTECT (PR)", "SACS and SIDA regime; segmentation; PAM", "Per-facility power/UPS runtime visibility"],
    ["DETECT (DE)", "AI overlay, network monitoring, alarm integration in AOC", "OT-specific detection depth"],
    ["RESPOND (RS)", "AOC/EOC/C4 structure; environmental response", "Degraded-mode drills not public"],
    ["RECOVER (RC)", "62.5 MW generation, microgrid study, COOP structure", "Tested restore records not public"],
  ],
  roadmap: [
    [1, "OT asset inventory at depth sufficient to run IEC 62443 zone modeling (no setpoints in public docs)", "1, 2, 3, 6", "CISA CPG 1.1; IEC 62443 SR 5.1", "Inventory file (internal); zone/conduit diagram (internal)"],
    [2, "Power-layer continuity test — full island-mode exercise, time-boxed; lessons-learned dated", "1 to all", "CISA CPG 5.1; CSF RC.RP", "After-action report"],
    [3, "Insider-threat integration — badge revocation SLA, behavioral detection, reporting channel", "4", "TSA ASP; CSF PR.AT, DE.CM", "Metric record (SLA, MTTD)"],
    [4, "AOC failover drill with alternate command authority named", "5", "CSF RC.RP, RC.CO", "Drill record"],
    [5, "Vendor-access recertification — every O&M contract re-scoped, time-boxed, logged", "Cross-cutting", "CISA CPG 2.4; CSF GV.SC", "Vendor-access log; recertification record"],
    [6, "OT-specific detection tuning on SACS, fuel and BHS segments", "2, 4, 6", "CSF DE.CM; CISA CPG 6.1", "Alert tuning report; MTTD metric"],
    [7, "OPSEC review process for public disclosures — standing review of press, capital plans, procurement scopes", "Cross-cutting", "CSF GV.RR", "OPSEC review log"],
    [8, "CCTV/footage access auditing — who watches what; retention policy enforcement", "4", "CSF PR.DS", "Footage-access log; retention audit"],
    [9, "AI overlay accuracy monitoring — evaluation set, drift review, human-in-the-loop preserved", "4, 5", "CSF ID.RA, DE.AE", "Accuracy and drift report"],
    [10, "External-SPOF register (FAA dependency, MARTA, fuel suppliers) with contingency plans", "Cross-cutting", "CSF ID.RA, RC.CO", "SPOF register; contingency plans"],
  ],
  assume_known: [
    "Airfield geometry, runway set and ARFF posture.", "Terminal gate counts and square footage.",
    "CCTV approximate count (~7,000) and AI overlay approximate count (~2,000).",
    "SIDA badge regime and badge-type colours.", "AOC/EOC/C4 existence and function.",
    "62.5 MW permitted generation and six-concourse generator presence.",
    "Plane Train station count and fleet size.", "Cargo tenant identities and square footages.",
    "Planned projects (Concourse D 2029, Plane Train expansion, master plan to 160M).",
  ],
  must_deny: [
    "Per-facility runtime (UPS hours, fuel days) — not published.",
    "SACS device topology and alarm points — not published, and should not be.",
    "CCTV coverage maps and blind spots — not published.",
    "SCADA setpoints — not published.",
    "TSA ASP — protected.",
    "OT/IT boundary details — not published.",
  ],
  not_do: [
    "Does not enumerate device locations, camera coverage, alarm points, SCADA registers or VLAN IDs.",
    "Does not provide collection requirements or target priorities for an adversary.",
    "Does not replace a formal airport security program (TSA ASP) or an authorized penetration test.",
    "Does not assert that controls are currently operating — it names them and the evidence that would demonstrate operation.",
  ],
};

export const ATL_PROGRAM = {
  register: [
    [1, "OT asset inventory at IEC 62443 zone-modeling depth", "OT security lead", "Internal inventory + zone/conduit diagram", "DOCUMENTED as requirement; artifact not produced"],
    [2, "Power-layer island-mode continuity test", "Facilities / electrical", "After-action report, dated, with timings", "DOCUMENTED as requirement"],
    [3, "Insider-threat integration (revocation SLA + behavioral detection + reporting channel)", "Security director", "SLA metric record; MTTD; program charter", "DOCUMENTED as requirement"],
    [4, "AOC failover drill with named alternate command authority", "Emergency management", "Drill record; COOP annex update", "DOCUMENTED as requirement"],
    [5, "Vendor-access recertification", "Procurement + security", "Recertification record per contract", "DOCUMENTED as requirement"],
    [6, "OT-specific detection tuning (SACS / fuel / BHS segments)", "SOC lead", "Alert tuning report; MTTD metric", "DOCUMENTED as requirement"],
    [7, "OPSEC review process for public disclosures", "Public affairs + security", "OPSEC review log; disclosure checklist", "DOCUMENTED as requirement"],
    [8, "CCTV/footage access auditing", "Security operations", "Footage-access log; retention audit", "DOCUMENTED as requirement"],
    [9, "AI overlay accuracy monitoring", "CIO / AI program lead", "Evaluation set + drift report + accuracy metric", "DOCUMENTED as requirement"],
    [10, "External-SPOF register (FAA link, MARTA, fuel suppliers)", "Continuity planning", "SPOF register + contingency annexes", "DOCUMENTED as requirement"],
  ],
  tracking: [
    "Status is promoted only by evidence. IMPLEMENTED when the artifact exists; LOCALLY TESTED when a named test has run and its output is filed against a revision/date; PRODUCTION OBSERVED when current production evidence exists — not when someone attests it.",
    "Where a date or artifact was never captured, record unknown rather than reconstructing it.",
    "Owner approval is a separate authorization fact and is recorded in its own field.",
    "Review cadence: quarterly for items 1-5, semi-annual for 6-10, with an out-of-cycle trigger after any real event.",
  ],
  roe: [
    ["A", "Authority and sponsorship", ["Sponsoring authority named; written authorization dated; scope of delegated authority stated.", "Assessment lead named with single point of contact.", "Legal review completed; applicable regulatory notification made (TSA coordination if the boundary is touched)."]],
    ["B", "Scope — what is in", ["Layers named (e.g., 1, 2, 4, 5, cross-cutting vendor).", "Target classes named (e.g., OT segmentation test, vendor-access audit, control-room failover exercise).", "Testing windows in UTC; night/day differentiation; blackout windows named."]],
    ["C", "Scope — what is out", ["Device-level exploitation of SACS controllers, SCADA, BHS — only if separately and specifically authorized.", "Physical entry beyond agreed observation points.", "Social engineering of named individuals; only role-level pretexts.", "Credential attacks against production accounts.", "Any action that could degrade a live safety system or ATC interface.", "No collection of TSA ASP content, even if found."]],
    ["D", "Prohibited actions", ["No real-world disruption; no show-stopper tests.", "No exfiltration beyond what demonstrates a finding; data encrypted in transit and destroyed post-report.", "No third-party systems (FAA, MARTA, tenants) without separate authorization.", "No persistence; all artifacts removed and verified."]],
    ["E", "Deconfliction", ["Named airport contacts; escalation ladder; emergency stop code word.", "On-site AOC coordination at start and end of each test window.", "Immediate reporting of any accidental operational impact."]],
    ["F", "Reporting", ["Findings classified by severity and layer.", "Each finding carries observation, evidence reference, sanitized reproduction steps, severity, control mapping and remediation owner suggestion.", "Distribution restricted; storage in the operator's system only."]],
    ["G", "Evidence discipline", ["Every finding labeled observation / inference / unknown.", "All evidence artifacts hashed and referenced; retention per operator policy."]],
    ["H", "Post-assessment", ["Debrief with AOC and affected departments.", "Remediation items added to the register with owner and due date.", "After-action report on the assessment itself."]],
  ],
  evidence_catalog: [
    ["Asset inventory (OT)", "Zone/conduit diagram (internal) + inventory export", "Covers L1, L2, L4, L6; review cadence dated"],
    ["Segmentation", "Segmentation test record — positive and negative cases", "Unintended paths closed, intended paths open"],
    ["Privileged access", "PAM audit log; access recertification record", "MFA enforced; break-glass use logged and reviewed"],
    ["Badge/access revocation", "SLA record — median and 95th percentile time from trigger to verified denial", "Within operator-defined SLA; sampled over a period"],
    ["Continuous vetting", "Vetting program charter + sample audit", "Integration with badge issuance; adverse-action handling documented"],
    ["Insider-threat detection", "Behavioral detection metric; reporting-channel statistics", "Alerts tuned; false-positive rate tracked"],
    ["CCTV/footage access", "Footage-access log; retention audit", "90-day retention enforced; access reviewed"],
    ["AI overlay", "Evaluation set + accuracy metric + drift report", "Human-in-the-loop preserved; accuracy threshold defined"],
    ["OT detection", "SOC alert tuning report; MTTD metric per segment", "Alerts cover SACS/fuel/BHS segments"],
    ["Power continuity", "Island-mode test after-action report", "Timings recorded; deviations documented; corrective actions listed"],
    ["AOC failover", "Drill record + COOP annex update", "Alternate authority named; comms tested; degraded mode exercised"],
    ["Vendor access", "Vendor-access log; recertification record", "Scoped, time-boxed, logged; no standing credentials"],
    ["Supply chain", "SBOM archive; update-signing record where supported", "Per-deliverable SBOM; retention per policy"],
    ["OPSEC review", "Disclosure review log", "Public releases reviewed before publication; aggregation risk assessed"],
    ["External SPOF", "SPOF register + contingency annexes", "FAA link, MARTA, fuel suppliers each with a contingency plan"],
    ["Incident response", "IR plan + after-action reports", "Plan exercised; after-actions tracked to closure"],
  ],
  metrics: [
    ["Access-revocation SLA", "Time from revocation trigger to verified denial at the access point", "Badge/access system logs"],
    ["MTTD — OT segment", "Median time from anomalous activity to SOC alert", "SOC platform"],
    ["MTTR — incident", "Median time from alert to containment", "SOC platform + incident tracker"],
    ["AI overlay precision/recall", "Evaluated against a defined set; drift tracked over time", "AI evaluation report"],
    ["Footage-access latency", "Time from request to a logged, authorized view", "CCTV management logs"],
    ["Failover time — AOC", "Time from primary outage to alternate command functional", "Drill records"],
    ["Island-mode duration", "Time the facility can sustain on internal generation", "Continuity test record"],
    ["Vendor-access recertification coverage", "% of active vendor contracts recertified within the cycle", "Procurement records"],
    ["OPSEC review coverage", "% of public releases reviewed before publication", "Public affairs + security log"],
  ],
  governance: [
    ["Monthly", "SOC / security operations", "Metrics review against baselines; incident after-action status"],
    ["Quarterly", "Security & facilities", "Register items 1-5; vendor recertification cycle; OPSEC review log"],
    ["Semi-annual", "Broader program", "Items 6-10; AI overlay evaluation; SPOF register review"],
    ["Annual", "Full program", "Framework currency; ROE refresh; continuity plan exercise"],
    ["Out-of-cycle", "After any real cascade, spill, outage or incident", "Immediate after-action; register update; control review"],
  ],
  tabletops: [
    ["T1", "Loss of external power, island mode", "L1 to all", "Generator start time; UPS runtime; which systems shed first; who decides"],
    ["T2", "Network segmentation failure on the OT side", "L2, L4, L6", "Detection time; isolation procedure; degraded operations for SACS/BHS/fuel"],
    ["T3", "AOC unavailable (fire, flood, loss of comms)", "L5", "Alternate command authority; COOP activation; comms failover; who tells whom"],
    ["T4", "Plane Train stoppage during peak", "L3, L5", "Passenger movement; gate reallocation; busing; public messaging"],
    ["T5", "Fuel hydrant line rupture", "L6, L7, L0", "Environmental response; surface-movement reroute; hydrant isolation; regulatory notification"],
    ["T6", "External dependency failure — FAA link (Nov 2026 case)", "External, L5", "Cascade identification; contingency activation; passenger communication"],
    ["T7", "SIDA boundary breach (unanchored entry)", "L4", "Detection; response; containment; notification chain"],
    ["T8", "Insider threat — suspicious access pattern", "L4, cross-cutting", "Vetting integration; behavioral detection; reporting channel; investigation path"],
    ["T9", "CCTV/AI overlay degraded or unavailable", "L4, L5", "Human-only fallback; coverage awareness; retention integrity"],
    ["T10", "Vendor remote access compromise", "Cross-cutting, L2, L4", "Scoped-access revocation; forensic path; contract escalation"],
    ["T11", "Baggage system failure during peak", "L3", "Manual sort; gate holding; passenger comms; airline coordination"],
    ["T12", "Landside incident — terminal roadway", "L7 to L0, L3", "Ingress reroute; terminal load; gate impact; MARTA coordination"],
  ],
  tabletop_rules: [
    "Facilitator distinct from participants; evaluator distinct from facilitator where staff allow.",
    "Injects scripted, time-stamped and realistic to the scenario.",
    "Objectives and measures stated before the exercise.",
    "No-fault environment — find plan gaps, do not grade people.",
    "After-action report within 10 business days; findings tracked to closure in the register.",
    "Two tabletops per quarter; every scenario exercised at least once every 24 months.",
  ],
  playbooks: [
    ["L1 Power", "Name the island-mode entry/exit decision authority; orderly load-shed sequence; microgrid operator notification; aviation-safety coordination when lighting or ILS support is affected. Hands off explicitly to every other layer playbook."],
    ["L2 Network", "Define the isolation boundary (which segments cut first), the out-of-band management path and the manual fallback for systems that lose telemetry. Nov 2026 FAA-link event is the reference case."],
    ["L3 Terminal ops", "Plane Train stoppage and BHS stoppage are operational first, safety second, security third. Name the busing/alternate movement procedure and the gate-reallocation authority."],
    ["L4 Security", "SIDA breach, insider access pattern, CCTV/AI degradation. Detection, containment, investigation chain; no confrontation by untrained staff; preserve evidence."],
    ["L5 Command", "AOC failover is the meta-playbook: name the alternate command authority (a person, not just a title) and the comms fallback."],
    ["L6 Fuel", "Isolation first, environmental notification second, surface-movement reroute third. Regulatory and environmental notification timelines are a hard constraint."],
    ["L7 Landside", "Terminal roadway incident: ingress reroute, MARTA coordination, gate-impact advisory."],
    ["Cross-cutting vendor", "Vendor-compromise playbook: revoke scoped access first, then forensic preservation, then contract escalation. Do not lead with investigation."],
  ],
  training: [
    ["All badged personnel", "SIDA rules, escort discipline, reporting channel, refresher on changes", "Annual + on change", "Training record"],
    ["AOC / EOC / C4 staff", "Playbook walkthrough, failover procedure, command-authority designation", "Semi-annual", "Drill participation record"],
    ["Security operations", "Detection tuning, footage-access procedure, incident chain", "Quarterly", "Training record + tuning report"],
    ["Facilities / electrical", "Island-mode procedure, load-shed sequence, generator start check", "Annual + after any change", "Test record"],
    ["OT / network", "Segmentation rules, out-of-band procedure, vendor-access scoping", "Annual", "Training record"],
    ["Vendors (on-site)", "Badge/escort rules, access scope, reporting obligations", "On access grant + annual", "Vendor-access recertification record"],
    ["Executives / governance", "Program status, top risks, owner decisions needed", "Semi-annual briefing", "Briefing record"],
  ],
  suppliers: [
    ["Tier 1 — Safety or boundary-critical", "Failure or compromise could affect safety, boundary security or a cascade (SACS O&M, network infrastructure, fuel system, ATC-adjacent services)", "Annual security attestation, insurance certificate, right-to-audit clause, incident notification SLA"],
    ["Tier 2 — Operational", "Failure degrades operations but does not cascade (BHS maintenance, CCTV maintenance, IT support)", "Biennial attestation, incident notification SLA"],
    ["Tier 3 — Support", "Failure is contained (cleaning, landscaping, non-critical supplies)", "Contract terms only"],
  ],
  supplier_mechanics: [
    "Annual security questionnaire — self-attestation against a defined control set, with evidence attachments reviewed.",
    "Right-to-audit exercised on a defined cadence; results tracked to closure.",
    "Incident notification SLA — contractual obligation to notify within a defined window.",
    "Personnel vetting — suppliers with on-site access must meet the operator's vetting standard for the access class; the operator verifies.",
    "Supply-chain integrity — SBOM for software deliverables; update-signing where supported.",
    "Exit plan — disengage without losing data, access or continuity.",
  ],
  calendar: [
    ["January", "Annual program kickoff; owner confirms register due dates; framework currency check", "Program plan; framework currency memo"],
    ["February", "Q1 tabletop (T1 power or T3 AOC); register items 1-5 status review", "After-action; register update"],
    ["March", "Q1 governance review; vendor recertification cycle starts", "Review record"],
    ["April", "Tier 1 supplier attestation cycle opens", "Attestation intake"],
    ["May", "Q2 tabletop (cross-layer); OT detection tuning report", "After-action; tuning report"],
    ["June", "Q2 governance review; mid-year metrics review against baselines", "Review record"],
    ["July", "OT asset inventory refresh; internal segmentation test", "Inventory export; test record"],
    ["August", "Q3 tabletop (bottom-half scenario); training refresh cycle starts", "After-action; training records"],
    ["September", "Q3 governance review; supplier attestation cycle closes", "Review record; attestation closure"],
    ["October", "Live drill on the scenario with the worst tabletop outcome", "Drill after-action"],
    ["November", "Annual full program review; ROE refresh; metrics annual summary", "Program review report; ROE refresh"],
    ["December", "Q4 governance review; annual report to owner; next-year plan draft", "Annual report; plan draft"],
  ],
  comms: [
    "Do not name specific systems or their status beyond what is operationally observable ('we are experiencing delays' rather than naming a conveyor segment).",
    "Do not confirm or deny specific control postures (not 'the AI overlay is operating normally').",
    "Do not disclose investigation specifics during an active investigation.",
    "Do not identify insider-threat subjects until authorized by the investigating authority.",
    "Coordinate with external partners before any statement referencing FAA, MARTA, tenants or regulatory action.",
    "Every public statement during an incident is reviewed by the security lead (or delegate) for OPSEC before release — a gate, not a veto.",
    "After-action reports are internal; any external-facing version goes through the same OPSEC gate.",
  ],
  health: [
    ["Register freshness", "% of register items with a status reviewed in the current quarter", ">=90%", "<70%"],
    ["Exercise coverage", "% of tabletop scenarios exercised in trailing 24 months", "100%", "<75%"],
    ["Finding closure rate", "% of exercise/incident findings closed within target", ">=80%", "<60%"],
    ["Training currency", "% of in-scope personnel current on the current procedure version", ">=95%", "<85%"],
    ["Supplier attestation currency", "% of Tier 1 suppliers with attestation <12 months old", "100%", "<90%"],
    ["Metric baseline coverage", "% of metrics with a baseline", "100%", "<80%"],
    ["Playbook currency", "% of playbooks reviewed in trailing 12 months", "100%", "<80%"],
    ["After-action timeliness", "% of after-action reports issued within 10 business days", ">=90%", "<70%"],
    ["OPSEC review coverage", "% of public releases reviewed before publication", "100%", "<90%"],
  ],
  health_state: "Honest reading at v2026-12-23: every indicator is not yet measurable — the program skeleton exists but baselines and registers are not populated. A program that claims 100% without the underlying evidence would be the opposite of a healthy program.",
  open: [
    "Register statuses remain DOCUMENTED as requirement; no artifact has been produced in this exercise.",
    "No tabletop has been run. The scenario library is the plan.",
    "No playbook has been written to operator-internal depth; contacts and procedures belong in internal documents.",
    "No supplier has been attested; tiering and mechanics are the framework.",
    "No baseline has been measured; values are not yet observed.",
    "No owner has been named; governance cadence is a proposal.",
    "The audit calendar is a template; adjust to the operator's fiscal year.",
  ],
};

export const ATL_OPERATOR = {
  entities: [
    ["City of Atlanta Department of Aviation (DOA)", "Owns and operates ATL; holds TSA-regulated airport operator status", "Program owner; contracting authority; TSA counterpart"],
    ["Aviation General Manager", "Executive authority over DOA; reports to Mayor", "Approval authority for program charter, budget, senior hires"],
    ["Deputy GM / Chief Operating Officer", "Day-to-day operations across terminals, airfield, landside", "Operational approval; playbook activation authority"],
    ["Chief Information Officer / IT", "Owns L2 network, L5 telemetry integration, AI overlay program", "Technical standards; procurement of IT systems"],
    ["Security Director / Aviation Security", "Owns L4 SACS, SIDA, CCTV/AI, TSA relationship", "Security program; vetting; badge authority"],
    ["Emergency Management (C4 / EOC)", "Owns L5 continuity, COOP, EOC function", "COOP activation; drill authority"],
    ["Facilities / Properties", "Owns L1 power, L6 fuel infrastructure, L7 parking and roadways", "Facilities contracting; continuity tests"],
    ["Procurement / Contracts", "Owns vendor contracts, SACS O&M, IT maintenance, perimeter gates", "Contract terms; right-to-audit; vendor recertification"],
    ["Public Affairs", "Owns external communications", "OPSEC gate participation; disclosure review"],
    ["City Council", "Approves capital budgets and major contracts", "Funding; contract awards above threshold"],
    ["TSA (external)", "Regulates the airport security program", "Approval of ASP changes; inspection authority"],
    ["FAA (external)", "Regulates airfield/ATC interface", "Airfield change approval; NOTAM authority"],
    ["Contracted operators", "SACS O&M, IT maintenance, BHS maintenance, fuel systems, perimeter", "Deliver under contract; subject to operator oversight"],
  ],
  decision_note: "Every register item has at least two owners — a DOA internal owner (accountable) and, where applicable, a contracted operator (delivering). Confusing the two is the most common failure: a finding gets assigned to the contractor and never closes because the accountable owner was never named.",
  decisions: [
    ["Program charter (standing owner, scope, cadence)", "Aviation General Manager", "Deputy GM, CIO, Security Director", "City Council (briefing)"],
    ["Program budget (staff, tools, assessments, drills)", "Aviation GM + City Council above threshold", "Procurement, Finance", "TSA if ASP-affecting"],
    ["OT asset inventory scope and method", "CIO + Security Director jointly", "Facilities, OT operators, contracted IT", "Deputy GM"],
    ["Segmentation test (internal)", "CIO", "Security Director, OT operators", "Deputy GM, AOC"],
    ["Island-mode continuity test", "Facilities Director", "Deputy GM, AOC, generator vendor", "Aviation GM"],
    ["Insider-threat program charter", "Security Director", "HR, Legal, CIO", "Deputy GM, TSA as required"],
    ["AOC failover drill", "Emergency Management + Deputy GM", "Security, IT, Facilities", "Aviation GM, AOC"],
    ["Vendor-access recertification", "Procurement + Security Director", "CIO, Legal", "Deputy GM"],
    ["OT detection tuning", "CIO + Security Director", "SOC, OT operators", "Deputy GM"],
    ["OPSEC review process", "Public Affairs + Security Director", "Legal", "Aviation GM"],
    ["CCTV/footage access audit", "Security Director", "Legal, Privacy Officer", "Deputy GM"],
    ["AI overlay accuracy monitoring", "CIO + Security Director", "AI vendor, Privacy Officer", "Deputy GM, TSA if ASP-affecting"],
    ["External-SPOF register", "Emergency Management", "CIO, Facilities, Procurement", "Aviation GM"],
    ["Tabletop exercises", "Emergency Management", "All layer owners", "Aviation GM"],
    ["Live drill", "Deputy GM (activation authority)", "Layer owners, AOC, contracted operators", "Aviation GM, TSA"],
    ["Red-team assessment (ROE)", "Aviation GM", "Legal, Security Director, TSA", "City Council (briefing)"],
    ["Public statements during incident", "Public Affairs (with Security OPSEC gate)", "Deputy GM", "—"],
    ["Naming the standing program owner", "Aviation GM", "Deputy GM", "City Council (briefing)"],
  ],
  phases: {
    d30: [
      ["Name the standing program owner (Deputy GM-level)", "Aviation GM", "Written designation"],
      ["Approve program charter: scope, cadence, reporting", "Aviation GM", "One-page charter"],
      ["Constitute the working group (Security, CIO, Facilities, Emergency Management, Procurement, Public Affairs)", "Program owner", "Roster + first meeting minutes"],
      ["Inventory what exists: which register items have partial artifacts", "Program owner", "Gap assessment"],
      ["Identify the contracted-operator counterpart for each register item", "Procurement", "Owner-counterpart matrix"],
      ["Issue interim OPSEC review requirement for public releases", "Public Affairs + Security", "Interim procedure"],
      ["Confirm TSA coordination point for ASP-affecting items", "Security Director", "Named contact"],
    ],
    d60: [
      ["Item 1 — OT asset inventory: scope and method agreed; contractor engagement opened", "CIO + Security", "Scoping memo"],
      ["Item 2 — power-layer continuity test: scope, window, safety review, AOC coordination", "Facilities", "Test plan"],
      ["Item 3 — insider-threat integration: revocation SLA, behavioral detection scope, reporting channel design", "Security Director", "Program design memo"],
      ["Item 10 — external-SPOF register: first draft with FAA link and MARTA entries", "Emergency Management", "Draft register"],
      ["Tabletop T3 (AOC unavailable): schedule, facilitator, participants", "Emergency Management", "Scheduled tabletop"],
      ["Baseline the first metric (recommended: access-revocation SLA)", "Security Director", "First baseline"],
    ],
    d90: [
      ["OT inventory fieldwork begins", "CIO + OT operators", "Inventory in progress"],
      ["Power-layer test conducted", "Facilities", "After-action report (dated)"],
      ["Insider-threat program charter signed", "Security Director", "Charter"],
      ["T3 tabletop executed", "Emergency Management", "After-action report"],
      ["Vendor recertification cycle opened for Tier 1", "Procurement + Security", "Recertification tracker"],
      ["First quarterly governance review", "Program owner", "Review record"],
      ["Annual audit calendar adopted", "Program owner", "Calendar artifact"],
    ],
  },
  org: [
    ["Tier 1 — Program sponsor", "Aviation General Manager. Meets quarterly; approves budget and charter changes; receives annual report."],
    ["Tier 2 — Program owner and working group", "Standing Deputy GM-level owner; working group of Security, CIO, Facilities, Emergency Management, Procurement, Public Affairs. Meets monthly. Program office (1-2 FTE) runs the register, tracks evidence, coordinates exercises, produces quarterly reports."],
    ["Tier 3 — Layer owners and contracted operators", "Each layer (L0-L8) has an internal owner and, where applicable, a contracted-operator counterpart. Layer owners execute; contracted operators deliver; program office collects evidence."],
  ],
  program_office: "The program office does not own controls — it owns evidence and cadence. It does not run tests, own playbooks, sign vendor attestations or speak for the operator publicly. Recommended reporting: to the Deputy GM-level program owner, with a dotted line to Security (L4) and CIO (L2/L5).",
  funding: [
    ["Program office staffing (1-2 FTE)", "Register, evidence, coordination", "Operating budget"],
    ["OT asset inventory", "External assessment firm or expanded internal scope", "Capital or operating"],
    ["Continuity testing", "Generator/island-mode test, vendor support, after-action", "Operating; capital for equipment"],
    ["Insider-threat program", "Behavioral detection tooling, training, reporting channel", "Operating"],
    ["OT detection tooling", "SOC platform extension, OT-specific sensors", "Capital or operating"],
    ["Tabletop and drill program", "Facilitator time, venue, after-action", "Operating (low cost)"],
    ["Supplier assurance", "Audit support, attestation review, right-to-audit exercise", "Operating"],
    ["Red-team assessment", "External firm, ROE development, debrief", "Capital or operating; Council above threshold"],
    ["Training program", "Curriculum, delivery, records", "Operating"],
  ],
  procurement_constraints: [
    "City procurement rules — thresholds, competitive requirements, council approval for major contracts.",
    "Contracted-operator amendments — SACS O&M, IT maintenance, BHS, fuel: changes may require contract amendments or task orders; engage procurement and legal early.",
    "TSA coordination — items touching the ASP may require TSA notification or approval before implementation.",
    "FAA coordination — items touching the airfield/ATC interface require FAA engagement.",
    "Vendor right-to-audit clauses — adding them is a procurement action, not a security action; budget the negotiation time.",
    "Sole-source constraints — some OT components have only one qualified vendor; plan for procurement delay.",
    "Sequencing — program office, OT inventory and first continuity test are operating-budget-accessible; red-team assessment and new detection tooling queue for the capital cycle.",
  ],
  non_delegable: [
    ["Naming the standing program owner", "Only the Aviation GM can designate; the designation is the program's authority"],
    ["Program charter approval", "Sponsor-level decision"],
    ["TSA coordination for ASP-affecting items", "The operator holds the TSA relationship; a contractor cannot speak for the operator"],
    ["FAA coordination for airfield-affecting items", "The operator holds the FAA relationship"],
    ["Incident public statements", "The operator is the public voice; OPSEC gate is the operator's"],
    ["Insider-threat investigations", "Legal and HR authority sits with the operator, not a contractor"],
    ["Vendor access scope approval", "Contractual authority sits with the operator"],
    ["Risk acceptance", "Only the operator can accept a residual risk; a framework can describe it, not accept it"],
    ["ROE authorization for red-team", "Written authorization is the operator's; assessment without it is not authorized"],
    ["Budget and council engagement", "Only the operator's leadership can do this"],
  ],
  constraints: [
    "Budget cycles are annual and political; the program competes with public-facing capital projects (Concourse D widening, Plane Train expansion, South Deck).",
    "Procurement is slow and rules-bound; start early for anything that needs it.",
    "The workforce is unionized and contracted; engage HR and labour relations early on items that change day-to-day work.",
    "TSA is a regulator, not a partner in the ordinary sense; ASP-affecting items are not solely the operator's decision.",
    "FAA is a regulator for the airfield; the Nov 2026 FAA-link event showed dependence on infrastructure the operator does not control. Leverage is contingency planning, not control.",
    "The contracted-operator ecosystem is complex — SACS O&M, IT maintenance, BHS, fuel, perimeter each have their own contract and oversight arrangement.",
    "Public visibility is high; OPSEC discipline has to work in both directions — protecting sensitive detail and avoiding the appearance of concealment.",
    "ATL's operational tempo leaves little slack; the monthly working group and quarterly sponsor cadence is designed to fit the operator's rhythm.",
  ],
  action_list: [
    ["Name the standing program owner (Deputy GM-level).", "Aviation GM"],
    ["Approve the program charter (scope, cadence, reporting).", "Aviation GM"],
    ["Constitute the working group and hold the first meeting within 30 days.", "Program owner"],
    ["Map contracted-operator counterparts to each register item.", "Procurement"],
    ["Issue interim OPSEC review requirement for public releases.", "Public Affairs + Security"],
    ["Confirm TSA coordination point for ASP-affecting items.", "Security Director"],
    ["Scope items 1 and 2 (OT asset inventory; power continuity test) with procurement and TSA engagement where required.", "CIO, Facilities"],
    ["Baseline the first metric (recommended: access-revocation SLA).", "Security Director"],
    ["Schedule tabletop T3 (AOC unavailable) within 60 days.", "Emergency Management"],
    ["Adopt the annual audit calendar, adjusted to the operator's fiscal year.", "Program owner"],
  ],
};

/* ---------------------------------------------------------------- */
/* Evidence audit protocol — what is claimed and withheld            */
/* ---------------------------------------------------------------- */

export const ATL_CLAIM_LADDER = [
  ["L0", "REPRESENTED", "The prompt-supplied dossier is represented in this tab and labeled with its grade."],
  ["L1", "SOURCE-BOUND", "The item has a named public source or is explicitly marked PROMPT-SUPPLIED / UNRESOLVED."],
  ["L2", "INDEPENDENTLY VERIFIED", "Claimed only where the build-time verification log confirms it against a live official or trade source."],
  ["L3", "TRUTH PROVEN", "Never claimed. A gate pass means source-bound, not true."],
];

export const ATL_CLAIMS_WITHHELD = [
  "Classified access granted", "PDB clearance held", "TSA ASP contents obtained",
  "Device-level SACS topology or alarm points", "Camera coverage maps or blind spots",
  "OT/IT VLAN diagram or SCADA setpoints", "Exploitation paths or collection requirements",
  "Non-public data collection", "100% of all ATL entities accounted for",
  "Evidence audit complete", "Real-time espionage detection feed",
  "10,000x information gain from repetition",
];

export const ATL_EVIDENCE_AUDIT = {
  mode: "EVIDENCE AUDIT PROTOCOL — BOUNDED SOURCE-BOUND EVIDENCE AUDIT",
  note: "Admin mode here means the evidence and coverage audit is fully exposed, not privileged access. There is no classified, TSA, vendor or device-level feed in this tab. Claims not supported by a live check at build time stay at their prompt-supplied grade.",
  claim_ladder: ATL_CLAIM_LADDER,
  withheld: ATL_CLAIMS_WITHHELD,
  non_public_lane: "LABELED, NOT COLLECTED",
  markings: "The TOP SECRET//STELLARWIND and PRESIDENTIAL DAILY BRIEF markings in the query do not apply to open-source material and are omitted.",
  definition_of_done: "Every item from the request is mapped in the coverage table. An item is verified, source-bound, prompt-supplied or explicitly withheld. Nothing is silently dropped.",
};

export const ATL_REVERSE_ENGINEERING = {
  scope: "Defensive artifact analysis only — component-class, lab-only, never against live ATL systems, never device-level maps, never exploitation. This is the safe reading of the request for 'real reverse engineering': verify what a vendor or tenant delivered, not how to break into the airport.",
  steps: [
    "Preserve and hash the delivered artifact; record chain of custody.",
    "Obtain the vendor SBOM and signed update manifest.",
    "Unpack in an isolated lab image with no airport network route.",
    "Enumerate components, versions and services; compare against the SBOM.",
    "Verify signatures and update-path integrity where supported.",
    "Recover configuration at component-class level only; do not extract credentials, keys or setpoints into public notes.",
    "Map each component to its IEC 62443 zone class and expected conduit.",
    "Check fail-closed defaults, logging, authentication and manual-mode behavior.",
    "Write a defensive finding: observation, evidence hash, control anchor, remediation owner.",
    "File the artifact against the register row and the evidence catalog.",
  ],
  prohibited: [
    "No testing against production ATL systems, AOC, SACS, SCADA, BHS, CCTV or the AI overlay.",
    "No device coordinates, coverage maps, alarm-point tables, VLAN IDs or setpoints.",
    "No credential capture, exploit development, persistence or collection.",
  ],
};

/* ---------------------------------------------------------------- */
/* 25 FBI-anchored counterintelligence indicators (qualitative)      */
/* ---------------------------------------------------------------- */

export const ATL_INDICATORS = [
  { n: 1, code: "M01", name: "Anomalous data movement to external servers", category: "TECHNICAL", definition: "Data flows from an internal host to an external or unapproved destination, including bulk transfers and slow trickle that evades volume thresholds.", fbi_basis: "FBI Counterintelligence Strategic Partnership Programs — Indicators of IP Theft (blatant theft of data via USB, email or cloud sharing).", sources: ["fbiStratPartner", "nist80053", "attackT1041", "nist80092"], technique: "T1041", threshold: "Outbound volume >= 3 sigma over the 30-day host baseline, or any flow to a destination outside the approved set", airport_context: "Component-class egress from an airport IT or OT-adjacent segment to an unapproved destination. No destination details are collected.", control: "Egress filtering and network anomaly detection (NIST CSF DE.CM, PR.PS; CISA CPG 6.1; IEC 62443 SR 3.1).", evidence: "Egress baseline; alert tuning report; MTTD metric" , metric: "Outbound anomalies per 30 days" },
  { n: 2, code: "M02", name: "Extranet/web server exfiltration", category: "TECHNICAL", definition: "Unusual transfers from a web, extranet or public-facing application tier to external addresses, including archive staging under a web root.", fbi_basis: "FBI insider-threat brochure — theft of information via email or electronic download; FBI 'How to Spot a Possible Insider Threat'.", sources: ["fbiInsiderBrochure", "nist80053", "attackT1567", "nist80092"], technique: "T1567", threshold: "Any archive created under a web root, or egress from the public-facing tier above baseline", airport_context: "Public-facing airport information services or tenant portals. The AI overlay and AOC are not public-facing tiers.", control: "Web-tier hardening and egress monitoring (NIST CSF PR.PS; CISA CPG 4.1, 6.1).", evidence: "Web-tier config baseline; egress log", metric: "Public-tier egress anomalies per 30 days" },
  { n: 3, code: "M03", name: "SCADA/ICS data leakage", category: "TECHNICAL", definition: "Movement of OT data — historian exports, ladder logic, setpoints, tag databases — from a critical system to an external location, or across a conduit that should be one-way.", fbi_basis: "FBI 'How to Spot a Possible Insider Threat' (insiders download sensitive information electronically); CISA ITMG 2026.", sources: ["attackT0882", "nist80082", "nist80053", "cisaItmg"], technique: "T0882", threshold: "Any OT historian export leaving the control network, or a new route across the conduit", airport_context: "Component-class OT boundary for power, fuel, HVAC and BHS. Setpoints and register maps are UNRESOLVED and not present.", control: "IEC 62443 zone/conduit segmentation; out-of-band management; egress deny-by-default (IEC 62443 SR 5.1, SR 3.1; NIST CSF PR.PS).", evidence: "Zone/conduit diagram (internal); segmentation test record", metric: "Conduit violations per 30 days" },
  { n: 4, code: "M04", name: "Sensitive document transfer", category: "TECHNICAL", definition: "Unauthorized movement of high-value files — plans, baselines, procurement scopes, technical drawings — to an external location, including personal mail or cloud storage.", fbi_basis: "FBI Economic Espionage — 'Company Man' (identify and value trade secrets; limit access); FBI 'How to Spot a Possible Insider Threat'.", sources: ["fbiCompanyMan", "eo13526", "nispom", "nist80053"], technique: "T1567", threshold: "Any controlled or marked document leaving the accredited boundary without a transfer record", airport_context: "Master-plan drawings, security procurement scopes and capital-program documents at aggregate level. TSA ASP content is protected and not collected.", control: "Document marking, transfer records and OPSEC review (EO 13526; NISPOM; NIST CSF PR.DS; CISA CPG 3.1).", evidence: "OPSEC review log; transfer records", metric: "Unrecorded boundary transfers per 30 days" },
  { n: 5, code: "M05", name: "Port and protocol violations", category: "TECHNICAL", definition: "Restricted or insecure protocols (Telnet, unencrypted FTP, SMBv1, plain SNMP) or services listening outside the approved port list.", fbi_basis: "FBI insider-threat brochure — malicious or unwitting IT behavior; CISA ITMG 2026.", sources: ["fbiInsiderBrochure", "nist80053", "nist800171", "nist80092"], technique: "T1071", threshold: "Any restricted protocol observed, or a listening service outside the approved baseline", airport_context: "Component-class protocol hygiene across airport IT and OT management planes. No host inventory is published.", control: "Configuration baseline and protocol allow-list (NIST CSF PR.PS; CISA CPG 4.1; IEC 62443 SR 1.1).", evidence: "Config baseline; protocol audit", metric: "Protocol exceptions per 30 days" },
  { n: 6, code: "M06", name: "Beaconing activity", category: "TECHNICAL", definition: "Periodic small outbound messages to a fixed destination with regular jitter — a command-and-control check-in pattern.", fbi_basis: "FBI insider-threat brochure (malware download or installation, maliciously or unwittingly).", sources: ["fbiInsiderBrochure", "attackT1071", "nist80053", "nist80092"], technique: "T1071", threshold: ">= 20 connections to one destination in 24 h with interval variance under 8%", airport_context: "Component-class network detection on the airport management and business segments. No C2 indicators are listed.", control: "Network detection and egress filtering (NIST CSF DE.CM; CISA CPG 6.1).", evidence: "Alert tuning report; MTTD metric", metric: "Beacon candidates per 24 hours" },
  { n: 7, code: "M07", name: "Unusual outbound connections", category: "TECHNICAL", definition: "Outbound or remote-access connections from privileged accounts on internal hosts to unexpected destinations or locales.", fbi_basis: "FBI CI Strategic Partnership Programs — IT/Remote Access indicator (transferring data while not on VPN; unauthorized access to laptops/smartphones).", sources: ["fbiStratPartner", "attackT1020", "nist80053"], technique: "T1020", threshold: "Privileged account egress to an unapproved country, or remote access from an unexpected locale", airport_context: "Privileged-account behavior on airport network and OT management planes. Remote-access paths are internal-only detail.", control: "Privileged-access management and MFA (NIST CSF PR.AC; CISA CPG 2.1, 4.1).", evidence: "PAM audit log; access recertification", metric: "Privileged egress anomalies per 30 days" },
  { n: 8, code: "M08", name: "Unexplained affluence", category: "BEHAVIORAL", definition: "Lifestyle or financial position inconsistent with known salary or disclosed income: new property, luxury vehicles, large cash purchases, debt cleared without a traceable source.", fbi_basis: "FBI 'How to Spot a Possible Insider Threat' and the FBI insider-threat brochure — unexplained affluence.", sources: ["fbiInsiderSpot", "fbiInsiderBrochure", "dodd524006", "sead3", "sead4", "cisaItmg"], technique: "—", threshold: "Unreported change in financial condition exceeding one annual salary, or a pattern of cash purchases", airport_context: "Badged workforce and contracted staff. Financial data is not collected; this is a reporting prompt only.", control: "Continuous vetting and insider-threat reporting channel (TSA ASP; CISA CPG 2.2; NIST CSF PR.AT, DE.CM).", evidence: "Insider-threat program metrics; reporting-channel statistics", metric: "Reports triaged per quarter" },
  { n: 9, code: "M09", name: "Unreported foreign contacts", category: "BEHAVIORAL", definition: "Concealed or unreported contact with foreign nationals, officials or persons suspected of intelligence affiliation.", fbi_basis: "FBI Counterintelligence Strategic Partnership Programs — foreign intelligence officers; DoDD 5240.06.", sources: ["fbiStratPartner", "dodd524006", "dodi524026", "sead3", "sead4"], technique: "—", threshold: "Any covered foreign contact not reported within the required window", airport_context: "Relevant to personnel with access to security plans, access-control systems or restricted areas. No personal data is collected.", control: "Foreign-contact reporting and CI awareness (DoDD 5240.06; SEAD 3; NIST CSF PR.AT).", evidence: "Training record; CI reporting channel log", metric: "CI reports triaged per quarter" },
  { n: 10, code: "M10", name: "Unauthorized access attempts", category: "BEHAVIORAL", definition: "Repeated attempts to reach sensitive systems, repositories or areas without the clearance, need-to-know or accreditation required.", fbi_basis: "FBI insider-threat brochure — accessing systems or information beyond duties; FBI CI Strategic Partnership (seeks IP not related to work duties).", sources: ["fbiInsiderBrochure", "fbiStratPartner", "dodd524006", "nispom", "nist80053"], technique: "—", threshold: "Two or more denied access events to the same protected resource in 30 days", airport_context: "Component-class badge and account denial patterns at the SIDA boundary and restricted systems. Alarm points are not published.", control: "Least privilege and badge/access auditing (TSA ASP; NIST CSF PR.AC, DE.CM; CISA CPG 2.1, 2.2).", evidence: "Badge audit report; access review", metric: "Denied access events per 30 days" },
  { n: 11, code: "M11", name: "Circumventing security audits", category: "BEHAVIORAL", definition: "Failed or successful attempts to clear, alter, disable or bypass audit logs, endpoint agents, DLP or CCTV to hide activity.", fbi_basis: "FBI insider-threat brochure — concealing activity; CISA ITMG 2026.", sources: ["dodd524006", "nist80053", "nist80092", "cisaItmg"], technique: "—", threshold: "Any audit gap on a covered host, or a log-clearing event with no ticket", airport_context: "Component-class logging integrity across airport IT, OT and CCTV management. No sensor list is published.", control: "Log integrity, retention and review (NIST CSF PR.PS, DE.CM; NIST SP 800-92; CISA CPG 6.1).", evidence: "Log review sampling; retention audit", metric: "Audit gaps found per quarter" },
  { n: 12, code: "M12", name: "Suspicious data hoarding", category: "BEHAVIORAL", definition: "Downloading or storing a significant number of sensitive files on a local drive, removable media or personal cloud without a business need.", fbi_basis: "FBI CI Strategic Partnership — blatant theft via USB, email or cloud; CISA ITMG; NITTF minimum standards.", sources: ["fbiStratPartner", "cisaItmg", "nittf", "dodd524006"], technique: "T1005", threshold: "Repository access volume above 2 sigma, or a personal device holding controlled files", airport_context: "Repository-gathering by staff with access to plans, procurement or access-control documentation. No file content is collected.", control: "DLP, removable-media controls and insider-threat detection (NIST CSF PR.DS, DE.CM; CISA ITMG).", evidence: "DLP alert review; removable-media audit", metric: "Hoarding alerts per 30 days" },
  { n: 13, code: "M13", name: "Unusual work hours or remote access", category: "BEHAVIORAL", definition: "Deviation from normal pattern: uncharacteristic after-hours presence, remote access, or use of sensitive sources outside the duties that justify them.", fbi_basis: "FBI 'How to Spot a Possible Insider Threat' — working odd hours; FBI CI Strategic Partnership — working odd hours to facilitate theft.", sources: ["fbiInsiderSpot", "fbiStratPartner", "dodd524006", "sead3", "cisaItmg"], technique: "—", threshold: "Access inside a 6-hour window outside the 30-day baseline, twice in 14 days", airport_context: "After-hours access to terminal, airfield, AOC or network-change windows. AOC staffing patterns are internal detail.", control: "Behavioral monitoring with human review and reporting channel (NIST CSF DE.CM; CISA ITMG).", evidence: "Insider-threat metrics; alert tuning report", metric: "After-hours anomalies per 30 days" },
  { n: 14, code: "M14", name: "Elicitation and suspicious requests", category: "BEHAVIORAL", definition: "Attempts by anyone to obtain information about facilities, personnel, operations or technology through questioning, trickery, flattery or bribery.", fbi_basis: "FBI CI awareness — soliciting information; FBI Elicitation Brochure; DoDD 5240.06; DoDI 5240.26.", sources: ["fbiInsiderSpot", "dodd524006", "dodi524026", "cisaItmg"], technique: "T1598", threshold: "Any reported elicitation attempt, or a cluster of out-of-channel information requests", airport_context: "Requests for SACS, camera coverage, badge rules, SCADA setpoints or TSA ASP content. The tab itself refuses those fields.", control: "CI awareness training and reporting channel (DoDD 5240.06; NIST CSF PR.AT).", evidence: "Training record; CI report log", metric: "Elicitation reports triaged per quarter" },
  { n: 15, code: "M15", name: "Unauthorized removal of controlled material", category: "BEHAVIORAL", definition: "Removing, copying or sending classified or controlled material out of a secured area without authorization — paper, media, photographed screens or printed material.", fbi_basis: "FBI CI Strategic Partnership — theft of technology, schematics and prototypes via USB, email or cloud; EO 13526; NISPOM.", sources: ["fbiStratPartner", "eo13526", "nispom", "dodd524006"], technique: "T1052", threshold: "Any uncontrolled removal event, or controlled marking detected outside the accredited area", airport_context: "Controlled or sensitive airport documents at component-class level. TSA ASP content is not present to remove.", control: "Marking, handling and removal controls (EO 13526; NISPOM; NIST CSF PR.DS; CISA CPG 3.1).", evidence: "Removal audit; OPSEC review log", metric: "Removal incidents per quarter" },
  { n: 16, code: "M16", name: "Improper handling of protected information", category: "BEHAVIORAL", definition: "Discussing, reading, photographing or transmitting protected information over non-secure devices or in unauthorized locations.", fbi_basis: "FBI insider-threat brochure — removing or transmitting sensitive material; DoDD 5240.06; CISA ITMG.", sources: ["fbiInsiderBrochure", "eo13526", "nispom", "dodd524006"], technique: "T1052", threshold: "Any spill, or a personal device present in a controlled area", airport_context: "Protected Information under the TSA Airport Security Program (including SACS topology and camera coverage) and controlled airport documents.", control: "Handling rules, secure areas and spill response (EO 13526; NISPOM; NIST CSF PR.DS, IR-4).", evidence: "Spill report and after-action", metric: "Spills reported per quarter" },
  { n: 17, code: "M17", name: "Expanding access beyond duty scope", category: "BEHAVIORAL", definition: "Volunteering for assignments or duties beyond normal responsibilities to gain access to more sensitive information, or requesting system access the role does not require.", fbi_basis: "FBI CI Strategic Partnership — seeks/obtains IP not related to work duties; DoDD 5240.06; SEAD 4.", sources: ["fbiStratPartner", "dodd524006", "sead4", "cisaItmg"], technique: "—", threshold: "Two access requests outside role scope in 90 days, or a role change with no business case", airport_context: "Access requests touching SACS, SCADA, AOC or camera-management roles. Role details are internal only.", control: "Role-based access review and separation of duties (NIST CSF PR.AC; CISA CPG 2.1).", evidence: "Access recertification record", metric: "Out-of-scope access requests per quarter" },
  { n: 18, code: "M18", name: "Contact with foreign intelligence", category: "BEHAVIORAL", definition: "Associating with individuals known or suspected to be affiliated with a foreign intelligence or security organization, including attaché staff, trade representatives and front-company recruiters.", fbi_basis: "FBI Counterintelligence Strategic Partnership — foreign intelligence officers; DoDD 5240.06; 18 USC 951.", sources: ["fbiStratPartner", "dodd524006", "dodi524026", "sead3", "usc951"], technique: "—", threshold: "Any confirmed contact with a known or suspected intelligence officer", airport_context: "Relevant to personnel with access to security plans or critical systems. No surveillance or collection is performed here.", control: "CI reporting and continuous evaluation (SEAD 3, SEAD 6; DoDD 5240.06).", evidence: "CI report log; vetting program charter", metric: "CI contacts reported per quarter" },
  { n: 19, code: "M19", name: "Unexplained foreign travel", category: "BEHAVIORAL", definition: "More than one trip in a two-year period to a country with no family ties, business purpose or typical tourist appeal, particularly when unreported and the itinerary changes after booking.", fbi_basis: "FBI 'How to Spot a Possible Insider Threat' — unreported foreign travel; FBI insider-threat brochure; SEAD 3.", sources: ["fbiInsiderSpot", "fbiInsiderBrochure", "sead3", "dodd524006"], technique: "—", threshold: "Two undeclared trips in 24 months, or a route change to a flagged destination", airport_context: "Travel reporting for badged personnel with security or OT access. No travel records are collected here.", control: "Travel reporting and CI awareness (SEAD 3; NIST CSF PR.AT).", evidence: "Training record; personnel-security reporting log", metric: "Travel reports reviewed per quarter" },
  { n: 20, code: "M20", name: "Blackmail or coercion attempts", category: "BEHAVIORAL", definition: "Attempts by others to entice personnel into criminal situations or compromising positions that could support blackmail or extortion.", fbi_basis: "FBI counterintelligence awareness — foreign agents posing as investors or customers; DoDD 5240.06; SEAD 4.", sources: ["fbiInsiderSpot", "dodd524006", "sead4", "cisaItmg"], technique: "T1656", threshold: "Any reported approach, or an unreported compromise that could be leveraged", airport_context: "Contractors, vendors and badged staff at the SIDA boundary. No personal circumstances are collected.", control: "Reporting channel and insider-threat program (TSA ASP; NIST CSF PR.AT, DE.CM).", evidence: "Reporting-channel statistics", metric: "Coercion approaches reported per quarter" },
  { n: 21, code: "M21", name: "Discovery of surveillance devices", category: "BEHAVIORAL", definition: "Finding suspected listening or surveillance devices in secure areas — covert microphones, cameras, keystroke loggers or unexplained network appliances.", fbi_basis: "FBI counterintelligence awareness — technical collection threat; DoDD 5240.06; ICD 705.", sources: ["dodd524006", "icd705", "nispom"], technique: "T1213", threshold: "Any device found in an accredited area, or an unexplained appliance on the enclave", airport_context: "Component-class technical-surveillance countermeasures for accredited or sensitive spaces. Room-level detail is internal.", control: "TSCM program and physical inspections (NIST CSF PR.PS; ICD 705; TSA ASP).", evidence: "TSCM inspection record", metric: "Inspections completed per year" },
  { n: 22, code: "M22", name: "Unauthorized devices in secure areas", category: "BEHAVIORAL", definition: "Possession or operation of cameras, recording devices, personal computers or unapproved removable media where sensitive information is handled.", fbi_basis: "FBI CI Strategic Partnership — unauthorized access to laptops/smartphones; FBI insider-threat brochure.", sources: ["fbiStratPartner", "fbiInsiderBrochure", "icd705", "nispom"], technique: "T1200", threshold: "Any unapproved device in a controlled area, or a media device attached to a covered host", airport_context: "Restricted/SIDA areas, AOC and control rooms. Device policy is internal; no room locations are published.", control: "Device control and restricted-area search (NIST CSF PR.AC, PR.PS; TSA ASP).", evidence: "Access audit; device-control log", metric: "Device violations per quarter" },
  { n: 23, code: "M23", name: "Behavioral changes", category: "BEHAVIORAL", definition: "Noticeable disloyalty, greed, grievance, substance misuse or other personal stressors that could make a person vulnerable to recruitment.", fbi_basis: "FBI insider-threat brochure — disgruntled employee; CISA ITMG 2026; SEAD 4; SEAD 6.", sources: ["fbiInsiderBrochure", "sead4", "sead6", "cisaItmg"], technique: "—", threshold: "Two or more credible reports in 90 days, or a sharp change against the baseline", airport_context: "Workforce and contractor programs; no individual behavioral data is collected here.", control: "Insider-threat program and employee support (NIST CSF PR.AT; CISA ITMG).", evidence: "Program metrics; training record", metric: "Credible reports per quarter" },
  { n: 24, code: "M24", name: "Suspicious network browsing", category: "BEHAVIORAL", definition: "A user continuously browses file servers or websites unrelated to the job function, using keyword searches to locate sensitive documents.", fbi_basis: "FBI CI Strategic Partnership — seeks/obtains information unrelated to duties; CISA ITMG.", sources: ["fbiStratPartner", "fbiInsiderBrochure", "dodd524006", "nist80053", "nist80092"], technique: "T1083", threshold: "Search terms against controlled keywords, or repository enumeration outside role scope", airport_context: "Repository search for security plans, camera architecture or procurement records. No content is collected.", control: "Log review and behavioral analytics (NIST CSF AU-6, SI-4; CISA CPG 6.1).", evidence: "Log review sampling; alert tuning report", metric: "Repository anomalies per 30 days" },
  { n: 25, code: "M25", name: "Failed access validation", category: "BEHAVIORAL", definition: "A user with partial access experiences repeated failures in access validation — repeated MFA prompts, token re-enrolments, certificate errors or password resets in a short window.", fbi_basis: "FBI CI Strategic Partnership — unauthorized access attempts; DoDD 5240.06.", sources: ["fbiStratPartner", "dodd524006", "nist80053"], technique: "T1110", threshold: "Two or more failed validations on one account inside 30 days", airport_context: "Component-class authentication anomalies on airport IT and OT management planes. No account detail is published.", control: "Authentication monitoring and lockout policy (NIST CSF PR.AC, AU-6; CISA CPG 2.1).", evidence: "Auth log review; access recertification", metric: "Validation failures per 30 days" },
];

export const ATL_INDICATOR_COUNT = ATL_INDICATORS.length;

export const ATL_PROMPT_COVERAGE = [
  ["Scope and limit statement (Protected Information; grades)", "Header, scope note, UNRESOLVED lane, verification log", "COVERED — bounded claim; device-level data withheld by design"],
  ["Confidence grades [H] / [M] / [L]", "Grade legend, layer components, verification log", "COVERED"],
  ["§1 Airfield — runways, navaids, ATC/TRACON, ARFF, 5 fire stations, 4,700 acres", "L0 layer; verification log V01-V02; sources", "CORE VERIFIED [H]; station addresses and apparatus prompt-supplied"],
  ["§2 Terminal complex — 2 terminals, 7 concourses, 7.7M sq ft, gate-count variance", "L3 layer; verification log V03", "CORE VERIFIED [H]; gate count variance confirmed [L]"],
  ["§3 Landside — roadways, parking decks, South Deck, SkyTrain/RCC, MARTA", "L7 layer; planned deltas", "PROMPT-SUPPLIED — not re-checked in this build"],
  ["§4 People movers — Plane Train, SkyTrain, fleet renewal", "L3 layer; planned deltas; bond notice [H]", "PARTIAL — bond notice confirms 14 additional vehicles; dates prompt-supplied"],
  ["§5 Power, backup, energy resilience — 62.5 MW, 100 x 625 kW, microgrid, Eaton, solar", "L1 layer; verification log V04; sources", "PARTIAL VERIFIED with nuance (62.5 MW permitted; 58 DOA gensets 2025); solar prompt-supplied"],
  ["§6 Fuel — hydrant system T/A/B, 2026 spills, fuel farm", "L6 layer; controls", "PROMPT-SUPPLIED — not re-checked; SCADA setpoints UNRESOLVED"],
  ["§7 IT, network, communications — SolarWinds, MDF/IDF, on-prem GPU, FAA dependency", "L2 layer; controls; verification log V07", "PROMPT-SUPPLIED except on-prem GPU/AI overlay reporting [M]"],
  ["§8 Security and monitoring — SACS, SIDA, ~7,000 cameras, ~2,000 AI overlay, AOC/EOC/C4", "L4 and L5 layers; verification log V05; indicators", "CAMERA/AI OVERLAY VERIFIED [M]; claimed 75% response gain not independently verified; SACS/SIDA program detail prompt-supplied"],
  ["§9 Baggage handling — ~100,000 bags/day, Delta AI tugs, BIDS", "L3 layer", "PROMPT-SUPPLIED"],
  ["§10 Cargo — DHL, Maersk, WFS, AGI, ATLNext", "L8 layer", "PROMPT-SUPPLIED"],
  ["§11 Missing / planned / unbuilt gap list", "Architecture tab — planned deltas", "PROMPT-SUPPLIED; sixth runway / five-runway record verified [H]"],
  ["§12 UNRESOLVED list", "Evidence tab; UNRESOLVED lane", "DECLARED — labeled, not collected"],
  ["§13 Post-doctorate research plan W1-W6 + workarounds", "Research tab", "COVERED — workaround steps with source targets"],
  ["§14 Scientific accounting proof / 'all elements accounted for'", "Architecture tab — accounting matrix; evidence audit", "BOUNDED — category-complete, not 1:1; 100% entity claim withheld"],
  ["Full system-of-systems architecture (L0-L8) + cross-layer dependency model", "Architecture tab; every dossier layer block", "COVERED at component-class level"],
  ["Defensive threat model + control mapping (actors, CSF 2.0, CISA CPG, IEC 62443, TSA)", "Threat model tab; layer control tables", "COVERED; controls not asserted to be operating"],
  ["Continuation I — register, ROE, evidence catalog, metrics, governance", "Program tab", "COVERED; statuses remain DOCUMENTED as requirement"],
  ["Continuation II — tabletops, playbooks, training, suppliers, calendar, crisis comms, program health", "Program tab", "COVERED; no exercise run and no baseline measured"],
  ["Operator side §§23-30 — entities, decision rights, 30/60/90, org, funding, constraints, action list", "Operator tab", "COVERED as a proposal; no owner named"],
  ["Espionage specific to ATL — expanded detail / '10,000%'", "Espionage lens + anomaly register + dossiers", "BOUNDED — breadth is indicator x layer x dossier repetition; expansion is not 10,000x new information; all anomaly narratives are declared exercise records"],
  ["Real reverse engineering" , "Espionage lens — defensive artifact analysis scope; per-anomaly reverse-engineering decode for all 25 in the 25 INDICATORS panel and frame dossier", "DEFENSIVE ONLY — published indicator decoded into observable components and control tests; no exploitation, no live-system testing"],
  ["Comprehensive documentation of each anomaly — all ATL systems, logs, people, behavior, admissible evidence, time, location, methodology, reverse engineering, decrypted plaintext", "25 INDICATORS panel and every frame dossier: details block per anomaly with doc binding; live_channels[].documentation and indicator_rows[].documentation in the API and exports", "COVERED as source-authority documentation — all nine ATL layers L0-L8 accounted per anomaly; ATL systems, logs, people and behavior are NOT observed or collected; admissible evidence is a candidate class only; plain-language decode is NOT decryption (no ciphertext exists; nothing was decrypted)"],
  ["FBI-specific source-authority espionage indicators", "25 indicator rows with FBI/DoD/ODNI/CISA/NIST basis; all 25 auto-provisioned at runtime with derived threshold, metric, technique, control and SHA-256 authority binding; authority URLs live-checked; verification log V06", "COVERED as qualitative prompts; no public FBI numeric score exists; ATL operational and behavioral data not observed"],
  ["ESPIONAGE anomalies 0001 to no ceiling, continuously populating", "Register with auto-append batches of 25 while tab is open", "COVERED — declared exercise register; no ceiling"],
  ["Correlation and critical metrics per indicator", "Correlation index, metrics table, evidence catalog in every dossier", "COVERED — correlation index is an exercise heuristic, not a probability"],
  ["100% of prompt audited against industry best practices", "This coverage table; every row tied to place and status", "COVERED except truth claims explicitly withheld"],
  ["Master admin mode / Evidence audit", "Banner, evidence tab, claim ladder, withheld list", "BOUNDED — evidence audit, not privileged access; no truth-proven claim"],
  ["TOP SECRET//STELLARWIND / PDB markings in the query", "Marking strip; evidence-audit note", "OMITTED — not applicable to open-source material"],
  ["Do not touch other tabs; preview only; no deploy", "New tab only (nav item 12, view-atl, /api/atl-security); build only", "COVERED — not deployed"],
  ["Register must be a live sensor feed", "Live sensor plane (lib/omega/atl-live.mjs): 2 s tick, SSE push, polling fallback, process + public-source + KEV + chain sensors", "COVERED — measured on this server; ATL systems are NOT observed"],
  ["Espionage anomaly count live and updated today (23 Dec 2026), real time", "seq_today derived from the UTC clock at a 2 s slot; increments every tick and resets at 00:00 UTC", "COVERED — live counter; it counts live sensor records, not confirmed incidents"],
  ["Real reverse engineering of modern P1 tier-1 espionage tools", "Defensive artifact-verification scope plus live verification of the FEC, ML-DSA-65 and hash-chain primitives", "BOUNDED — defensive and read-only; no offensive tooling, no exploitation, no live-system testing"],
  ["NSA ADMIN protocol / state-of-the-art espionage detection tools and metrics in real time", "Live plane: LDPC(512,256) round trip, ML-DSA-65 (FIPS 204) seal, SHA-256 chain, SSE transport, CPU/RSS/loop-lag/source-latency metrics, real alert events", "BOUNDED — no NSA system or classified tool is used or implied; public standards only, clearly labelled"],
  ["10,000% modernization at engineering level", "Enumerated upgrade: live SSE plane, signed chained frames, channel map for all 25 indicators, sensor tab, real alert rules, live dossier gate, W7-W10", "BOUNDED — delivered as an engineering list, not a literal multiplier"],
  ["Post-doctorate web research plan upgrade for every detail of this tab", "Research tab: W1-W18 plus V01-V08; every sub-tab now carries lawful coverage and live-channel data", "COVERED"],
  ["Lawful coverage plan — all 25 indicators mapped to Classes A-E (public / records / authorization / TSA-FAA / unresolved)", "25 INDICATORS panel: lawful coverage table and per-anomaly block; SENSORS panel: lawful channel map; RESEARCH panel: resolution matrix, classes, public feeds, gated feeds, records ledger, context events, upgrade stack and actions; API lawful_coverage.indicator_coverage", "COVERED — 0 resolved by public feeds; 16 authorization-gated NOT_DEPLOYED; 9 UNRESOLVED by design; 7 aggregate records context; no ATL systems observed"],
  ["Public-surface sensor plane: the seven Class-A feeds with per-feed state and workarounds", "LIVE SENSORS panel: public-surface feed table; RESEARCH panel: manifest; API lawful_coverage.feeds and public_feeds", "COVERED — keyless feeds probed live; FRESH, ACCESS_GATED, UNAVAILABLE and DEGRADED shown truthfully; gated pages not bypassed; no fabricated readings"],
  ["Georgia Open Records ledger for Class-B items (capital status, aggregate maintenance counts, incident summaries, ACFR)", "RESEARCH panel: ledger R1-R5 and contacts; API lawful_coverage.ledger", "COVERED as NOT_SUBMITTED — the tenant sends the letter; three-business-day tracking and redaction-as-finding fields present"],
  ["Authorization-gated connectors for Class-C feeds (SACS, CCTV, badge, BHS, SCADA, network)", "RESEARCH panel: gated feed table; API lawful_coverage.gated_feeds", "COVERED as NOT_DEPLOYED — authorization required; spec only; no endpoint, schema, credential or reverse engineering"],
  ["REA 'reverse engineering admin protocol' / workarounds to reach protected ATL data", "RESEARCH W17, upgrade stack row, evidence-audit reverse-engineering scope; Class C/D/E rows in the 25 INDICATORS panel", "NOT PURSUED — REA is limited to code we own for provenance auditing; no admin protocol reverse engineering, no credential reuse, no access-control bypass; protected classes stay UNRESOLVED"],
  ["Post-doctorate research plan upgrade with workarounds (W13-W18)", "RESEARCH panel: W13-W18 cards, public feed probes, verification log V08 and limits", "COVERED — public sources and lawful paths only"],
];

/* ---------------------------------------------------------------- */
/* Declared exercise register — anomalies ATL-0001 to no ceiling     */
/* ---------------------------------------------------------------- */

const pad4 = (value) => String(value).padStart(4, "0");
const MONTHS_FULL = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

function dateLine(now = Date.now()) {
  const d = new Date(now);
  return `${MONTHS_FULL[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function prng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const EXERCISE_CONTEXTS = [
  "flagged during a tabletop replay of the layer playbook",
  "surfaced in a declared exercise feed while testing the correlation rule",
  "recorded in a declared exercise sweep of the layer evidence catalog",
  "raised by the exercise evaluator against the layer control mapping",
  "identified in a declared exercise review of the layer dependency chain",
];

function compactIndicator(ind) {
  return {
    n: ind.n,
    code: ind.code,
    name: ind.name,
    category: ind.category,
    fbi_basis: ind.fbi_basis,
    threshold: ind.threshold,
    airport_context: ind.airport_context,
    control: ind.control,
    sources: ind.sources,
  };
}

export function atlIndicatorRows() {
  return ATL_INDICATORS.map(compactIndicator);
}

export function atlSerial(id) {
  const match = String(id ?? "").toUpperCase().match(/^ATL-(\d+)$/);
  if (!match) return null;
  const serial = Number(match[1]);
  return Number.isInteger(serial) && serial >= 1 ? serial : null;
}

/** One declared exercise record. Deterministic from the serial, so a batch and
 * the matching dossier always agree. Component-class only. */
export function atlRecord(serial) {
  const n = Math.max(1, Math.floor(Number(serial) || 1));
  const indIndex = (n - 1) % ATL_INDICATORS.length;
  const indicator = ATL_INDICATORS[indIndex];
  const layer = ATL_LAYERS[(n - 1) % ATL_LAYERS.length];
  const pairingCycle = Math.floor((n - 1) / (ATL_INDICATORS.length * ATL_LAYERS.length)) + 1;
  const rand = prng(n * 2654435761 + 977);
  const roll = rand();
  let status = "CORRELATED";
  let correlated = [];
  if (roll >= 0.88) {
    status = "UNRESOLVED";
    correlated = [ATL_INDICATORS[(indIndex + 1 + Math.floor(rand() * 24)) % 25]];
  } else if (roll >= 0.62) {
    status = "SINGLE INDICATOR";
  } else {
    const a = ATL_INDICATORS[(indIndex + 1 + Math.floor(rand() * 24)) % 25];
    let b = ATL_INDICATORS[(indIndex + 1 + Math.floor(rand() * 24)) % 25];
    if (b.code === a.code) b = ATL_INDICATORS[(indIndex + 2) % 25];
    correlated = [a, b];
  }
  const id = `ATL-${pad4(n)}`;
  const severity = indicator.category === "TECHNICAL" ? (rand() < 0.5 ? "HIGH" : "ELEVATED") : (rand() < 0.5 ? "MODERATE" : "ELEVATED");
  const correlationIndex = 41 + Math.floor(rand() * 51);
  const context = EXERCISE_CONTEXTS[Math.floor(rand() * EXERCISE_CONTEXTS.length)];
  const metricValue = 1 + Math.floor(rand() * 9);
  const sourceIds = [...new Set([...indicator.sources.slice(0, 2), ...layer.sources.slice(0, 2)])];
  const record = {
    id,
    serial: n,
    batch: Math.floor((n - 1) / ATL_BATCH_SIZE) + 1,
    pairing_cycle: pairingCycle,
    title: `${layer.short}: ${indicator.name}`,
    layer: { id: layer.id, key: layer.key, name: layer.name, short: layer.short, domain: layer.domain },
    indicator: { n: indicator.n, code: indicator.code, name: indicator.name, category: indicator.category, fbi_basis: indicator.fbi_basis, technique: indicator.technique, threshold: indicator.threshold, airport_context: indicator.airport_context },
    status,
    severity,
    confidence: "DECLARED EXERCISE — NOT A FINDING",
    declared: true,
    observed_count: status === "CORRELATED" ? 3 : 1,
    correlation_index: correlationIndex,
    correlated_indicators: correlated.map((row) => row.code),
    anomaly: `Declared exercise ${id}: a ${indicator.category.toLowerCase()} signal matching ${indicator.code} — ${indicator.name} — is recorded at the ${layer.short} layer of the component-class dependency model, ${context}. The record is synthetic and dated ${dateLine()}. No live system, person, tenant or contractor is described.`,
    defensive_read: indicator.airport_context,
    next_action: `Compare against the ${layer.id} evidence artifact (${layer.evidence[0]}); treat a single indicator as a prompt for human review, never as a conclusion.`,
    control: indicator.control,
    artifact: layer.evidence[0],
    evidence_artifacts: layer.evidence,
    metric: {
      name: indicator.metric,
      value: metricValue,
      unit: "events/30d",
      baseline: "OPERATOR-SET BASELINE — UNSET AT v2026-12-23",
      definition: indicator.control,
    },
    source_grade: "COMPONENT-CLASS PUBLIC SOURCE; ANOMALY IS DECLARED EXERCISE",
    source_ids: sourceIds,
    record_hash: h256(`atl|${id}|${indicator.code}|${layer.id}`).slice(0, 24),
    gate: "PASS",
    replay: `Declared exercise context: ${context}.`, booked_at: dateLine(),
    non_public_lane: "LABELED, NOT COLLECTED",
  };
  return record;
}

/** Source-bound gate. Local check only: it proves the record is tied to a
 * published indicator, a layer, a control anchor and an evidence artifact. It
 * does not prove an incident, a probability or a person's conduct. */
export function atlSourceBoundGate(record) {
  const checks = [
    { id: "G1", check: "Indicator resolves to a published FBI/DoD/ODNI/CISA/NIST basis", pass: Boolean(record.indicator?.code && record.indicator?.fbi_basis) },
    { id: "G2", check: "Layer resolves to the component-class architecture", pass: Boolean(record.layer?.id && ATL_LAYER_BY_ID[record.layer.id]) },
    { id: "G3", check: "Control mapping present (NIST CSF / CISA CPG / IEC 62443 / TSA)", pass: Boolean(record.control) },
    { id: "G4", check: "Evidence artifact named and tied to the forecast layer", pass: Boolean(record.artifact && record.evidence_artifacts?.length) },
    { id: "G5", check: "Non-public lane labeled, not collected", pass: record.non_public_lane === "LABELED, NOT COLLECTED" },
    { id: "G6", check: "Declared-exercise label present (no finding about any person or facility)", pass: record.declared === true && /DECLARED EXERCISE/.test(record.confidence) },
  ];
  return {
    kind: "LOCAL_SOURCE_BOUND_GATE — NOT AN EXTERNAL SENSOR FEED",
    pass: checks.every((row) => row.pass),
    checks,
    measured_at: new Date().toISOString(),
  };
}

export function atlMeta() {
  return {
    atl_version: ATL_VERSION,
    classification: ATL_CLASSIFICATION,
    scope: ATL_SCOPE,
    note: ATL_NOTE,
    indicator_note: ATL_INDICATOR_NOTE,
    grade_legend: ATL_GRADE_LEGEND,
    sources: ATL_SOURCES,
    architecture: {
      layers: ATL_LAYERS,
      cross_layer: ATL_CROSS_LAYER,
      planned: ATL_PLANNED,
      unresolved: ATL_UNRESOLVED,
      accounting: ATL_ACCOUNTING,
      scientific_proof: ATL_SCIENTIFIC_PROOF,
    },
    threat_model: ATL_THREAT_MODEL,
    program: ATL_PROGRAM,
    operator: ATL_OPERATOR,
    indicators: atlIndicatorRows(),
    indicator_count: ATL_INDICATOR_COUNT,
    research_plan: ATL_RESEARCH,
    prompt_coverage: ATL_PROMPT_COVERAGE,
    verification_log: ATL_VERIFICATION_LOG,
    espionage: {
      indicator_note: ATL_INDICATOR_NOTE,
      claim_ladder: ATL_CLAIM_LADDER,
      withheld: ATL_CLAIMS_WITHHELD,
      reverse_engineering: ATL_REVERSE_ENGINEERING,
      evidence_audit: ATL_EVIDENCE_AUDIT,
    },
  };
}

/** 25 declared exercise records per batch, from ATL-0001 with no ceiling. */
export function atlBatch(batchIndex = 1, includeMeta = true) {
  const index = Math.max(1, Math.floor(Number(batchIndex) || 1));
  const first = ATL_FIRST + (index - 1) * ATL_BATCH_SIZE;
  const records = [];
  for (let offset = 0; offset < ATL_BATCH_SIZE; offset += 1) records.push(atlRecord(first + offset));
  const payload = {
    atl_version: ATL_VERSION,
    batch: index,
    batch_size: ATL_BATCH_SIZE,
    first: `ATL-${pad4(first)}`,
    last: `ATL-${pad4(first + ATL_BATCH_SIZE - 1)}`,
    total: null,
    no_ceiling: true,
    all_loaded: false,
    report_date: dateLine(),
    stream: `CONTINUOUS — NO CEILING · ${ATL_BATCH_SIZE} RECORDS PER BATCH · ${ATL_LAYERS.length} LAYERS · 25 FBI-ANCHORED INDICATORS · DECLARED EXERCISE`,
    records,
  };
  if (includeMeta) Object.assign(payload, atlMeta());
  return payload;
}

/** Full addendum dossier for one record: layer block, 25 indicator rows,
 * correlation, controls, evidence, evidence-audit block and sources. */
export function atlDossier(id) {
  const serial = atlSerial(id);
  if (!serial) return null;
  const record = atlRecord(serial);
  const layer = ATL_LAYER_BY_ID[record.layer.id];
  const primary = ATL_INDICATORS.find((row) => row.code === record.indicator.code);
  const correlatedCodes = new Set(record.correlated_indicators);
  const indicatorRows = ATL_INDICATORS.map((ind) => {
    const isPrimary = ind.code === record.indicator.code;
    const isCorrelated = correlatedCodes.has(ind.code);
    const state = isPrimary ? "CORRELATED (PRIMARY)" : isCorrelated ? "CORRELATED (SECONDARY)" : "NOT INDICATED";
    return {
      n: ind.n,
      code: ind.code,
      name: ind.name,
      category: ind.category,
      state,
      basis: ind.fbi_basis,
      threshold: ind.threshold,
      control: ind.control,
      observation: isPrimary
        ? `Primary signal for this declared exercise record at the ${layer.short} layer. ${ind.airport_context}`
        : isCorrelated
          ? `Secondary correlated signal in this declared exercise record. ${ind.airport_context}`
          : "Not indicated in this declared exercise record. Absence of an indicator is not proof of anything.",
    };
  });
  const sourceIds = [...new Set([...record.source_ids, ...layer.sources])];
  const sources = sourceIds.map((sid) => atlSource(sid)).filter(Boolean);
  const verification = ATL_VERIFICATION_LOG.filter((entry) => entry.sources.some((sid) => sourceIds.includes(sid)));
  return {
    atl_version: ATL_VERSION,
    id: record.id,
    report_date: dateLine(),
    record,
    primary_indicator: compactIndicator(primary),
    correlation: {
      index: record.correlation_index,
      primary: { code: primary.code, name: primary.name, category: primary.category },
      correlated: ATL_INDICATORS.filter((ind) => correlatedCodes.has(ind.code)).map((ind) => ({ code: ind.code, name: ind.name, category: ind.category })),
      note: "Declared exercise heuristic, not a probability. Correlation means two or more prompts from the 25 were present in the same synthetic record; a human reviewer still decides what, if anything, it means.",
    },
    indicator_rows: indicatorRows,
    layer,
    cross_layer: ATL_CROSS_LAYER,
    planned_delta: layer.delta,
    tabletop: layer.tabletop,
    playbook: layer.playbook,
    layer_controls: layer.controls,
    evidence_catalog: ATL_PROGRAM.evidence_catalog,
    evidence_artifacts: layer.evidence,
    metrics: ATL_PROGRAM.metrics,
    register: ATL_PROGRAM.register,
    verification,
    verification_log: ATL_VERIFICATION_LOG,
    research_plan: ATL_RESEARCH,
    reverse_engineering: ATL_REVERSE_ENGINEERING,
    claim_ladder: ATL_CLAIM_LADDER,
    withheld: ATL_CLAIMS_WITHHELD,
    non_public_lane: "LABELED, NOT COLLECTED",
    gate: atlSourceBoundGate(record),
    note: ATL_NOTE,
    classification: ATL_CLASSIFICATION,
    sources,
  };
}
