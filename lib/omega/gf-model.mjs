/** Model constants, helpers, sector rotation and shared exercise data. */
import {
  GF_SECTORS,
  GF_SECTOR_TOTAL,
  GF_UNIVERSE,
  GF_CLASSIFICATION,
  GF_NOTE,
  COUNTY_OFFICES,
  LAW_UNITS,
  precinctsFor,
  EDUCATION,
  AIRPORTS,
  STATE_ASSETS,
  CONTRACTOR_TYPES,
  COUNTY_BY_NAME,
  SECTOR_LABELS,
  CATEGORY_FRAMING,
  SECTOR_CHARGES,
  SECTOR_REVIEWS,
} from "./georgia-finance-universe.mjs";
import {
  GF_SOURCES,
  SOURCE_INDEX,
  METRICS,
  GF_METRIC_COUNT,
  GF_PRACTICES,
} from "./georgia-finance-standards.mjs";
import { GEORGIA_COUNTIES } from "./georgia-counties.mjs";
import { h256 } from "./util.mjs";

/**
 * Operation specifics: the Georgia household finance anomaly register.
 *
 * A separate tab from the Georgia law-enforcement register. It attaches one
 * declared balance-sheet anomaly to an African American household in each of
 * the 159 Georgia counties, then cycles: every county is revisited with a new
 * household and a new case, with no ceiling.
 *
 * Structure:
 *
 *   live       measured on this tick (the same field-mesh gate as the rest of
 *              the desk: CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65
 *              seal). This is the only measured block.
 *   declared   the exercise household, its balance sheet, income, tax,
 *              transaction, crypto, investment, purchase and suspicious-activity
 *              records. Values are synthetic and dated to today.
 *   finance    all 25 financial-intelligence indicators, each with its
 *              published authority, threshold, baseline, observation and
 *              deviation, plus the 175 applied practices (7 families x 25) and
 *              the ten-step financial forensic method.
 *
 * No real household, account, address, transfer or filing is described. The
 * authority documents and the indicator definitions are real; the observations
 * attached to them are not.
 */

export const GF_VERSION = "omega.georgia.finance/2";
export const GF_BATCH_SIZE = 25;
export const GF_FIRST = 1;
export const GF_COUNTY_TOTAL = GEORGIA_COUNTIES.length;
export const GF_PRACTICE_FAMILIES = 7;
export const GF_PRACTICES_PER_FAMILY = 25;
export const GF_PRACTICE_COUNT = GF_PRACTICE_FAMILIES * GF_PRACTICES_PER_FAMILY; // 175
export const GF_NO_CEILING = true;

/* ---------------------------------------------------------------- */
/* Helpers                                                           */
/* ---------------------------------------------------------------- */

export const pad4 = (value) => String(value).padStart(4, "0");
export const pad2 = (value) => String(value).padStart(2, "0");
export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
export const MONTHS_FULL = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];

export const usd = (value) => `$${Math.round(Number(value) || 0).toLocaleString("en-US")}`;
export const pct = (value) => `${Math.round(Number(value) || 0)}%`;

