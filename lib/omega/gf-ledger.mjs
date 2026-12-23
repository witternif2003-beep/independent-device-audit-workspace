/** Balance-sheet, income, indicator and evidence builders. */
import {
  pad4,
  pad2,
  MONTHS,
  MONTHS_FULL,
  usd,
  pct,
  utcDay,
  stamp,
  dateLine,
  atTime,
  batchReport,
  byteOf,
  streamFor,
  countyCodeOf,
  sectorFor,
  STREETS,
  EMPLOYERS,
  MERCHANTS,
  CHAINS,
  POSITIONS,
  FORENSIC_STEPS,
  CHARGES,
  GF_VERSION,
  GF_BATCH_SIZE,
  GF_FIRST,
  GF_COUNTY_TOTAL,
  GF_PRACTICE_FAMILIES,
  GF_PRACTICES_PER_FAMILY,
  GF_PRACTICE_COUNT,
  GF_NO_CEILING,
} from "./gf-model.mjs";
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

/* Financial model                                                   */
/* ---------------------------------------------------------------- */

export function financeOf(serial, seed) {
  const b = byteOf(seed);
  const wages = 18_400 + ((b(1) * 257) % 54_000);
  const selfEmployment = b(2) % 3 === 0 ? 5_200 + b(3) * 97 : 0;
  const investmentIncome = 180 + b(4) * 11;
  const cryptoGain = 120 + b(5) * 13;
  const otherIncome = 240 + b(6) * 7;
  const incomeTotal = wages + selfEmployment + investmentIncome + cryptoGain + otherIncome;
  const unreported = b(7) % 100 < 78 ? 1_200 + b(8) * 83 : 0;

  const assets = {
    checking: 280 + b(9) * 19,
    savings: 450 + b(10) * 31,
    money_market: b(11) * 29,
    brokerage: 900 + b(12) * 97,
    retirement: 3_800 + b(13) * 211,
    crypto: 180 + b(14) * 41,
    home: 58_000 + b(15) * 420,
    vehicles: 4_600 + b(16) * 90,
    business_equity: b(17) % 2 ? 0 : 4_800 + b(18) * 77,
    other_assets: 320 + b(19) * 23,
  };
  const liabilities = {
    mortgage: Math.round(assets.home * (0.32 + (b(20) % 44) / 100)),
    auto_loans: Math.round((3_100 + b(21) * 41) * 1),
    student_loans: b(22) % 3 === 0 ? 6_000 + b(23) * 71 : 0,
    credit_cards: 900 + b(24) * 33,
    medical: b(25) % 4 === 0 ? 1_200 + b(26) * 29 : 0,
    personal: b(27) % 5 === 0 ? 800 + b(28) * 19 : 0,
    business_debt: b(17) % 2 ? 0 : 3_400 + b(29) * 57,
    other_liabilities: 260 + b(30) * 17,
  };
  const assetsTotal = Object.values(assets).reduce((sum, value) => sum + value, 0);
  const liabilitiesTotal = Object.values(liabilities).reduce((sum, value) => sum + value, 0);
  const netWorth = assetsTotal - liabilitiesTotal;

  const tax = {
    agi: incomeTotal,
    taxable_income: Math.max(0, incomeTotal - 14_600),
    withheld: Math.round(incomeTotal * (0.09 + (b(31) % 8) / 100)),
    credits: 300 + b(32) * 9,
    effective_rate: 4.2 + (b(33) % 90) / 10,
    underpayment: 400 + b(34) * 37,
    georgia_tax: Math.round(incomeTotal * (0.015 + (b(35) % 40) / 1000)),
    penalty: Math.round((400 + b(34) * 37) * 0.05),
    unreported: unreported,
  };

  const cashDeposits = 5 + (b(36) % 14);
  const roundShare = 24 + (b(37) % 55);
  const highRiskWires = b(38) % 4 === 0 ? 1 + (b(39) % 3) : 0;
  const foreignAccount = b(40) % 5 === 0 ? 12_000 + b(41) * 211 : 0;
  const linkedAddresses = 2 + (b(42) % 4);

  return {
    assets,
    liabilities,
    assetsTotal,
    liabilitiesTotal,
    netWorth,
    income: {
      wages,
      self_employment: selfEmployment,
      investment: investmentIncome,
      crypto: cryptoGain,
      other: otherIncome,
      total: incomeTotal,
      unreported,
      reported_total: incomeTotal,
    },
    tax,
    cashDeposits,
    roundShare,
    highRiskWires,
    foreignAccount,
    linkedAddresses,
    employer: EMPLOYERS[b(43) % EMPLOYERS.length],
    occupation: ["registered nurse", "teacher", "warehouse supervisor", "bus operator", "small-business owner", "home health aide"][b(44) % 6],
  };
}

