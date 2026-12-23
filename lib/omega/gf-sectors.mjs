/** Sector catalog: the seven sectors, county offices and law-enforcement units. */
import { GEORGIA_COUNTIES } from "./georgia-counties.mjs";

export const GF_SECTOR_TOTAL = 7;

export const GF_SECTORS = [
  {
    key: "HOUSEHOLD",
    label: "African American household",
    short: "HOUSEHOLD",
    unit: "household",
    scale: 1,
    materialityPct: 0,
    oversight: "FinCEN, IRS, OFAC and the FFIEC",
    authority:
      "FinCEN SAR and CTR rules, the Internal Revenue Code, OFAC sanctions, the FFIEC BSA/AML Manual, SEC Regulation Best Interest, FINRA 3110, COSO, the GAO Green Book and AICPA AU-C 240",
    sources: ["fincenSar", "fincenCtr", "irc7201", "ofac", "ffiec"],
    nouns: {
      fund: "the household account",
      body: "the household",
      payer: "an employer or payer",
      vendor: "a merchant",
      board: "the household",
      ledger: "the household ledger",
    },
  },
  {
    key: "GOVERNMENT",
    label: "County government office and elected official",
    short: "GOVERNMENT",
    unit: "county office",
    scale: 120,
    materialityPct: 0.005,
    oversight:
      "Georgia Department of Audits and Accounts, GASB standards and the federal single audit under 2 CFR 200",
    authority:
      "O.C.G.A. Title 36 county finance, Georgia Department of Audits and Accounts local-government review under O.C.G.A. § 36-81-7, GASB standards, 2 CFR 200 Subpart F, GFOA practices and Open Georgia",
    sources: ["gaAudits", "gasb", "singleAudit", "gfoa", "openGeorgia"],
    nouns: {
      fund: "the county fund",
      body: "the county",
      payer: "a grantor or taxpayer",
      vendor: "a county vendor",
      board: "the county commission",
      ledger: "the county general ledger",
    },
  },
  {
    key: "LAW",
    label: "Law-enforcement agency and sheriff precinct",
    short: "LAW ENFORCEMENT",
    unit: "law-enforcement unit",
    scale: 40,
    materialityPct: 0.005,
    oversight:
      "Georgia Department of Audits and Accounts, the county sheriff, the Georgia State Patrol and the GBI",
    authority:
      "O.C.G.A. Title 36 county finance, O.C.G.A. § 36-81-7 local-government audit, GASB standards, 2 CFR 200 Subpart F, the Georgia Open Records Act and Open Georgia",
    sources: ["gaAudits", "gasb", "singleAudit", "openGeorgia"],
    nouns: {
      fund: "the law-enforcement fund",
      body: "the agency",
      payer: "a grantor or forfeiture account",
      vendor: "an equipment vendor",
      board: "the sheriff and county commission",
      ledger: "the agency ledger",
    },
  },
  {
    key: "EDUCATION",
    label: "University, college and institution of higher learning",
    short: "EDUCATION",
    unit: "institution",
    scale: 900,
    materialityPct: 0.005,
    oversight:
      "University System of Georgia, Technical College System of Georgia, Georgia Department of Audits and Accounts, GASB and 2 CFR 200",
    authority:
      "Board of Regents fiscal policy, Technical College System of Georgia policy, Georgia Department of Audits and Accounts college and university reviews, GASB standards, the federal single audit under 2 CFR 200 and Title IV program rules",
    sources: ["usg", "tcsg", "gaAudits", "gasb", "singleAudit"],
    nouns: {
      fund: "the institution fund",
      body: "the institution",
      payer: "a student, sponsor or grantor",
      vendor: "a campus vendor",
      board: "the Board of Regents or local board",
      ledger: "the institutional ledger",
    },
  },
  {
    key: "ASSETS",
    label: "Georgia state asset entity",
    short: "STATE ASSETS",
    unit: "state asset entity",
    scale: 3000,
    materialityPct: 0.0025,
    oversight:
      "State Properties Commission, Georgia State Financing and Investment Commission, Office of the State Treasurer and Georgia Department of Audits and Accounts",
    authority:
      "State Properties Commission asset rules, Georgia State Financing and Investment Commission investment policy, Office of the State Treasurer policy, GASB standards and Georgia Department of Audits and Accounts reviews",
    sources: ["spc", "gsfic", "treasury", "gaAudits", "gasb"],
    nouns: {
      fund: "the state asset fund",
      body: "the asset entity",
      payer: "a lease, sale or investment counterparty",
      vendor: "a property vendor",
      board: "the entity board",
      ledger: "the asset ledger",
    },
  },
  {
    key: "AIRPORT",
    label: "Georgia airport",
    short: "AIRPORTS",
    unit: "airport",
    scale: 2500,
    materialityPct: 0.005,
    oversight:
      "FAA Airport Improvement Program, GDOT Aviation and Georgia Department of Audits and Accounts",
    authority:
      "FAA Airport Improvement Program grant assurances, passenger facility charge rules, GDOT Aviation guidance, GASB standards, 2 CFR 200 and Georgia Department of Audits and Accounts reviews",
    sources: ["faaAip", "gdotAviation", "gaAudits", "singleAudit", "gasb"],
    nouns: {
      fund: "the airport revenue fund",
      body: "the airport",
      payer: "an airline, concession or grantor",
      vendor: "an airport vendor",
      board: "the airport authority",
      ledger: "the airport ledger",
    },
  },
  {
    key: "CONTRACTOR",
    label: "Georgia state contractor",
    short: "CONTRACTORS",
    unit: "state contractor",
    scale: 120,
    materialityPct: 0.005,
    oversight:
      "DOAS Georgia Procurement Registry, 2 CFR 200 and Georgia Department of Audits and Accounts",
    authority:
      "Georgia Procurement Manual, O.C.G.A. § 50-5-69 Georgia Procurement Registry, 2 CFR 200 Subpart F, the Anti-Kickback Act and Georgia Department of Audits and Accounts reviews",
    sources: ["gpr", "singleAudit", "gaAudits", "gasb"],
    nouns: {
      fund: "the contract fund",
      body: "the contractor",
      payer: "a state agency",
      vendor: "a subcontractor",
      board: "the contractor board",
      ledger: "the contract ledger",
    },
  },
];

