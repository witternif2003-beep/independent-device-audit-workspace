/**
 * Handler records: continuous addendum dossiers, batches of 25.
 *
 * The record register starts at handler 0001 and continues without a fixed
 * end: batch 1 is 0001-0025, batch 2 is 0026-0050, and so on. Each handler is
 * a declared exercise persona. Nothing in this file describes a real person, a
 * real passport, a real posting or a real asset, and no agency was contacted or
 * queried.
 *
 * The dossier is the same one the field mesh renders, in the same shape:
 *
 *   live      measured by this desk on this tick (CISA KEV advisory, EPSS,
 *             FEC round trip, ML-DSA-65 seal, quarantine proof), routed to the
 *             field node this handler record is bound to.
 *   declared  the supplied handler narrative: identity, posting, contact
 *             geometry, asset network, tradecraft, impact and directives.
 *             Marked DECLARED everywhere; none of it was measured.
 *   operations  the operation specifics — safe house, two dead drops and the
 *             decrypted plaintext that describes them — plus the
 *             industry-standard handler metrics for the record's theater.
 *             Declared exercise values; this tab carries no
 *             electrical-engineering channel model.
 *
 * The handler register carries its supplied operational header
 * (AFRICAN AMERICAN SPECIFIC) as a declared label on the record, not as a
 * measurement, an assessment or a finding about any person.
 */
import { OFFICES } from "./mesh-directory.mjs";
import { mesh } from "./offices.mjs";
import { h256 } from "./util.mjs";
import { TICK_MS } from "./ledger.mjs";

export const HANDLER_VERSION = "omega.handler/1";
export const HANDLER_BATCH_SIZE = 25;
export const HANDLER_FIRST = 1;
export const HANDLER_MAX = 99999;

export const HANDLER_CLASSIFICATION =
  "UNCLASSIFIED // ANALYTICAL DRAFT // NOT AN OFFICIAL RECORD // NOT FOR OPERATIONAL USE";
export const HANDLER_OPERATIONAL_HEADER = "AFRICAN AMERICAN SPECIFIC";

export const HANDLER_NOTE =
  "Only the live gate block is measured. Every identity, passport, coordinate, safe house, dead drop, contact, metric, asset, tradecraft and directive line is a declared synthetic exercise record supplied with the narrative: it is unvalidated, it is not a finding about any person or post, and every handler here is fictional. This tab carries no electrical-engineering channel model; its operation specifics are handling geometry, not technical collection.";

const pad4 = (value) => String(value).padStart(4, "0");
const pad2 = (value) => String(value).padStart(2, "0");

const ROMAN = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

function toRoman(value) {
  let rest = value;
  let out = "";
  for (const [size, glyph] of ROMAN) {
    while (rest >= size) {
      out += glyph;
      rest -= size;
    }
  }
  return out;
}

const CODENAMES = [
  "DIOPSIDE", "SINHALITE", "TANZANITE", "KUNZITE", "AMAZONITE", "RHODOCHROSITE",
  "FLUORITE", "SPESSARTINE", "LARIMAR", "CHRYSOBERYL", "TOURMALINE", "MORGANITE",
  "HELIODOR", "IOLITE", "KYANITE", "LAZURITE", "MALACHITE", "OBSIDIAN",
  "PERIDOT", "RHODONITE", "SERPENTINE", "SODALITE", "SPHALERITE", "THULITE",
];

const GIVEN_F = [
  "Camille", "Leila", "Imani", "Nia", "Zora", "Keisha", "Aaliyah", "Simone",
  "Monique", "Tanisha", "Ebony", "Yvette", "Ayanna", "Denise", "Renee", "Maya",
  "Naomi", "Chloe", "Aisha", "Danielle", "Erica", "Felicia", "Giselle", "Jasmine",
];

const GIVEN_M = [
  "Omari", "Sasha", "Malik", "Darius", "Andre", "Terrance", "Jamal", "Elijah",
  "Xavier", "Rashad", "Darnell", "Marcus", "Tobias", "Kwame", "Isaiah", "Julian",
  "Langston", "Malcolm", "Nathaniel", "Omar", "Quentin", "Reginald", "Samuel", "Wendell",
];

const SURNAMES = [
  "Fontaine", "Ellington", "Haddad", "Bellamy", "Whitfield", "Okonkwo", "Beaumont",
  "Carter", "Delacroix", "Freeman", "Givens", "Hollis", "Jackson", "Kearney",
  "Langston", "Mosley", "Nolan", "Okafor", "Preston", "Quarles", "Redmond",
  "Sinclair", "Toussaint", "Underwood", "Vance", "Waverly", "Yates", "Coleman",
];

const BIRTH_CITIES = [
  "Atlanta", "Augusta", "Decatur", "Savannah", "Macon", "Columbus", "Athens",
  "Marietta", "Albany", "Valdosta", "Rome", "Gainesville", "Brunswick",
  "Warner Robins", "LaGrange", "Dalton", "Hinesville", "Statesboro", "Carrollton",
  "Dublin", "Douglasville", "Newnan", "Thomasville", "Milledgeville", "Waycross",
  "Cordele", "Tifton", "Americus", "Bainbridge", "Cedartown",
];

const BASES = [
  ["Fulton", "Atlanta", 33.7500, -84.3900],
  ["Richmond", "Augusta", 33.3600, -82.0700],
  ["DeKalb", "Decatur", 33.7700, -84.3000],
  ["Rabun", "Clayton", 34.8800, -83.4000],
  ["Chatham", "Savannah", 32.0809, -81.0912],
  ["Bibb", "Macon", 32.8407, -83.6324],
  ["Muscogee", "Columbus", 32.4609, -84.9877],
  ["Clarke", "Athens", 33.9519, -83.3576],
  ["Cobb", "Marietta", 33.9526, -84.5499],
  ["Dougherty", "Albany", 31.5785, -84.1557],
  ["Lowndes", "Valdosta", 30.8327, -83.2785],
  ["Floyd", "Rome", 34.2570, -85.1647],
  ["Hall", "Gainesville", 34.2979, -83.8241],
  ["Glynn", "Brunswick", 31.1499, -81.4915],
  ["Houston", "Warner Robins", 32.6157, -83.5999],
  ["Troup", "LaGrange", 33.0393, -85.0313],
  ["Whitfield", "Dalton", 34.7698, -84.9702],
  ["Liberty", "Hinesville", 31.8469, -81.5959],
  ["Bulloch", "Statesboro", 32.4488, -81.7832],
  ["Carroll", "Carrollton", 33.5801, -85.0766],
  ["Laurens", "Dublin", 32.5404, -82.9038],
  ["Douglas", "Douglasville", 33.7515, -84.7477],
  ["Coweta", "Newnan", 33.3807, -84.7997],
  ["Thomas", "Thomasville", 30.8366, -83.9788],
  ["Baldwin", "Milledgeville", 33.0801, -83.2321],
  ["Ware", "Waycross", 31.2136, -82.3540],
  ["Crisp", "Cordele", 31.9635, -83.7824],
  ["Tift", "Tifton", 31.4505, -83.5085],
  ["Sumter", "Americus", 32.0724, -84.2329],
  ["Decatur", "Bainbridge", 30.9038, -84.5758],
  ["Polk", "Cedartown", 34.0115, -85.2558],
];

