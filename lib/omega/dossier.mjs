/**
 * Per-office dossier: one dossier per node, in the supplied addendum format.
 *
 * Two halves, never mixed:
 *
 *   live      measured by this desk on the current tick (CISA KEV advisory,
 *             EPSS, FEC round trip, ML-DSA-65 seal, quarantine proof).
 *   declared  the exercise narrative: vector archetypes condensed from the
 *             supplied addenda. Marked DECLARED everywhere; nothing in it was
 *             measured, contacted or asserted by this desk.
 *
 * The vector assignment is a declared round-robin over the supplied
 * archetypes, so FO-01 opens on the first supplied vector and every later node
 * continues the same template.
 */
import { OFFICES } from "./mesh-directory.mjs";
import { POSTS } from "./intl-directory.mjs";
import { mesh } from "./offices.mjs";
import { forensicSuite } from "./forensics.mjs";
import { h256 } from "./util.mjs";

export const DOSSIER_VERSION = "omega.dossier/2";

/* Domestic addenda continue the supplied 7-62 series; international posts
 * continue the same series from 63 so every dossier has a unique number. */
export const DOMESTIC_ADDENDUM_START = 7;
export const INTL_ADDENDUM_START = 63;
export const PROTOCOL = "100/100 across 20 declared electrical and physical inspection points";

/* Vector archetypes condensed from the supplied addenda 7-29. Every string
 * here is declared exercise content. */