/* County offices and elected officials. Every county has each of these
 * functions; the register cycles the office on each new pass. */
export const COUNTY_OFFICES = [
  { role: "County Board of Commissioners", elected: true, code: "BOC" },
  { role: "Tax Commissioner", elected: true, code: "TAX" },
  { role: "Probate Judge", elected: true, code: "PRB" },
  { role: "Clerk of Superior Court", elected: true, code: "CLK" },
  { role: "District Attorney", elected: true, code: "DA" },
  { role: "County Board of Education", elected: true, code: "BOE" },
  { role: "Board of Elections and Registration", elected: false, code: "ELEC" },
  { role: "Magistrate Court", elected: false, code: "MAG" },
  { role: "County Finance Office", elected: false, code: "FIN" },
  { role: "Public Works and Roads", elected: false, code: "PWR" },
  { role: "County Marshal", elected: false, code: "MAR" },
  { role: "Planning and Zoning", elected: false, code: "PLN" },
];

export const LAW_UNITS = [
  { role: "County Sheriff", elected: true, code: "SHF" },
  { role: "Sheriff Precinct", elected: false, code: "PCT" },
  { role: "Municipal Police Department", elected: false, code: "PD" },
  { role: "Georgia State Patrol Post", elected: false, code: "GSP" },
  { role: "GBI Regional Office", elected: false, code: "GBI" },
];

export const precinctsFor = (countyIndex) => 3 + (countyIndex % 5);

/* Public institutions of higher learning. `county` is the host county from the
 * same public county table used by the household register. */
const COUNTY_INDEX = new Map(GEORGIA_COUNTIES.map((county, index) => [county[0], { county, index }]));
export const COUNTY_BY_NAME = (name) => COUNTY_INDEX.get(name) ?? { county: GEORGIA_COUNTIES[0], index: 0 };
export const PRECINCT_TOTAL = GEORGIA_COUNTIES.reduce((sum, _county, index) => sum + precinctsFor(index), 0);

/* Balance-sheet and income labels follow the same ten asset, eight liability
 * and six income slots for every sector, so the same logic reads across. */