export function utcDay(now) {
  const date = new Date(now);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

export function stamp(date) {
  return `${pad2(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function dateLine(now) {
  const day = utcDay(now);
  return `${MONTHS_FULL[day.month]} ${day.day}, ${day.year}`;
}

export function atTime(now, minutes, seconds) {
  const day = utcDay(now);
  return new Date(Date.UTC(day.year, day.month, day.day, Math.floor(minutes / 60) % 24, minutes % 60, seconds % 60));
}

export function batchReport(serial) {
  const index = Math.floor((serial - 1) / GF_BATCH_SIZE) + 1;
  const first = (index - 1) * GF_BATCH_SIZE + 1;
  return { index, first, last: first + GF_BATCH_SIZE - 1 };
}

export const byteOf = (seed) => (index) => parseInt(seed.slice(index * 2, index * 2 + 2), 16);

/** Six SHA-256 digests joined into one 192-byte deterministic stream, so the
 * financial model can draw well over the 32 bytes of a single digest. */
export function streamFor(serial) {
  return ["a", "b", "c", "d", "e", "f"]
    .map((salt) => h256(`georgia-finance|${serial}|${salt}`))
    .join("");
}

export const countyCodeOf = (county) => county[0].replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase();

/* One sector per record, then the next sector. Within a sector the register
 * walks the public entity list; the household sector walks all 159 counties.
 * Records 0001-0007 cover one county in all seven sectors, so every sector is
 * visible at once and the register never stops. */
export function sectorFor(serial) {
  const sector = GF_SECTORS[(serial - 1) % GF_SECTOR_TOTAL];
  const ordinal = Math.floor((serial - 1) / GF_SECTOR_TOTAL);

  if (sector.key === "EDUCATION") {
    const index = ordinal % EDUCATION.length;
    const [name, city, countyName, system] = EDUCATION[index];
    const found = COUNTY_BY_NAME(countyName);
    return {
      sector,
      county: found.county,
      countyIndex: found.index,
      round: Math.floor(ordinal / EDUCATION.length) + 1,
      entity: {
        id: `ED-${pad4(index + 1)}`,
        name,
        kind: "institution of higher learning",
        role: system,
        elected: false,
        owner: system,
        address: `${city}, GA`,
      },
    };
  }

  if (sector.key === "AIRPORT") {
    const index = ordinal % AIRPORTS.length;
    const [name, city, countyName] = AIRPORTS[index];
    const found = COUNTY_BY_NAME(countyName);
    return {
      sector,
      county: found.county,
      countyIndex: found.index,
      round: Math.floor(ordinal / AIRPORTS.length) + 1,
      entity: {
        id: `AP-${pad4(index + 1)}`,
        name,
        kind: "public-use airport",
        role: "airport authority",
        elected: false,
        owner: `Georgia airport system — ${countyName} County`,
        address: `${city}, GA`,
      },
    };
  }

  if (sector.key === "ASSETS") {
    const index = ordinal % STATE_ASSETS.length;
    const [name, city, countyName] = STATE_ASSETS[index];
    const found = COUNTY_BY_NAME(countyName);
    return {
      sector,
      county: found.county,
      countyIndex: found.index,
      round: Math.floor(ordinal / STATE_ASSETS.length) + 1,
      entity: {
        id: `AS-${pad4(index + 1)}`,
        name,
        kind: "state asset entity",
        role: "asset and fund management",
        elected: false,
        owner: "State of Georgia",
        address: `${city}, GA`,
      },
    };
  }

  const countyIndex = ordinal % GF_COUNTY_TOTAL;
  const county = GEORGIA_COUNTIES[countyIndex];
  const round = Math.floor(ordinal / GF_COUNTY_TOTAL) + 1;

  if (sector.key === "GOVERNMENT") {
    const office = COUNTY_OFFICES[(round - 1) % COUNTY_OFFICES.length];
    return {
      sector,
      county,
      countyIndex,
      round,
      entity: {
        id: `GA-${countyCodeOf(county)}-${office.code}-${pad2(round)}`,
        name: office.role.startsWith("County") ? `${county[0]} ${office.role}` : `${county[0]} County ${office.role}`,
        kind: office.elected ? "elected county office" : "county office",
        role: office.role,
        elected: office.elected,
        owner: `${county[0]} County government`,
        address: `${county[1]}, GA`,
      },
    };
  }

  if (sector.key === "LAW") {
    const precincts = precinctsFor(countyIndex);
    const units = [
      LAW_UNITS[0],
      ...Array.from({ length: precincts }, (_value, index) => ({
        role: `Sheriff Precinct ${index + 1}`,
        elected: false,
        code: `P${index + 1}`,
      })),
      { role: `${county[1]} Police Department`, elected: false, code: "PD" },
      LAW_UNITS[3],
      LAW_UNITS[4],
    ];
    const unit = units[(round - 1) % units.length];
    const kind = unit.role === "County Sheriff"
      ? "elected sheriff"
      : unit.role.includes("Precinct")
        ? "sheriff precinct"
        : unit.role.includes("Police")
          ? "municipal police"
          : "state law enforcement";
    const unitName = unit.role === "County Sheriff"
      ? `${county[0]} County Sheriff`
      : unit.role.startsWith("Sheriff Precinct")
        ? `${county[0]} County ${unit.role}`
        : unit.role.includes("Police")
          ? unit.role
          : `${unit.role} — ${county[0]} County`;
    return {
      sector,
      county,
      countyIndex,
      round,
      entity: {
        id: `LE-${countyCodeOf(county)}-${unit.code}-${pad2(round)}`,
        name: unitName,
        kind,
        role: unit.role,
        elected: Boolean(unit.elected),
        owner: kind === "state law enforcement" ? "State of Georgia" : `${county[0]} County`,
        address: `${county[1]}, GA`,
      },
    };
  }

  if (sector.key === "CONTRACTOR") {
    const type = CONTRACTOR_TYPES[(round - 1) % CONTRACTOR_TYPES.length];
    return {
      sector,
      county,
      countyIndex,
      round,
      entity: {
        id: `CT-${countyCodeOf(county)}-${type.code}-${pad2(round)}`,
        name: `${county[1]} ${type.name} ${type.suffix}`,
        kind: "state contractor (declared exercise entity)",
        role: type.name,
        elected: false,
        owner: `Private contractor — ${county[0]} County project area`,
        address: `${county[1]}, GA`,
      },
    };
  }

  return {
    sector,
    county,
    countyIndex,
    round,
    entity: {
      id: `HH-${countyCodeOf(county)}-${pad4(round)}`,
      name: `African American household — ${county[0]} County, ${round === 1 ? "first" : `pass ${round}`} household`,
      kind: "household",
      role: "household",
      elected: false,
      owner: "household",
      address: `${county[1]}, GA`,
    },
  };
}

export const STREETS = [
  "PEACHTREE", "MAGNOLIA", "DOGWOOD", "CHURCH", "MAIN", "OAK", "PINE", "CEDAR",
  "MAPLE", "JACKSON", "WASHINGTON", "JEFFERSON", "LIBERTY", "COLLEGE", "DEPOT",
  "RIVER", "SPRING", "HIGHLAND", "FOREST", "MILL", "GROVE", "PARK", "RIDGE",
];

export const EMPLOYERS = [
  "county school district", "regional medical center", "state university system",
  "logistics warehouse", "municipal transit authority", "national retail chain",
  "defense contractor", "poultry processing plant", "county government",
  "freight rail operator", "insurance services group", "telecommunications utility",
];

export const MERCHANTS = [
  "Peach State Grocery", "I-75 Fuel Stop", "Georgia Power", "Wellstar Clinic",
  "Dollar General", "Atlanta Check Cashers", "Quick Cash Auto", "Sunbelt Rentals",
  "Home Depot", "Walmart Supercenter", "Delta Air Lines", "AT&T Mobility",
  "State Farm Insurance", "Kroger", "Sherwin-Williams", "Tractor Supply",
];

export const CHAINS = ["Bitcoin", "Ethereum", "Solana", "USDC (Ethereum)", "USDT (Tron)", "Bitcoin (Lightning)"];
export const POSITIONS = [
  ["VTI", "Vanguard Total Stock Market ETF", "ETF"],
  ["FXAIX", "Fidelity 500 Index Fund", "mutual fund"],
  ["AAPL", "Apple Inc.", "common stock"],
  ["BND", "Vanguard Total Bond Market ETF", "ETF"],
  ["SCHD", "Schwab U.S. Dividend Equity ETF", "ETF"],
  ["SPAXX", "Fidelity Government Money Market", "money market"],
  ["O", "Realty Income Corp.", "REIT"],
  ["MSFT", "Microsoft Corp.", "common stock"],
];

export const FORENSIC_STEPS = [
  "01 — Preserve the records: bank, brokerage, processor, exchange and property files, each hashed before analysis.",
  "02 — Build a complete transaction ledger from statements; never work from a summary the subject supplied.",
  "03 — Run the bank-deposit method: total deposits less transfers, loans and documented non-income receipts.",
  "04 — Reconcile payer information returns (W-2, 1099-NEC, 1099-MISC, 1099-B, K-1) to the filed return.",
  "05 — Reconstruct the balance sheet at the start and end of the window from statements and titles.",
  "06 — Trace every asset purchase to a funding source; list purchases with no traceable source.",
  "07 — Map on-chain flows to fiat on-ramps and off-ramps; price each disposal at a documented rate.",
  "08 — Test the cash and structuring pattern against the CTR and Form 8300 thresholds.",
  "09 — Quantify unreported income, tax effect, penalties and interest with stated assumptions.",
  "10 — Seal the package: evidence digest, chain-of-custody record and ML-DSA-65 signature over the manifest.",
];

export const CHARGES = [
  "31 USC § 5324 — structuring transactions to evade reporting",
  "26 USC § 7201 — attempt to evade or defeat tax",
  "26 USC § 7206(1) — false return, statement or document",
  "18 USC § 1956(a)(1) — money laundering",
  "31 USC § 5314 / 31 CFR 1010.350 — failure to report a foreign account",
  "18 USC § 1014 — false statement on a loan application",
  "18 USC § 1343 — wire fraud",
  "31 CFR 1010.330 — failure to file Form 8300",
];

/* ---------------------------------------------------------------- */