/* Scale the same balance-sheet and income model to the sector. Public entities
 * carry the same ten asset, eight liability and six income slots, so every
 * sector runs through the same 25 indicators and 175 controls. */
export function financeFor(serial, seed, ctx) {
  const base = financeOf(serial, seed);
  if (ctx.sector.key === "HOUSEHOLD") {
    return { ...base, materiality: Math.round(base.income.total * 0.01), scale: 1 };
  }
  const k = ctx.sector.scale;
  const sb = byteOf(seed);
  const money = (value) => Math.round(((Number(value) || 0) * k) / 100) * 100;
  const assets = {};
  for (const [key, value] of Object.entries(base.assets)) assets[key] = money(value);
  const liabilities = {};
  for (const [key, value] of Object.entries(base.liabilities)) liabilities[key] = money(value);
  const assetsTotal = Object.values(assets).reduce((sum, value) => sum + value, 0);
  const liabilitiesTotal = Object.values(liabilities).reduce((sum, value) => sum + value, 0);
  const income = {
    wages: money(base.income.wages),
    self_employment: money(base.income.self_employment),
    investment: money(base.income.investment),
    crypto: money(base.income.crypto),
    other: money(base.income.other),
    unreported: money(base.income.unreported),
  };
  income.total = income.wages + income.self_employment + income.investment + income.crypto + income.other;
  income.reported_total = income.total;
  const budget = income.total;
  const materiality = Math.max(10_000, Math.round((budget * ctx.sector.materialityPct) / 100) * 100);
  return {
    ...base,
    assets,
    liabilities,
    assetsTotal,
    liabilitiesTotal,
    netWorth: assetsTotal - liabilitiesTotal,
    income,
    tax: {
      ...base.tax,
      agi: income.total,
      taxable_income: Math.max(0, income.total - money(14_600)),
      withheld: money(base.tax.withheld),
      credits: money(base.tax.credits),
      underpayment: money(base.tax.underpayment),
      georgia_tax: money(base.tax.georgia_tax),
      penalty: money(base.tax.penalty),
      unreported: income.unreported,
    },
    foreignAccount: money(base.foreignAccount),
    budget,
    materiality,
    payroll: Math.round((budget * (0.34 + (sb(150) % 22) / 100)) / 100) * 100,
    procurement: Math.round((budget * (0.16 + (sb(151) % 20) / 100)) / 100) * 100,
    grants: Math.round((budget * (0.11 + (sb(152) % 24) / 100)) / 100) * 100,
    employees: Math.max(3, Math.round(budget / (52_000 + sb(153) * 1_100))),
    fundBalance: assetsTotal - liabilitiesTotal,
    scale: k,
  };
}

export function metricValues(ctx, seed) {
  const b = byteOf(seed);
  const f = ctx.finance;
  const m = ctx.sector.key === "HOUSEHOLD" ? 1 : Math.max(1, f.materiality / 10_000);
  const scaled = (value) => Math.round(value * m);
  const value = (n) => {
    switch (n) {
      case 1: return f.cashDeposits + (ctx.sector.key === "HOUSEHOLD" ? 0 : 4);
      case 2: return f.roundShare;
      case 3: return scaled(3_200 + b(46) * 83);
      case 4: return Number((1.18 + (b(47) % 190) / 100).toFixed(2));
      case 5: return 38 + (b(48) % 55);
      case 6: return b(49) % 6;
      case 7: return f.highRiskWires;
      case 8: return scaled(2_400 + b(50) * 97);
      case 9: return b(51) % 6;
      case 10: return b(52) % 4;
      case 11: return 180 + (b(53) % 620);
      case 12: return b(54) % 4 === 0 ? scaled(500 + b(55) * 113) : 0;
      case 13: return f.income.unreported;
      case 14: return f.foreignAccount;
      case 15: return b(56) % 5 === 0 ? 1 + (b(57) % 3) : 0;
      case 16: return b(58) % 9 === 0 ? scaled(50_000 + b(59) * 540) : 0;
      case 17: return b(60) % 3 === 0 ? scaled(2_100 + b(61) * 77) : 0;
      case 18: return b(62) % 4 === 0 ? 1 + (b(63) % 2) : 0;
      case 19: return b(64) % 5 === 0 ? scaled(1_000 + b(65) * 71) : 0;
      case 20: return b(66) % 6 === 0 ? scaled(5_000 + b(67) * 97) : 0;
      case 21: return b(68) % 7;
      case 22: return b(69) % 11 === 0 ? 1 : 0;
      case 23: return b(70) % 9 === 0 ? 31 + (b(71) % 70) : b(72) % 12;
      case 24: return b(73) % 6;
      case 25: return f.linkedAddresses;
      default: return 0;
    }
  };
  const baseline = (n) => {
    const base = {
      1: 0, 2: 8, 3: 0, 4: 0.92, 5: 12, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0,
      11: 42, 12: 0, 13: 0, 14: 0, 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0,
      21: 0, 22: 0, 23: 0, 24: 0, 25: 1,
    };
    return base[n] ?? 0;
  };
  return METRICS.map((metric) => {
    const observed = value(metric.n);
    const base = baseline(metric.n);
    const deviation = base > 0
      ? Math.round(((observed - base) / base) * 1000) / 10
      : observed > 0 ? 1000 : 0;
    return {
      n: metric.n,
      observed_value: observed,
      baseline_value: base,
      unit: metric.unit,
      deviation_pct: deviation,
    };
  });
}