/* Declared posting geometry. Cities and coordinates are exercise labels used to
 * place the record; no consulate, embassy, border post or system was queried.
 * The first twelve keep the supplied Eastern Europe narrative and are followed
 * by the remaining international theaters, so the register covers every
 * theater while handlers 0001-0012 keep the postings they already carried. */
const POSTS = [
  ["Chernivtsi", "UA", "BESSARABIA-14", 48.2921, 25.9358, "customs-brokerage analysis", "Tetiana H.", "EASTERN EUROPE — UKRAINE"],
  ["Poltava", "UA", "DIVISION-21", 49.5883, 34.5514, "agri-equipment leasing", "Oleksii R.", "EASTERN EUROPE — UKRAINE"],
  ["Rivne", "UA", "VOLHYNIA-09", 50.6199, 26.2516, "telecom-logistics coordination", "Marta L.", "EASTERN EUROPE — UKRAINE"],
  ["Uzhhorod", "UA", "CARPATHIAN-04", 48.6208, 22.2879, "rail-transfer logistics", "Zoriana B.", "EASTERN EUROPE — UKRAINE"],
  ["Lviv", "UA", "GALICIA-02", 49.8397, 24.0297, "freight-forwarding audit", "Oksana D.", "EASTERN EUROPE — UKRAINE"],
  ["Ternopil", "UA", "PODOLIA-11", 49.5535, 25.5948, "grain-inspection agency", "Halyna P.", "EASTERN EUROPE — UKRAINE"],
  ["Ivano-Frankivsk", "UA", "PRUT-06", 48.9226, 24.7111, "metals trading desk", "Solomiya K.", "EASTERN EUROPE — UKRAINE"],
  ["Khmelnytskyi", "UA", "SOUTH-BUG-08", 49.4229, 26.9871, "bonded-warehouse storage", "Yaryna S.", "EASTERN EUROPE — UKRAINE"],
  ["Vinnytsia", "UA", "PODOLIA-17", 49.2331, 28.4682, "cold-chain customs filing", "Kateryna V.", "EASTERN EUROPE — UKRAINE"],
  ["Zhytomyr", "UA", "POLISSIA-12", 50.2547, 28.6587, "forest-products export desk", "Lesya M.", "EASTERN EUROPE — UKRAINE"],
  ["Odesa", "UA", "PONTIC-03", 46.4825, 30.7233, "port-agency manifest review", "Olena T.", "EASTERN EUROPE — UKRAINE"],
  ["Dnipro", "UA", "DNIPRO-19", 48.4647, 35.0462, "industrial-parts brokerage", "Nadiya H.", "EASTERN EUROPE — UKRAINE"],
  ["Tallinn", "EE", "BALTIC-05", 59.4370, 24.7536, "maritime logistics consultancy", "Kristjan T.", "BALTIC"],
  ["Riga", "LV", "BALTIC-07", 56.9496, 24.1052, "port-cargo brokerage", "Ilze B.", "BALTIC"],
  ["Tbilisi", "GE", "CAUCASUS-03", 41.7151, 44.8271, "freight-forwarding agency", "Giorgi M.", "CAUCASUS"],
  ["Yerevan", "AM", "CAUCASUS-08", 40.1792, 44.4991, "mining-equipment leasing", "Anahit S.", "CAUCASUS"],
  ["Almaty", "KZ", "STEPPE-11", 43.2220, 76.8512, "agri-commodity trading", "Dana K.", "CENTRAL ASIA"],
  ["Tashkent", "UZ", "SILK-06", 41.2995, 69.2401, "textile-export audit", "Rustam A.", "CENTRAL ASIA"],
  ["Amman", "JO", "LEVANT-09", 31.9539, 35.9106, "construction-supply desk", "Rania H.", "MIDDLE EAST"],
  ["Doha", "QA", "GULF-04", 25.2854, 51.5310, "energy-services brokerage", "Yousef N.", "MIDDLE EAST"],
  ["Tunis", "TN", "MAGHREB-12", 36.8065, 10.1815, "shipping agency", "Ines B.", "NORTH AFRICA"],
  ["Casablanca", "MA", "MAGHREB-05", 33.5731, -7.5898, "port customs filing", "Mehdi L.", "NORTH AFRICA"],
  ["Dakar", "SN", "SAHEL-03", 14.7167, -17.4677, "cold-chain logistics", "Aminata D.", "SAHEL"],
  ["Bamako", "ML", "SAHEL-07", 12.6392, -8.0029, "fuel-distribution audit", "Ibrahim C.", "SAHEL"],
  ["Nairobi", "KE", "HORN-02", -1.2921, 36.8219, "freight-forwarding desk", "Wanjiru M.", "HORN OF AFRICA"],
  ["Addis Ababa", "ET", "HORN-05", 9.0320, 38.7469, "coffee-export inspection", "Tesfaye G.", "HORN OF AFRICA"],
  ["Lagos", "NG", "GULF-GUINEA-06", 6.5244, 3.3792, "container-yard management", "Chinedu O.", "WEST AFRICA"],
  ["Accra", "GH", "GULF-GUINEA-09", 5.6037, -0.1870, "customs brokerage retainer", "Akosua B.", "WEST AFRICA"],
  ["Colombo", "LK", "INDIAN-OCEAN-04", 6.9271, 79.8612, "tea-export logistics", "Nuwan P.", "SOUTH ASIA"],
  ["Karachi", "PK", "ARABIAN-SEA-08", 24.8607, 67.0011, "port-agency manifest review", "Farah S.", "SOUTH ASIA"],
  ["Singapore", "SG", "STRAIT-01", 1.3521, 103.8198, "marine-fuel brokerage", "Wei Ling T.", "SOUTHEAST ASIA"],
  ["Jakarta", "ID", "ARCHIPELAGO-07", -6.2088, 106.8456, "commodity inspection agency", "Budi S.", "SOUTHEAST ASIA"],
  ["Seoul", "KR", "PENINSULA-03", 37.5665, 126.9780, "electronics-parts trading", "Ji-woo P.", "EAST ASIA"],
  ["Tokyo", "JP", "PACIFIC-RIM-09", 35.6762, 139.6503, "precision-tooling desk", "Haruto S.", "EAST ASIA"],
  ["Bogotá", "CO", "ANDEAN-05", 4.7110, -74.0721, "agri-export brokerage", "Valentina R.", "LATIN AMERICA"],
  ["Panama City", "PA", "ISTHMUS-02", 8.9824, -79.5199, "canal-transit agency", "Mateo A.", "LATIN AMERICA"],
  ["Kingston", "JM", "CARIBBEAN-06", 17.9714, -76.7931, "freight-forwarding office", "Andre B.", "CARIBBEAN"],
  ["Port of Spain", "TT", "CARIBBEAN-10", 10.6549, -61.5019, "energy-services audit", "Shivani R.", "CARIBBEAN"],
  ["Lisbon", "PT", "IBERIA-04", 38.7223, -9.1393, "customs-brokerage audit", "Duarte F.", "WESTERN EUROPE"],
  ["Rotterdam", "NL", "RHINE-02", 51.9244, 4.4777, "port-logistics consultancy", "Sanne V.", "WESTERN EUROPE"],
  ["Sydney", "AU", "TASMAN-03", -33.8688, 151.2093, "freight-forwarding review", "Matilda K.", "OCEANIA"],
  ["Auckland", "NZ", "TASMAN-08", -36.8485, 174.7633, "cold-chain inspection", "Wiremu T.", "OCEANIA"],
];