export const VECTORS = [
  {
    code: "PIC-OTDR",
    label: "Photonic interception / optical splice",
    materials: [
      "2 \u00b5m silicon-photonic waveguide spliced beside the dock's internal optical transceiver",
      "3 nm GAAFET demodulator in a laser-machined FR-4 cavity, index-matched epoxy backfill (n=1.54)",
    ],
    signal: [
      "Fresnel reflection at the 12.5 cm mark of the optical ribbon; return loss \u221242 dB",
      "Insertion loss 0.8 dB and 4\u00b0 phase shift to 40 GHz; optical path split 99:1",
    ],
    exfil: [
      "Passive evanescent coupling off the transceiver, no parasitic VBUS draw",
      "DMA over spoofed PCIe configuration space; data leaves as a modulated LED blink (VLC)",
    ],
    firmware: ["Memristor neuromorphic microcode with a 3.3 V over-voltage zeroization on case intrusion"],
    range: "line of sight to the SCIF window, up to 500 m",
    receiver: "high-speed camera capturing visible light communication",
    exercise: [
      "Declared action: re-run OTDR at 1310/1550 nm against the exercice baseline in the model",
      "Declared action: treat the optical ribbon as an untrusted segment in the exercise playbook",
    ],
  },
  {
    code: "PZT-AE",
    label: "Piezoelectric substrate / ultrasonic exfiltration",
    materials: [
      "4\u00d74 mm PZT layer woven into FR-4 layer 3, 12 \u00b5m thick, between micro-etched copper electrodes",
      "Tungsten micro-spheres in the surrounding FR-4 to match acoustic impedance (\u224834 MRayl)",
    ],
    signal: ["21.4 kHz and 22.8 kHz FSK carrier at roughly 50 bps", "Near-ultrasonic and inaudible; passes structural concrete and acoustic dampening"],
    exfil: ["The PZT layer drives the chassis as an acoustic radiator", "Receiver: commodity microphone or smart speaker within 15 m"],
    firmware: ["RTL gate-level trojan watching the keyboard buffer, with an acoustic zeroization on tamper"],
    range: "no line of sight needed, roughly 15 m through building fabric",
    receiver: "microphone or smart speaker with a 21 kHz bandpass",
    exercise: [
      "Declared action: sweep 20-25 kHz in the exercise model and log any continuous carrier",
      "Declared action: treat the declared acoustic path as unjammable by RF shielding",
    ],
  },
  {
    code: "MUMETAL-NFMI",
    label: "Near-field magnetic induction via power delivery",
    materials: [
      "Buck-converter inductor re-cored with laminated mu-metal, saturating at 1.2 T",
      "Secondary bifilar winding under the primary copper, routed to an unmarked 6-pin IC",
    ],
    signal: ["Control-loop phase margin 42\u00b0 at 2.4 MHz against a 60\u00b0 specification", "Conducted emissions into VHF, amplitude-modulated by host load"],
    exfil: ["QAM-16 on a 13.56 MHz carrier leaking from the saturated core", "A near-field H-field reader within 2.5 m; Faraday cages do not block it"],
    firmware: ["Modified PD-controller EEPROM wakes on an undocumented power data object"],
    range: "roughly 2.5 m, and along shared building steel",
    receiver: "concealed NFC reader or modified handset",
    exercise: [
      "Declared action: probe the declared 13.56 MHz band around docking stations in the model",
      "Declared action: treat magnetic shielding as the declared mitigation, not RF screening",
    ],
  },
  {
    code: "BI2TE3-TIM",
    label: "Thermoelectric side channel / thermal modulation",
    materials: [
      "Thermal interface material replaced with a PDMS matrix carrying Bi\u2082Te\u2083 nanoparticles",
      "A 12 \u00b5m thermocouple grid under the controller die acting as a solid-state heat pump",
    ],
    signal: ["Seebeck coefficient measured at \u2212210 \u00b5V/K in the declared sample", "Rth pathway altered to 1.8 K/W with a large local thermal capacitance"],
    exfil: ["Thermal FSK: \u00b10.05 \u00b0C on the heat sink at 10 bps", "Cooled LWIR camera with NETD under 10 mK aimed at the exhaust plume"],
    firmware: ["Obfuscated thermal driver armed by a specific ACPI command, with a thermal-runaway zeroization"],
    range: "external line of sight to the HVAC exhaust",
    receiver: "cooled long-wave infrared camera",
    exercise: [
      "Declared action: log declared \u00b10.05 \u00b0C excursions at the exhaust in the exercise model",
      "Declared action: mask the plume with thermal noise before any real thermal survey",
    ],
  },
  {
    code: "PLC-CM",
    label: "Common-mode ground injection / powerline exfiltration",
    materials: [
      "Meandered monopole micro-etched into the Layer 2 ground pour, shifting its capacitance by 14 pF",
      "Y-capacitors substituted to 4700 pF NP0 with palladium electrodes; common-mode choke bypassed",
    ],
    signal: ["CMRR degraded from \u221260 dB to \u221222 dB at 14 MHz", "Phase margin effectively absent at the carrier frequency"],
    exfil: ["OFDM across 2 MHz centred on 14 MHz down the AC cord", "Inductive coupler at the meter, transformer room or substation"],
    firmware: ["Payload drives the PD controller's PWM LED driver; a brown-out fuse severs the channel"],
    range: "the local grid up to the substation",
    receiver: "non-invasive inductive coupler on the service feed",
    exercise: [
      "Declared action: attach a declared PLC sniffer at the panel in the exercise model",
      "Declared action: never power-cycle a suspect unit before isolation; the declared kill-switch is a brown-out",
    ],
  },
  {
    code: "ITO-EFM",
    label: "Electrostatic field modulation / capacitive coupling",
    materials: [
      "Anodised chassis layer doped with indium tin oxide and graphene nanoplatelets",
      "1.2 nF isolation capacitor inserted in line with the chassis grounding screws",
    ],
    signal: ["Chassis floats relative to DC ground; grounding strap impedance above 50 \u03a9 below 1 MHz", "FEM model shows the chassis as an ultra-low-frequency radiator"],
    exfil: ["\u00b112 V on-off keying at 450 kHz on the floating chassis", "Cryogenically cooled field-mill electrometer in an adjacent room within 3 m"],
    firmware: ["Charge pump driven from firmware; an ESD arc zeroizes the pump on a grounded approach"],
    range: "adjacent room, hallway, or the floor above, up to 3 m",
    receiver: "field-mill electrometer or capacitive probe",
    exercise: [
      "Declared action: meter ambient electrostatic field in the exercise model",
      "Declared action: approach a suspect unit only in a grounded suit in the exercise playbook",
    ],
  },
  {
    code: "MIFA-ISK",
    label: "Passive RF backscatter / impedance shift keying",
    materials: [
      "Meandered inverted-F antenna micro-etched into the copper shielding foil",
      "GaAs zero-bias Schottky and varactor network with a 50 nm-scale matching balun",
    ],
    signal: ["Return loss \u221222 dB at 2.45 GHz", "0.5 pF varactor shift alternates the radar cross-section"],
    exfil: ["Impedance shift keying on ambient 2.4 GHz illumination, zero emitted RF", "Bistatic software-defined radio illuminating the building"],
    firmware: ["RTL trojan on the PCIe bus; a bimetallic strip snaps a corrosive capsule on delamination"],
    range: "external illumination; no emission to locate",
    receiver: "bistatic SDR with a directional antenna",
    exercise: [
      "Declared action: run an RF-quiet baseline in the exercise model before any sweep",
      "Declared action: treat a dark spectrum as non-evidence in the exercise report",
    ],
  },
  {
    code: "ALN-LDV",
    label: "Optomechanical MEMS / laser vibrometry",
    materials: [
      "4,096 AlN piezoelectric cantilevers etched under the aluminium heat spreader",
      "BaTiO\u2083-doped epoxy coupling the array to the chassis at a 12,000 Q-factor",
    ],
    signal: ["d33 measured at 5.5 pm/V; resonance at 142.5 kHz", "Chassis vibration amplitude under 1 nm"],
    exfil: ["On-off keying carried by PCIe burst timing into the cantilever drive", "1550 nm laser Doppler vibrometer through window glass at up to 500 m"],
    firmware: ["Microcode groups PCIe bursts at the resonance; screw torque severs the coupling on opening"],
    range: "external line of sight through glass, up to 500 m",
    receiver: "laser Doppler vibrometer / interferometer",
    exercise: [
      "Declared action: log a declared 142.5 kHz mechanical baseline in the model",
      "Declared action: treat window film as a declared optical countermeasure only",
    ],
  },
  {
    code: "BIFEO3-SOT",
    label: "Spintronic / magnon injection",
    materials: [
      "BiFeO\u2083 multiferroic film between Pt and CoFeB layers in the connector shielding",
      "Micro-patterned YIG strip running from the tunnel junction into the cable braid",
    ],
    signal: ["Spin-orbit torque flips CoFeB domains into 3.5 GHz magnons", "Radiated field near \u2212110 dBm with almost no electric component"],
    exfil: ["Phase-shift keying on the magnon wave through the shield", "Cryogenically cooled SQUID within 5 m"],
    firmware: ["RTL trojan keyed on document headers; the Curie temperature erases the layer on desoldering"],
    range: "roughly 5 m to a cooled magnetometer",
    receiver: "SQUID magnetometer",
    exercise: [
      "Declared action: record a declared magnetic baseline in the exercise model",
      "Declared action: never apply local heat to a suspect connector before sampling",
    ],
  },
  {
    code: "AUNR-SPP",
    label: "Plasmonic / surface plasmon polariton exfiltration",
    materials: [
      "Gold nanorod grating on ITO at 50 nm pitch on the connector PCB",
      "Silver re-plating on the copper braid to support the plasmon mode at 1550 nm",
    ],
    signal: ["12 cm plasmon propagation length with 200 nm evanescent decay", "1 Gbps on-off keying at a 28 dB mid-cable SNR"],
    exfil: ["VCSEL-driven SPP along the cable shield", "Near-field optical probe within 200 nm of the shield"],
    firmware: ["Trojan drives the VCSEL; a photodiode discharges and vaporizes the grating on bright illumination"],
    range: "contact or near-contact with the cable",
    receiver: "tapered fibre near-field probe",
    exercise: [
      "Declared action: inventory declared cable runs in the exercise model",
      "Declared action: treat lossy dielectric jackets as a declared countermeasure only",
    ],
  },
  {
    code: "TERFENOL-VILLARI",
    label: "Magnetostrictive transduction / remote magnetometry",
    materials: [
      "2 wt% Terfenol-D nanoparticles dispersed in the 6061-T6 chassis extrusion",
      "12-turn planar drive coil etched in the ground plane under the mounting points",
    ],
    signal: ["Magnetomechanical coupling k33 of 0.72", "1.2 \u00b5m strain at 60 kHz producing about 15 nT at 1 m"],
    exfil: ["On-off keying of the coil drive in 60 kHz bursts", "Tri-axial fluxgate or cesium magnetometer within 10 m"],
    firmware: ["Trojan routes data to the coil driver; an NdFeB slug on thermal adhesive saturates the alloy on heating"],
    range: "roughly 10 m through walls, no line of sight",
    receiver: "fluxgate or optically pumped magnetometer",
    exercise: [
      "Declared action: log a declared 60 kHz magnetic baseline in the model",
      "Declared action: treat low-frequency magnetics as outside an RF sweep's scope",
    ],
  },
  {
    code: "W-AEROGEL-MUON",
    label: "Cosmic-ray muon scattering modulation",
    materials: [
      "Graded tungsten and aerogel micro-lattice printed into the heat sink",
      "PMN-PT actuator compressing the lattice from 2.7 to 8.5 g/cm\u00b3",
    ],
    signal: ["Multiple Coulomb scattering shifts from 2 mrad to 12 mrad standard deviation", "500 bps density shift keying"],
    exfil: ["Density states encode bits into the muon scattering distribution", "Muon tomographer on a rooftop or balcony within 50 m"],
    firmware: ["Trojan drives the actuator; an HF vial fractures on disassembly"],
    range: "rooftop or balcony line of sight within 50 m",
    receiver: "scintillator or drift-chamber muon tracker",
    exercise: [
      "Declared action: record a declared muon flux baseline in the exercise model",
      "Declared action: treat particle channels as out of scope for RF and acoustic sweeps",
    ],
  },
  {
    code: "WSE2-VALLEY",
    label: "Valleytronic / circularly polarized emission",
    materials: [
      "CVD WSe\u2082 monolayer transferred onto the controller die",
      "Chiral plasmonic gold nanodisk metasurface enhancing valley-selective emission 50-fold",
    ],
    signal: ["Valley splitting 0.5 meV; circular polarization degree 85%", "200 fs valley coherence at room temperature"],
    exfil: ["532 nm pump, 750 nm \u03c3+/ \u03c3\u2212 emission through the housing", "Circular polarimeter in a vehicle or neighbouring building"],
    firmware: ["Split-gate FET driven by firmware; a xylene capsule dissolves the monolayer on opening"],
    range: "external line of sight through window glass",
    receiver: "quarter-wave plate, polarizer and photodetector",
    exercise: [
      "Declared action: record a declared optical polarization baseline in the model",
      "Declared action: treat linear polarizers as insufficient for the declared channel",
    ],
  },
  {
    code: "XE129-SERF",
    label: "Hyperpolarized nuclear spin release",
    materials: [
      "Micro-fluidic \u00b9\u00b2\u2079Xe cavity in the silicon interposer behind a nanoporous alumina membrane",
      "Rb/Cs coating pumped at 795 nm for spin-exchange optical pumping",
    ],
    signal: ["30% nuclear spin polarization; T1 of 45 minutes in the membrane", "Released gas dilutes to roughly 1 ppt in room air"],
    exfil: ["RF-encoded spin state diffuses into the HVAC airstream", "SERF atomic magnetometer downwind of the exhaust"],
    firmware: ["Trojan drives a micro-coil at the 11.7 MHz Larmor frequency; SF\u2086 quenches the spin on opening"],
    range: "downwind of the HVAC exhaust, no line of sight",
    receiver: "spin-exchange relaxation-free magnetometer",
    exercise: [
      "Declared action: log a declared noble-gas baseline at the exhaust in the model",
      "Declared action: treat air handling as the declared transport path",
    ],
  },
  {
    code: "XE-SONOLUM",
    label: "Sonoluminescence via acoustic cavitation",
    materials: [
      "Perfluorinated polyether TIM seeded with 5 \u00b5m xenon microbubbles",
      "Conical nucleation pits etched under the copper spreader with a hydrophobic silane coat",
    ],
    signal: ["1.2 MHz drive at the Minnaert resonance of the bubbles", "5,000 K collapse producing a ~100 ps broadband flash"],
    exfil: ["100 kbps on-off keying of the acoustic drive", "SPAD array or photomultiplier within 100 m"],
    firmware: ["Trojan keys the PZT ring driver; a Nitinol valve depressurizes the chamber on opening"],
    range: "external line of sight, up to 100 m",
    receiver: "single-photon avalanche diode array",
    exercise: [
      "Declared action: log a declared UV flash baseline in the exercise model",
      "Declared action: treat UV window film as a declared countermeasure only",
    ],
  },
  {
    code: "SRAL-MECHANO",
    label: "Mechanoluminescent phosphor stress emission",
    materials: [
      "SrAl\u2082O\u2084:Eu,Dy phosphor in a PDMS matrix on a polyimide substrate",
      "PMN-PT stack actuator applying 0.8 MPa cyclic stress to the composite",
    ],
    signal: ["520 nm emission, about 10\u2076 photons per pulse", "2 ms rise, 20 ms decay; 500 bps on-off keying"],
    exfil: ["Isotropic green emission through the plastic housing", "PMT or SPAD with a 520 nm bandpass filter within 200 m"],
    firmware: ["Trojan keys the actuator drive; a tetrahydrofuran capsule dissolves the matrix on opening"],
    range: "external line of sight, up to 200 m",
    receiver: "photomultiplier with a 520 nm filter",
    exercise: [
      "Declared action: record a declared 500 Hz optical baseline in the model",
      "Declared action: treat 520 nm bandstop film as a declared countermeasure only",
    ],
  },
  {
    code: "CNT-BREMS",
    label: "Field-emission X-ray / Bremsstrahlung",
    materials: [
      "Carbon-nanotube field emitter and tungsten target in a sealed 10\u207b\u2077 Torr cavity",
      "Beryllium exit window embedded in the housing; 50 kV supply from the repurposed PD flyback",
    ],
    signal: ["50 keV Bremsstrahlung, about 10 \u00b5Sv/h at 1 m", "100 kbps pulse-width keying of the extraction gate"],
    exfil: ["Modulated beam through walls to an external scintillator", "NaI(Tl) scintillator within 100 m, no line of sight needed"],
    firmware: ["Trojan keys the gate drive; vacuum-integrity zeroization oxidizes the emitters on opening"],
    range: "through standard walls, up to 100 m",
    receiver: "NaI(Tl) scintillator and photomultiplier",
    exercise: [
      "Declared action: log a declared radiation baseline in the exercise model",
      "Declared action: treat the channel as invisible to RF, acoustic and optical sweeps",
    ],
  },
  {
    code: "HF178-ISOMER",
    label: "Triggered gamma emission from a nuclear isomer",
    materials: [
      "0.1 mg \u00b9\u2077\u2078\u1d50\u00b2Hf foil in the interposer, 31-year half-life",
      "On-chip XFEL and dielectric laser accelerator for NEET triggering",
    ],
    signal: ["213, 325 and 426 keV cascade lines", "100 kbps pulse-position keying"],
    exfil: ["Collimated gamma beam through the lead window and walls", "NaI(Tl) scintillator within 100 m"],
    firmware: ["Trojan keys the trigger; a \u00b9\u2070B capsule thermally quenches the isomer on opening"],
    range: "through reinforced concrete, up to 100 m",
    receiver: "NaI(Tl) scintillator with energy discrimination",
    exercise: [
      "Declared action: log a declared gamma baseline in the exercise model",
      "Declared action: treat the declared channel as penetrating all standard shielding",
    ],
  },
  {
    code: "DT-NEUTRON",
    label: "Micro-fusion neutron emission",
    materials: [
      "LiTaO\u2083 pyroelectric crystal driving deuterons into a Ti(D,T) target",
      "Borated polyethylene collimator with an aluminium exit window",
    ],
    signal: ["14.1 MeV neutrons at about 10\u2076 n/s", "10 kbps pulse-width keying of the thermal cycle"],
    exfil: ["Collimated neutron beam through building fabric", "\u2076Li glass or \u00b3He counter within 50 m"],
    firmware: ["Trojan keys the Peltier cycle; tritium venting zeroizes the target on opening"],
    range: "through concrete and steel, up to 50 m",
    receiver: "helium-3 proportional counter array",
    exercise: [
      "Declared action: log a declared neutron baseline in the exercise model",
      "Declared action: treat borated polyethylene as a declared countermeasure only",
    ],
  },
  {
    code: "PPLN-THZ",
    label: "Terahertz difference-frequency generation",
    materials: [
      "Periodically poled lithium niobate ridge waveguide with a 50 \u00b5m domain period",
      "Heterogeneous DFB pumps at 1550 nm and 1560 nm feeding a bow-tie antenna",
    ],
    signal: ["1 THz output at about 10\u207b\u2074 conversion efficiency", "1 Gbps on-off keying of the pump currents"],
    exfil: ["Beam through a float-zone silicon window, water-vapour limited", "Cryogenic bolometer or Schottky detector with line of sight"],
    firmware: ["Trojan keys the DFB drive; an HF capsule dissolves the waveguide on opening"],
    range: "line of sight, roughly 10 m in humid air",
    receiver: "liquid-helium-cooled bolometer",
    exercise: [
      "Declared action: log a declared THz baseline in the exercise model",
      "Declared action: treat metal mesh on the window as a declared countermeasure only",
    ],
  },
  {
    code: "HHG-EUV",
    label: "High-harmonic generation / extreme ultraviolet",
    materials: [
      "Supersonic argon jet from a 10 \u00b5m nozzle in a sealed cavity",
      "100 fs erbium fibre pump at 10 MHz with a grazing-incidence collection mirror",
    ],
    signal: ["Odd harmonics from 10 to 50 eV, peak near 30 eV", "10 Mbps on-off keying of valve and pump"],
    exfil: ["Beam through a silicon nitride window into a purged path", "Grating spectrometer and microchannel plate within 5 m"],
    firmware: ["Trojan keys the valve and pump; argon venting fractures the window on opening"],
    range: "a purged or evacuated path, roughly 5 m",
    receiver: "variable-line-spacing grating and MCP",
    exercise: [
      "Declared action: log a declared EUV baseline in the exercise model",
      "Declared action: treat air absorption as the declared range limit",
    ],
  },
  {
    code: "SR90-BETA",
    label: "Modulated beta emission / Cherenkov readout",
    materials: [
      "\u00b9\u2070Sr/\u00b9\u2070Y source, 2.28 MeV endpoint, behind a beryllium window",
      "Four-electrode electrostatic lens steering the beam through a collimator",
    ],
    signal: ["About 10 pA beam current at the exit window", "1 Mbps on-off keying of the lens voltage"],
    exfil: ["Beam through the window into room air", "Water Cherenkov detector within 1 m of the window"],
    firmware: ["Trojan keys the lens drive; isotope venting zeroizes the source on opening"],
    range: "roughly 1 m of air",
    receiver: "water tank and photomultiplier",
    exercise: [
      "Declared action: log a declared beta baseline in the exercise model",
      "Declared action: treat acrylic shielding as a declared countermeasure only",
    ],
  },
  {
    code: "NA22-POSITRON",
    label: "Modulated positron annihilation gamma",
    materials: [
      "\u00b2\u00b2Na source with a tungsten moderator behind a beryllium window",
      "Five-electrode positron lens steering onto a gold annihilation target",
    ],
    signal: ["545 keV endpoint positrons moderated to about 3 eV", "511 keV annihilation line, 1 Mbps on-off keying"],
    exfil: ["Monoenergetic 511 keV beam through the lead window and walls", "NaI(Tl) scintillator within 50 m"],
    firmware: ["Trojan keys the lens drive; isotope venting zeroizes the source on opening"],
    range: "through concrete, up to 50 m",
    receiver: "NaI(Tl) scintillator with a 511 keV window",
    exercise: [
      "Declared action: log a declared 511 keV baseline in the exercise model",
      "Declared action: treat lead-lined drywall as a declared countermeasure only",
    ],
  },
];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const pad = (value) => String(value).padStart(2, "0");

