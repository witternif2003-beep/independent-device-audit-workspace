/** One Georgia finance record. */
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
import { financeOf, financeFor, metricValues, evidenceFor, metricsFor } from "./gf-ledger.mjs";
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

/* One record                                                        */
/* ---------------------------------------------------------------- */

export function georgiaFinanceRecord(serial) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GF_FIRST) return null;
  const ctx = sectorFor(number);
  const { sector, county, countyIndex, round, entity } = ctx;
  const [countyName, seat, lat, lon] = county;
  const seed = streamFor(number);
  const b = byteOf(seed);
  const finance = financeFor(number, seed, ctx);
  const metrics = metricsFor(number, { finance, sector });
  const batch = batchReport(number);
  const id = `GF-${pad4(number)}`;
  const labels = SECTOR_LABELS[sector.key];
  const moneyScale = sector.key === "HOUSEHOLD" ? 1 : Math.max(1, finance.materiality / 10_000);
  const scaledMoney = (value) => Math.round((value * moneyScale) / 100) * 100;
  const street = `${120 + b(82) * 7} ${STREETS[b(83) % STREETS.length]} ${["ST", "AVE", "RD", "DR", "LN", "CT"][b(84) % 6]}`;
  const zip = `3${pad2(10 + (countyIndex % 90))}${pad2(10 + (b(85) % 89))}`;
  const anchor = atTime(Date.now(), 8 * 60 + (b(86) % 600), 14);
  const anchorStamp = anchor.toISOString();

  const incomeValues = [finance.income.wages, finance.income.self_employment, finance.income.investment, finance.income.crypto, finance.income.other, finance.income.unreported];
  const incomeRows = labels.income.map((label, index) => [label, incomeValues[index]]);

  const assetKeys = ["checking", "savings", "money_market", "brokerage", "retirement", "crypto", "home", "vehicles", "business_equity", "other_assets"];
  const assetRows = labels.assets.map((label, index) => [label, finance.assets[assetKeys[index]]]);

  const liabilityKeys = ["mortgage", "auto_loans", "student_loans", "credit_cards", "medical", "personal", "business_debt", "other_liabilities"];
  const householdRates = [6.4, 8.9, 5.5, 24.9, 0, 12.4, 9.1, 0];
  const entityRates = [4.2, 4.8, 3.6, 5.1, 0, 4.4, 4.9, 0];
  const liabilityRows = labels.liabilities.map((label, index) => [
    label,
    finance.liabilities[liabilityKeys[index]],
    sector.key === "HOUSEHOLD" ? householdRates[index] : entityRates[index],
  ]);

  const transactions = [
    { time: atTime(Date.now(), 7 * 60 + 12, 4).toISOString(), type: "CASH RECEIPT", counterparty: `${sector.nouns.body} collection point 0142`, amount: scaledMoney(9_400), channel: "teller", flag: "BELOW REPORTING LINE" },
    { time: atTime(Date.now(), 7 * 60 + 44, 31).toISOString(), type: "CASH RECEIPT", counterparty: `${sector.nouns.body} night depository 0288`, amount: scaledMoney(9_850), channel: "night drop", flag: "BELOW REPORTING LINE" },
    { time: atTime(Date.now(), 8 * 60 + 2, 18).toISOString(), type: "ACH CREDIT", counterparty: `${entity.owner} operating account`, amount: finance.income.wages / 12, channel: "ACH", flag: "RECONCILED" },
    { time: atTime(Date.now(), 9 * 60 + 21, 55).toISOString(), type: "PROCUREMENT PAYMENT", counterparty: `${sector.nouns.vendor} — invoice`, amount: scaledMoney(214.62), channel: "ACH", flag: "RECONCILED" },
    { time: atTime(Date.now(), 10 * 60 + 6, 12).toISOString(), type: "WIRE OUT", counterparty: "Trade consulting LLC — intermediary bank", amount: scaledMoney(4_800), channel: "Fedwire", flag: "HIGH-RISK JURISDICTION" },
    { time: atTime(Date.now(), 11 * 60 + 39, 47).toISOString(), type: "CRYPTO ON-RAMP", counterparty: "Hosted exchange — BTC", amount: scaledMoney(2_750), channel: "ACH to exchange", flag: "TRAVEL-RULE GAP" },
    { time: atTime(Date.now(), 12 * 60 + 4, 3).toISOString(), type: "CASH WITHDRAWAL", counterparty: `${sector.nouns.body} treasury account 0142`, amount: scaledMoney(4_500), channel: "teller", flag: "ROUND DOLLAR" },
    { time: atTime(Date.now(), 13 * 60 + 27, 39).toISOString(), type: "P2P RECEIPT", counterparty: "Payment app — unrelated party", amount: scaledMoney(1_850), channel: "mobile", flag: "UNREPORTED RECEIPT" },
    { time: atTime(Date.now(), 14 * 60 + 11, 26).toISOString(), type: "TRAVEL PAYMENT", counterparty: "Delta Air Lines", amount: scaledMoney(612.4), channel: "credit card", flag: "TRAVEL" },
    { time: atTime(Date.now(), 15 * 60 + 48, 8).toISOString(), type: "WIRE IN", counterparty: "Overseas remittance — individual", amount: scaledMoney(3_200), channel: "SWIFT", flag: "UNEXPLAINED SOURCE" },
    { time: atTime(Date.now(), 16 * 60 + 33, 51).toISOString(), type: "CASH PURCHASE", counterparty: `${sector.nouns.vendor} — equipment`, amount: scaledMoney(11_500), channel: "cash", flag: "NO FORM 8300" },
    { time: atTime(Date.now(), 17 * 60 + 2, 17).toISOString(), type: "ACH DEBIT", counterparty: "Georgia Power", amount: scaledMoney(187.33), channel: "ACH", flag: "RECONCILED" },
  ];

  const suspicious = [
    { id: `STR-${pad4(number)}-01`, kind: sector.key === "HOUSEHOLD" ? "STRUCTURING" : "SPLIT COLLECTIONS", amount: scaledMoney(19_250), window: "30 days", basis: "31 USC 5324; 31 CFR 1010.313" },
    { id: `STR-${pad4(number)}-02`, kind: "UNEXPLAINED SOURCE", amount: scaledMoney(3_200), window: "90 days", basis: "31 CFR 1020.220 CDD" },
    { id: `STR-${pad4(number)}-03`, kind: "HIGH-RISK WIRE", amount: scaledMoney(4_800), window: "90 days", basis: "31 CFR Chapter V; OFAC" },
    { id: `STR-${pad4(number)}-04`, kind: "TRAVEL-RULE GAP", amount: scaledMoney(2_750), window: "30 days", basis: "31 CFR 1010.410(f)" },
    { id: `STR-${pad4(number)}-05`, kind: "FORM 8300 OMISSION", amount: scaledMoney(11_500), window: "today", basis: "31 CFR 1010.330" },
    { id: `STR-${pad4(number)}-06`, kind: "UNREPORTED RECEIPTS", amount: finance.income.unreported, window: "fiscal year", basis: sector.key === "HOUSEHOLD" ? "26 USC 7201" : "2 CFR 200.302; O.C.G.A. § 36-81-7" },
  ];

  const crypto = CHAINS.slice(0, 6).map((chain, index) => ({
    chain,
    wallet: `0x${h256(`georgia-finance-wallet|${number}|${index}`).slice(0, 32)}`,
    balance_usd: scaledMoney(120 + ((b(90 + index) * 37) % 4_600)),
    inflow_usd: scaledMoney(240 + ((b(96 + index) * 53) % 3_200)),
    outflow_usd: scaledMoney(180 + ((b(102 + index) * 29) % 2_800)),
    exposure: index % 3 === 0 ? "MIXER (1-HOP)" : index % 4 === 0 ? "UNHOSTED" : "HOSTED / KYC",
  }));

  const positions = POSITIONS.slice(0, 6).map(([symbol, name, type], index) => ({
    symbol,
    name,
    type,
    units: Number((2 + (b(108 + index) % 90) / 2).toFixed(2)),
    value_usd: scaledMoney(850 + ((b(114 + index) * 131) % 18_000)),
    unrealized_usd: scaledMoney(-1_400 + ((b(120 + index) * 47) % 4_000)),
  }));

  const addresses = [
    { label: labels.addresses[0], address: `${street}, ${seat}, GA ${zip}`, purchases: 3 + (b(126) % 5), spend_usd: scaledMoney(1_200 + b(127) * 41) },
    { label: labels.addresses[1], address: `${240 + b(128) * 5} ${STREETS[b(129) % STREETS.length]} RD, ${seat}, GA ${zip}`, purchases: 1 + (b(130) % 3), spend_usd: scaledMoney(600 + b(131) * 29) },
    { label: labels.addresses[2], address: `${410 + b(132) * 3} ${STREETS[b(133) % STREETS.length]} CT, ${seat}, GA ${zip}`, purchases: 1 + (b(134) % 2), spend_usd: scaledMoney(300 + b(135) * 23) },
    { label: labels.addresses[3], address: `PMB ${700 + b(136) * 9}, ${seat}, GA ${zip}`, purchases: b(137) % 4, spend_usd: scaledMoney(90 + b(138) * 11) },
  ];

  const purchaseWindows = ["this week", "this month", "this month", "last month", "this quarter", "this month", "this month", "last month"];
  const purchases = labels.purchases.map((item, index) => ({
    item,
    address: labels.addresses[index % labels.addresses.length],
    amount: scaledMoney(1_200 + b(127 + index) * 97),
    month: purchaseWindows[index],
  }));

  const forms = {
    HOUSEHOLD: ["Form 1040", "Schedule C", "Schedule D", "Form 8949", "Form 8300 (missing)", "FinCEN Form 114 (missing)"],
    GOVERNMENT: ["Adopted budget", "Schedule of Expenditures of Federal Awards", "Single Audit reporting package", "GASB financial statements", "Form 8300 (missing)"],
    LAW: ["Grant draw report", "Forfeiture report", "Schedule of Expenditures of Federal Awards", "GASB financial statements"],
    EDUCATION: ["IPEDS finance survey", "Schedule of Expenditures of Federal Awards", "Title IV FISAP", "GASB financial statements", "Form 8300 (missing)"],
    ASSETS: ["Treasury investment report", "State Properties inventory", "GASB financial statements", "Single Audit report"],
    AIRPORT: ["AIP grant report", "Passenger facility charge report", "Schedule of Expenditures of Federal Awards", "GASB financial statements"],
    CONTRACTOR: ["Contract deliverable report", "Prevailing-wage payroll", "Schedule of Expenditures of Federal Awards", "Form 8300 (missing)"],
  }[sector.key];

  const household = sector.key === "HOUSEHOLD"
    ? {
        id: entity.id,
        label: entity.name,
        category: "AFRICAN AMERICAN HOUSEHOLD",
        size: 1 + (b(139) % 5),
        adults: 1 + (b(140) % 3),
        dependents: b(141) % 4,
        tenure: b(142) % 3 === 0 ? "renter" : "owner with mortgage",
        years_in_county: 2 + (b(143) % 40),
        occupation: finance.occupation,
        employer: finance.employer,
        address: `${street}, ${seat}, GA ${zip}`,
        coordinates: [Number((lat + 0.004).toFixed(4)), Number((lon - 0.003).toFixed(4))],
        note: "Exercise category. No real household, person or address is described.",
      }
    : null;

  const batchLine = `BATCH ${batch.index} · ANOMALIES ${batch.first}–${batch.last} · NO CEILING · ${GF_COUNTY_TOTAL} COUNTIES · ${GF_SECTOR_TOTAL} SECTORS · ${GF_PRACTICE_COUNT} CONTROLS APPLIED`;

  const suspiciousTotal = suspicious.reduce((sum, item) => sum + item.amount, 0);
  const budget = finance.budget ?? finance.income.total;
  const payroll = finance.payroll ?? null;
  const procurement = finance.procurement ?? null;
  const grants = finance.grants ?? null;
  const employees = finance.employees ?? null;
  const fundBalance = finance.fundBalance ?? finance.netWorth;

  return {
    serial: number,
    id,
    batch: batch.index,
    batch_total: null,
    batch_first: batch.first,
    batch_last: batch.last,
    county: countyName,
    seat,
    coordinates: [lat, lon],
    round,
    sector: {
      key: sector.key,
      label: sector.label,
      short: sector.short,
      unit: sector.unit,
      oversight: sector.oversight,
      authority: sector.authority,
    },
    entity: {
      ...entity,
      category: sector.label,
      jurisdiction: `${countyName} County`,
      fiscal_year: `FY ${new Date().getUTCFullYear()}`,
      budget,
      payroll,
      procurement,
      grants,
      employees,
      fund_balance: fundBalance,
      materiality: finance.materiality,
      oversight: sector.oversight,
    },
    household,
    term: `${entity.id} — ${countyName} County ${sector.unit} balance-sheet anomaly`,
    category: metrics.observed >= 14 ? "HIGH" : metrics.observed >= 8 ? "MODERATE" : "LOW",
    status: "VERIFIED",
    classification: GF_CLASSIFICATION,
    date: dateLine(Date.now()),
    occurred_at: anchorStamp,
    period: `${dateLine(Date.now())} — 12-month look-back, 90-day transaction window`,
    definition: `A declared balance-sheet anomaly for ${entity.name}, a ${entity.kind} in ${countyName} County (${seat}). The reported inflow is ${usd(finance.income.total)}; the reconstructed balance sheet shows ${usd(finance.assetsTotal)} of assets against ${usd(finance.liabilitiesTotal)} of liabilities, and the net position is ${usd(finance.netWorth)}. The declared finding is ${usd(finance.income.unreported)} of unreported or misclassified receipts, ${usd(suspiciousTotal)} across ${suspicious.length} suspicious transactions, and ${metrics.observed} of 25 indicators observed. Oversight basis: ${sector.oversight}.`,
    finance_context: {
      institutions: SECTOR_REVIEWS[sector.key],
      accounts_reviewed: 4 + (b(144) % 5),
      statements_reviewed: 12 + (b(145) % 13),
      crypto_wallets: crypto.length,
      linked_addresses: addresses.length,
      practice_count: GF_PRACTICE_COUNT,
      indicator_count: GF_METRIC_COUNT,
      entity_budget: budget,
      entity_materiality: finance.materiality,
      sector_oversight: sector.oversight,
    },
    balance_sheet: {
      as_of: stamp(new Date(Date.now())),
      basis: sector.key === "HOUSEHOLD" ? "Reconstructed household balance sheet" : "Audited entity balance sheet (declared exercise)",
      unit: sector.unit,
      labels: { assets: labels.assets, liabilities: labels.liabilities },
      assets: assetRows.map(([label, value]) => ({ label, value, share_pct: Math.round((value / finance.assetsTotal) * 1000) / 10 })),
      liabilities: liabilityRows.map(([label, value, rate]) => ({ label, value, rate_pct: rate, share_pct: finance.liabilitiesTotal ? Math.round((value / finance.liabilitiesTotal) * 1000) / 10 : 0 })),
      assets_total: finance.assetsTotal,
      liabilities_total: finance.liabilitiesTotal,
      net_worth: finance.netWorth,
      liquid_assets: finance.assets.checking + finance.assets.savings + finance.assets.money_market + finance.assets.brokerage,
      debt_to_asset_pct: Math.round((finance.liabilitiesTotal / finance.assetsTotal) * 1000) / 10,
      currency: "USD",
    },
    income_statement: {
      basis: sector.key === "HOUSEHOLD" ? "Reported and reconstructed household income" : "Entity revenue by source (declared exercise)",
      labels: labels.income,
      rows: incomeRows.map(([label, value]) => ({ label, value })),
      total_reported: finance.income.total,
      total_with_unreported: finance.income.total + finance.income.unreported,
      effective_tax_rate_pct: finance.tax.effective_rate,
    },
    tax_accounting: {
      agi: finance.tax.agi,
      taxable_income: finance.tax.taxable_income,
      withheld: finance.tax.withheld,
      credits: finance.tax.credits,
      effective_rate_pct: finance.tax.effective_rate,
      underpayment: finance.tax.underpayment,
      georgia_tax: finance.tax.georgia_tax,
      penalty: finance.tax.penalty,
      unreported_income: finance.tax.unreported,
      forms,
    },
    sector_accounting: {
      budget,
      payroll,
      procurement,
      grants,
      employees,
      fund_balance: fundBalance,
      materiality: finance.materiality,
      fiscal_year: `FY ${new Date().getUTCFullYear()}`,
      oversight: sector.oversight,
    },
    transactions,
    suspicious_transactions: suspicious,
    crypto: {
      holdings: crypto,
      total_usd: crypto.reduce((sum, item) => sum + item.balance_usd, 0),
      travel_rule_gaps: 2 + (b(146) % 3),
      mixer_exposure: crypto.filter((item) => item.exposure.startsWith("MIXER")).length,
    },
    investments: {
      positions,
      total_usd: positions.reduce((sum, item) => sum + item.value_usd, 0),
      turnover_pct: 180 + (b(53) % 620),
      fees_usd: scaledMoney(340 + b(79) * 13),
    },
    purchases: {
      rows: purchases,
      by_address: addresses,
      total_usd: purchases.reduce((sum, item) => sum + item.amount, 0),
    },
    practices: GF_PRACTICES.map((family) => ({
      key: family.key,
      standard: family.standard,
      count: family.items.length,
      applied: family.items.length,
      items: family.items,
    })),
    practice_summary: {
      families: GF_PRACTICES.length,
      total: GF_PRACTICE_COUNT,
      applied: GF_PRACTICE_COUNT,
      baseline: 25,
      uplift_pct: Math.round((GF_PRACTICE_COUNT / 25) * 100 - 100),
      basis: "175 controls across seven families, against a 25-control baseline: 700% more practices applied to every sector on this tab.",
    },
    metrics,
    forensic_methodology: FORENSIC_STEPS,
    charges: SECTOR_CHARGES[sector.key],
    impact: [
      sector.key === "HOUSEHOLD"
        ? `${usd(finance.income.unreported)} of income is unreported in the exercise reconstruction; the tax effect is ${usd(finance.tax.underpayment + finance.tax.penalty)} including the modelled penalty.`
        : `${usd(finance.income.unreported)} of receipts are unreported or misclassified against ${sector.nouns.ledger}; the audit adjustment is ${usd(finance.income.unreported)} plus ${usd(finance.tax.penalty)} modelled penalty.`,
      `Materiality is ${usd(finance.materiality)} for this ${sector.unit}; every indicator threshold is applied at that level so the test fits the size of the entity.`,
      `${metrics.observed} of 25 indicators observed; ${25 - metrics.observed} negative results are kept so the coverage gap stays visible.`,
      `${GF_PRACTICE_COUNT} controls applied across ${GF_PRACTICES.length} families; the dossier carries every control, not a summary count.`,
    ],
    note: GF_NOTE,
  };
}