const FLORA = [
  "GEORGIA FALSE FOXGLOVE", "PIEDMONT AZALEA", "INDIAN PINK", "GEORGIA THREADLEAF",
  "SOUTHERN APPALACHIAN AVENS", "PIEDMONT RAGWORT", "GEORGIA ALDER",
  "OAK RIDGE SPIDERWORT", "BLUE RIDGE ST. JOHN'S WORT", "CAROLINA SILVERBELL",
  "SOUTHERN MOUNTAIN MINT", "COASTAL PLAIN GENTIAN", "PINE BARRENS SPURGE",
  "GEORGIA ASTILBE", "SMALL-FLOWERED BUCKTHORN", "CUMBERLAND ROSEMALLOW",
  "ALTAMAHA SUNBURST", "OKEFENOKEE FERN", "CHATTAHOOCHEE LOOSESTRIFE",
  "SAVANNAH RIVER ORCHID",
];

const ASSET_ROLES = [
  "broker", "courier", "warehouse checker", "customs clerk", "parts manager",
  "field representative", "depot clerk", "driver", "site manager", "yardmaster",
  "inspector", "freight forwarder", "documents clerk", "manifest auditor",
];

const FORMER = [
  "NSA cyber", "DIA HUMINT", "FBI analyst", "Army MI signals", "NGA geospatial",
  "CIA operations", "DEA financial analysis", "Coast Guard intelligence",
  "Navy cryptology", "Air Force OSI", "State INR analyst", "Treasury OIA analyst",
];

const COMMS = [
  "one-way burst every 72 h on a rotating shortwave schedule",
  "store-and-forward dead drops on a 96 h cycle with two cut-outs",
  "burst satellite window at local civil twilight, 11 s maximum",
  "commercial mesh relay with a per-message one-time pad",
  "prepaid mobile data with a rolling handset rotation every 30 days",
  "physical microfilm exchange at a fixed dead drop, 14-day cycle",
];

const COVER_ACTIONS = [
  "trade-fair attendance booked six weeks ahead, two invoices per trip",
  "quarterly supplier audit filed with the ministry, stamped by a local partner",
  "customs brokerage retainer invoice, paid through a Cyprus intermediary",
  "agri-equipment lease renewal with an on-site inspection clause",
  "freight manifest review contract signed by a nonexistent logistics firm",
  "telecom site survey commissioned by a regional carrier",
];

const CI_NOTES = [
  "Host-nation counterintelligence coverage is assessed as routine for the declared posting; the record carries no observed surveillance line.",
  "The declared cover survives a documents check but not a site visit; the record flags that gap as unresolved in the exercise.",
  "Two declared contacts share a residential block; the record treats that overlap as a counterintelligence exposure, not a measurement.",
  "The declared safe house sits inside a commercial customs yard, which gives foot traffic cover and a single, unwatched service lane.",
  "Declared handler travel is booked through three agencies so no single itinerary shows the full route.",
  "The declared asset network has one visible node and three unlinked nodes; the record states the linkage risk rather than asserting it is covered.",
];

const DIRECTIVES = [
  "Declared action: re-run the cover-for-action review before the next declared travel window",
  "Declared action: rotate the primary dead drop and re-baseline the contact schedule",
  "Declared action: re-vet the two most recent asset introductions against the county register",
  "Declared action: split the declared payment channel so no single instrument carries a full cycle",
  "Declared action: log the declared safe-house service lane in the countersurveillance route",
  "Declared action: hold all declared asset meetings for one cycle after any document challenge",
];

const STATUSES = ["OPERATING — DATA VERIFIED", "OPERATING — DATA VERIFIED", "OPERATING — HANDLING REVIEW"];

/* Operation specifics: the handling geometry a case officer works, in the
 * plaintext a decrypted traffic summary would carry. Declared exercise
 * narrative only — no safe house, drop or keeper is real. */
const SAFE_HOUSE_COVERS = [
  "a second-floor office above a licensed currency exchange",
  "a ground-floor flat in a 1970s panel block",
  "the rear annex of a family-run print shop",
  "two rooms above a tyre repair garage",
  "a serviced apartment in a business residence",
  "a former dental clinic with its own street door",
];

const SAFE_HOUSE_DISTRICTS = [
  "the north industrial quarter",
  "the old customs row",
  "the tram depot district",
  "the riverside warehouse belt",
  "the university quarter",
  "the ring-road service zone",
];