function stamp(date) {
  return `${pad(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** The reporting window that contains `now`: a live 12-hour UTC block. */
function windowFor(now) {
  const date = new Date(now);
  const early = date.getUTCHours() < 12;
  return `${stamp(date)} ${early ? "0000Z" : "1200Z"} \u2013 ${stamp(date)} ${early ? "1200Z" : "2400Z"}`;
}

export function vectorFor(office) {
  return VECTORS[office.index % VECTORS.length];
}

export function addendumFor(office, scope = office.scope ?? "DOMESTIC") {
  return (scope === "INTERNATIONAL" ? INTL_ADDENDUM_START : DOMESTIC_ADDENDUM_START) + office.index;
}

/** Declared unit count: deterministic per office, 36-60, always even. */
export function unitsFor(office) {
  const seed = h256(`dossier-units|${office.id}`);
  return 36 + (parseInt(seed.slice(0, 4), 16) % 13) * 2;
}

const LIVE_NOTE =
  "Only the live gate block is measured. Every material, signal, intercept and directive line comes from the supplied exercise narrative, is unvalidated, and is not a finding about any office, device or person.";

function declaredBlock(office, vector, units) {
  return {
    vector: { code: vector.code, label: vector.label },
    audited_units: units,
    protocol: PROTOCOL,
    declared_passes: 0,
    declared_failures: units,
    verdict: "ZERO PASSED \u2014 DECLARED P1 TIER-1",
    sections: [
      { key: "A", title: "Materials science & substrate", points: vector.materials },
      { key: "B", title: "Signal integrity", points: vector.signal },
      { key: "C", title: "Exfiltration mechanics", points: vector.exfil },
      { key: "D", title: "Firmware & hardware kill-switch", points: vector.firmware },
    ],
    impact: [
      `Declared intercept geometry: ${vector.range}.`,
      `Declared receiver: ${vector.receiver}.`,
      "Declared supply-chain assessment: the narrative places the modification at fabrication, before assembly.",
      "No part of this assessment was performed by this desk and no site was contacted.",
    ],
    directives: [
      ...vector.exercise,
      "Real: clear the sealed advisory above by its KEV due date; the gate re-runs every 3 s tick.",
    ],
  };
}

/**
 * Build the dossier rows. Kept separate from `dossier()` so the index endpoint
 * and the per-office endpoint derive from exactly the same mesh snapshot.
 */
export function dossierRow(node, entry) {
  const office = entry ? entry.office : OFFICES.find((row) => row.id === node.office_id);
  const scope = entry ? entry.scope : "DOMESTIC";
  const vector = vectorFor(office);
  return {
    office_id: node.office_id,
    scope,
    station: node.station,
    region: node.region,
    addendum: addendumFor(office, scope),
    vector_code: vector.code,
    vector_label: vector.label,
    audited_units: unitsFor(office),
    state: node.state,
    cve: node.packet.cve_id,
    status: node.disposition ? node.disposition.status : null,
    score: node.score,
    band: node.band,
  };
}

const ENTRIES = [
  ...OFFICES.map((office) => ({ office, list: OFFICES, scope: "DOMESTIC" })),
  ...POSTS.map((office) => ({ office, list: POSTS, scope: "INTERNATIONAL" })),
];

export function dossierEntry(id) {
  return ENTRIES.find((entry) => entry.office.id === String(id).toUpperCase()) ?? null;
}

export async function dossierIndex(now = Date.now(), scope = "DOMESTIC") {
  const entries = ENTRIES.filter((entry) => entry.scope === scope);
  const list = scope === "INTERNATIONAL" ? POSTS : OFFICES;
  const snapshot = await mesh(now, list);
  return {
    dossier_version: DOSSIER_VERSION,
    scope,
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    profile_basis: snapshot.profile_basis,
    count: entries.length,
    format:
      "supplied addendum template plus an industry-standards forensic suite: header, audit parameters, deep dive, workflow, measurement set, standards and controls, custody and uncertainty, impact, directives",
    note: LIVE_NOTE,
    offices: entries.map((entry) =>
      dossierRow(snapshot.nodes.find((node) => node.office_id === entry.office.id), entry),
    ),
  };
}

export async function dossier(id, now = Date.now()) {
  const entry = dossierEntry(id);
  if (!entry) return null;
  const { office, list, scope } = entry;
  const snapshot = await mesh(now, list);
  const node = snapshot.nodes.find((row) => row.office_id === id);
  if (!node) return null;
  const vector = vectorFor(office);
  const units = unitsFor(office);
  const forensic = forensicSuite(office, vector, units, now);
  const isIntl = scope === "INTERNATIONAL";
  const label = isIntl ? `INTERNATIONAL POST ${office.index + 1}` : `FIELD OFFICE ${office.index + 1}`;
  const callsign = isIntl ? `${office.city.toUpperCase()} LEGAT` : `${office.city.toUpperCase()} STATION`;
  const route = isIntl ? `LEGAT-${office.index + 1}` : `DO-STATION-${office.index + 1}`;
  const quarantine = snapshot.quarantine.find((entry) => entry.office_id === id) ?? null;
  const dataAsOf = stamp(new Date(now));

  return {
    dossier_version: DOSSIER_VERSION,
    scope,
    generated_at: snapshot.generated_at,
    seq: snapshot.transport.seq,
    office_id: office.id,
    station: office.station,
    region: office.region,
    country: office.country ?? null,
    profile_basis: snapshot.profile_basis,
    vector_count: VECTORS.length,
    header: {
      addendum: addendumFor(office, scope),
      declared_marking: "TOP SECRET//SCI//NOFORN//ORCON//SPECIAL-HANDLE",
      marking_note:
        "Supplied exercise marking, reproduced only as the narrative's label. This page is public and carries no government classification.",
      distribution: `IR / CI / OCIO / ${route} (EYES ONLY \u2014 declared exercise routing)`,
      priority: "P1 (CRITICAL) \u2014 declared",
      window: windowFor(now),
      subject: `ADDENDUM ${addendumFor(office, scope)} \u2014 ${label} (${office.id}) "${callsign}" \u2014 DECLARED EXERCISE DOSSIER \u2014 DATA AS OF ${dataAsOf}`,
      data_as_of: dataAsOf,
      format_note:
        "Section order follows the supplied addenda, extended with an industry-standards forensic suite (sections 3-6). The live gate is measured; the declared half is exercise narrative.",
    },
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
    declared: declaredBlock(office, vector, units),
    forensic,
    disclaimer: snapshot.disclaimer,
    note: LIVE_NOTE,
  };
}
