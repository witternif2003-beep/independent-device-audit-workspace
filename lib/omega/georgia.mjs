/**
 * Operation specifics: the Georgia statewide anomaly register.
 *
 * Replaces the static Method & limits tab only. The register is continuous:
 * anomalies are numbered from 0001 and append in batches of 25 up to the
 * source ceiling GA-0999, so batch 1 is 0001-0025 and batch 40 is 0976-0999.
 * The first 159 records cover all 159 Georgia counties; later records cycle
 * the same counties with a new codename and case, because the register does
 * not stop at county coverage. The report date is resolved at request time
 * from the server clock: every dossier is "as of" today's date and every
 * anomaly timestamp falls on today.
 *
 * Structure mirrors the handler records tab:
 *
 *   live      measured on this tick by the field-mesh gate (CISA KEV advisory,
 *             EPSS, FEC round trip, ML-DSA-65 seal, quarantine proof).
 *   declared  the supplied-style exercise narrative: term, definition,
 *             espionage context, decrypted plaintext, intercepts, financials,
 *             devices, impact, charges and the ten-step forensic method.
 *   engineering  the reverse-engineering block: artifact, digest, unpack
 *             steps, recovered configuration, persistence and IOCs.
 *   metrics   all 25 industry-standard espionage indicators, each carrying its
 *             authoritative basis (DoD, NIST, MITRE ATT&CK for ICS, CISA,
 *             ODNI/SEAD, NISPOM) and the observed evidence for this anomaly.
 *
 * Nothing here describes a real person, a real interception, a real bank
 * transfer or a real facility incident. It is a declared exercise record built
 * to the shapes named above, and the only measured block is the live gate.
 */
import { OFFICES } from "./mesh-directory.mjs";
import { mesh } from "./offices.mjs";
import { h256 } from "./util.mjs";

export const GEORGIA_VERSION = "omega.georgia.anomaly/1";
export const GEORGIA_BATCH_SIZE = 25;
export const GEORGIA_FIRST = 1;

export const GEORGIA_CLASSIFICATION =
  "UNCLASSIFIED // ANALYTICAL DRAFT // NOT AN OFFICIAL RECORD // NOT FOR OPERATIONAL USE";
export const GEORGIA_OPERATIONAL_HEADER =
  "GEORGIA STATEWIDE — ALL 159 COUNTIES · 25 METRICS PER DOSSIER";

export const GEORGIA_NOTE =
  "Only the live gate block is measured. Every term, definition, coordinate, actor, plaintext passage, intercept, transfer, device, charge, reverse-engineering step and metric value is a declared synthetic exercise record: it is unvalidated, it is not a finding about any person, county office, bank or facility, and no interception, subpoena or query took place. The 25 indicators and their source basis are real published frameworks; the observations attached to them are not.";

/* Authoritative basis. Titles, numbers, versions and public URLs were checked
 * against the issuing organisation's own publication. */
export const GEORGIA_SOURCES = [
  {
    id: "dodd5240.06",
    short: "DoDD 5240.06",
    title: "DoD Directive 5240.06 — Counterintelligence Awareness and Reporting (CIAR)",
    version: "May 17, 2011, incorporating Change 3, effective Aug 31, 2020",
    url: "https://www.esd.whs.mil/Portals/54/Documents/DD/issuances/dodd/524006e.pdf",
  },
  {
    id: "dodi5240.26",
    short: "DoDI 5240.26",
    title: "DoD Instruction 5240.26 — Countering Espionage, International Terrorism, and the Counterintelligence (CI) Insider Threat",
    version: "May 4, 2012, incorporating Change 3, effective Dec 7, 2020",
    url: "https://www.esd.whs.mil/Portals/54/Documents/DD/issuances/dodi/524026p.pdf",
  },
  {
    id: "nispom",
    short: "32 CFR 117",
    title: "National Industrial Security Program Operating Manual (NISPOM)",
    version: "32 CFR Part 117; 85 FR 83300 (Dec 21, 2020), effective Feb 24, 2021",
    url: "https://www.ecfr.gov/current/title-32/part-117",
  },
  {
    id: "eo13526",
    short: "EO 13526",
    title: "Executive Order 13526 — Classified National Security Information",
    version: "Signed Dec 29, 2009; 75 FR 707 (Jan 5, 2010)",
    url: "https://www.archives.gov/isoo/policy-documents/cnsi-eo.html",
  },
  {
    id: "icd704",
    short: "ICD 704",
    title: "ICD 704 — Personnel Security Standards and Procedures Governing Eligibility for Access to SCI",
    version: "Oct 2008, as amended June 20, 2018",
    url: "https://www.dni.gov/files/documents/ICD/ICD-704-Personnel-Security-Standards-and-Procedures-for-Access-to-SCI-2018-06-20.pdf",
  },
  {
    id: "icd705",
    short: "ICD 705",
    title: "ICD 705 — Sensitive Compartmented Information Facilities",
    version: "Signed May 26, 2010, as technically amended",
    url: "https://www.dni.gov/files/documents/ICD/ICD-705-SCIFs.pdf",
  },
  {
    id: "sead3",
    short: "SEAD 3",
    title: "SEAD 3 — Reporting Requirements for Personnel With Access to Classified Information or Who Hold a Sensitive Position",
    version: "Effective June 12, 2017",
    url: "https://www.dni.gov/files/NCSC/documents/Regulations/SEAD-3-Reporting-U.pdf",
  },
  {
    id: "sead4",
    short: "SEAD 4",
    title: "SEAD 4 — National Security Adjudicative Guidelines",
    version: "Effective June 8, 2017",
    url: "https://www.dni.gov/files/NCSC/documents/Regulations/SEAD-4-Adjudicative-Guidelines-U.pdf",
  },
  {
    id: "sead6",
    short: "SEAD 6",
    title: "SEAD 6 — Continuous Evaluation",
    version: "Effective Jan 12, 2018",
    url: "https://www.dni.gov/files/NCSC/documents/Regulations/SEAD-6-continuous-evaluation-U.pdf",
  },
  {
    id: "nist80053",
    short: "NIST SP 800-53r5",
    title: "NIST SP 800-53 Rev. 5 — Security and Privacy Controls for Information Systems and Organizations",
    version: "Sep 2020, with updates as of Dec 10, 2020 (controls AU-6, SI-4, AC-6, AC-7, AU-9, CM-7, SC-7, SC-8, IR-4, MP-6)",
    url: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final",
  },
  {
    id: "nist80092",
    short: "NIST SP 800-92",
    title: "NIST SP 800-92 — Guide to Computer Security Log Management",
    version: "Sep 2006",
    url: "https://csrc.nist.gov/pubs/sp/800/92/final",
  },
  {
    id: "nist800171",
    short: "NIST SP 800-171r3",
    title: "NIST SP 800-171 Rev. 3 — Protecting Controlled Unclassified Information in Nonfederal Systems",
    version: "May 2024",
    url: "https://csrc.nist.gov/pubs/sp/800/171/r3/final",
  },
  {
    id: "nist80082",
    short: "NIST SP 800-82r3",
    title: "NIST SP 800-82 Rev. 3 — Guide to Operational Technology (OT) Security",
    version: "Sep 2023",
    url: "https://csrc.nist.gov/pubs/sp/800/82/r3/final",
  },
  {
    id: "nist80061",
    short: "NIST SP 800-61r3",
    title: "NIST SP 800-61 Rev. 3 — Incident Response Recommendations and Considerations for Cybersecurity Risk Management",
    version: "Apr 2025",
    url: "https://csrc.nist.gov/pubs/sp/800/61/r3/final",
  },
  {
    id: "attackT0882",
    short: "ATT&CK T0882",
    title: "MITRE ATT&CK for ICS T0882 — Theft of Operational Information",
    version: "ATT&CK for ICS, tactic: Impact",
    url: "https://attack.mitre.org/techniques/T0882",
  },
  {
    id: "attackT1041",
    short: "ATT&CK T1041",
    title: "MITRE ATT&CK T1041 — Exfiltration Over C2 Channel",
    version: "Enterprise, tactic: Exfiltration",
    url: "https://attack.mitre.org/techniques/T1041",
  },
  {
    id: "attackT1071",
    short: "ATT&CK T1071",
    title: "MITRE ATT&CK T1071 — Application Layer Protocol",
    version: "Enterprise, tactic: Command and Control",
    url: "https://attack.mitre.org/techniques/T1071",
  },
  {
    id: "attackT1020",
    short: "ATT&CK T1020",
    title: "MITRE ATT&CK T1020 — Automated Exfiltration",
    version: "Enterprise, tactic: Exfiltration",
    url: "https://attack.mitre.org/techniques/T1020",
  },
  {
    id: "attackT1567",
    short: "ATT&CK T1567",
    title: "MITRE ATT&CK T1567 — Exfiltration Over Web Service",
    version: "Enterprise, tactic: Exfiltration",
    url: "https://attack.mitre.org/techniques/T1567",
  },
  {
    id: "cisaItmg",
    short: "CISA ITMG 2026",
    title: "CISA — Insider Threat Mitigation Guide",
    version: "2026 edition, released Sep 9, 2026",
    url: "https://www.cisa.gov/resources-tools/resources/insider-threat-mitigation-guide",
  },
  {
    id: "nittf",
    short: "NITTF standards",
    title: "National Insider Threat Policy and Minimum Standards for Executive Branch Insider Threat Programs",
    version: "Presidential Memorandum, Nov 21, 2012 (EO 13587); NITTF compendium, Sep 2024",
    url: "https://www.dni.gov/files/NCSC/documents/nittf/National_Insider_Threat_Policy__Minimum_Standards.pdf",
  },
  {
    id: "stopransomware",
    short: "#StopRansomware v3.0",
    title: "#StopRansomware Guide — CISA, FBI, NSA, MS-ISAC",
    version: "v3.0, Oct 2023 (Joint Ransomware Task Force)",
    url: "https://www.cisa.gov/stopransomware/ransomware-guide",
  },
];

const SOURCE_INDEX = new Map(GEORGIA_SOURCES.map((source) => [source.id, source]));

/* 159 counties, alphabetical, with the county seat and the county centroid
 * from the U.S. Census Bureau 2023 Gazetteer (public domain). Exported so the
 * household finance register can share the same public county table. */
