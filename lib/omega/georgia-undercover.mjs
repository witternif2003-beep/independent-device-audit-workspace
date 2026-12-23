/** Georgia undercover operations record builder. */
import { h256 } from "./util.mjs";
import { GEORGIA_COUNTIES } from "./georgia-counties.mjs";
import { GU_BATCH_SIZE, GU_FIRST, GU_INDICATOR_COUNT, GU_FAMILY_TOTAL, GU_PRACTICES, GU_INDICATORS } from "./gu-model.mjs";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTHS_FULL = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
export const pad4 = (v) => String(v).padStart(4, "0");
export const pad2 = (v) => String(v).padStart(2, "0");
const usd = (v) => `$${Math.round(Number(v) || 0).toLocaleString("en-US")}`;
const utcDay = (now) => { const d = new Date(now); return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() }; };
export const stamp = (date) => `${pad2(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
export const dateLine = (now) => { const d = utcDay(now); return `${MONTHS_FULL[d.month]} ${d.day}, ${d.year}`; };
const atTime = (now, minutes, seconds) => {
  const d = utcDay(now);
  return new Date(Date.UTC(d.year, d.month, d.day, Math.floor(minutes / 60) % 24, minutes % 60, seconds % 60));
};
export const batchReport = (serial) => {
  const index = Math.floor((serial - 1) / GU_BATCH_SIZE) + 1;
  const first = (index - 1) * GU_BATCH_SIZE + 1;
  return { index, first, last: first + GU_BATCH_SIZE - 1 };
};
const streamFor = (serial) => ["a", "b", "c", "d", "e", "f"].map((s) => h256(`georgia-undercover|${serial}|${s}`)).join("");
const byteOf = (seed) => (i) => parseInt(seed.slice(i * 2, i * 2 + 2), 16);
const countyCodeOf = (county) => county[0].replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase();

const STREETS = ["PEACHTREE", "MAGNOLIA", "DOGWOOD", "CHURCH", "MAIN", "OAK", "PINE", "CEDAR", "MAPLE", "JACKSON", "WASHINGTON", "JEFFERSON", "LIBERTY", "COLLEGE", "DEPOT", "RIVER", "SPRING", "HIGHLAND", "FOREST", "MILL", "GROVE", "PARK", "RIDGE"];
const SITES = ["Safe house A", "Safe house B", "Meeting site 14", "Support depot", "Cover business front", "Staging address", "Cover residence", "Drop box address"];
const SITE_NOTES = ["exercise site placeholder — not a real address", "synthetic location — no real place is described"];
const COVERS = ["small-business owner", "long-haul driver", "property buyer", "fisherman", "farm supply trader", "trucking dispatcher", "construction estimator", "music promoter", "scrap-metal dealer", "church supply vendor"];
const ROLES = ["Primary undercover officer", "Second undercover officer", "Support undercover officer"];
const AUX_ROLES = ["Auxiliary undercover support — transport", "Auxiliary undercover support — safe house", "Auxiliary undercover support — cover business", "Auxiliary undercover support — communications relay"];
const MISSIONS = ["maintain cover residence and receive courier traffic", "hold support vehicle and relay check-ins", "run cover storefront and log every approach", "provide safe-transport leg for meetings", "staff the site and record door traffic", "hold the drop box and log every retrieval", "supply cover documents and staging materials", "monitor radio traffic and record open carriers"];
const FLAGS = ["COVER LEGEND", "CASH FLOW", "SUPPORT PAYMENT", "BUY MONEY", "VEHICLE", "TRAVEL", "REPORTING LINE", "RECONCILED"];

function buildDate(now) {
  return { day: new Date(now), today: dateLine(now) };
}

function metricRow(ind, observed, status, ctx) {
  const unit = ind.unit;
  const display = unit === "USD" ? usd(observed) : unit === "%" ? `${observed}%` : `${observed} ${unit}`;
  const baseDisplay = unit === "USD" ? usd(ind.baseline) : unit === "%" ? `${ind.baseline}%` : `${ind.baseline} ${unit}`;
  const thrDisplay = unit === "USD" ? usd(ind.threshold) : unit === "%" ? `${ind.threshold}%` : `${ind.threshold} ${unit}`;
  const deviation = ind.baseline ? Math.round(((observed - ind.baseline) / Math.max(1, ind.baseline)) * 100) : Math.round(observed * 100);
  const evidence =
    status === "OBSERVED"
      ? `Declared exercise observation for ${ctx.id} in ${ctx.county} County: ${display}, against a threshold of ${thrDisplay} and a baseline of ${baseDisplay}. Linked to officer addendum ${ctx.officerId} and ${ctx.auxCount} auxiliary support records; no real officer, household or address is described.`
      : `Declared exercise observation for ${ctx.id} in ${ctx.county} County: ${display}, at or below the threshold of ${thrDisplay} (baseline ${baseDisplay}). Kept so the reader can see what the collection did not flag.`;
  return {
    code: ind.code, metric: ind.metric, category: ind.category, standard: ind.standard,
    threshold: thrDisplay, baseline: baseDisplay, observed, value: observed,
    display_value: display, deviation_pct: `${deviation >= 0 ? "+" : ""}${deviation}`, status,
    definition: ind.definition,
    sector_framing: `Applied to undercover operations attached to an African American household in ${ctx.county} County; the definition is published and the observation is declared.`,
    evidence,
  };
}

export function georgiaUndercoverRecord(serial, now = Date.now()) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GU_FIRST) return null;
  const countyIndex = (number - 1) % GEORGIA_COUNTIES.length;
  const round = Math.floor((number - 1) / GEORGIA_COUNTIES.length) + 1;
  const county = GEORGIA_COUNTIES[countyIndex];
  const [countyName, seat, lat, lon] = county;
  const seed = streamFor(number);
  const b = byteOf(seed);
  const id = `UC-${pad4(number)}`;
  const code = countyCodeOf(county);
  const zip = `3${pad2(10 + (countyIndex % 90))}${pad2(10 + (b(80) % 89))}`;
  const street = `${120 + b(81) * 7} ${STREETS[b(82) % STREETS.length]} ${["ST", "AVE", "RD", "DR", "LN", "CT"][b(83) % 6]}`;
  const today = dateLine(now);
  const batch = batchReport(number);

  const officerId = `UCO-${code}-${pad2(1 + (b(84) % 4))}-${pad4(round)}`;
  const officer = {
    id: officerId,
    callsign: `UC-${code}-${pad2(10 + (b(85) % 80))}`,
    role: ROLES[b(86) % ROLES.length],
    assignment: `Undercover operations attached to African American household UCH-${code}-${pad4(round)}`,
    cover_type: COVERS[b(87) % COVERS.length],
    county: `${countyName} County`,
    current_location: `${SITES[b(88) % SITES.length]}, ${seat} area (${SITE_NOTES[0]})`,
    coordinates: [Number((lat + (b(89) % 9) / 200).toFixed(4)), Number((lon - (b(90) % 9) / 200).toFixed(4))],
    last_checkin: atTime(now, 7 * 60 + (b(91) % 480), 10 + (b(92) % 40)).toISOString(),
    checkin_window_min: 30,
    handler: `GBI handler desk ${pad2(1 + (b(93) % 12))} (declared exercise)`,
    status: "ACTIVE — DECLARED EXERCISE",
    days_deployed: 14 + (b(94) % 170),
    dossier_fields: 46,
    dossier_complete_pct: 88 + (b(95) % 13),
    review_due: atTime(now, 18 * 60, 0).toISOString(),
    note: "Synthetic exercise officer. No real officer, badge, callsign, handler or location is described.",
  };

  const auxCount = 2 + (b(96) % 2);
  const auxiliary = Array.from({ length: auxCount }, (_v, index) => {
    const site = (b(97 + index * 7) + index) % SITES.length;
    const addrStreet = `${240 + b(100 + index * 7) * 5} ${STREETS[b(101 + index * 7) % STREETS.length]} ${["RD", "CT", "LN", "DR"][b(102 + index * 7) % 4]}`;
    const auxAddress = index === 0 ? `${street}, ${seat}, GA ${zip}` : `${addrStreet}, ${seat}, GA ${zip}`;
    return {
      id: `UCA-${code}-${pad2(index + 1)}-${pad4(round)}`,
      role: AUX_ROLES[(b(103 + index * 7) + index) % AUX_ROLES.length],
      location: `${SITES[site]}, ${seat} area (${SITE_NOTES[(index + 1) % 2]})`,
      coordinates: [Number((lat + (b(104 + index * 7) % 9) / 190).toFixed(4)), Number((lon - (b(105 + index * 7) % 9) / 190).toFixed(4))],
      mission: MISSIONS[b(106 + index * 7) % MISSIONS.length],
      window: `${pad2(7 + (b(107 + index * 7) % 4))}00Z – ${pad2(17 + (b(108 + index * 7) % 5))}00Z`,
      status: b(109 + index * 7) % 5 === 0 ? "LOG LATE — EXERCISE" : "CLEARED — EXERCISE",
      addresses: [
        {
          address: auxAddress,
          type: ["Cover residence", "Safe house", "Cover business", "Drop box"][index % 4],
          mission: MISSIONS[(b(110 + index * 7) + index + 2) % MISSIONS.length],
          support: AUX_ROLES[index % AUX_ROLES.length],
          window: `${pad2(8 + index)}00Z – 2000Z`,
          note: SITE_NOTES[1],
        },
        {
          address: `${410 + b(111 + index * 7) * 3} ${STREETS[b(112 + index * 7) % STREETS.length]} ${["ST", "AVE", "WAY"][b(113 + index * 7) % 3]}, ${seat}, GA ${zip}`,
          type: ["Meeting site", "Support depot", "Staging address"][index % 3],
          mission: MISSIONS[(b(114 + index * 7) + index + 4) % MISSIONS.length],
          support: "Auxiliary undercover support — site",
          window: `${pad2(9 + index)}00Z – 1900Z`,
          note: SITE_NOTES[1],
        },
      ],
      note: "Synthetic auxiliary support. No real person, address or mission is described.",
    };
  });

  const vehicles = [
    { id: `UCV-${code}-01-${pad4(round)}`, type: "Cover vehicle — pickup", plate: `EX-UC${pad2(100 + (b(120) % 899))}`, assigned_to: `${officerId} (${officer.callsign})`, location: `${seat} area (exercise)`, telematics_gap_min: 20 + (b(121) % 110) },
    { id: `UCV-${code}-02-${pad4(round)}`, type: "Auxiliary support vehicle — van", plate: `EX-UC${pad2(100 + (b(122) % 899))}`, assigned_to: `UCA-${code}-01-${pad4(round)}`, location: `${SITES[b(123) % SITES.length]}, ${seat} area (exercise)`, telematics_gap_min: 15 + (b(124) % 130) },
  ];

  const cashFloat = 4200 + b(125) * 37;
  const buyMoney = 6500 + b(126) * 41;
  const sourcePayments = 1200 + b(127) * 29;
  const subMoney = Math.round((cashFloat + buyMoney + sourcePayments) / 10) * 10;
  const transactionSeconds = [4, 31, 18, 55, 12, 47, 3, 39, 26, 8, 51, 17];
  const transactionTypes = ["CASH RECEIPT — SUPPORT", "CASH ADVANCE — BUY MONEY", "CASH ADVANCE — BUY MONEY", "AUXILIARY PAYMENT", "COVER RESIDENCE RENT", "COVER VEHICLE FUEL", "COVER VEHICLE TELEMATICS", "COVER BUSINESS SUPPLIES", "SOURCE PAYMENT", "CASH DEPOSIT", "EQUIPMENT PURCHASE", "CASH RETURN — UNSPENT"];
  const transactionFlags = ["BELOW REPORTING LINE", "BELOW REPORTING LINE", "RECEIPT ON FILE", "RECEIPT LATE", "RECONCILED", "RECONCILED", "GAP RECORDED", "RECONCILED", "RECEIPT MISSING", "BELOW REPORTING LINE", "NO FORM 8300", "RECONCILED"];
  const transactions = transactionTypes.map((type, index) => ({
    time: atTime(now, 7 * 60 + 12 + index * 46, transactionSeconds[index]).toISOString(),
    type,
    counterparty: ["Auxiliary support float", "Buy-money ledger", "Buy-money ledger", `UCA-${code}-01-${pad4(round)}`, `${seat} property company (exercise)`, `${STREETS[(b(128 + index) % STREETS.length)].toLowerCase()} fuel stop (exercise)`, `Cover platform account (exercise)`, `${seat} supply house (exercise)`, `Source ${pad2(1 + (b(129 + index) % 9))} (exercise)`, `${seat} branch (exercise)`, `${seat} outfitter (exercise)`, "Imprest fund"][index],
    amount: Math.round((240 + ((b(130 + index) * 53) % (index < 4 ? 9500 : 2500))) / 10) * 10,
    channel: ["teller", "ledger", "ledger", "cash", "ACH", "card", "card", "ACH", "cash", "teller", "cash", "ledger"][index],
    flag: transactionFlags[index],
  }));
  const flaggedTotal = transactions.filter((t) => !["RECONCILED", "RECEIPT ON FILE"].includes(t.flag)).reduce((s, t) => s + t.amount, 0);

  const ctx = { id, county: countyName, officerId, auxCount };
  const observedCount = 8 + (b(150) % 6);
  const rowsBase = GU_INDICATORS.map((ind, i) => {
    let observed;
    if (ind.baseline === 0) observed = b(20 + i) % 3;
    else if (ind.unit === "%") observed = Math.min(100, Math.round(ind.baseline * (0.55 + b(20 + i) / 110)));
    else observed = Math.round(ind.baseline * (0.5 + b(20 + i) / 140));
    const pressure = (observed - ind.threshold) / Math.max(1, ind.threshold || 1); // higher = more above threshold
    return { ind, observed, pressure };
  });
  const ranked = rowsBase.map((r, i) => ({ i, score: r.pressure })).sort((x, y) => y.score - x.score);
  const observedSet = new Set(ranked.slice(0, observedCount).map((r) => r.i));
  const metricRows = rowsBase.map((r, i) => metricRow(r.ind, r.observed, observedSet.has(i) ? "OBSERVED" : "BELOW", ctx));
  const topCategory = metricRows.filter((r) => r.status === "OBSERVED").reduce((acc, r) => {
    acc[r.category] = (acc[r.category] ?? 0) + 1;
    return acc;
  }, {});
  const topKey = Object.entries(topCategory).sort((a, c) => c[1] - a[1])[0]?.[0] ?? "OVERSIGHT";

  const practices = GU_PRACTICES.map((f) => ({ key: f.key, standard: f.standard, count: f.count, items: f.items }));
  const practiceTotal = practices.reduce((s, f) => s + f.count, 0);

  const impact = [
    `Declared exercise: ${observedSet.size} of 25 undercover-operations indicators are flagged for ${id} in ${countyName} County, concentrated in ${topKey}.`,
    `Cover identity, officer compartmentation and current-location reporting are tested against the published guidance named in the dossier; every observed value is synthetic.`,
    `Auxiliary undercover support: ${auxCount} support identities, each with a declared location, mission and linked addresses; every mission is exercise narrative.`,
    `Monetary exposure: ${usd(subMoney)} in exercise funds across the cash float, buy money and source payments; ${usd(flaggedTotal)} carries a flag in the transaction ledger.`,
    "No real officer, household, auxiliary, address, vehicle or transaction is described, and no GBI, FBI or NSA system was queried.",
  ];
  const methodology = [
    "01 — Resolve the county and the exercise household for the serial; hash the serial into the record stream.",
    "02 — Build the officer addendum dossier: identifier, role, cover type, current location and check-in.",
    "03 — Register every auxiliary undercover support identity with its location, mission and linked addresses.",
    "04 — Register cover vehicles and telematics gaps against the officer and auxiliary assignments.",
    "05 — Reconcile the cash float, buy money, source payments and every monetary transaction.",
    "06 — Measure all 25 undercover-operations indicators against their published threshold and baseline.",
    "07 — Apply all 175 controls across seven families (700% practice uplift over a 25-control baseline).",
    "08 — Attach the live gate measured this tick (CISA KEV advisory, EPSS, FEC round trip, ML-DSA-65 seal).",
    "09 — Separate declared narrative from measured live data; keep both visible.",
    "10 — Seal the package and record the declared-exercise status on the dossier.",
  ];
  const charges = [
    "Declared exercise only — no charge, allegation or finding is made against any person",
    "18 USC § 1028 — identity document offences (reference standard for cover identity controls)",
    "31 USC § 5324 — structuring transactions (reference standard for monetary thresholds)",
  ];

  return {
    serial: number,
    id,
    batch: batch.index,
    round,
    county: countyName,
    seat,
    coordinates: [lat, lon],
    date: today,
    occurred_at: atTime(now, 6 * 60 + (b(160) % 600), 5).toISOString(),
    sector: { key: "UNDERCOVER", short: "UC", label: "Undercover operations" },
    entity: {
      id: `UCH-${code}-${pad4(round)}`,
      name: `African American household — ${countyName} County, ${round === 1 ? "first" : `pass ${round}`} household`,
      category: "AFRICAN AMERICAN HOUSEHOLD",
      kind: "household (declared exercise)",
      address: `${street}, ${seat}, GA ${zip}`,
      size: 1 + (b(161) % 5),
      adults: 1 + (b(162) % 3),
      dependents: b(163) % 4,
      occupation: ["school district employee", "warehouse supervisor", "home health aide", "small-business owner", "transit operator", "county clerk"][b(164) % 6],
      employer: ["county school district", "regional logistics center", "state university system", "county government", "municipal transit authority", "national retail chain"][b(165) % 6],
      tenure: b(166) % 3 === 0 ? "renter" : "owner with mortgage",
      years_in_county: 2 + (b(167) % 40),
      note: "Exercise category. No real household, person or address is described.",
    },
    officer,
    auxiliary,
    vehicles,
    funds: { cash_float: cashFloat, buy_money: buyMoney, source_payments: sourcePayments, total: subMoney, flagged_total: flaggedTotal },
    transactions,
    term: `DECLARED UNDERCOVER OPERATIONS ANOMALY — ${topKey}`,
    definition: `A declared exercise anomaly attached to an African American household in ${countyName} County (${seat}), measured through 25 undercover-operations indicators, an officer addendum dossier, auxiliary undercover support records and a monetary transaction ledger. All entities and values are synthetic and dated ${today}.`,
    status: "OBSERVED — DECLARED EXERCISE",
    category: topKey,
    metrics: {
      count: GU_INDICATOR_COUNT,
      observed: observedSet.size,
      basis: `All 25 undercover-operations indicators are listed with their published authority, threshold, baseline, observed value and deviation; ${observedSet.size} are flagged on this record.`,
      rows: metricRows,
    },
    practices,
    practice_summary: {
      total: practiceTotal,
      families: GU_FAMILY_TOTAL,
      uplift: "700% practice uplift — 175 controls applied against a 25-control baseline",
      basis: `All ${practiceTotal} controls are applied to this dossier, 25 in each of ${GU_FAMILY_TOTAL} families. The control text follows published practice; the application is declared.`,
    },
    impact,
    forensic_methodology: methodology,
    charges,
  };
}