export function evidenceFor(metric, ctx, seed) {
  const b = byteOf(seed);
  const f = ctx.finance;
  const n = ctx.sector.nouns;
  const m = ctx.sector.key === "HOUSEHOLD" ? 1 : Math.max(1, f.materiality / 10_000);
  const scaled = (value) => Math.round(value * m);
  const ratio = 1.18 + (b(47) % 190) / 100;
  const lines = {
    1: `${f.cashDeposits} cash receipts in 30 days, each between ${usd(scaled(8_800))} and ${usd(scaled(9_950))}, placed at ${2 + (b(74) % 3)} collection points and two days apart; same-day aggregate would have crossed ${usd(scaled(10_000))} four times.`,
    2: `${pct(f.roundShare)} of ${n.fund} receipts are whole hundreds or thousands; none carries an invoice, grant-draw reference or itemisation.`,
    3: `${usd(scaled(3_200 + b(46) * 83))} of inflows into ${n.fund} have no matching appropriation, grant, sale, loan or documented transfer in the 12-month ledger.`,
    4: `Payroll, travel, fleet and discretionary outlays from ${n.fund} total ${usd(Math.round(f.income.total * ratio))} against ${usd(f.income.total)} of documented revenue, a ${ratio.toFixed(2)}x ratio.`,
    5: `${pct(38 + (b(48) % 55))} of inbound value left ${n.fund} within 48 hours to a different counterparty; the median retained balance was ${usd(scaled(180 + b(75) * 7))}.`,
    6: `${b(49) % 6} unrelated parties moved funds for ${n.body} in 90 days; two accounts were opened in a related name with the ${n.body} address.`,
    7: `${f.highRiskWires} outbound wire(s) from ${n.fund} routed through an intermediary bank to a jurisdiction on the FATF call-for-action list; the memo field reads "consulting".`,
    8: `Fiat-to-crypto outflow of ${usd(scaled(2_400 + b(50) * 97))} from ${n.fund} with a return leg of ${usd(scaled(320 + b(76) * 11))}; no reported purchase, donation or disposal explains the gap.`,
    9: `${b(51) % 6} transfers of $3,000 or more lacked originator or beneficiary data; two went to an unhosted wallet with no ownership proof on file.`,
    10: `${b(52) % 4} direct or one-hop counterparties are mixing services or sanctioned addresses; the largest hop moved ${usd(scaled(1_100 + b(77) * 37))} in 41 minutes.`,
    11: `Annualised turnover of ${pct(180 + (b(53) % 620))} against the stated buy-and-hold policy for ${n.fund}; ${8 + (b(78) % 22)} trades in 90 days generated ${usd(scaled(340 + b(79) * 13))} in fees.`,
    12: `Broker or 1099-B proceeds exceed the reported proceeds by ${usd(scaled(500 + b(55) * 113))}; three sales were omitted and one basis was substituted.`,
    13: `Receipts of ${usd(f.income.unreported)} do not appear in ${n.ledger}; the bank-deposit and grant-draw reconciliation reproduces the gap within ${usd(scaled(120 + b(80) * 3))}.`,
    14: `Foreign account peak balance of ${usd(f.foreignAccount)} with no FinCEN Form 114 and no Form 8938 entry.`,
    15: `${b(57) % 3 + 1} cash purchase(s) above ${usd(scaled(10_000))} at a trade or business with no Form 8300 on file; the seller's copy was not retained.`,
    16: `An all-cash purchase of ${usd(scaled(50_000 + b(59) * 540))} recorded with no financing, no gift letter and no traceable sale proceeds.`,
    17: `${usd(scaled(2_100 + b(61) * 77))} of non-program or personal outlays paid from ${n.fund} in 90 days, with no payroll, distribution or loan record.`,
    18: `${b(63) % 2 + 1} entity receives ${n.body} funds; the beneficial-owner report is missing and the entity was formed ${40 + (b(81) % 50)} days before the first transfer.`,
    19: `Payer-reported revenue exceeds ${n.ledger} by ${usd(scaled(1_000 + b(65) * 71))}; one 1099-NEC and one K-1 distribution, or one grant draw and one subaward, were not reported.`,
    20: `A loan or bond file states ${usd(scaled(5_000 + b(67) * 97))} more revenue than the audited statements and bank records support.`,
    21: `${b(68) % 7} takeover signals in 30 days on a ${n.body} account: new device, changed phone number, three credential failures and a payee added after a password reset.`,
    22: `One sanctions screening hit on a near-name match was closed in 4 minutes with no analyst rationale recorded.`,
    23: `Alert closure to report decision took ${31 + (b(71) % 70)} days, past the 30-day window; no extension is documented.`,
    24: `${b(73) % 6} identity or ownership fields conflict across the ${n.body} account, tax and property records, including a variant spelling and a prior address.`,
    25: `${f.linkedAddresses} linked addresses received purchases or deliveries in 90 days: the primary address, a satellite office, a related entity and a mailbox store.`,
  };
  return lines[metric.n] ?? "Qualifying pattern recorded; detail held in the sealed package.";
}