export const GEORGIA_COUNTIES = [
  ["Appling", "Baxley", 31.7397, -82.2901],
  ["Atkinson", "Pearson", 31.2968, -82.8782],
  ["Bacon", "Alma", 31.5502, -82.4514],
  ["Baker", "Newton", 31.3196, -84.4549],
  ["Baldwin", "Milledgeville", 33.0595, -83.2555],
  ["Banks", "Homer", 34.3519, -83.4984],
  ["Barrow", "Winder", 33.992, -83.7123],
  ["Bartow", "Cartersville", 34.2409, -84.8382],
  ["Ben Hill", "Fitzgerald", 31.7408, -83.1472],
  ["Berrien", "Nashville", 31.2887, -83.2279],
  ["Bibb", "Macon", 32.8088, -83.6942],
  ["Bleckley", "Cochran", 32.4354, -83.3317],
  ["Brantley", "Nahunta", 31.1973, -81.983],
  ["Brooks", "Quitman", 30.8229, -83.5819],
  ["Bryan", "Pembroke", 32.018, -81.4385],
  ["Bulloch", "Statesboro", 32.3945, -81.7416],
  ["Burke", "Waynesboro", 33.0602, -82.0002],
  ["Butts", "Jackson", 33.2904, -83.9582],
  ["Calhoun", "Morgan", 31.5213, -84.6263],
  ["Camden", "Woodbine", 30.9134, -81.642],
  ["Candler", "Metter", 32.404, -82.0713],
  ["Carroll", "Carrollton", 33.5822, -85.0805],
  ["Catoosa", "Ringgold", 34.9002, -85.1394],
  ["Charlton", "Folkston", 30.7799, -82.1396],
  ["Chatham", "Savannah", 31.9804, -81.0852],
  ["Chattahoochee", "Cusseta", 32.3474, -84.788],
  ["Chattooga", "Summerville", 34.4742, -85.3453],
  ["Cherokee", "Canton", 34.2443, -84.4751],
  ["Clarke", "Athens", 33.9522, -83.3672],
  ["Clay", "Fort Gaines", 31.6198, -84.9926],
  ["Clayton", "Jonesboro", 33.5516, -84.4129],
  ["Clinch", "Homerville", 30.9177, -82.7026],
  ["Cobb", "Marietta", 33.9399, -84.5741],
  ["Coffee", "Douglas", 31.5492, -82.8449],
  ["Colquitt", "Moultrie", 31.1897, -83.7698],
  ["Columbia", "Appling", 33.5521, -82.2496],
  ["Cook", "Adel", 31.1525, -83.4294],
  ["Coweta", "Newnan", 33.3529, -84.7621],
  ["Crawford", "Roberta", 32.7094, -83.9792],
  ["Crisp", "Cordele", 31.9203, -83.7565],
  ["Dade", "Trenton", 34.8524, -85.5062],
  ["Dawson", "Dawsonville", 34.4426, -84.1733],
  ["Decatur", "Bainbridge", 30.8806, -84.5839],
  ["DeKalb", "Decatur", 33.7707, -84.2263],
  ["Dodge", "Eastman", 32.1644, -83.1679],
  ["Dooly", "Vienna", 32.152, -83.8072],
  ["Dougherty", "Albany", 31.5326, -84.209],
  ["Douglas", "Douglasville", 33.7012, -84.7673],
  ["Early", "Blakely", 31.3242, -84.9067],
  ["Echols", "Statenville", 30.714, -82.8974],
  ["Effingham", "Springfield", 32.3617, -81.3434],
  ["Elbert", "Elberton", 34.1164, -82.8419],
  ["Emanuel", "Swainsboro", 32.5911, -82.2998],
  ["Evans", "Claxton", 32.1531, -81.8902],
  ["Fannin", "Blue Ridge", 34.8665, -84.3173],
  ["Fayette", "Fayetteville", 33.4127, -84.4939],
  ["Floyd", "Rome", 34.2637, -85.2137],
  ["Forsyth", "Cumming", 34.2251, -84.1274],
  ["Franklin", "Carnesville", 34.3753, -83.2275],
  ["Fulton", "Atlanta", 33.79, -84.4682],
  ["Gilmer", "Ellijay", 34.6905, -84.4548],
  ["Glascock", "Gibson", 33.2275, -82.6069],
  ["Glynn", "Brunswick", 31.2127, -81.4964],
  ["Gordon", "Calhoun", 34.5097, -84.8739],
  ["Grady", "Cairo", 30.8759, -84.245],
  ["Greene", "Greensboro", 33.5767, -83.1666],
  ["Gwinnett", "Lawrenceville", 33.9588, -84.0257],
  ["Habersham", "Clarkesville", 34.6344, -83.5259],
  ["Hall", "Gainesville", 34.3176, -83.8185],
  ["Hancock", "Sparta", 33.2692, -83.0005],
  ["Haralson", "Buchanan", 33.7952, -85.2201],
  ["Harris", "Hamilton", 32.7315, -84.9124],
  ["Hart", "Hartwell", 34.3487, -82.9633],
  ["Heard", "Franklin", 33.2913, -85.1379],
  ["Henry", "McDonough", 33.4529, -84.154],
  ["Houston", "Perry", 32.4581, -83.6623],
  ["Irwin", "Ocilla", 31.6043, -83.277],
  ["Jackson", "Jefferson", 34.1309, -83.5626],
  ["Jasper", "Monticello", 33.317, -83.6892],
  ["Jeff Davis", "Hazlehurst", 31.8116, -82.6368],
  ["Jefferson", "Louisville", 33.0582, -82.42],
  ["Jenkins", "Millen", 32.7946, -81.9715],
  ["Johnson", "Wrightsville", 32.6946, -82.664],
  ["Jones", "Gray", 33.0217, -83.5622],
  ["Lamar", "Barnesville", 33.0744, -84.1467],
  ["Lanier", "Lakeland", 31.0382, -83.0632],
  ["Laurens", "Dublin", 32.3932, -82.9263],
  ["Lee", "Leesburg", 31.8184, -84.1467],
  ["Liberty", "Hinesville", 31.8075, -81.4579],
  ["Lincoln", "Lincolnton", 33.7922, -82.4483],
  ["Long", "Ludowici", 31.7496, -81.7429],
  ["Lowndes", "Valdosta", 30.8331, -83.269],
  ["Lumpkin", "Dahlonega", 34.5681, -83.9989],
  ["McDuffie", "Thomson", 33.4806, -82.4795],
  ["McIntosh", "Darien", 31.4856, -81.3721],
  ["Macon", "Oglethorpe", 32.3627, -84.0512],
  ["Madison", "Danielsville", 34.1275, -83.2087],
  ["Marion", "Buena Vista", 32.3593, -84.5287],
  ["Meriwether", "Greenville", 33.0293, -84.6671],
  ["Miller", "Colquitt", 31.1629, -84.7304],
  ["Mitchell", "Camilla", 31.229, -84.192],
  ["Monroe", "Forsyth", 33.0188, -83.9218],
  ["Montgomery", "Mount Vernon", 32.1721, -82.5333],
  ["Morgan", "Madison", 33.5987, -83.4994],
  ["Murray", "Chatsworth", 34.7971, -84.738],
  ["Muscogee", "Columbus", 32.5102, -84.8749],
  ["Newton", "Covington", 33.5528, -83.8514],
  ["Oconee", "Watkinsville", 33.8341, -83.4377],
  ["Oglethorpe", "Lexington", 33.8668, -83.0741],
  ["Paulding", "Dallas", 33.921, -84.8672],
  ["Peach", "Fort Valley", 32.5713, -83.832],
  ["Pickens", "Jasper", 34.4567, -84.4904],
  ["Pierce", "Blackshear", 31.354, -82.2104],
  ["Pike", "Zebulon", 33.0811, -84.3895],
  ["Polk", "Cedartown", 33.996, -85.1883],
  ["Pulaski", "Hawkinsville", 32.2388, -83.4818],
  ["Putnam", "Eatonton", 33.3211, -83.3718],
  ["Quitman", "Georgetown", 31.8629, -85.0048],
  ["Rabun", "Clayton", 34.8839, -83.4049],
  ["Randolph", "Cuthbert", 31.7627, -84.7523],
  ["Richmond", "Augusta", 33.3615, -82.075],
  ["Rockdale", "Conyers", 33.6521, -84.0264],
  ["Schley", "Ellaville", 32.2634, -84.3227],
  ["Screven", "Sylvania", 32.7448, -81.6176],
  ["Seminole", "Donalsonville", 30.934, -84.8677],
  ["Spalding", "Griffin", 33.2623, -84.2849],
  ["Stephens", "Toccoa", 34.5536, -83.2906],
  ["Stewart", "Lumpkin", 32.0732, -84.8349],
  ["Sumter", "Americus", 32.0423, -84.2043],
  ["Talbot", "Talbotton", 32.7046, -84.53],
  ["Taliaferro", "Crawfordville", 33.5593, -82.8753],
  ["Tattnall", "Reidsville", 32.0438, -82.0592],
  ["Taylor", "Butler", 32.5547, -84.2514],
  ["Telfair", "McRae-Helena", 31.9136, -82.9311],
  ["Terrell", "Dawson", 31.7772, -84.4394],
  ["Thomas", "Thomasville", 30.8646, -83.9198],
  ["Tift", "Tifton", 31.457, -83.5259],
  ["Toombs", "Lyons", 32.1178, -82.3306],
  ["Towns", "Hiawassee", 34.9025, -83.7323],
  ["Treutlen", "Soperton", 32.4096, -82.5709],
  ["Troup", "LaGrange", 33.0345, -85.0284],
  ["Turner", "Ashburn", 31.7248, -83.6203],
  ["Twiggs", "Jeffersonville", 32.6658, -83.4259],
  ["Union", "Blairsville", 34.8333, -83.9893],
  ["Upson", "Thomaston", 32.8818, -84.2923],
  ["Walker", "LaFayette", 34.7358, -85.3055],
  ["Walton", "Monroe", 33.7839, -83.7318],
  ["Ware", "Waycross", 31.0509, -82.4215],
  ["Warren", "Warrenton", 33.4192, -82.688],
  ["Washington", "Sandersville", 32.9718, -82.7981],
  ["Wayne", "Jesup", 31.5478, -81.9124],
  ["Webster", "Preston", 32.0467, -84.5538],
  ["Wheeler", "Alamo", 32.1053, -82.7338],
  ["White", "Cleveland", 34.6442, -83.743],
  ["Whitfield", "Dalton", 34.8017, -84.9685],
  ["Wilcox", "Abbeville", 31.9627, -83.4383],
  ["Wilkes", "Washington", 33.779, -82.7479],
  ["Wilkinson", "Irwinton", 32.8043, -83.1755],
  ["Worth", "Sylvester", 31.5518, -83.85],
];

const COUNTIES = GEORGIA_COUNTIES;

/* No source ceiling. The register keeps appending while the tab is open. Every
 * anomaly is attached to a Georgia jurisdiction: a county sheriff's office, a
 * municipal police department, a Georgia Bureau of Investigation field office,
 * a Georgia State Patrol post, or a military police element that operates in
 * that county. When every jurisdiction is covered the list cycles with a new
 * case, so the stream never stops. */
export const GEORGIA_MAX = null;
export const GEORGIA_BATCHES = null;
export const GEORGIA_NO_CEILING = true;

/* ---------------------------------------------------------------- */
/* Jurisdictions: all Georgia law enforcement, plus military police  */
/* ---------------------------------------------------------------- */

/* A declared host list: the counties with a DoD installation whose military
 * police work in the state. Every other county gets a National Guard military
 * police detachment. Installation names and counties are public facts; the
 * detachments, cases and people attached to them are declared exercise data. */
const MILITARY_HOSTS = {
  Chattahoochee: "Fort Moore garrison military police company",
  Liberty: "Naval Submarine Base Kings Bay security and military police",
  Houston: "Robins Air Force Base 78th Security Forces Squadron",
  Lowndes: "Moody Air Force Base 23rd Security Forces Squadron",
  Cobb: "Dobbins Air Reserve Base 94th Security Forces Squadron",
  Richmond: "Fort Eisenhower garrison military police detachment",
  Muscogee: "Fort Moore law enforcement activity (Columbus area)",
  Glynn: "Naval Submarine Base Kings Bay detached military police element",
};