const SAFE_HOUSE_ENTRY = [
  "Entry is a single street door with a four-camera approach, and the courtyard service gate is the only other way in",
  "Entry is through the shop front, with the stair behind a curtained doorway and no lobby",
  "Entry is a street door keyed to the keeper's business, with no lift and no intercom",
  "Entry is the building's rear door off the service yard, reached past the waste compound",
  "Entry is a street-level door that opens straight onto the stair, with the ground floor let to a different tenant",
];

const SAFE_HOUSE_KEEPERS = [
  "a retired municipal clerk on a monthly retainer",
  "a married couple who run the front business",
  "a former station driver paid through a cleaning contract",
  "a local landlord who keeps no log and asks no questions",
  "a part-time bookkeeper who believes the rooms are let to an import firm",
];

const SAFE_HOUSE_EGRESS = [
  "the rear fire stair drops to a parallel service lane, 40 m from the tram stop",
  "a load-bearing window opens onto the neighbouring roof, two doors along",
  "the basement hatch exits into the courtyard of the building behind",
  "the kitchen door opens into an alley with two exits and no cameras",
  "the goods lift runs to a loading bay that fronts a second street",
];

const DEAD_DROP_SITES = [
  "the hollow behind the third utility cabinet on the north platform",
  "a magnetic sleeve under the third bench of the riverside tram shelter",
  "a loose brick in the retaining wall of the municipal depot",
  "the false bottom of the newspaper box outside the covered market",
  "a cable junction box on the service alley behind the post office",
  "the drain-grate lip 200 m along the towpath",
  "a wall cavity behind the notice board of the freight-yard canteen",
];

const DEAD_DROP_MARKERS = [
  "a chalk tick at knee height on the kerb, 40 m south of the site",
  "a folded newspaper left on the second bench",
  "a red crate stacked two high at the loading bay",
  "a blue utility tag on the cabinet latch",
  "a chalk cross on the wall opposite the west exit",
  "a bicycle locked to the rail with its saddle turned left",
];

const DEAD_DROP_CYCLES = [
  "loaded Tuesdays 0600–0700 local and recovered inside 36 h",
  "loaded on the first and the fifteenth and recovered inside 24 h",
  "loaded Thursdays 1800–1900 local and recovered before first light",
  "loaded every ninth day and recovered inside 48 h",
  "loaded on the keeper's market day and recovered the same evening",
];

const DEAD_DROP_FALLBACKS = [
  "the alternate site 700 m east",
  "the alternate site at the freight-yard fence, 1.2 km north",
  "the alternate site behind the bus depot, 900 m west",
  "the alternate site in the municipal park, 600 m south",
];

const MEETING_VENUES = [
  "a market café with two exits and no table cameras",
  "a hotel lobby bar with a lift core and a service stair",
  "a public library reading room with a single manned entrance",
  "a railway buffet with platform access at both ends",
  "a covered market hall with four gates and heavy foot traffic",
];

const MOTIVATIONS = [
  "Money and ideology, weighted toward money after the first payment cycle",
  "Ideology, with a family-resettlement request held as leverage",
  "Ego and professional grievance, no payment accepted to date",
  "Money only, with a fixed monthly retainer and no lump sums",
  "Coercion held in reserve, not yet used against the asset",
];

const ACCESS_LINES = [
  "shipping manifests and customs filings",
  "bonded-warehouse inventory and release notes",
  "supplier contracts and payment schedules",
  "port call records and berth allocations",
  "personnel rosters and travel bookings",
];

const COVER_STATUSES = [
  "A — holds against documents and a site visit",
  "B — holds against documents, fails a site visit",
  "C — holds only with a sponsor present",
];

/* The four records supplied with the register open it exactly as given: same
 * cable numbers, names, passports, postings, bases and flora index. Later
 * serials continue the same template from the derived pools above. */
const SUPPLIED = {
  1: {
    cable_handler: 4221,
    name: "Camille A. Fontaine",
    sex: "FEMALE",
    dob: "1992-03-16",
    passport: "705504221",
    birth_city: "Atlanta",
    birth_place: "Atlanta, GA",
    tradecraft_level: 4,
    former: "NSA cyber",
    profile_line: "AA identity: FEMALE; born Atlanta, GA; tradecraft level 4; former NSA cyber.",
    status: "OPERATING — DATA VERIFIED",
    asset_counts: ["one broker", "two couriers", "one warehouse checker"],
    assets: [
      { cover_name: "GEORGIA FALSE FOXGLOVE (CLXXXIII)", role: "broker", status: "DECLARED ACTIVE" },
      { cover_name: "PIEDMONT AZALEA (CLXXXI)", role: "courier", status: "DECLARED ACTIVE" },
      { cover_name: "INDIAN PINK (CLXXIX)", role: "courier", status: "DECLARED ACTIVE" },
    ],
  },
  2: {
    cable_handler: 4222,
    name: "Omari J. Ellington",
    sex: "MALE",
    dob: "1986-10-04",
    passport: "705504222",
    birth_city: "Augusta",
    birth_place: "Augusta, GA",
    tradecraft_level: 6,
    former: "DIA HUMINT",
    profile_line: "AA identity: male; born Augusta, GA; tradecraft level 6; former DIA HUMINT.",
    status: "OPERATING — DATA VERIFIED",
    asset_counts: ["one parts manager", "two field representatives", "one customs clerk"],
    assets: [
      { cover_name: "GEORGIA THREADLEAF (CLXXXIV)", role: "parts manager", status: "DECLARED ACTIVE" },
      { cover_name: "SOUTHERN APPALACHIAN AVENS (CLXXXII)", role: "field representative", status: "DECLARED ACTIVE" },
      { cover_name: "PIEDMONT RAGWORT (CLXXX)", role: "customs clerk", status: "DECLARED ACTIVE" },
    ],
  },
  3: {
    cable_handler: 4223,
    name: "Leila N. Haddad",
    sex: "FEMALE",
    dob: "1997-08-22",
    passport: "705504223",
    birth_city: "Decatur",
    birth_place: "Decatur, GA",
    tradecraft_level: 3,
    former: "FBI analyst",
    profile_line: "AA identity: female; born Decatur, GA; tradecraft level 3; former FBI analyst.",
    status: "OPERATING — DATA VERIFIED",
    asset_counts: ["one depot clerk", "two drivers", "one site manager"],
    assets: [
      { cover_name: "GEORGIA ALDER (CLXXXV)", role: "depot clerk", status: "DECLARED ACTIVE" },
      { cover_name: "OAK RIDGE SPIDERWORT (CLXXXIII)", role: "driver", status: "DECLARED ACTIVE" },
      { cover_name: "PIEDMONT AZALEA (CLXXXI)", role: "site manager", status: "DECLARED ACTIVE" },
    ],
  },
  4: {
    cable_handler: 4224,
    name: "Sasha R. Bellamy",
    sex: "MALE",
    dob: "1990-05-13",
    passport: "705504224",
    birth_city: "New Orleans",
    birth_place: "New Orleans, LA",
    tradecraft_level: 5,
    former: "Army MI signals",
    profile_line: "born New Orleans, LA; tradecraft level 5; former Army MI signals.",
    status: "OPERATING — DATA VERIFIED",
    asset_counts: ["one yardmaster", "two inspectors", "one freight forwarder"],
    assets: [
      { cover_name: "BLUE RIDGE ST. JOHN'S WORT (CLXXXVI)", role: "yardmaster", status: "DECLARED ACTIVE" },
      { cover_name: "CAROLINA SILVERBELL (CLXXXIV)", role: "inspector", status: "DECLARED ACTIVE" },
      { cover_name: "SOUTHERN MOUNTAIN MINT (CLXXXII)", role: "freight forwarder", status: "DECLARED ACTIVE" },
    ],
  },
};