export function metricsFor(serial, ctx) {
  const seed = streamFor(`metrics-${serial}`);
  const values = new Map(metricValues(ctx, seed).map((row) => [row.n, row]));
  const sector = ctx.sector;
  const rows = METRICS.map((metric) => {
    const measured = values.get(metric.n);
    const observed = measured.observed_value > 0 && measured.observed_value > measured.baseline_value;
    const framing = sector.key === "HOUSEHOLD" ? "" : (CATEGORY_FRAMING[metric.category]?.[sector.key] ?? "");
    const sectorSources = sector.sources.map((id) => SOURCE_INDEX.get(id)?.short ?? id);
    return {
      n: metric.n,
      code: metric.code,
      metric: metric.name,
      category: metric.category,
      definition: metric.definition,
      standard: `${metric.standard}; applied under ${sector.oversight}`,
      threshold: sector.key === "HOUSEHOLD"
        ? metric.threshold
        : `${metric.threshold} · entity materiality ${usd(ctx.finance.materiality)} (${sector.materialityPct * 100}% of ${usd(ctx.finance.income.total)})`,
      unit: measured.unit,
      value: measured.observed_value,
      baseline: measured.baseline_value,
      deviation_pct: measured.deviation_pct,
      display_value: metric.unit === "USD" ? usd(measured.observed_value) : `${measured.observed_value} ${metric.unit}`,
      status: observed ? "OBSERVED" : "NOT OBSERVED",
      evidence: observed ? evidenceFor(metric, ctx, seed) : "No qualifying pattern in the 90-day window; the baseline holds and the control tested clean.",
      sector_framing: framing,
      sector_authority: sector.oversight,
      sources: [...new Set([...metric.sources.map((id) => SOURCE_INDEX.get(id)?.short ?? id), ...sectorSources])],
    };
  });
  return {
    count: rows.length,
    observed: rows.filter((row) => row.status === "OBSERVED").length,
    basis:
      "Every sector runs the same 25 indicators. Households are tested under FinCEN SAR and CTR rules, the IRC, OFAC, the FFIEC manual, SEC Regulation Best Interest and FINRA 3110. County government, law-enforcement, education, state asset, airport and contractor entities are tested under the Georgia Department of Audits and Accounts, GASB standards, 2 CFR 200 Subpart F, the Georgia Procurement Registry, FAA Airport Improvement Program grant assurances, the Board of Regents and TCSG fiscal policy, and the State Properties Commission, GSFIC and State Treasurer asset rules. Each observation is a declared exercise value; the authority documents and indicator definitions are real.",
    rows,
  };
}

/* ---------------------------------------------------------------- */