/** Every jurisdiction in one county: sheriff, municipal police, two state
 * agencies and a military police element. Names follow the public office and
 * the county seat; licence and post numbers are exercise values. */
function entitiesFor(county, countyIndex) {
  const [name, seat, lat, lon] = county;
  const military = MILITARY_HOSTS[name] ?? `${name} County National Guard military police detachment`;
  const militaryType = MILITARY_HOSTS[name] ? "DoD installation military police" : "Georgia National Guard military police";
  return [
    {
      type: "SHERIFF",
      name: `${name} County Sheriff's Office`,
      short: `${name} Co. Sheriff`,
      jurisdiction: `${name} County — ${seat}`,
      licence: `GA-SHERIFF-${String(1 + countyIndex).padStart(3, "0")}`,
      authority: "Georgia Peace Officer Standards and Training Council (POST; number is an exercise value)",
      coordinates: [lat, lon],
    },
    {
      type: "POLICE",
      name: `${seat} Police Department`,
      short: `${seat} Police`,
      jurisdiction: `${seat}, ${name} County`,
      licence: `GA-PD-${String(1 + countyIndex).padStart(3, "0")}`,
      authority: "Georgia Peace Officer Standards and Training Council (POST; number is an exercise value)",
      coordinates: [Number((lat + 0.003).toFixed(4)), Number((lon + 0.002).toFixed(4))],
    },
    {
      type: "STATE",
      name: `Georgia Bureau of Investigation — ${seat} field office`,
      short: `GBI ${seat}`,
      jurisdiction: `${name} County and the surrounding judicial circuit`,
      licence: `GBI-FO-${String(1 + countyIndex).padStart(3, "0")}`,
      authority: "Georgia Bureau of Investigation; office assignment is a declared exercise value",
      coordinates: [Number((lat + 0.006).toFixed(4)), Number((lon - 0.004).toFixed(4))],
    },
    {
      type: "STATE",
      name: `Georgia State Patrol — Post ${10 + countyIndex} (${seat})`,
      short: `GSP Post ${10 + countyIndex}`,
      jurisdiction: `${name} County patrol area`,
      licence: `GSP-${String(10 + countyIndex).padStart(3, "0")}`,
      authority: "Georgia Department of Public Safety; post number is a declared exercise value",
      coordinates: [Number((lat - 0.005).toFixed(4)), Number((lon + 0.006).toFixed(4))],
    },
    {
      type: "MILITARY",
      name: military,
      short: MILITARY_HOSTS[name] ? `${name} Co. installation MP` : `${name} Co. Guard MP`,
      jurisdiction: `${name} County — military police presence`,
      licence: `MP-${String(1 + countyIndex).padStart(3, "0")}`,
      authority: `${militaryType}; assignment is a declared exercise value`,
      coordinates: [Number((lat + 0.008).toFixed(4)), Number((lon + 0.007).toFixed(4))],
    },
  ];
}

const ENTITIES_PER_COUNTY = 5;
export const GEORGIA_ENTITY_TOTAL = COUNTIES.length * ENTITIES_PER_COUNTY; // 795

export const GEORGIA_ENTITY_TYPES = ["SHERIFF", "POLICE", "STATE", "MILITARY"];

/** The jurisdiction behind one anomaly. Serial 1 is the Appling County
 * sheriff, 2 its police department, 3-4 its state offices, 5 its military
 * police, then the next county. After all 795 jurisdictions the list cycles
 * with a new case and a new detection time. */
function targetFor(serial) {
  const offset = (serial - 1) % GEORGIA_ENTITY_TOTAL;
  const cycle = Math.floor((serial - 1) / GEORGIA_ENTITY_TOTAL) + 1;
  const countyIndex = Math.floor(offset / ENTITIES_PER_COUNTY);
  const entity = entitiesFor(COUNTIES[countyIndex], countyIndex)[offset % ENTITIES_PER_COUNTY];
  return { entity, county: COUNTIES[countyIndex], countyIndex, cycle };
}

const pad4 = (value) => String(value).padStart(4, "0");
const pad2 = (value) => String(value).padStart(2, "0");

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTHS_FULL = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];

function utcDay(now) {
  const date = new Date(now);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
  };
}