const byteOf = (seed) => (index) => parseInt(seed.slice(index * 2, index * 2 + 2), 16);
const pick = (list, seed, index, salt = 0) => list[(byteOf(seed)(index) + salt) % list.length];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function stamp(date) {
  return `${String(date.getUTCDate()).padStart(2, "0")} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function windowFor(now) {
  const date = new Date(now);
  const early = date.getUTCHours() < 12;
  return `${stamp(date)} ${early ? "0000Z" : "1200Z"} \u2013 ${stamp(date)} ${early ? "1200Z" : "2400Z"}`;
}

/** Declared checkpoints per record: deterministic, 20-28. */
export function checkedPoints(serial) {
  const seed = h256(`handler-checks|${serial}`);
  return 20 + (parseInt(seed.slice(0, 4), 16) % 9);
}

/**
 * The declared half of one handler record. Pure function of the serial, so a
 * batch, the per-record endpoint and the export always agree.
 */
export function handlerRecord(serial) {
  const id = `H-${pad4(serial)}`;
  const seed = h256(`handler|${serial}`);
  const byte = byteOf(seed);

  const female = byte(0) % 2 === 0;
  const given = female ? GIVEN_F[byte(1) % GIVEN_F.length] : GIVEN_M[byte(1) % GIVEN_M.length];
  const surname = SURNAMES[byte(2) % SURNAMES.length];
  const name = `${given} ${String.fromCharCode(65 + (byte(3) % 26))}. ${surname}`;
  const codename = CODENAMES[(serial - 1) % CODENAMES.length];
  const birthCity = BIRTH_CITIES[byte(4) % BIRTH_CITIES.length];
  const birthYear = 1984 + (byte(5) % 16);
  const birthMonth = 1 + (byte(6) % 12);
  const birthDay = 1 + (byte(7) % 28);
  const tradecraft = 3 + (byte(8) % 5);
  const former = FORMER[byte(9) % FORMER.length];
  const passport = `7055${String(42000 + serial).padStart(5, "0")}`;
  const dob = `${birthYear}-${String(birthMonth).padStart(2, "0")}-${String(birthDay).padStart(2, "0")}`;

  const [postCity, postCountry, route, lat, lon, cover, contact, theater] = POSTS[(serial - 1) % POSTS.length];
  const [county, baseCity, baseLat, baseLon] = BASES[(serial - 1) % BASES.length];
  const safeLat = (lat + 0.006 + (byte(10) % 3) / 1000).toFixed(4);
  const safeLon = (lon + 0.007 + (byte(11) % 3) / 1000).toFixed(4);

  const assets = [0, 1, 2].map((slot) => {
    const flora = FLORA[(serial * 3 + slot) % FLORA.length];
    const numeral = toRoman(184 + (serial - 1) * 3 + slot);
    const role = ASSET_ROLES[(byte(12 + slot) + slot) % ASSET_ROLES.length];
    return { cover_name: `${flora} (${numeral})`, role, status: "DECLARED ACTIVE" };
  });

  const assetCounts = [
    `one ${assets[0].role}`,
    `two ${ASSET_ROLES[(byte(15) % ASSET_ROLES.length)]}s`,
    `one ${assets[2].role}`,
  ];

  const status = STATUSES[byte(16) % STATUSES.length];
  const comms = COMMS[byte(17) % COMMS.length];
  const coverAction = COVER_ACTIONS[byte(18) % COVER_ACTIONS.length];
  const ci = CI_NOTES[byte(19) % CI_NOTES.length];
  const directives = [
    DIRECTIVES[byte(20) % DIRECTIVES.length],
    DIRECTIVES[(byte(21) + 2) % DIRECTIVES.length],
  ];

  /* Operation specifics and the standard handler metrics. Every value is
   * derived from the record seed, so the register, the dossier and the export
   * always agree, and the plaintext quotes exactly what the metrics show. */
  const opSeed = h256(`handler-ops|${serial}`);
  const opByte = byteOf(opSeed);
  const opPick = (list, index) => list[opByte(index) % list.length];

  const safeHouse = {
    designation: `SH-${route}-${pad2(2 + (opByte(0) % 3))}`,
    cover: opPick(SAFE_HOUSE_COVERS, 1),
    district: `${postCity} — ${opPick(SAFE_HOUSE_DISTRICTS, 2)}`,
    entry: opPick(SAFE_HOUSE_ENTRY, 3),
    occupancy: "Occupancy is 0900–1700 local, with no overnight stays and no visitors after dark",
    keeper: opPick(SAFE_HOUSE_KEEPERS, 4),
    egress: opPick(SAFE_HOUSE_EGRESS, 5),
    capacity: "Two handlers and one asset, never in the building at the same time",
    key_control: "Two keys — the keeper's and the station safe — and a re-key inside 48 h of any loss",
    emergency: "A duress phrase in the second line of the daily call; a missed call inside six hours opens a welfare check",
  };

  const deadDrops = [0, 1].map((slot) => {
    const base = 6 + slot * 4;
    return {
      designation: `DD-${route}-${pad2(slot + 1)}`,
      site: opPick(DEAD_DROP_SITES, base),
      marker: opPick(DEAD_DROP_MARKERS, base + 1),
      cycle: opPick(DEAD_DROP_CYCLES, base + 2),
      capacity:
        slot === 0
          ? "One 35 mm canister or 20 g of printed material"
          : "Two canisters or 40 g, never on the same cycle",
      recovery:
        slot === 0
          ? "One pass on foot, 90 s at the site, and no second approach inside 24 h"
          : "Vehicle pass only, 45 s at the site, with no dismount",
      compromise: "Two missed recoveries, or a marker left standing for 48 h, close the site",
      fallback: `${opPick(DEAD_DROP_FALLBACKS, base + 3)}, opened only on the station's written order`,
    };
  });

  const likelihood = 2 + (opByte(14) % 3);
  const impact = 3 + (opByte(15) % 3);
  const riskScore = likelihood * impact;
  const riskBand = riskScore >= 16 ? "HIGH" : riskScore >= 9 ? "ELEVATED" : "MODERATE";
  const caseLoad = 2 + (opByte(16) % 5);
  const contactDays = 14 + (opByte(17) % 3) * 7;
  const reportHours = 6 + (opByte(18) % 4) * 6;
  const opsec = 1 + (opByte(19) % 5);
  const reliability = ["A", "B", "B", "C", "C"][opByte(20) % 5];
  const credibility = 1 + (opByte(21) % 4);
  const accessTier = 1 + (opByte(22) % 4);
  const motivation = opPick(MOTIVATIONS, 23);
  const accessLine = opPick(ACCESS_LINES, 24);
  const coverStatus = opPick(COVER_STATUSES, 25);
  const meetingVenue = opPick(MEETING_VENUES, 26);
  const vetting = opByte(27) % 2 === 0 ? "Current — 2026 cycle" : "Polygraph due inside 90 days";
  const revalidation = `${["Q1", "Q2", "Q3", "Q4"][opByte(28) % 4]} 2027`;

  const operations = {
    safe_house: safeHouse,
    dead_drops: deadDrops,
    plaintext_banner:
      "DECLARED — DECRYPTED PLAINTEXT OF THE SUPPLIED HANDLING NARRATIVE · EXERCISE TRAFFIC · NOT INTERCEPTED, NOT VALIDATED",
    plaintext: [
      `BEGIN DECRYPTED PORTION — HANDLER ${pad4(serial)} / ${codename}. Safe house ${safeHouse.designation} is ${safeHouse.cover} in ${safeHouse.district}. ${safeHouse.entry}. ${safeHouse.occupancy}, and the keeper is ${safeHouse.keeper}. Egress: ${safeHouse.egress}. ${safeHouse.key_control}. ${safeHouse.emergency}.`,
      `Drop one, ${deadDrops[0].designation}: ${deadDrops[0].site}, marked by ${deadDrops[0].marker}. It is ${deadDrops[0].cycle}; capacity is ${deadDrops[0].capacity.toLowerCase()}. Recovery is ${deadDrops[0].recovery.toLowerCase()}. ${deadDrops[0].compromise}; the fallback is ${deadDrops[0].fallback}.`,
      `Drop two, ${deadDrops[1].designation}: ${deadDrops[1].site}, marked by ${deadDrops[1].marker}. It is ${deadDrops[1].cycle}; capacity is ${deadDrops[1].capacity.toLowerCase()}. Recovery is ${deadDrops[1].recovery.toLowerCase()}. ${deadDrops[1].compromise}; the fallback is ${deadDrops[1].fallback}.`,
      `Meetings with “${contact}” run on a ${contactDays}-day cycle at ${meetingVenue}, under ${cover} cover. The declared risk line is L${likelihood} × I${impact} (${riskBand}, ${riskScore} of 25): the safe house is the exposure that matters, because the cover survives a documents check but not a second visit. Case load is ${caseLoad} active files at this station and the declared reporting median is ${reportHours} hours.`,
      `END DECRYPTED PORTION. This plaintext is the supplied exercise narrative rendered in paragraph form; no traffic was intercepted, decrypted or collected, and no safe house, drop, keeper, asset or contact described here exists.`,
    ],
  };

  const metrics = {
    standard:
      "Declared model values, not an assessment of any person or post: NATO/Admiralty source grading (A–F reliability, 1–6 credibility), a 5×5 likelihood × impact matrix, station span-of-control, OPSEC grading and cover-for-status. The same metric set is carried for every theater.",
    rows: [
      { metric: "Theater", standard: "Declared theater label", value: theater, basis: "Posting assignment on the register" },
      { metric: "Active case load", standard: "Station span-of-control (1–6 cases per officer)", value: `${caseLoad} active cases`, basis: "Declared handling load" },
      { metric: "Contact cycle", standard: "Face-to-face every 14–28 days, telephonic weekly", value: `Every ${contactDays} days`, basis: "Declared handling plan" },
      { metric: "Meeting profile", standard: "Overt and covert venue split per cycle", value: "Two overt · one covert", basis: "Declared contact geometry" },
      { metric: "Source reliability", standard: "NATO/Admiralty A–F", value: reliability, basis: "Declared grading, not a measured record" },
      { metric: "Information credibility", standard: "NATO/Admiralty 1–6", value: String(credibility), basis: "Declared grading, not a measured record" },
      { metric: "Motivation basis", standard: "MICE — money, ideology, coercion, ego", value: motivation, basis: "Declared recruitment note" },
      { metric: "Declared access", standard: "Position-based access tier 1–4", value: `Tier ${accessTier} — ${accessLine}`, basis: "Declared cover position" },
      { metric: "Handler vetting", standard: "SSBI-equivalent with a CI-scope polygraph", value: vetting, basis: "Declared personnel record" },
      { metric: "OPSEC grade", standard: "Station OPSEC 1–5, where 1 is best", value: `${opsec} of 5`, basis: "Declared security review" },
      { metric: "Cover status", standard: "Cover-for-status A–D", value: coverStatus, basis: "Declared cover check" },
      { metric: "Risk rating", standard: "5×5 likelihood × impact", value: `L${likelihood} × I${impact} = ${riskBand} (${riskScore})`, basis: "Declared risk register" },
      { metric: "Reporting cadence", standard: "Dissemination inside 24 h, 72 h maximum", value: `${reportHours} h median`, basis: "Declared reporting record" },
      { metric: "Record retention", standard: "5-year review, 25-year archive", value: "5-year review", basis: "Declared records schedule" },
      { metric: "Revalidation", standard: "Annual handler review", value: `Due ${revalidation}`, basis: "Declared review calendar" },
    ],
  };

  const profileLine = `AA identity: ${female ? "FEMALE" : "MALE"}; born ${birthCity}, GA; tradecraft level ${tradecraft}; former ${former}.`;
  const supplied = SUPPLIED[serial] ?? {};
  const assetsFinal = supplied.assets ?? assets;

  return {
    serial,
    id,
    codename,
    cable_handler: supplied.cable_handler ?? 4200 + serial,
    name: supplied.name ?? name,
    profile_line: supplied.profile_line ?? profileLine,
    sex: supplied.sex ?? (female ? "FEMALE" : "MALE"),
    dob: supplied.dob ?? dob,
    passport: supplied.passport ?? passport,
    birth_city: supplied.birth_city ?? birthCity,
    birth_place: supplied.birth_place ?? `${birthCity}, GA`,
    tradecraft_level: supplied.tradecraft_level ?? tradecraft,
    former: supplied.former ?? former,
    posting: {
      city: postCity,
      country: postCountry,
      theater,
      route,
      latitude: lat,
      longitude: lon,
      cover,
      contact,
      safe_house: { latitude: Number(safeLat), longitude: Number(safeLon) },
    },
    base: {
      codename,
      county: `${county} Co.`,
      city: baseCity,
      latitude: baseLat,
      longitude: baseLon,
    },
    assets: assetsFinal,
    asset_counts: supplied.asset_counts ?? assetCounts,
    comms,
    cover_action: coverAction,
    counterintelligence: ci,
    directives,
    operations,
    metrics,
    status: supplied.status ?? status,
    live_node: OFFICES[(serial - 1) % OFFICES.length].id,
  };
}

