/** Charges, review targets and the sector universe summary. */
import { GEORGIA_COUNTIES } from "./georgia-counties.mjs";
import { GF_SECTORS, PRECINCT_TOTAL, COUNTY_OFFICES, LAW_UNITS } from "./gf-sectors.mjs";
import { EDUCATION, AIRPORTS, STATE_ASSETS, CONTRACTOR_TYPES } from "./gf-entities.mjs";

export const SECTOR_CHARGES = {
  HOUSEHOLD: [
    "31 USC § 5324 — structuring transactions to evade reporting",
    "26 USC § 7201 — attempt to evade or defeat tax",
    "26 USC § 7206(1) — false return, statement or document",
    "18 USC § 1956(a)(1) — money laundering",
    "18 USC § 1014 — false statement on a loan application",
  ],
  GOVERNMENT: [
    "18 USC § 666 — theft or bribery in a federally funded program",
    "18 USC § 1343 — wire fraud",
    "31 USC §§ 3729–3733 — False Claims Act",
    "18 USC § 1001 — false statement to a federal agency",
    "18 USC § 1519 — destruction of records in a federal investigation",
  ],
  LAW: [
    "18 USC § 666 — theft or bribery in a federally funded program",
    "18 USC § 1956 — money laundering",
    "18 USC § 1519 — destruction of records in a federal investigation",
    "31 USC § 5324 — structuring transactions to evade reporting",
    "18 USC § 1343 — wire fraud",
  ],
  EDUCATION: [
    "18 USC § 666 — theft or bribery in a federally funded program",
    "31 USC §§ 3729–3733 — False Claims Act",
    "20 USC § 1097 — Title IV program participation requirements",
    "18 USC § 1343 — wire fraud",
    "26 USC § 7201 — attempt to evade or defeat tax",
  ],
  ASSETS: [
    "18 USC § 666 — theft or bribery in a federally funded program",
    "18 USC § 1343 — wire fraud",
    "31 USC §§ 3729–3733 — False Claims Act",
    "18 USC § 1956 — money laundering",
    "18 USC § 1001 — false statement to a federal agency",
  ],
  AIRPORT: [
    "18 USC § 666 — theft or bribery in a federally funded program",
    "18 USC § 1001 — false statement to a federal agency",
    "31 USC §§ 3729–3733 — False Claims Act",
    "18 USC § 1343 — wire fraud",
    "49 USC § 47126 — airport grant assurance violations",
  ],
  CONTRACTOR: [
    "18 USC § 1001 — false statement to a federal agency",
    "31 USC §§ 3729–3733 — False Claims Act",
    "18 USC § 1343 — wire fraud",
    "41 USC § 8702 — Anti-Kickback Act",
    "18 USC § 666 — theft or bribery in a federally funded program",
  ],
};

export const SECTOR_REVIEWS = {
  HOUSEHOLD: ["a Georgia state-chartered bank", "a national money-center bank", "a hosted virtual-currency exchange", "a regional broker-dealer"],
  GOVERNMENT: ["the county general fund", "the county audit report", "the state single audit", "the Georgia Department of Audits and Accounts"],
  LAW: ["the agency general fund", "the evidence and forfeiture accounts", "the federal grant file", "the county audit report"],
  EDUCATION: ["the institution operating fund", "the endowment and foundation accounts", "the federal single audit", "the Board of Regents or TCSG audit file"],
  ASSETS: ["the state asset portfolio", "the custodian and manager statements", "the treasury investment report", "the state audit file"],
  AIRPORT: ["the airport revenue fund", "the passenger facility charge account", "the FAA AIP grant file", "the airport audit report"],
  CONTRACTOR: ["the state contract file", "the subcontractor ledger", "the Georgia Procurement Registry record", "the contractor audit file"],
};

export const GF_UNIVERSE = {
  sectors: GF_SECTORS.map((sector) => ({
    key: sector.key,
    label: sector.label,
    unit: sector.unit,
    oversight: sector.oversight,
    authority: sector.authority,
    total:
      sector.key === "HOUSEHOLD"
        ? null
        : sector.key === "GOVERNMENT"
          ? GEORGIA_COUNTIES.length * COUNTY_OFFICES.length
          : sector.key === "LAW"
            ? GEORGIA_COUNTIES.length * 2 + PRECINCT_TOTAL + 52 + 15
            : sector.key === "EDUCATION"
              ? EDUCATION.length
              : sector.key === "ASSETS"
                ? STATE_ASSETS.length
                : sector.key === "AIRPORT"
                  ? AIRPORTS.length
                  : GEORGIA_COUNTIES.length * CONTRACTOR_TYPES.length,
    note:
      sector.key === "HOUSEHOLD"
        ? "One household per county per pass, then a new household in the same county. No ceiling."
        : sector.key === "GOVERNMENT"
          ? "Every county commission, tax commissioner, probate court, clerk, district attorney, board of education, elections board, magistrate court and finance office."
          : sector.key === "LAW"
            ? "Every county sheriff, 3 to 7 sheriff precincts per county, the seat police department, Georgia State Patrol posts and GBI regional offices."
            : sector.key === "EDUCATION"
              ? "University System of Georgia, Technical College System of Georgia and private institutions of higher learning."
              : sector.key === "ASSETS"
                ? "State entities that hold, manage or invest Georgia money and property."
                : sector.key === "AIRPORT"
                  ? "Public-use airports in the Georgia airport system, including every commercial-service airport."
                  : "State contractor categories, one entity per county per category.",
  })),
  government_offices: COUNTY_OFFICES.map((office) => office.role),
  law_units: LAW_UNITS.map((unit) => unit.role),
  contractor_types: CONTRACTOR_TYPES.map((type) => type.name),
  education: EDUCATION.map(([name, city, county, system]) => ({ name, city, county, system })),
  assets: STATE_ASSETS.map(([name, city, county]) => ({ name, city, county })),
  airports: AIRPORTS.map(([name, city, county]) => ({ name, city, county })),
};

export const GF_CLASSIFICATION =
  "UNCLASSIFIED // ANALYTIC DRAFT // DECLARED EXERCISE // NOT A CREDIT OR TAX RECORD";

export const GF_NOTE =
  "Only the live gate block is measured. Every entity, address, account number, balance, revenue figure, tax line, transaction, wallet, holding, purchase and indicator observation is a declared synthetic exercise record. No bank, exchange, broker, assessor, county, state agency, campus, airport, contractor, tax authority or credit bureau was queried. The 25 indicator definitions, their thresholds and the authority documents are real published material; the values attached to them are not. The household category is an exercise label, not a finding about any person or group.";