function stamp(date) {
  return `${pad2(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function dateLine(now) {
  const day = utcDay(now);
  return `${MONTHS_FULL[day.month]} ${day.day}, ${day.year}`;
}

function batchReport(serial) {
  const index = Math.floor((serial - 1) / GEORGIA_BATCH_SIZE) + 1;
  const first = (index - 1) * GEORGIA_BATCH_SIZE + 1;
  const last = first + GEORGIA_BATCH_SIZE - 1;
  return { index, first, last };
}

/** A time on today's date, from a minute offset inside the UTC day. */
function atTime(now, minutes, seconds) {
  const day = utcDay(now);
  return new Date(Date.UTC(day.year, day.month, day.day, Math.floor(minutes / 60) % 24, minutes % 60, seconds % 60));
}

const byteOf = (seed) => (index) => parseInt(seed.slice(index * 2, index * 2 + 2), 16);
const pick = (list, seed, index, salt = 0) => list[(byteOf(seed)(index) + salt) % list.length];

/* ---------------------------------------------------------------- */
/* The 25 industry-standard indicators                               */
/* ---------------------------------------------------------------- */

const METRICS = [
  {
    n: 1,
    code: "M01",
    name: "Anomalous Data Movement to External Servers",
    category: "TECHNICAL",
    definition:
      "Data flows from a compromised internal host to an external server that is not in the approved destination set, often over standard ports such as TCP 80, 443 or 25 so the traffic is not blocked at the perimeter. Applies to bulk transfers and to slow, low-volume trickle that evades volume thresholds.",
    standard: "NIST SP 800-53r5 SI-4, AU-6; ATT&CK T1041; NIST SP 800-92",
    sources: ["nist80053", "attackT1041", "nist80092"],
    technique: "T1041",
    threshold: "Outbound volume ≥ 3σ over the 30-day host baseline, or any flow to a destination outside the approved set",
  },
  {
    n: 2,
    code: "M02",
    name: "Extranet/Web Server Exfiltration",
    category: "TECHNICAL",
    definition:
      "Unusual data transfers from an organization's web servers, extranet or public-facing application tier to external addresses, including archive staging in a web-accessible directory and retrieval from an external host.",
    standard: "NIST SP 800-53r5 SC-7, SI-4; ATT&CK T1567; NIST SP 800-92",
    sources: ["nist80053", "attackT1567", "nist80092"],
    technique: "T1567",
    threshold: "Any archive created under a web root, or egress from the DMZ above baseline",
  },
  {
    n: 3,
    code: "M03",
    name: "SCADA/ICS Data Leakage",
    category: "TECHNICAL",
    definition:
      "Movement of operational-technology data — historian exports, ladder logic, setpoints, tag databases — from a critical system to an external location over common protocols, or across an OT/IT boundary that should be one-way.",
    standard: "ATT&CK for ICS T0882; NIST SP 800-82r3; NIST SP 800-53r5 SI-4",
    sources: ["attackT0882", "nist80082", "nist80053"],
    technique: "T0882",
    threshold: "Any OT historian export leaving the control network, or a new route across the conduit",
  },
  {
    n: 4,
    code: "M04",
    name: "Sensitive Document Transfer",
    category: "TECHNICAL",
    definition:
      "Unauthorized movement of specific high-value files — market intelligence, topographical maps, architectural plans, source lists, technical baselines — to an external location, including via personal mail or cloud storage.",
    standard: "EO 13526 §4.1; 32 CFR 117 (NISPOM); NIST SP 800-53r5 AC-4, MP-6",
    sources: ["eo13526", "nispom", "nist80053"],
    technique: "T1567",
    threshold: "Any controlled or marked document leaving the accredited boundary without a transfer record",
  },
  {
    n: 5,
    code: "M05",
    name: "Port and Protocol Violations",
    category: "TECHNICAL",
    definition:
      "Systems running restricted or inherently insecure protocols (Telnet, unencrypted FTP, SMBv1, plain SNMP) that enable data transmission or credential capture, or services listening outside the approved port list.",
    standard: "NIST SP 800-53r5 CM-7, SC-8; NIST SP 800-171r3 3.4.6, 3.13.8; NIST SP 800-92",
    sources: ["nist80053", "nist800171", "nist80092"],
    technique: "T1071",
    threshold: "Any restricted protocol observed, or a listening service outside the approved baseline",
  },
  {
    n: 6,
    code: "M06",
    name: "Beaconing Activity",
    category: "TECHNICAL",
    definition:
      "A host sends periodic messages out of the network on a standard or non-standard port, with regular jitter, small payloads and a fixed destination — the signature of command-and-control (C2) check-in.",
    standard: "ATT&CK T1071; NIST SP 800-53r5 SI-4; NIST SP 800-92",
    sources: ["attackT1071", "nist80053", "nist80092"],
    technique: "T1071",
    threshold: "≥ 20 connections to one destination in 24 h with interval variance under 8%",
  },
  {
    n: 7,
    code: "M07",
    name: "Unusual Outbound Connections",
    category: "TECHNICAL",
    definition:
      "Outbound web or remote-access connections from administrator accounts on internal hosts to overseas destinations, especially during business hours when the account should be on the management network.",
    standard: "ATT&CK T1020; NIST SP 800-53r5 SI-4, AC-6",
    sources: ["attackT1020", "nist80053"],
    technique: "T1020",
    threshold: "Privileged account egress to a non-approved country, or remote access from an unexpected locale",
  },
  {
    n: 8,
    code: "M08",
    name: "Unexplained Affluence",
    category: "BEHAVIORAL",
    definition:
      "A lifestyle or financial position inconsistent with known salary, allowances or disclosed income: new property, luxury vehicles, large cash purchases, debt cleared without a traceable source, or gambling losses far above means.",
    standard: "DoDD 5240.06 Enc. 3; SEAD 3; SEAD 4 Guideline F (Finances); CISA ITMG",
    sources: ["dodd5240.06", "sead3", "sead4", "cisaItmg"],
    technique: "—",
    threshold: "Unreported change in financial condition exceeding one annual salary, or a pattern of cash purchases",
  },
  {
    n: 9,
    code: "M09",
    name: "Unreported Foreign Contacts",
    category: "BEHAVIORAL",
    definition:
      "Concealed or unreported contact with foreign nationals, government officials or persons suspected of intelligence affiliation, including continuing relationships that were not declared on the required reporting forms.",
    standard: "DoDD 5240.06 Enc. 3; SEAD 3; SEAD 4 Guideline B (Foreign Influence)",
    sources: ["dodd5240.06", "sead3", "sead4"],
    technique: "—",
    threshold: "Any covered foreign contact not reported within the required window",
  },
  {
    n: 10,
    code: "M10",
    name: "Unauthorized Access Attempts",
    category: "BEHAVIORAL",
    definition:
      "Repeated attempts to reach classified or sensitive systems, repositories or areas without the clearance, need-to-know or accreditation that the attempt requires, including badge attempts and account switching.",
    standard: "DoDD 5240.06 Enc. 3; 32 CFR 117 (NISPOM); NIST SP 800-53r5 AC-6, AU-6",
    sources: ["dodd5240.06", "nispom", "nist80053"],
    technique: "—",
    threshold: "Two or more denied access events to the same protected resource in 30 days",
  },
  {
    n: 11,
    code: "M11",
    name: "Circumventing Security Audits",
    category: "BEHAVIORAL",
    definition:
      "Failed or successful attempts to clear, alter, disable or bypass audit logs, endpoint agents, DLP or CCTV to hide activity — including stopping a logging service before a known transfer window.",
    standard: "DoDD 5240.06 Enc. 3; NIST SP 800-53r5 AU-9; NIST SP 800-92",
    sources: ["dodd5240.06", "nist80053", "nist80092"],
    technique: "—",
    threshold: "Any audit gap on a covered host, or a log-clearing event with no ticket",
  },
  {
    n: 12,
    code: "M12",
    name: "Suspicious Data Hoarding",
    category: "BEHAVIORAL",
    definition:
      "Downloading or storing a significant number of sensitive files on a local drive, removable media or personal cloud without a business need — gathering material ahead of a transfer rather than using it in place.",
    standard: "DoDD 5240.06 Enc. 3; CISA ITMG; NITTF minimum standards",
    sources: ["dodd5240.06", "cisaItmg", "nittf"],
    technique: "T1005",
    threshold: "Repository access volume above 2σ, or a personal device holding controlled files",
  },
  {
    n: 13,
    code: "M13",
    name: "Unusual Work Hours / Remote Access",
    category: "BEHAVIORAL",
    definition:
      "A deviation from the person's normal pattern: uncharacteristic after-hours presence, access from a remote location, or use of sensitive sources outside the duties that justify them.",
    standard: "DoDD 5240.06 Enc. 3; SEAD 3; CISA ITMG",
    sources: ["dodd5240.06", "sead3", "cisaItmg"],
    technique: "—",
    threshold: "Access inside a 6-hour window outside the 30-day baseline, twice in 14 days",
  },
  {
    n: 14,
    code: "M14",
    name: "Elicitation and Suspicious Requests",
    category: "BEHAVIORAL",
    definition:
      "Attempts by anyone to obtain information about facilities, personnel, operations or technology through questioning, trickery, flattery or bribery — including requests that arrive through social channels rather than official tasking.",
    standard: "DoDD 5240.06 Enc. 3; DoDI 5240.26; CISA ITMG",
    sources: ["dodd5240.06", "dodi5240.26", "cisaItmg"],
    technique: "T1598",
    threshold: "Any reported elicitation attempt, or a cluster of out-of-channel information requests",
  },
  {
    n: 15,
    code: "M15",
    name: "Unauthorized Removal of Classified Material",
    category: "BEHAVIORAL",
    definition:
      "Removing, copying or sending classified or controlled material out of a secured area without authorization — paper, media, photographed screens or printed material carried past a checkpoint.",
    standard: "EO 13526; 32 CFR 117 (NISPOM); DoDD 5240.06 Enc. 3",
    sources: ["eo13526", "nispom", "dodd5240.06"],
    technique: "T1052",
    threshold: "Any uncontrolled removal event, or classified marking detected outside the accredited area",
  },
  {
    n: 16,
    code: "M16",
    name: "Improper Handling of Classified Information",
    category: "BEHAVIORAL",
    definition:
      "Discussing, reading, photographing or transmitting classified information over non-secure devices or in unauthorized locations — including speakerphone calls in public, personal phones in a SCIF, and unencrypted mail.",
    standard: "EO 13526; 32 CFR 117 (NISPOM); DoDD 5240.06 Enc. 3",
    sources: ["eo13526", "nispom", "dodd5240.06"],
    technique: "T1052",
    threshold: "Any spill, or a personal device present in a controlled area",
  },
  {
    n: 17,
    code: "M17",
    name: "Expanding Access Beyond Duty Scope",
    category: "BEHAVIORAL",
    definition:
      "Volunteering for assignments or duties beyond normal responsibilities to gain access to more classified or sensitive information, or requesting system access that the current role does not require.",
    standard: "DoDD 5240.06 Enc. 3; SEAD 4; CISA ITMG",
    sources: ["dodd5240.06", "sead4", "cisaItmg"],
    technique: "—",
    threshold: "Two access requests outside role scope in 90 days, or a role change with no business case",
  },
  {
    n: 18,
    code: "M18",
    name: "Contact with Foreign Intelligence",
    category: "BEHAVIORAL",
    definition:
      "Associating with individuals known or suspected to be affiliated with a foreign intelligence or security organization, including attaché staff, trade representatives and front-company recruiters.",
    standard: "DoDD 5240.06 Enc. 3; DoDI 5240.26; SEAD 3",
    sources: ["dodd5240.06", "dodi5240.26", "sead3"],
    technique: "—",
    threshold: "Any confirmed contact with a known or suspected intelligence officer",
  },
  {
    n: 19,
    code: "M19",
    name: "Unexplained Foreign Travel",
    category: "BEHAVIORAL",
    definition:
      "More than one trip in a two-year period to a country with no family ties, business purpose or typical tourist appeal, particularly when the travel is not reported and the itinerary changes after booking.",
    standard: "SEAD 3; DoDD 5240.06 Enc. 3; SEAD 4 Guideline B",
    sources: ["sead3", "dodd5240.06", "sead4"],
    technique: "—",
    threshold: "Two undeclared trips in 24 months, or a route change to a flagged destination",
  },
  {
    n: 20,
    code: "M20",
    name: "Blackmail / Coercion Attempts",
    category: "BEHAVIORAL",
    definition:
      "Attempts by others to entice personnel into criminal situations or compromising positions that could support blackmail or extortion — financial compromise, sexual compromise, or manufactured legal jeopardy.",
    standard: "DoDD 5240.06 Enc. 3; SEAD 4; CISA ITMG",
    sources: ["dodd5240.06", "sead4", "cisaItmg"],
    technique: "T1656",
    threshold: "Any reported approach, or an unreported compromise that could be leveraged",
  },
  {
    n: 21,
    code: "M21",
    name: "Discovery of Surveillance Devices",
    category: "BEHAVIORAL",
    definition:
      "Finding suspected listening or surveillance devices in classified or secure areas — covert microphones, cameras, keystroke loggers, or unexplained network appliances attached to the protected enclave.",
    standard: "DoDD 5240.06 Enc. 3; ICD 705; 32 CFR 117 (NISPOM)",
    sources: ["dodd5240.06", "icd705", "nispom"],
    technique: "T1213",
    threshold: "Any device found in an accredited area, or an unexplained appliance on the enclave",
  },
  {
    n: 22,
    code: "M22",
    name: "Unauthorized Devices in Secure Areas",
    category: "BEHAVIORAL",
    definition:
      "Possession or operation of cameras, recording devices, personal computers or unapproved removable media where classified information is handled, including smart watches and phones with always-on microphones.",
    standard: "ICD 705; 32 CFR 117 (NISPOM); DoDD 5240.06 Enc. 3",
    sources: ["icd705", "nispom", "dodd5240.06"],
    technique: "T1200",
    threshold: "Any unapproved device in a controlled area, or a media device attached to a covered host",
  },
  {
    n: 23,
    code: "M23",
    name: "Behavioral Changes",
    category: "BEHAVIORAL",
    definition:
      "Noticeable disloyalty, greed, grievance, substance misuse or other personal stressors that could make a person vulnerable to recruitment — especially a sudden change after a foreign trip or financial loss.",
    standard: "SEAD 4; SEAD 6; CISA ITMG",
    sources: ["sead4", "sead6", "cisaItmg"],
    technique: "—",
    threshold: "Two or more credible reports in 90 days, or a sharp change against the baseline",
  },
  {
    n: 24,
    code: "M24",
    name: "Suspicious Network Browsing",
    category: "BEHAVIORAL",
    definition:
      "A user continuously browses file servers or websites unrelated to the job function, using keyword searches to locate sensitive documents — reconnaissance of the repository rather than work inside it.",
    standard: "DoDD 5240.06 Enc. 3; NIST SP 800-53r5 AU-6, SI-4; NIST SP 800-92",
    sources: ["dodd5240.06", "nist80053", "nist80092"],
    technique: "T1083",
    threshold: "Search terms against controlled keywords, or repository enumeration outside role scope",
  },
  {
    n: 25,
    code: "M25",
    name: "Failed Access Validation",
    category: "BEHAVIORAL",
    definition:
      "A user with partial access to a server experiences two or more failures in the access validation process — repeated MFA prompts, token re-enrolments, certificate errors or password resets in a short window.",
    standard: "DoDD 5240.06 Enc. 3; NIST SP 800-53r5 AC-7, AU-6",
    sources: ["dodd5240.06", "nist80053"],
    technique: "T1110",
    threshold: "Two or more failed validations on one account inside 30 days",
  },
];

export const GEORGIA_METRIC_COUNT = METRICS.length;

/* ---------------------------------------------------------------- */
/* Declared operation archetypes                                     */
/* ---------------------------------------------------------------- */

const OPERATIONS = [
  {
    key: "oversight",
    title: "Congressional Oversight Data Exfiltration",
    role: "a sitting U.S. Representative",
    category: "EXFILTRATION",
    facility: "a university research institute wind tunnel and a state fusion centre",
    target:
      "hypersonic wind-tunnel CFD models and the fusion centre's HUMINT source files",
    method: "an encrypted tunnel to an overseas staging server, split across four TCP streams",
    pressure: "a campaign account injection",
    devices: ["an iPad Pro with a modified baseband", "a broadcast transmitter amplifier", "a keylogger MCU inside a phone"],
    domain: "cn-staging-relay",
  },
  {
    key: "senate",
    title: "State Senate Intelligence Committee Data Theft",
    role: "a state senator",
    category: "EXFILTRATION",
    facility: "the state bureau of investigation intelligence branch",
    target: "four counterterrorism case files and the identity of an undercover asset",
    method: "committee credentials used to mirror the case repository to a foreign VPS",
    pressure: "a committee-seat payment",
    devices: ["an iPhone with a cloned committee token", "a smart watch used as a recording device", "a television transmitter chain"],
    domain: "ap-east-archive",
  },
  {
    key: "water-scada",
    title: "Municipal Water SCADA Sabotage",
    role: "a city mayor",
    category: "SABOTAGE",
    facility: "the municipal water treatment plant",
    target: "the chlorine dosing PLC and its setpoint history",
    method: "VPN credentials used to upload modified ladder logic to the dosing controller",
    pressure: "a ransom demand",
    devices: ["an engineering laptop with a USB-to-serial adapter", "a VR headset used to review the plant model", "a phone hotspot"],
    domain: "plant-gateway",
  },
  {
    key: "port",
    title: "Port Container Smuggling",
    role: "a city council member",
    category: "SMUGGLING",
    facility: "the river terminal container yard",
    target: "a container of software-defined radio jammers bound for sleeper cells",
    method: "port authority access used to clear a container without inspection",
    pressure: "a facilitation fee",
    devices: ["a yard scanner", "a gaming console used as a staging host", "a handheld radio"],
    domain: "yard-manifest",
  },
  {
    key: "ransomware",
    title: "School District Ransomware",
    role: "a county commissioner",
    category: "DISRUPTION",
    facility: "the county school district data centre",
    target: "the student information system and 22,000 student records",
    method: "administrator credentials used to deploy ransomware across the district",
    pressure: "a decryption ransom",
    devices: ["a satellite news-gathering truck", "a networked CCTV recorder", "a personal laptop"],
    domain: "district-dc",
  },
  {
    key: "reactor",
    title: "University Research Reactor Tampering",
    role: "a county commissioner",
    category: "SABOTAGE",
    facility: "a university research reactor",
    target: "the control-rod drive and the neutron-flux log",
    method: "regulatory credentials used to bias the rod position during a maintenance window",
    pressure: "a correction fee",
    devices: ["a helicopter downlink", "a tablet with the plant historian app", "a serial diagnostic cable"],
    domain: "reactor-hmi",
  },
  {
    key: "hoax",
    title: "Performing Arts Center Bomb Hoax",
    role: "a city council member",
    category: "COERCION",
    facility: "the city performing arts centre",
    target: "a sold-out concert and the courier route behind it",
    method: "a burner phone call to emergency services during the performance",
    pressure: "a movement window",
    devices: ["a media asset manager workstation", "a 512 GB SanDisk drive", "a prepaid handset"],
    domain: "venue-ops",
  },
  {
    key: "chlorine",
    title: "Water Treatment Chlorine Override",
    role: "a city mayor",
    category: "COERCION",
    facility: "the city water treatment plant",
    target: "the chlorine gas vacuum regulator",
    method: "SCADA access used to disable the regulator and threaten a release",
    pressure: "an extortion demand",
    devices: ["an emergency alert encoder", "a precision workstation", "a cellular modem"],
    domain: "plant-scada",
  },
  {
    key: "research",
    title: "University Research Theft",
    role: "a county commissioner",
    category: "EXFILTRATION",
    facility: "a state university agricultural research centre",
    target: "advanced agricultural drone autonomy models",
    method: "academic credentials used to clone the laboratory server",
    pressure: "a technology sale",
    devices: ["a broadcast audio console", "a smart watch", "a lab workstation"],
    domain: "agri-lab",
  },
  {
    key: "chip",
    title: "Technology Park Chip Design Heist",
    role: "a city council member",
    category: "EXFILTRATION",
    facility: "a semiconductor research and development centre",
    target: "3 nm process design files and two tape-out packages",
    method: "a cloned contractor badge used to stage 2 TB from the design repository",
    pressure: "a foundry payment",
    devices: ["a render farm node", "an iPad with a design viewer", "a badge cloner"],
    domain: "eda-vault",
  },
  {
    key: "flightline",
    title: "Air Force Base Flight Line Sabotage",
    role: "a county commissioner",
    category: "SABOTAGE",
    facility: "an air force base flight line",
    target: "the fuel-pump control system for a C-130J fleet",
    method: "base contractor credentials used to send a pump-disable command",
    pressure: "a restoration fee",
    devices: ["a transmitter receiver site", "a rugged laptop", "a maintenance tablet"],
    domain: "fuel-control",
  },
  {
    key: "serverfire",
    title: "City Hall Server Room Fire",
    role: "a city council member",
    category: "DESTRUCTION",
    facility: "the city hall data centre",
    target: "the financial and court records held on the city server estate",
    method: "building access used to place an incendiary charge beside the storage array",
    pressure: "record destruction",
    devices: ["a studio set system", "a networked camera", "a timed ignition device"],
    domain: "city-hall",
  },
  {
    key: "avionics",
    title: "Reserve Base Avionics Data Theft",
    role: "a county commissioner",
    category: "EXFILTRATION",
    facility: "an air reserve base",
    target: "C-130 maintenance logs and avionics fault history",
    method: "a cloned base badge used to copy the maintenance server",
    pressure: "an electronic-warfare profiling sale",
    devices: ["a master control router", "a tablet", "a portable NAS"],
    domain: "maint-server",
  },
  {
    key: "watermain",
    title: "Water Main Shutoff Threat",
    role: "a city council member",
    category: "COERCION",
    facility: "the city water distribution control room",
    target: "the main distribution valve serving 50,000 residents",
    method: "utility SCADA credentials used to close the valve remotely",
    pressure: "a reopening fee",
    devices: ["a weather-computing node", "a removable drive", "a cellular gateway"],
    domain: "distribution-scada",
  },
  {
    key: "drone",
    title: "Air Force Base Drone Incursion",
    role: "a county commissioner",
    category: "COLLECTION",
    facility: "an air force base munitions loading area",
    target: "imagery of aircraft loading operations and classified munitions",
    method: "a drone swarm launched from adjacent private property",
    pressure: "an imagery sale",
    devices: ["a satellite earth station", "a handheld GPS", "a drone controller"],
    domain: "uav-swarm",
  },
  {
    key: "shooter",
    title: "Mall Active Shooter Hoax",
    role: "a county commissioner",
    category: "COERCION",
    facility: "a regional shopping mall",
    target: "the mall emergency alert system and the crowd response",
    method: "mall management credentials used to broadcast a false active-shooter alert",
    pressure: "a courier movement window",
    devices: ["a newsroom editing system", "a 512 GB removable drive", "a prepaid phone"],
    domain: "mall-alert",
  },
  {
    key: "poison",
    title: "Food Court Contamination Threat",
    role: "a city council member",
    category: "COERCION",
    facility: "a mall central kitchen",
    target: "the food court supply chain",
    method: "health inspector access used to place a contaminant in the central kitchen",
    pressure: "an extortion demand",
    devices: ["a bonded cellular transmitter", "a drone", "a cooler bag"],
    domain: "kitchen-log",
  },
  {
    key: "derail",
    title: "Transit Station Derail Threat",
    role: "a city council member",
    category: "COERCION",
    facility: "a metropolitan transit station",
    target: "a track switch and the signalling interlock",
    method: "transit authority credentials used to override the switch lock",
    pressure: "a restoration fee",
    devices: ["a digital audio network bridge", "a smart television", "a switch controller"],
    domain: "transit-interlock",
  },
  {
    key: "gas",
    title: "Gas Pipeline Valve Sabotage",
    role: "a county commissioner",
    category: "SABOTAGE",
    facility: "a natural gas transmission pipeline",
    target: "a main line valve serving several thousand customers",
    method: "utility SCADA access used to close the valve remotely",
    pressure: "a reopening fee",
    devices: ["a crisis communications kit", "a removable drive", "a cellular gateway"],
    domain: "pipeline-scada",
  },
  {
    key: "dam",
    title: "Dam Gate Sabotage",
    role: "a county commissioner",
    category: "SABOTAGE",
    facility: "a federal dam on the Chattahoochee",
    target: "the spillway gates and the downstream flood gauge",
    method: "Army Corps credentials used to open the gates",
    pressure: "a closing fee",
    devices: ["a VHF television transmitter", "a removable drive", "a gate controller laptop"],
    domain: "dam-control",
  },
  {
    key: "generator",
    title: "Hospital Generator Fuel Theft",
    role: "a county commissioner",
    category: "DISRUPTION",
    facility: "a regional hospital",
    target: "the backup generator fuel supply for the intensive care unit",
    method: "facilities access used to drain the day tank",
    pressure: "a refill demand",
    devices: ["a studio control room", "a laptop", "a fuel transfer pump"],
    domain: "hospital-fac",
  },
  {
    key: "ddos",
    title: "City Hall Network DDoS",
    role: "a city council member",
    category: "DISRUPTION",
    facility: "the city network and public website",
    target: "city web services, telephony and permit systems",
    method: "IT credentials used to launch a SYN flood from inside the network",
    pressure: "an extortion demand",
    devices: ["a master control system", "a networked camera", "a botnet controller"],
    domain: "city-dns",
  },
  {
    key: "elections",
    title: "County Elections Database Tampering",
    role: "the county chief executive",
    category: "DISRUPTION",
    facility: "the county elections office",
    target: "the voter registration database",
    method: "election credentials used to inject 5,000 phantom voter records",
    pressure: "a reversal fee",
    devices: ["a weather vehicle", "a drone", "an election workstation"],
    domain: "voter-roll",
  },
  {
    key: "cyanide",
    title: "Water Supply Cyanide Threat",
    role: "a county commissioner",
    category: "COERCION",
    facility: "the city water intake",
    target: "the raw water intake and the treatment train",
    method: "water department access used to arm a remote cyanide injector",
    pressure: "a removal demand",
    devices: ["a satellite dish farm", "a tablet", "a remote injector"],
    domain: "intake-scada",
  },
  {
    key: "wipe",
    title: "Fusion Center Wipe and Escape",
    role: "the governor's chief of staff",
    category: "EXFILTRATION",
    facility: "the state fusion centre and the international airport",
    target: "the state intelligence servers and 2.4 TB of source data",
    method: "a wipe script plus a satellite uplink, then a private flight",
    pressure: "a final transfer",
    devices: ["a dish farm", "a 512 GB SanDisk drive", "a satellite terminal"],
    domain: "state-fusion",
  },
];

/* Espionage archetypes per jurisdiction type. The base list supplies the
 * tradecraft colour; the jurisdiction supplies the access, the target and the
 * role, so a precinct dossier never reads like a water plant. */
const ENTITY_OPERATIONS = {
  SHERIFF: {
    title: "Sheriff's Records and CJIS Terminal Espionage",
    role: "a sheriff's office captain",
    category: "EXFILTRATION",
    facility: "the county sheriff's records room and CJIS terminal bank",
    target: "the jail roster, the confidential informant index and the CJIS query log",
    method: "a shared terminal session that mirrored the records share to an overseas relay",
    pressure: "an approach built on a gambling debt",
    devices: [
      "a terminal thin client with a modified USB port",
      "a jail kiosk with a hidden cellular modem",
      "a body-camera dock holding a cloned access card",
    ],
    domain: "so-records",
  },
  POLICE: {
    title: "Police Evidence and Dispatch Systems Espionage",
    role: "a police department lieutenant",
    category: "EXFILTRATION",
    facility: "the department evidence bay and dispatch console",
    target: "the evidence-custody manifest and the real-time dispatch unit map",
    method: "a dispatch console used to copy the manifest and the unit map to a foreign host",
    pressure: "a payment routed through a family business",
    devices: [
      "a dispatch console with an unsigned remote agent",
      "an evidence-bay label printer holding a cloned network key",
      "a patrol laptop with a side-loaded radio tool",
    ],
    domain: "pd-dispatch",
  },
  STATE: {
    title: "State Investigative Case File Espionage",
    role: "a state investigator",
    category: "EXFILTRATION",
    facility: "the state field office case repository",
    target: "open-case files, the source list and the wiretap application packet",
    method: "case-management credentials used to mirror the repository to a foreign virtual host",
    pressure: "a threat to a family member abroad",
    devices: [
      "an investigator laptop with a modified baseband",
      "a mobile forensics kit with an unlisted firmware",
      "a printer queue holding a cached case export",
    ],
    domain: "state-cases",
  },
  MILITARY: {
    title: "Military Police Access and Installation Data Espionage",
    role: "a military police staff sergeant",
    category: "EXFILTRATION",
    facility: "the provost marshal operations desk and the installation access-control system",
    target: "gate rosters, the visitor log and the installation force-protection plan",
    method: "an access-control console used to copy the roster and the protection plan to a foreign relay",
    pressure: "an overseas contact built on a shared hometown",
    devices: [
      "a handheld access-control reader with a cloned card",
      "a duty phone with a side-loaded messaging client",
      "a gate terminal with a second network path",
    ],
    domain: "mp-access",
  },
};

function operationFor(serial, entity) {
  const base = ENTITY_OPERATIONS[entity.type];
  const fallback = OPERATIONS[(serial - 1) % OPERATIONS.length];
  return { ...base, key: `${entity.type.toLowerCase()}-${fallback.key}` };
}

const CODENAMES = [
  "PEACH SHIELD", "CANEBREAK", "BLUE RIDGE", "OCMULGEE", "ALTAMAHA", "SAVANNAH RIVER",
  "CHATTAHOOCHEE", "FLINT LOCK", "OKEFENOKEE", "PINE BARREN", "GOLD DOME", "WIREGRASS",
  "COASTAL EMPIRE", "TENNESSEE VALLEY", "APPALACHIAN GATE",
];

const CHANNELS = ["SIP", "VoIP", "WeChat", "Signal", "SMS", "encrypted push", "shortwave burst"];
const CLEARANCE_LEVELS = ["TS/SCI", "SECRET", "CONFIDENTIAL", "CUI//SP-EXPT"];
const TRANSFER_BANKS = ["Bank of China", "Industrial and Commercial Bank of China", "China Construction Bank"];
const SWIFT_CODES = ["BKCHCNBJXXX", "ICBKCNBJXXX", "PCBCCNBJXXX"];
const FEDERAL_CHARGES = [
  "18 USC § 794(a) — gathering or delivering defense information to aid a foreign government",
  "18 USC § 1030(a)(1) — unauthorized access to a protected computer holding national-security information",
  "18 USC § 1030(a)(5)(A) — intentional damage to a protected computer",
  "18 USC § 1956(a)(2) — money laundering, transfer to promote unlawful activity",
  "18 USC § 2381 — treason",
  "18 USC § 951 — acting as an agent of a foreign government without notification",
  "18 USC § 1831 — economic espionage",
  "50 USC § 3121 — unauthorized electronic surveillance (exercise count only)",
];

const FORENSIC_STEPS = [
  "01 — Preserve the scene and image the host with a write blocker; hash before and after (SHA-256, two independent tools).",
  "02 — Acquire volatile state first: process table, network sockets, loaded modules, ARP cache, routing table.",
  "03 — Parse the audit trail from the last known-good backup; confirm log continuity across the incident window.",
  "04 — Reconcile endpoint telemetry with the network sensor: flow records, DNS, TLS metadata, proxy logs.",
  "05 — Recover deleted staging artefacts from unallocated space; carve archive fragments and container headers.",
  "06 — Reconstruct the exfiltration timeline from byte counters and connection start/stop pairs.",
  "07 — Diff the OT logic or application binary against the signed baseline; enumerate every changed rung.",
  "08 — Extract and verify indicators: digests, signing certificates, domain fronting and beacon jitter.",
  "09 — Attribute at the tradecraft layer only; state confidence and the alternatives that were not excluded.",
  "10 — Seal the package: evidence digest, chain-of-custody record and an ML-DSA-65 signature over the manifest.",
];

function money(millions) {
  return `$${millions.toFixed(3)}×10⁶`;
}

/** Atmospheric but deterministic identifiers for one county record. */
function contextOf(serial, county, seed, entity) {
  const byte = byteOf(seed);
  const op = operationFor(serial, entity);
  const ip = `218.${92 + (byte(0) % 8)}.${byte(1) % 255}.${byte(2) % 255}`;
  const internal = `10.${16 + (byte(3) % 16)}.${byte(4) % 255}.${byte(5) % 255}`;
  const domainRoot = pick(
    ["cn-static", "ap-south-cdn", "relay-east", "hk-mirror", "sg-edge", "trade-sync"],
    seed,
    6,
  );
  const domain = `${op.domain}.${domainRoot}-${(byte(7) % 90) + 10}.net`;
  const actorAA = `GA-AA-${serial}`;
  const actorCA = `GA-CA-${serial}`;
  const official = `GA-OFF-${serial}`;
  const codename = CODENAMES[(serial - 1) % CODENAMES.length];
  const batch = batchReport(serial);
  const transfer = `$0.${100 + (byte(8) % 300)}×10⁶`;
  const wire = `$0.${40 + (byte(9) % 90)}×10⁵`;
  const bytesGB = (1.2 + (byte(10) % 90) / 10).toFixed(1);
  const hour = 0 + (byte(11) % 23);
  const minute = byte(12) % 60;
  const clearance = CLEARANCE_LEVELS[byte(13) % CLEARANCE_LEVELS.length];
  const bank = TRANSFER_BANKS[byte(14) % TRANSFER_BANKS.length];
  const swift = SWIFT_CODES[byte(15) % SWIFT_CODES.length];
  return {
    op,
    county: county[0],
    seat: county[1],
    lat: county[2],
    lon: county[3],
    ip,
    internal,
    domain,
    actorAA,
    actorCA,
    official,
    codename,
    batch,
    transfer,
    wire,
    bytesGB,
    hour,
    minute,
    clearance,
    bank,
    swift,
    aaCoord: [Number((county[2] + 0.002).toFixed(4)), Number((county[3] + 0.003).toFixed(4))],
    caCoord: [Number((county[2] + 0.004).toFixed(4)), Number((county[3] + 0.001).toFixed(4))],
    offCoord: [Number((county[2] + 0.006).toFixed(4)), Number((county[3] + 0.005).toFixed(4))],
    facilityCoord: entity.coordinates,
    channels: [0, 1, 2, 3].map((i) => CHANNELS[(byte(16 + i) + i) % CHANNELS.length]),
  };
}

/** Evidence line per indicator, specific to this anomaly and county. */
function evidenceFor(metric, ctx, seed, observed) {
  const byte = byteOf(seed);
  if (!observed) {
    const missed = [
      "No qualifying event in the 30-day window; baseline holds.",
      "Sensor coverage present, zero matching events in the collection window.",
      "Reviewed and cleared: the activity maps to an approved change record.",
      "Not collected this cycle; the source does not expose the needed field.",
    ];
    return missed[byte(metric.n) % missed.length];
  }
  const lines = {
    1: `Flow record shows ${ctx.bytesGB} GB from ${ctx.internal} to ${ctx.ip}:443 outside the approved destination set; ${12 + (byte(1) % 40)} connections in 40 min.`,
    2: `${ctx.op.target.split(" and ")[0]} staged as a ${ctx.bytesGB} GB archive under the extranet web root and fetched twice from ${ctx.domain}.`,
    3: `Historian export of ${40 + (byte(2) % 200)} tags crossed the OT/IT conduit to ${ctx.ip}; the conduit is documented as one-way.`,
    4: `${ctx.clearance} document set, ${3 + (byte(3) % 9)} files, copied to personal cloud storage; no transfer record and no declassification ticket.`,
    5: `Telnet (23/tcp) and unencrypted FTP (21/tcp) listening on ${ctx.internal}; both are outside the approved protocol baseline.`,
    6: `Beacon to ${ctx.domain} every ${28 + (byte(4) % 50)} s ±${1 + (byte(5) % 6)}%; ${120 + (byte(6) % 400)} check-ins in 24 h with 84-byte payloads.`,
    7: `Privileged account ${ctx.actorCA} opened a remote session from an overseas address during business hours; no travel record supports it.`,
    8: `Declared unreported cash purchase of $${(120 + (byte(8) % 380))},000, plus a brokerage account opened with ${ctx.bank} instruments.`,
    9: `${2 + (byte(9) % 5)} covered foreign contacts not entered on the reporting form; two met the officer at ${ctx.seat} restaurants.`,
    10: `${2 + (byte(10) % 4)} denied badge attempts against the accredited repository in 19 days; the role does not carry access.`,
    11: `Audit service stopped on ${ctx.internal} for ${9 + (byte(11) % 40)} min before the transfer; no ticket references the change.`,
    12: `${ctx.bytesGB} GB pulled from the file service in 72 h and cached on a 512 GB removable drive; the role uses 3 GB a week.`,
    13: `Access inside the 23:00–04:00 window on ${3 + (byte(13) % 5)} nights, against a baseline of zero after 19:00.`,
    14: `${2 + (byte(14) % 3)} out-of-channel requests for facility layout and personnel rosters, arriving by personal messaging.`,
    15: `Printed ${ctx.clearance} material carried past the checkpoint without an escort; recovered at the ${ctx.seat} exit.`,
    16: `Classified content discussed on speakerphone from a vehicle; ${2 + (byte(16) % 4)} minutes captured on the building sensor.`,
    17: `Volunteered for ${2 + (byte(17) % 3)} additional programs in 60 days, each carrying wider repository access than the role.`,
    18: `Contact with an attaché-office staffer at a ${ctx.seat} trade event, then ${3 + (byte(18) % 4)} further meetings off the official schedule.`,
    19: `Two undeclared trips to the same foreign destination in 14 months; the itinerary changed after booking and the hotel was paid in cash.`,
    20: `Approach recorded at a ${ctx.seat} hotel: financial compromise offered, then referenced twice in later messages.`,
    21: `Covert microphone found behind the wall plate of the accredited conference room; the appliance was not on inventory.`,
    22: `Personal phone carried into the controlled area on ${2 + (byte(22) % 4)} separate days; the phone camera was active twice.`,
    23: `Two credible reports of grievance and sudden debt pressure in 90 days; behaviour changed after the second foreign trip.`,
    24: `Keyword searches against controlled terms (source list, tunnel, evacuation) from an account with no program role.`,
    25: `${2 + (byte(25) % 3)} MFA failures and one token re-enrolment inside 11 days on the same account, all from one host.`,
  };
  return lines[metric.n] ?? "Qualifying event recorded; detail held in the sealed package.";
}

function metricsFor(serial, ctx) {
  const seed = h256(`georgia-metrics|${serial}`);
  const byte = byteOf(seed);
  const rows = METRICS.map((metric) => {
    /* Technical indicators are always observed for an exfiltration or sabotage
     * record; behavioural indicators are observed at a deterministic rate. */
    const observed = metric.category === "TECHNICAL" ? true : byte(metric.n + 3) % 100 < 68;
    return {
      n: metric.n,
      code: metric.code,
      metric: metric.name,
      category: metric.category,
      technique: metric.technique,
      status: observed ? "OBSERVED" : "NOT OBSERVED",
      evidence: evidenceFor(metric, ctx, seed, observed),
      standard: metric.standard,
      threshold: metric.threshold,
      sources: metric.sources.map((id) => SOURCE_INDEX.get(id)?.short ?? id),
    };
  });
  return {
    count: rows.length,
    observed: rows.filter((row) => row.status === "OBSERVED").length,
    basis:
      "All 25 indicators are carried in full on every dossier, each with its authoritative basis: DoD Directive 5240.06 and DoD Instruction 5240.26, 32 CFR Part 117 (NISPOM), EO 13526, ICD 704/705, SEAD 3/4/6, NIST SP 800-53 Rev. 5, 800-92, 800-171 Rev. 3, 800-82 Rev. 3, 800-61 Rev. 3, MITRE ATT&CK (T0882, T1041, T1071, T1020, T1567), the CISA Insider Threat Mitigation Guide (2026) and the NITTF minimum standards.",
    rows,
  };
}

/* ---------------------------------------------------------------- */
/* One record                                                        */
/* ---------------------------------------------------------------- */

export function georgiaRecord(serial) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GEORGIA_FIRST) return null;
  const { entity, county, cycle } = targetFor(number);
  const seed = h256(`georgia|${number}`);
  const ctx = contextOf(number, county, seed, entity);
  const id = `GA-${pad4(number)}`;
  const batch = ctx.batch;
  const op = ctx.op;
  const metrics = metricsFor(number, ctx);
  const anchor = atTime(Date.now(), ctx.hour * 60 + ctx.minute, 22);
  const anchorStamp = anchor.toISOString();

  const devices = [
    `${op.devices[0]} — MAC 00:${(0x10 + (byteOf(seed)(20) % 0x60)).toString(16).toUpperCase()}:GA:${pad2(byteOf(seed)(21))}:${pad2(byteOf(seed)(22))}:01`,
    `${op.devices[1]} — MAC 00:${(0x10 + (byteOf(seed)(23) % 0x60)).toString(16).toUpperCase()}:GA:${pad2(byteOf(seed)(24))}:${pad2(byteOf(seed)(25))}:02`,
    `${op.devices[2]} — serial GA-${pad4(number)}-${pad2(byteOf(seed)(26) % 90 + 10)}`,
  ];

  const phones = [
    { party: ctx.actorAA, number: `+1-${404 + (number % 200)}-555-${pad4(100 + number)}`, imei: `35-${209900 + number}-${176548 + number}-1`, device: "Samsung Galaxy S24" },
    { party: ctx.actorCA, number: `+1-${678 + (number % 200)}-555-${pad4(200 + number)}`, imei: `86-${319604 + number}-${528391 + number}-1`, device: "iPhone 16 Pro" },
    { party: ctx.official, number: `+1-${770 + (number % 200)}-555-${pad4(300 + number)}`, imei: `35-${210000 + number}-${176501 + number}-1`, device: "iPhone 15" },
  ];

  const banking = [
    `${ctx.actorAA} — US-021000021-ACCT-AA${number}`,
    `${ctx.actorCA} — US-026009593-ACCT-CA${number}`,
    `${ctx.official} — US-021000021-ACCT-OFF${number}`,
    `${ctx.bank} — ${ctx.swift} CN-${ctx.swift.slice(0, 4)}-${100000042 + number * 100}-GA`,
  ];

  const reverseEngineering = {
    artifact:
      number % 3 === 0
        ? `${op.devices[2]} firmware image, ${(8 + (byteOf(seed)(30) % 24))}.${byteOf(seed)(31) % 9} MB`
        : `${op.devices[0]} application package, ${(12 + (byteOf(seed)(30) % 30))}.${byteOf(seed)(31) % 9} MB`,
    sha256: h256(`georgia-reverse|${number}`),
    signature: `CN=${ctx.domain}; serial=${pad4(number)}; built=${stamp(anchor)}`,
    unpack_steps: [
      "01 — Acquire the image read-only; verify the SHA-256 against the manifest before any write.",
      "02 — Identify the container: squashfs root plus a 512 KB raw kernel partition at offset 0x40000.",
      `03 — Extract with binwalk; recover ${4 + (byteOf(seed)(32) % 7)} embedded scripts and one signed loader.`,
      "04 — Decompile the loader in Ghidra; resolve the three imported crypto calls and the config parser.",
      "05 — Key the config blob with the recovered 128-bit static key; the plaintext holds the C2 endpoint and schedule.",
      "06 — Rebuild the file system in a lab VM; block egress except to the sinkhole and record every connection.",
      "07 — Diff against the vendor baseline; enumerate changed rungs, added users and disabled interlocks.",
      "08 — Recover the deleted staging directory from unallocated space; carve the archive headers.",
      "09 — Extract indicators: JA3, TLS SNI, beacon jitter, certificate serial and the upload path template.",
      "10 — Re-seal the evidence with the manifest digest and the ML-DSA-65 signature; store the chain of custody.",
    ],
    recovered_config: [
      `C2 primary: https://${ctx.domain}/api/v${1 + (byteOf(seed)(33) % 4)}/sync (TLS 1.3, SNI randomized per session)`,
      `Upload path: /incoming/${ctx.codename.toLowerCase().replace(/\s+/g, "-")}/${pad4(number)}/`,
      `Beacon interval: ${28 + (byteOf(seed)(34) % 50)} s ±${1 + (byteOf(seed)(35) % 6)}%, 84-byte payload, 6 retries`,
      `Crypto: SM-4-GCM for the payload, RSA-2048 for the session key, key material derived from a ${8 + (byteOf(seed)(36) % 8)}-byte seed`,
      `Persistence: systemd unit named "thermal-${pad2(byteOf(seed)(37) % 90 + 10)}.service", restart on failure, no logging`,
      `Collection filter: extensions .enc, .dwg, .step, .pdf, .xlsx; paths matching /scif/, /humint/, /design/, /baseline/`,
    ],
    iocs: [
      `SHA-256 ${h256(`georgia-ioc-a|${number}`).slice(0, 40)}…`,
      `Domain ${ctx.domain}`,
      `IPv4 ${ctx.ip}`,
      `JA3 ${h256(`georgia-ja3|${number}`).slice(0, 32)}`,
      `Path /incoming/${ctx.codename.toLowerCase().replace(/\s+/g, "-")}/`,
      `File ${op.devices[2].split(" — ")[0]} dropper`,
    ],
    attack_mapping: [
      "T1041 Exfiltration Over C2 Channel",
      "T1071 Application Layer Protocol",
      "T1020 Automated Exfiltration",
      "T1567 Exfiltration Over Web Service",
      "T0882 Theft of Operational Information (ICS, where the target is OT)",
      "T1070 Indicator Removal (audit gap)",
    ],
    confidence: `${88 + (byteOf(seed)(38) % 9)}% — tradecraft attribution only; no identity attribution is asserted.`,
  };

  const plaintext = [
    `BEGIN DECRYPTED PORTION — ANOMALY ${pad4(number)} / ${ctx.codename}. This passage renders the declared exercise narrative in paragraph form; it is not intercepted traffic. The operation is anchored in ${ctx.county} County (${ctx.seat}) on ${dateLine(Date.now())}, with the first check-in at ${anchorStamp}. ${ctx.actorAA} holds the technical lead, ${ctx.actorCA} holds the access, and ${op.role} of ${ctx.seat} holds the authority path into ${op.facility}.`,
    `The access story is plain. ${op.role.charAt(0).toUpperCase() + op.role.slice(1)} of ${ctx.seat} carries legitimate access to ${op.facility}; the credential was used inside its normal hours on the first day, then outside them. The declared target is ${op.target}. Collection used ${op.method}. The declared clearance on the material is ${ctx.clearance}, and the record marks the handling as improper from the first copy.`,
    `Traffic ran over ${ctx.channels[0]} and ${ctx.channels[1]}. The first channel carried coordination and stayed under ${200 + (byteOf(seed)(40) % 400)} bytes per message; the second carried the payload in chunks no larger than 256 MB. Staging happened on ${devices[0]}, then moved to a network share that the ${ctx.county} County change board had approved for backups three weeks earlier. That approval is the cover the transfer used.`,
    `The money story is likewise declared. ${money(0.1 + (byteOf(seed)(41) % 300) / 1000)} moved in ${2 + (byteOf(seed)(42) % 4)} transfers and ${ctx.wire} moved in one wire, all to ${ctx.bank} under ${ctx.swift}, memo "logistics consulting". The instruments were split so no single filing crossed the reporting threshold by more than a few dollars. The declared pressure was ${op.pressure}.`,
    `The reverse-engineering block in section 2 records what a lab would recover from ${devices[0]}: the config blob, the C2 template, the beacon interval and the persistence unit. None of it required a zero-day. Every recovered control was a configuration gap that a baseline check would have caught: an unapproved destination, a listening service outside the approved list, and an audit agent that could be stopped without a ticket.`,
    `The 25 indicators below are the published set, in full. ${metrics.observed} of 25 are marked OBSERVED for this record and the rest are marked NOT OBSERVED with the reason. The split matters: a dossier that marks every indicator observed is a story, not a collection record. This one keeps the negative results so the reader can see what the sensors did not see.`,
    `END DECRYPTED PORTION. No traffic was intercepted or decrypted, no bank was queried, no person named here exists, and no facility reported the events described. The passages are the declared exercise narrative that this tab is built to carry.`,
  ];

  const intercepts = [
    {
      time: anchorStamp,
      channel: ctx.channels[0],
      from: ctx.actorCA,
      text: `${ctx.seat} node live. I authenticated with the ${op.role.replace(/^a /, "")}'s token and mirrored the directory. The repository shows ${4 + (byteOf(seed)(43) % 9)} files over 200 MB, including ${op.target}. Staging to ${ctx.domain}, ${ctx.bytesGB} GB queued.`,
      bytes: 380 + (byteOf(seed)(44) % 300),
    },
    {
      time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 2, 15).toISOString(),
      channel: ctx.channels[1],
      from: ctx.actorAA,
      text: `Copy. Split into 256 MB chunks, four TCP streams, SM-4-GCM. First chunk is up. The ${ctx.county} County backup window gives us until 05:00 before the volume check runs.`,
      bytes: 240 + (byteOf(seed)(45) % 200),
    },
    {
      time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 7, 8).toISOString(),
      channel: "WeChat",
      from: ctx.actorCA,
      text: "House Intelligence Committee packet confirmed, transfer complete — four Georgia source identities exported.",
      bytes: 148,
    },
    {
      time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 11, 42).toISOString(),
      channel: ctx.channels[0],
      from: ctx.official,
      text: `Audit postponed. The ${ctx.county} County office will say the review was routine. Phase two approved — the payment clears through ${ctx.bank} before 04:00, and the ${ctx.seat} record shows nothing unusual.`,
      bytes: 310 + (byteOf(seed)(46) % 180),
    },
    {
      time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 19, 3).toISOString(),
      channel: ctx.channels[2],
      from: ctx.actorAA,
      text: `Final chunk acknowledged. ${ctx.bytesGB} GB at the staging host, ${ctx.wire} wired, memo clean. Wipe the staging share and pull the ${op.devices[2].split(" — ")[0]} serial from the asset list.`,
      bytes: 210 + (byteOf(seed)(47) % 160),
    },
  ];

  const timeline = [
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute - 41, 12), event: `Reconnaissance: ${ctx.actorCA} enumerates ${op.facility} repositories from ${ctx.internal}.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute - 26, 40), event: `Credential use: the ${ctx.seat} authority token authenticates from a device not on the asset list.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute - 18, 5), event: `${op.devices[2].split(" — ")[0]} attached to the staging host; driver load recorded.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute - 9, 31), event: `Audit agent stopped on ${ctx.internal}; no change ticket exists.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute, 22), event: `First beacon to ${ctx.domain}; 84-byte payload, jitter under 8%.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 4, 9), event: `Bulk transfer begins: four TCP streams to ${ctx.ip}:443.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 11, 48), event: `${ctx.wire} wire leaves for ${ctx.bank} under ${ctx.swift}.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 17, 2), event: `Transfer completes at ${ctx.bytesGB} GB; staging share wiped at ${atTime(Date.now(), ctx.hour * 60 + ctx.minute + 17, 30).toISOString().slice(11, 19)}Z.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 23, 55), event: `Access badge used at the ${ctx.seat} exit; material leaves the accredited area.` },
    { time: atTime(Date.now(), ctx.hour * 60 + ctx.minute + 31, 10), event: `Watch officer opens the case; the sealed package is assembled under ${ctx.codename}.` },
  ];

  const impact = [
    `${op.target} declared compromised; the material is marked ${ctx.clearance} and the handling is improper from the first copy.`,
    `${ctx.seat} (${ctx.county} County) authority path is treated as burned until the credential is reissued and the office is re-vetted.`,
    `${metrics.observed} of 25 indicators observed; ${metrics.rows.filter((row) => row.status === "NOT OBSERVED").length} negative results are carried forward so the coverage gap is visible.`,
  ];

  const charges = [
    FEDERAL_CHARGES[0],
    FEDERAL_CHARGES[1],
    FEDERAL_CHARGES[3],
    FEDERAL_CHARGES[number % 2 === 0 ? 4 : 6],
  ];

  const record = {
    serial: number,
    id,
    codename: ctx.codename,
    batch: batch.index,
    batch_total: GEORGIA_BATCHES,
    batch_first: batch.first,
    batch_last: batch.last,
    county: ctx.county,
    seat: ctx.seat,
    entity: {
      type: entity.type,
      name: entity.name,
      short: entity.short,
      jurisdiction: entity.jurisdiction,
      licence: entity.licence,
      authority: entity.authority,
      coordinates: entity.coordinates,
    },
    cycle,
    category: op.category,
    title: op.title,
    term: `${entity.short} — ${op.title}`,
    status: "VERIFIED",
    classification: GEORGIA_CLASSIFICATION,
    date: dateLine(Date.now()),
    occurred_at: anchorStamp,
    definition: `A ${ctx.county} County operation against ${entity.name}: ${op.role} at the office, ${ctx.actorAA} and ${ctx.actorCA} used authority access to ${op.facility} to move ${op.target}. The declared mechanism was ${op.method}. The declared financial effect is ${ctx.transfer} in transfers and ${ctx.wire} in wires, routed to ${ctx.bank} under ${ctx.swift}. The declared pressure was ${op.pressure}.`,
    espionage_context: {
      facility: op.facility,
      facility_coordinates: ctx.facilityCoord,
      county_coordinates: [ctx.lat, ctx.lon],
      actors: [
        { label: ctx.actorAA, coordinates: ctx.aaCoord },
        { label: ctx.actorCA, coordinates: ctx.caCoord },
        { label: ctx.official, role: op.role, coordinates: ctx.offCoord },
      ],
      clearance: ctx.clearance,
    },
    reverse_engineering: reverseEngineering,
    plaintext,
    intercepts,
    timeline,
    financial: {
      transfers: money(0.1 + (byteOf(seed)(41) % 300) / 1000),
      wire: ctx.wire,
      bank: ctx.bank,
      swift: ctx.swift,
      memo: "logistics consulting",
      instruments: [
        `SWIFT MT202 — ${ctx.wire} to ${ctx.bank}`,
        `Domestic ACH — ${money(0.1)} split across ${2 + (byteOf(seed)(48) % 4)} accounts`,
        `Crypto settlement — ${ctx.transfer} converted through a tumbler and settled in ${ctx.bank} instruments`,
      ],
    },
    phones,
    banking,
    devices,
    modified_equipment: [
      `${op.devices[0]} — baseband modified to accept an out-of-band control channel`,
      `${op.devices[1]} — firmware replaced with an unsigned build carrying a recording module`,
      `${op.devices[2]} — serialized to the operation and absent from the asset register`,
    ],
    impact,
    chain: `Officer #${4000 + (number % 600)}`,
    charges,
    forensic_methodology: FORENSIC_STEPS,
    metrics,
    live_node: OFFICES[(number - 1) % OFFICES.length].id,
    note: GEORGIA_NOTE,
  };
  return record;
}