/** One row for the continuous register: declared record plus its live gate. */
export function handlerRow(record, node) {
  return {
    serial: record.serial,
    handler_id: record.id,
    codename: record.codename,
    name: record.name,
    posting: `${record.posting.city}, ${record.posting.country}`,
    theater: record.posting.theater,
    base: `${record.base.city}, ${record.base.county}`,
    assets: record.assets.length,
    status: record.status,
    live_node: record.live_node,
    state: node ? node.state : null,
    cve: node ? node.packet.cve_id : null,
    score: node ? node.score : null,
    band: node ? node.band : null,
  };
}

/**
 * One batch of the continuous register. Batches do not expire and the register
 * has no fixed end: `batch` is simply 25 consecutive serials from 0001 upward.
 */
export async function handlerBatch(batch = 1, now = Date.now()) {
  const index = Math.max(1, Math.floor(Number(batch) || 1));
  const first = HANDLER_FIRST + (index - 1) * HANDLER_BATCH_SIZE;
  const snapshot = await mesh(now);
  const byOffice = new Map(snapshot.nodes.map((node) => [node.office_id, node]));

  const handlers = [];
  for (let offset = 0; offset < HANDLER_BATCH_SIZE; offset += 1) {
    const serial = first + offset;
    if (serial > HANDLER_MAX) break;
    const record = handlerRecord(serial);
    handlers.push(handlerRow(record, byOffice.get(record.live_node)));
  }

  return {
    handler_version: HANDLER_VERSION,
    scope: "DECLARED_HANDLER_RECORDS",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    tick_ms: snapshot.transport.tick_ms,
    profile_basis: snapshot.profile_basis,
    batch: index,
    batch_size: HANDLER_BATCH_SIZE,
    first,
    last: first + handlers.length - 1,
    count: handlers.length,
    stream: "CONTINUOUS",
    marking: {
      classification: HANDLER_CLASSIFICATION,
      operational_header: HANDLER_OPERATIONAL_HEADER,
      note: "Supplied labels, reproduced only as the declared exercise marking. This page is public and carries no government classification.",
    },
    format:
      "the field mesh addendum dossier, extended on this tab only: header, live gate, declared narrative, operation specifics (safe house, dead drops, decrypted plaintext), industry-standard handler metrics for every theater, counterintelligence impact and directives — no electrical-engineering channel model",
    note: HANDLER_NOTE,
    handlers,
  };
}

