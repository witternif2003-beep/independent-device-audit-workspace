/**
 * State authority metadata for the six state addendum sub-tabs in tab 09.
 * No web URLs are included. Every state register is a declared exercise:
 * officer, auxiliary, household, location, vehicle and transaction values
 * are synthetic and no real person or agency record is described.
 */
export const STATE_VERSION = "omega.state.undercover/2";

export const UC_STATE_LIST = [
  {
    code: "AL",
    name: "Alabama",
    agency: "Alabama State Bureau of Investigation (SBI)",
    parent: "Alabama Law Enforcement Agency (ALEA)",
    authority_ref: "Ala. Code § 41-27-1 et seq. (Alabama State Law Enforcement Agency); § 41-27-5 (State Bureau of Investigations)",
    authority_short: "Alabama SBI",
  },
  {
    code: "TN",
    name: "Tennessee",
    agency: "Tennessee Bureau of Investigation (TBI)",
    parent: "State of Tennessee",
    authority_ref: "Tenn. Code Ann. § 38-6-101 et seq. (Tennessee Bureau of Investigation)",
    authority_short: "TBI",
  },
  {
    code: "NC",
    name: "North Carolina",
    agency: "North Carolina State Bureau of Investigation (NCSBI)",
    parent: "North Carolina Department of Justice",
    authority_ref: "N.C. Gen. Stat. § 114-19 (State Bureau of Investigation)",
    authority_short: "NCSBI",
  },
  {
    code: "SC",
    name: "South Carolina",
    agency: "South Carolina Law Enforcement Division (SLED)",
    parent: "State of South Carolina",
    authority_ref: "S.C. Code Ann. § 23-3-10 (creation of SLED); § 23-3-15 (jurisdiction and authority)",
    authority_short: "SLED",
  },
  {
    code: "TX",
    name: "Texas",
    agency: "Texas Rangers, Texas Department of Public Safety (TxDPS)",
    parent: "State of Texas",
    authority_ref: "Tex. Gov't Code ch. 411 (Department of Public Safety of the State of Texas)",
    authority_short: "Texas DPS",
  },
  {
    code: "FL",
    name: "Florida",
    agency: "Florida Department of Law Enforcement (FDLE)",
    parent: "State of Florida",
    authority_ref: "Fla. Stat. ch. 943 (Department of Law Enforcement)",
    authority_short: "FDLE",
  },
];

export const UC_STATES = Object.fromEntries(UC_STATE_LIST.map((s) => [s.code, s]));