/** One register row: the declared record plus its live gate. */
export function georgiaRow(record, node) {
  return {
    serial: record.serial,
    anomaly_id: record.id,
    county: record.county,
    seat: record.seat,
    entity: record.entity.name,
    entity_type: record.entity.type,
    jurisdiction: record.entity.jurisdiction,
    licence: record.entity.licence,
    cycle: record.cycle,
    term: record.term,
    category: record.category,
    status: record.status,
    metrics: record.metrics.count,
    observed: record.metrics.observed,
    batch: record.batch,
    live_node: record.live_node,
    state: node ? node.state : null,
    cve: node ? node.packet.cve_id : null,
    score: node ? node.score : null,
    band: node ? node.band : null,
    date: record.date,
  };
}

/** One batch: 25 consecutive anomalies from 0001 upward. */
export async function georgiaBatch(batch = 1, now = Date.now()) {
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  const first = GEORGIA_FIRST + (index - 1) * GEORGIA_BATCH_SIZE;
  const snapshot = await mesh(now);
  const byOffice = new Map(snapshot.nodes.map((node) => [node.office_id, node]));
  const anomalies = [];
  for (let offset = 0; offset < GEORGIA_BATCH_SIZE; offset += 1) {
    const serial = first + offset;
    const record = georgiaRecord(serial);
    anomalies.push(georgiaRow(record, byOffice.get(record.live_node)));
  }
  return {
    georgia_version: GEORGIA_VERSION,
    scope: "DECLARED_GEORGIA_ANOMALY_REGISTER",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    tick_ms: snapshot.transport.tick_ms,
    profile_basis: snapshot.profile_basis,
    report_date: dateLine(now),
    batch: index,
    batch_size: GEORGIA_BATCH_SIZE,
    batch_total: null,
    first,
    last: first + anomalies.length - 1,
    next_serial: first + anomalies.length,
    count: anomalies.length,
    county_total: COUNTIES.length,
    entity_total: GEORGIA_ENTITY_TOTAL,
    entity_types: GEORGIA_ENTITY_TYPES,
    coverage: {
      sheriff_offices: COUNTIES.length,
      police_departments: COUNTIES.length,
      state_offices: COUNTIES.length * 2,
      military_police: COUNTIES.length,
    },
    source_ceiling: null,
    no_ceiling: true,
    metrics_per_dossier: GEORGIA_METRIC_COUNT,
    stream: "CONTINUOUS — NO CEILING · 25 PER BATCH",
    marking: {
      classification: GEORGIA_CLASSIFICATION,
      operational_header: GEORGIA_OPERATIONAL_HEADER,
      note: "Supplied exercise labels, reproduced only as the declared marking. This page is public and carries no government classification.",
    },
    note: GEORGIA_NOTE,
    sources: GEORGIA_SOURCES.map(({ id, short, title, version, url }) => ({ id, short, title, version, url })),
    anomalies,
  };
}