/** One handler dossier in exactly the shape `dossierHtml` renders. */
export async function handlerDossier(serial, now = Date.now()) {
  const number = Math.floor(Number(serial) || 0);
  if (!number || number < HANDLER_FIRST || number > HANDLER_MAX) return null;
  const record = handlerRecord(number);
  const snapshot = await mesh(now);
  const node = snapshot.nodes.find((row) => row.office_id === record.live_node);
  if (!node) return null;

  const units = checkedPoints(number);
  const quarantine = snapshot.quarantine.find((entry) => entry.office_id === record.live_node) ?? null;
  const dataAsOf = stamp(new Date(now));

  return {
    dossier_version: HANDLER_VERSION,
    scope: "DECLARED_HANDLER_RECORDS",
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    office_id: record.id,
    handler_id: record.id,
    station: `${record.posting.city}, ${record.posting.country}`,
    region: record.posting.route,
    country: record.posting.country,
    profile_basis: snapshot.profile_basis,
    header: {
      addendum: pad4(number),
      declared_marking: `${HANDLER_CLASSIFICATION} // ${HANDLER_OPERATIONAL_HEADER}`,
      marking_note:
        "Supplied exercise marking, reproduced only as the narrative's label. This page is public, every handler is a fictional exercise persona, and no real person, passport, posting or classification is described.",
      distribution: `IR / CI / OCIO / HANDLER-${pad4(number)} (EYES ONLY \u2014 declared exercise routing)`,
      priority: "P1 (CRITICAL) \u2014 declared",
      window: windowFor(now),
      subject: `ADDENDUM ${pad4(number)} \u2014 HANDLER ${pad4(number)} (${record.codename}) "${record.name.toUpperCase()}" \u2014 DECLARED EXERCISE DOSSIER \u2014 DATA AS OF ${dataAsOf}`,
      data_as_of: dataAsOf,
      format_note:
        "Section order follows the field mesh addendum, but this tab replaces its electrical-engineering deep dive and forensic suite with operation specifics (safe house, dead drops, decrypted plaintext) and industry-standard handler metrics. Only the live gate is measured; everything else is declared exercise narrative.",
    },
    handler: record,
    live: {
      state: node.state,
      cve: node.packet.cve_id,
      vendor: node.packet.vendor,
      product: node.packet.product,
      hardware_class: node.packet.hardware_class,
      date_added: node.packet.date_added,
      due_date: node.packet.due_date,
      ransomware_use: node.packet.ransomware_use,
      status: node.disposition ? node.disposition.status : null,
      severity: node.disposition ? node.disposition.severity : null,
      epss: node.disposition ? node.disposition.epss : null,
      epss_percentile: node.disposition ? node.disposition.epss_percentile : null,
      days_remaining: node.disposition ? node.disposition.days_remaining : null,
      declared_exposure: node.disposition ? node.disposition.declared_exposure : null,
      score: node.score,
      band: node.band,
      digest: node.packet.evidence_digest,
      fec: {
        ok: node.checks.fec,
        family: node.checks.fec_family,
        injected: node.checks.fec_injected,
        corrected: node.checks.fec_corrected,
        frame_bytes: node.checks.fec_frame_bytes,
      },
      seal: node.seal,
      quarantine,
      measured_at: snapshot.generated_at,
      tick_ms: snapshot.transport.tick_ms,
    },
    operations: record.operations,
    metrics: record.metrics,
    declared: {
      audited_units: units,
      protocol: "100/100 across 20 declared tradecraft and handling control points",
      declared_passes: units,
      declared_failures: 0,
      verdict: record.status,
      sections: [
        {
          key: "A",
          title: "Persona and declared identity",
          points: [
            record.profile_line,
            `Declared full name: ${record.name}. Declared date of birth ${record.dob}. Declared passport ${record.passport}, issued to the exercise persona only.`,
            `Declared identity is ${record.sex}; declared home city ${record.birth_place}; declared tradecraft level ${record.tradecraft_level} against the register's seven-level scale.`,
            `Declared prior service: ${record.former}. The record states the career bridge from that service into the reporting cover and nothing more.`,
            "Nominal legend: a customs and logistics analyst with a ten-year employment trail, two verifiable referees and a residence three blocks from the declared cover office.",
            "All units SI \u2014 no exception. Distances in metres and kilometres, temperatures in degrees Celsius, masses in kilograms, coordinates in decimal degrees WGS 84.",
          ],
        },
        {
          key: "B",
          title: "Posting, cover and contact geometry",
          points: [
            `Declared posting: ${record.posting.latitude}, ${record.posting.longitude} (${record.posting.city}, ${record.posting.country} \u2014 ${record.posting.cover} cover).`,
            `Declared contact: \u201c${record.posting.contact}\u201d, meeting on the ${record.posting.route} declared route. Declared safe house ${record.posting.safe_house.latitude}, ${record.posting.safe_house.longitude}.`,
            `Declared cover-for-action: ${record.cover_action}.`,
            `Declared Georgia base: ${record.base.codename}, ${record.base.county} (${record.base.latitude}, ${record.base.longitude}) \u2014 the base is a register label, not a facility.`,
            "Declared travel pattern: two entries and two exits per 30-day window, never the same carrier twice in a row, and a 48-hour stand-down after any document challenge.",
          ],
        },
        {
          key: "C",
          title: "Asset network and declared flora index",
          points: [
            `Assets managed: ${record.assets.map((asset) => asset.cover_name).join(", ")}.`,
            `Declared composition: ${record.asset_counts.join(", ")}. Every declared asset is a fictional exercise role, not a real contact.`,
            "Declared handling cycle: one face-to-face meeting per asset per 21 days, a written acknowledgement inside 48 hours, and a missed meeting treated as a possible compromise until cleared.",
            "Declared payment path: three instruments across two jurisdictions, no instrument reused inside a quarter, and no declared payment routed through the cover office account.",
            "Declared asset vetting: county-register check, two-source reference, and a six-month probation before any declared task is issued.",
          ],
        },
        {
          key: "D",
          title: "Tradecraft, communications and countersurveillance",
          points: [
            `Declared communications plan: ${record.comms}.`,
            `Declared handling channel: physically serviced only — the safe house landline carries no handler traffic and the declared dead-drop cycle carries the load. ${record.operations.dead_drops.length} declared drops are held for this record.`,
            "Declared surveillance-detection route: three turns, one rail leg, one commercial arcade, and a 12-minute dwell before the declared meeting point.",
            "Declared countersurveillance sweep: twice per declared meeting cycle, once on foot and once by vehicle, with a written all-clear before the asset is approached.",
            "Declared burn protocol: a single missed acknowledgement escalates to a dead-drop signal, two missed escalates to stand-down, and a confirmed exposure closes the record without recovery.",
          ],
        },
        {
          key: "E",
          title: "Handling record, status and accountability",
          points: [
            `Declared status: ${record.status}. Declared checkpoints: ${units} of ${units} recorded as verified in the supplied narrative.`,
            `Declared counterintelligence note: ${record.counterintelligence}`,
            `Declared routing: cable HANDLER ${record.cable_handler} \u2192 ${record.posting.route} \u2192 ${record.base.county} base \u2192 register ${pad4(number)}.`,
            "The declared narrative's verification statement is reproduced as supplied. This desk did not verify a persona, contact, passport, coordinate or asset, and holds no record of any such person.",
            "Declared record boundaries: no biometric, no financial account number, no real address and no third-party identity appears in this exercise record.",
          ],
        },
      ],
      impact: [
        `Declared handling geometry: ${record.posting.city}, ${record.posting.country} at ${record.posting.latitude}, ${record.posting.longitude}, cover ${record.posting.cover}.`,
        `Declared asset exposure: ${record.assets.length} flora-index assets handled through the ${record.posting.city} cut-out; no asset identity is a real person.`,
        `Declared counterintelligence exposure: ${record.counterintelligence}`,
        "No part of this record was compiled by this desk, and no person, post, passport authority or agency was contacted or queried.",
      ],
      directives: [
        ...record.directives,
        "Real: clear the sealed advisory above by its KEV due date; the gate re-runs every 3 s tick.",
      ],
    },
    disclaimer: snapshot.disclaimer,
    note: HANDLER_NOTE,
  };
}