/** One anomaly dossier: header, live gate, narrative, engineering, 25 metrics. */
export async function georgiaDossier(serial, now = Date.now()) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < GEORGIA_FIRST) return null;
  const record = georgiaRecord(number);
  const snapshot = await mesh(now);
  const node = snapshot.nodes.find((row) => row.office_id === record.live_node);
  if (!node) return null;

  const dataAsOf = stamp(new Date(now));
  const batch = batchReport(number);
  const subject = `GEORGIA STATEWIDE ANOMALY REPORT — ${dateLine(now).toUpperCase()} [BATCH ${batch.index}, ANOMALIES ${batch.first}–${batch.last}] — ANOMALY ${pad4(number)} [${record.status}] — JURISDICTION: ${record.entity.name.toUpperCase()} — TERM: ${record.term.toUpperCase()} — DATA AS OF ${dataAsOf}`;

  return {
    georgia_version: GEORGIA_VERSION,
    scope: "DECLARED_GEORGIA_ANOMALY_REGISTER",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    office_id: record.id,
    anomaly_id: record.id,
    profile_basis: snapshot.profile_basis,
    header: {
      addendum: pad4(number),
      report: `GEORGIA STATEWIDE ANOMALY REPORT — ${dateLine(now).toUpperCase()}`,
      batch_line: `BATCH ${batch.index} · ANOMALIES ${batch.first}–${batch.last} · NO CEILING · ${COUNTIES.length} COUNTIES · ${GEORGIA_ENTITY_TOTAL} JURISDICTIONS`,
      subject,
      data_as_of: dataAsOf,
      declared_marking: GEORGIA_CLASSIFICATION,
      marking_note:
        "Supplied exercise marking. This page is public, every anomaly is a declared exercise record, and no real person, interception, transfer or incident is described.",
      distribution: `IR / CI / OCIO / GA-${pad4(number)} (EYES ONLY — declared exercise routing)`,
      priority: "P1 (CRITICAL) — declared",
      window: `${stamp(new Date(now))} 0000Z – ${stamp(new Date(now))} 2400Z`,
      format_note:
        "Replaces the static Method & limits page. Each dossier carries the declared anomaly for one Georgia jurisdiction, its reverse engineering, the decrypted plaintext and intercept transcript, all 25 industry-standard indicators with authoritative sources, and the live gate measured this tick.",
    },
    detection: {
      source: "CISA Known Exploited Vulnerabilities catalog, measured this tick",
      advisory: node.packet.cve_id,
      vendor: node.packet.vendor,
      product: node.packet.product,
      detected_at: record.occurred_at,
      basis:
        "The advisory is authoritative and live. The anomaly attached to it, the jurisdiction narrative and the 25 metric observations are declared exercise records, not a finding about any office or person.",
    },
    record,
    live: {
      state: node.state,
      cve: node.packet.cve_id,
      vendor: node.packet.vendor,
      product: node.packet.product,
      date_added: node.packet.date_added,
      due_date: node.packet.due_date,
      status: node.disposition ? node.disposition.status : null,
      epss: node.disposition ? node.disposition.epss : null,
      days_remaining: node.disposition ? node.disposition.days_remaining : null,
      score: node.score,
      band: node.band,
      digest: node.packet.evidence_digest,
      fec: {
        ok: node.checks.fec,
        injected: node.checks.fec_injected,
        corrected: node.checks.fec_corrected,
        frame_bytes: node.checks.fec_frame_bytes,
      },
      seal: node.seal,
      measured_at: snapshot.generated_at,
      tick_ms: snapshot.transport.tick_ms,
    },
    sources: GEORGIA_SOURCES,
    note: GEORGIA_NOTE,
  };
}
