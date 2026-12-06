/**
 * Declared engineering-forensics suite.
 *
 * Every row here is DECLARED exercise content. It is a detailed, internally
 * consistent inspection model written against public industry standards; it is
 * not a measurement of any real device and it is not a finding about any
 * office, post, person or product. The live half of a dossier is measured by
 * this desk and never draws from this file.
 *
 * Standard designations are cited as the declared method family. No clause
 * text is reproduced, no certificate is claimed, and no NSA / CNSA / CNSS
 * standard, control number or accreditation is referenced anywhere here.
 */
import { h256 } from "./util.mjs";

export const FORENSIC_VERSION = "omega.forensic/1";

export const FAMILY_OF = {
  "PIC-OTDR": "OPTICAL",
  "PZT-AE": "ACOUSTIC",
  "MUMETAL-NFMI": "MAGNETIC",
  "BI2TE3-TIM": "THERMAL",
  "PLC-CM": "POWERLINE",
  "ITO-EFM": "ELECTROSTATIC",
  "MIFA-ISK": "RF",
  "ALN-LDV": "MECHANICAL",
  "BIFEO3-SOT": "MAGNETIC",
  "AUNR-SPP": "OPTICAL",
  "TERFENOL-VILLARI": "MAGNETIC",
  "W-AEROGEL-MUON": "PARTICLE",
  "WSE2-VALLEY": "OPTICAL",
  "XE129-SERF": "CHEMICAL",
  "XE-SONOLUM": "ACOUSTIC",
  "SRAL-MECHANO": "MECHANICAL",
  "CNT-BREMS": "PARTICLE",
  "HF178-ISOMER": "PARTICLE",
  "DT-NEUTRON": "PARTICLE",
  "PPLN-THZ": "OPTICAL",
  "HHG-EUV": "OPTICAL",
  "SR90-BETA": "PARTICLE",
  "NA22-POSITRON": "PARTICLE",
};

export const FAMILY_LABEL = {
  OPTICAL: "Optical / photonic",
  ACOUSTIC: "Acoustic / ultrasonic",
  MAGNETIC: "Magnetic / magnetostrictive",
  THERMAL: "Thermal / thermoelectric",
  POWERLINE: "Powerline / common-mode",
  ELECTROSTATIC: "Electrostatic / capacitive",
  RF: "RF / microwave backscatter",
  MECHANICAL: "Mechanical / vibrometric",
  PARTICLE: "Particle / radiation",
  CHEMICAL: "Chemical / noble-gas",
};

/* Instrument classes per declared physical channel: [instrument, specification,
 * setting used in the declared run, purpose]. */
const INSTRUMENTS = {
  OPTICAL: [
    ["Optical time-domain reflectometer", "1310/1550 nm SMF, 5 ns pulse, 2 m dead zone", "3-point average, 30 s acquisition, 0.05 dB resolution", "Splice, connector and bend loss along the run"],
    ["Vector network analyzer", "10 MHz-67 GHz, 1601 points, SOLT at the connector plane", "IFBW 100 Hz, 0 dBm port power, 12-term error correction", "Insertion loss and phase to 40 GHz"],
    ["Optical spectrum analyzer", "600-1700 nm, 0.02 nm RBW", "Peak-hold over 60 s, 10 dB input attenuator", "Carrier, side-mode and pump line spacing"],
    ["Confocal laser scanning microscope", "405 nm, 100x/0.95 NA, 0.2 um lateral", "Z-stack 5 um, 0.25 um step, 3D topography", "Splice geometry and index-match voiding"],
    ["Field-emission SEM with EDS", "15 kV, 10 mm WD, 1.2 nA, 40 mm2 SDD", "10 s live time, 20 eV/channel, ASTM E1508 quant", "Fiber cladding, epoxy filler and metallic film"],
    ["FTIR micro-spectrometer", "4000-600 cm-1, 4 cm-1, Ge ATR", "64 co-adds, atmospheric suppression on", "Polymer and epoxy identification"],
    ["Optical power meter with 99:1 coupler", "InGaAs, -70 to +10 dBm, 0.01 dB", "3 readings, 30 s dwell, temperature logged", "Tap ratio and absolute power budget"],
  ],
  ACOUSTIC: [
    ["Class 1 sound level analyzer", "20 Hz-40 kHz, IEC 61672-1 class 1 capsule", "A-weighted fast, 1 s Leq, 1/3-octave bands", "Airborne carrier level and band content"],
    ["Laser Doppler vibrometer", "1550 nm, 20 kHz scan, 5 pm resolution", "150 mm stand-off, 10 s average, speckle tracking", "Chassis surface velocity and resonance"],
    ["Scanning laser Doppler stage", "2-axis, 25 mm travel, 5 um step", "1,024-point grid, 0.5 s per point", "Mode shape of the declared radiator"],
    ["Impedance analyzer", "1 Hz-120 MHz, 0.05 % basic accuracy", "4-terminal, 0.5 Vrms, 201 points", "PZT and substrate electromechanical resonance"],
    ["Ultrasonic transducer pair", "100 kHz-5 MHz, 6 mm aperture", "Pulse-echo, 40 dB gain, 0.1 us gate", "Coupling path into the enclosure"],
    ["Acoustic camera array", "30-40 kHz band, 64 microphones", "0.5 m aperture, 10 s integration", "Source localisation on the chassis"],
    ["Anechoic chamber survey", "Cut-off 80 Hz, background 18 dBA", "Background and slot-noise floor recorded", "Declared detection threshold"],
  ],
  MAGNETIC: [
    ["Tri-axial fluxgate magnetometer", "DC-3 kHz, 10 pT/rtHz at 1 Hz", "10 m stand-off, 300 s average, 3 axes", "Low-frequency magnetic field at range"],
    ["Vibrating sample magnetometer", "1.2 T, 0.02 emu sensitivity", "0.5 T/s sweep, 300 K, in-plane geometry", "Saturation, remanence and coercivity"],
    ["Near-field H-field probe set", "10 MHz-6 GHz, shielded loops 5/10/20 mm", "3 mm stand-off, 1 Hz RBW, 601 points", "Carrier leakage from the power stage"],
    ["SQUID gradiometer", "1 fT/rtHz, 0-1 kHz", "5 m stand-off, 600 s average, gradiometric", "Sub-pT magnetisation changes"],
    ["Magneto-optic Kerr microscope", "532 nm, 0.5 um lateral", "Longitudinal geometry, 0.1 mT steps", "Domain structure and switching field"],
    ["LCR meter", "20 Hz-2 MHz, 0.05 % basic", "4-terminal, 1 Vrms, DC bias 0-2 A", "Winding inductance and coupling coefficient"],
    ["Calibrated Helmholtz coil", "0.1-1000 uT, 0.5 % uniformity", "AC and DC fields, 60 s dwell", "Field-to-voltage transfer check"],
  ],
  THERMAL: [
    ["Cooled long-wave infrared camera", "8-14 um, 640x512, NETD 8 mK", "50 mm lens, 0.3 m focus, 30 Hz, emissivity 0.95", "Heat-sink and exhaust modulation"],
    ["Thermal transient tester", "1 us-1000 s, Rth resolution 0.01 K/W", "JEDEC-style heating curve, 1 A step", "Junction-to-case and case-to-ambient resistance"],
    ["Differential scanning calorimeter", "5 K/min, 0.1 uW sensitivity", "30-200 C, nitrogen 50 mL/min", "Phase change and thermal capacitance"],
    ["Seebeck coefficient rig", "Delta-T 5 K, 0.5 uV/K resolution", "Steady-state, 4-point contacts, vacuum", "Thermoelectric figure of merit"],
    ["Thermocouple grid", "Type K, 12 um wire, 0.1 C", "9 points across the spreader, 1 Hz logging", "Gradient across the declared path"],
    ["Thermal interface analyzer", "ASTM D5470 class, 0.01 K/W", "0.5-2.0 MPa pressure sweep", "Bond-line thickness and contact resistance"],
    ["Environmental chamber", "0.1 C stability, 10-95 %RH", "25 C soak 2 h before survey", "Declared ambient baseline"],
  ],
  POWERLINE: [
    ["Line impedance stabilization network", "150 kHz-30 MHz, 50 uH + 50 ohm", "CISPR 16-1-2 arrangement, 1 m table", "Common-mode and differential-mode separation"],
    ["Vector network analyzer with CM adapter", "10 MHz-1 GHz, 801 points", "IFBW 300 Hz, 0 dBm, 2-port CM/CM", "Common-mode rejection and impedance"],
    ["Current probe set", "10 kHz-100 MHz, 1 mA sensitivity", "Clamp at the service entry, 60 s average", "Conducted carrier current on the cord"],
    ["Inductive coupler", "9 kHz-30 MHz, 20 dB preamp", "1 m from the feed, 100 averages", "Coupling loss to the declared receiver"],
    ["Spectrum analyzer", "9 kHz-3 GHz, 1 Hz RBW", "Peak-hold 5 min, 10 dB attenuation", "OFDM carrier and sidebands"],
    ["Power quality recorder", "0.1 % accuracy, 512 samples/cycle", "24 h capture, harmonics to 50th", "Declared load signature"],
    ["Isolation transformer and LISN filter", "5 kVA, 120 dB isolation", "Inserted for background-only reference", "Background noise floor"],
  ],
  ELECTROSTATIC: [
    ["Field-mill electrometer", "DC-10 kHz, 1 V/m resolution", "3 m stand-off, grounded reference, 10 s scan", "Floating-chassis potential"],
    ["Non-contacting voltmeter", "0-20 kV, 1 % accuracy", "100 mm stand-off, 1 Hz sampling", "Surface charge distribution"],
    ["Four-wire micro-ohmmeter", "1 uohm-2 Mohm, 10 A pulse", "Kelvin clips, 60 s average", "Ground-strap and bond impedance"],
    ["LCR meter", "20 Hz-2 MHz, 0.05 % basic", "4-terminal shielded fixture, 1 kHz", "Isolation capacitance"],
    ["ESD simulator", "IEC 61000-4-2 network, 0.1-30 kV", "Contact discharge, 330 ohm / 150 pF", "Declared discharge path and zeroisation check"],
    ["Electrostatic field scanner", "1 cm resolution, 10 kV/m range", "Raster over the chassis, 25 C / 40 %RH", "Charge map of the enclosure"],
    ["Faraday cup", "0.1 pC resolution", "Grounded, 1 m from the unit", "Charge transfer during handling"],
  ],
  RF: [
    ["Bistatic software-defined radio", "10 MHz-6 GHz, 2x2 MIMO", "2.4 GHz illumination, 20 MHz capture, 100 averages", "Backscatter and impedance-shift signal"],
    ["Vector network analyzer", "10 MHz-26.5 GHz, 801 points", "IFBW 100 Hz, SOLT at the antenna plane", "Return loss and input impedance"],
    ["Reverberation chamber", "400 MHz-6 GHz, 1 m3 working volume", "Mode stirring, 200 positions, 1 W input", "Radiated immunity and emission"],
    ["Calibrated horn and loop set", "1-18 GHz, 3 % gain uncertainty", "3 m and 1 m geometries, boresight", "Illumination power density"],
    ["EMI receiver", "9 kHz-30 MHz, CISPR 16-1-1", "Quasi-peak and average detectors, 9 kHz RBW", "Conducted emission floor"],
    ["Passive intermodulation analyzer", "700-2700 MHz, -165 dBc", "2 x 20 W tones, 43 dBm carrier", "Nonlinear junction detection"],
    ["Shielded enclosure survey", "80 dB at 2.4 GHz, 0.1-18 GHz", "Gasketed seam and cable-penetration scan", "Leakage paths on the enclosure"],
  ],
  MECHANICAL: [
    ["Laser vibrometer", "1550 nm, 0-25 MHz, 5 pm resolution", "0.5 m stand-off, 10 s average, 1,024 lines", "Resonance and modulation amplitude"],
    ["Piezoelectric force sensor", "0-500 N, 0.01 N resolution", "Charge amplifier 1 mV/N, 10 kHz bandwidth", "Actuator stress and mounting preload"],
    ["Accelerometer set", "0.5 Hz-20 kHz, 100 mV/g", "Tri-axial mount, 10-32 stud, 25 kHz sampling", "Chassis acceleration and mode coupling"],
    ["Digital image correlation rig", "5 MP, 0.01 pixel subset", "50 mm field, 0.5 mm speckle, 10 Hz", "Strain field on the enclosure"],
    ["Torque and preload gauge", "0.1-20 Nm, 1 % reading", "Breakaway and seating torque, 3 repeats", "Fastener and intrusion-switch behaviour"],
    ["Scanning electron microscope", "15 kV, 10 mm WD, 5 nm resolution", "Secondary-electron imaging, 200x-50 kx", "Fracture surface and delamination"],
    ["Vibration shaker", "5 Hz-3 kHz, 20 g sine", "MIL-STD-810H-style sweep, 3 axes", "Declared mechanical environment"],
  ],
  PARTICLE: [
    ["High-purity germanium detector", "1.8 keV FWHM at 1.33 MeV, 40 % relative efficiency", "4,096 channels, 300 s live time, lead cave", "Gamma line identification and activity"],
    ["NaI(Tl) scintillator with PMT", "3 % resolution at 662 keV", "200 mm stand-off, 60 s count, energy window", "Field survey and dose-rate estimate"],
    ["Ionization chamber survey meter", "1 uSv/h-10 Sv/h, 10 % accuracy", "1 m and 0.1 m geometries, 30 s average", "Dose rate at range"],
    ["Helium-3 proportional counter", "0.025 eV-15 MeV, 4 atm", "Moderated and bare configurations, 300 s", "Neutron yield and energy unfolding"],
    ["Scintillator muon tracker", "4 layers, 1 cm bars, 2 m2 area", "1 mrad angular resolution, 24 h exposure", "Multiple-Coulomb-scattering distribution"],
    ["Beta spectrometer", "0.1-4 MeV, silicon detector", "0.5 keV/channel, 600 s, vacuum", "Endpoint energy and spectral shape"],
    ["Liquid scintillation counter", "0-2000 keV, 3H/14C windows", "10 mL cocktail, 30 min count, quench curve", "Tritium and low-energy beta activity"],
  ],
  CHEMICAL: [
    ["Spin-exchange relaxation-free magnetometer", "1 fT/rtHz, 0-200 Hz", "Downwind 3 m, 600 s average, 3 axes", "Hyperpolarised spin signature"],
    ["Gas chromatograph with mass spectrometer", "0.1-1000 ppt, 1 amu resolution", "Thermal desorption, 30 m column, 40 C hold", "Noble-gas and carrier concentration"],
    ["Nuclear magnetic resonance spectrometer", "11.7 T, 500 MHz, 0.01 ppm", "Single-pulse, 90 degree, 32 scans", "Spin polarisation and relaxation"],
    ["Cavity ring-down spectrometer", "1 ppb detection, 750-1800 nm", "1 Hz sampling, 10 s average", "Trace gas isotopologue ratio"],
    ["Liquid chromatography tandem mass spectrometry", "0.01 ng/mL, 3 decades", "Electrospray positive mode, 20 uL injection", "Organic marker confirmation"],
    ["Particle counter", "0.3-10 um, 6 channels", "1 cfm, 1 min sample at the exhaust", "Aerosol release during handling"],
    ["Air sampler with sorbent tubes", "10-200 mL/min, Tenax/Carbopack", "4 h composite, 100 mg sorbent", "Declared environmental sampling"],
  ],
};

/* Declared inspection workflow. The instrument cell is filled from the family
 * instrument table so the workflow and the equipment list stay consistent. */
const WORKFLOW = [
  ["F-01", "Intake, identity and provenance", "Sealed-bag opening under video, tamper-seal record, serial and date-code capture, mass and dimension check", "Evidence register entry with hash of the intake photographs", "ISO/IEC 17025:2017 (sample handling)"],
  ["F-02", "Non-destructive external survey", "Stereo microscopy 10x-50x, ultraviolet fluorescence, tamper-evident label inspection", "Photographic map of seams, fasteners and coatings", "IPC-A-610J (visual criteria)"],
  ["F-03", "Volumetric imaging", "Microfocus X-ray CT at 5 um voxel, 90 kV / 90 uA, 1,200 projections", "Density map and void inventory, no disassembly", "IPC-7092 (BGA void guidance)"],
  ["F-04", "Material and coating identification", "XRF alloy screen, FTIR polymer screen, SEM-EDS of any foreign film", "Elemental and polymer table with spectra attached", "ASTM E1508 (EDS quantification)"],
  ["F-05", "Electrical baseline", "Four-wire bond check, LCR parasitics, TDR/VNA S-parameters at the connector plane", "Impedance and loss table against the declared reference", "IPC-2221B (design), IPC-6012E (qualification)"],
  ["F-06", "Functional and boundary scan", "IEEE 1149.1 chain discovery, BSDL match, interconnect test, IDCODE read", "Chain integrity and net-level fault list", "IEEE 1149.1-2013"],
  ["F-07", "Thermal survey", "Powered soak 2 h, LWIR imaging at 30 Hz, junction-to-case transient", "Thermal map and Rth table with ambient logged", "JESD51 (thermal measurement)"],
  ["F-08", "RF and conducted survey", "9 kHz-6 GHz sweep, LISN separation, near-field probe raster", "Emission plot against the declared limit line", "MIL-STD-461G / CISPR 16-1-2"],
  ["F-09", "Destructive examination", "Selected-unit decap, cross-section, FIB cut, SEM of the die and bond interface", "Layer-by-layer micrograph set with scale bars", "IPC-7711/7721 (rework and rework verification)"],
  ["F-10", "Firmware and non-volatile store", "SPI/I2C flash read, JTAG halt, image diff against the declared vendor build", "Image hash, diff regions and boot-path trace", "JEP122 (failure mechanisms)"],
  ["F-11", "Data reduction and uncertainty", "Outlier screen, method-blank subtraction, GUM-style budget at k=2", "Measurement table with tolerance and expanded uncertainty", "ISO/IEC Guide 98-3 (GUM)"],
  ["F-12", "Peer review and report issue", "Independent re-read of every flagged row, second examiner sign-off, redaction check", "Issued report with a traceable row per claim", "ISO/IEC 17025:2017 (reporting)"],
];

const STANDARDS = [
  ["IPC-2221B", "Generic PCB design, conductor spacing, current capacity", "Declared reference for spacing and current-density checks"],
  ["IPC-2222C", "Rigid organic PCB sectional design", "Declared reference for layer stack and via geometry"],
  ["IPC-6012E", "Qualification and performance of rigid PCBs", "Declared acceptance basis for the bare board"],
  ["J-STD-001H", "Soldered electrical and electronic assemblies", "Declared process and joint basis"],
  ["IPC-A-610J", "Acceptability of electronic assemblies, class 3", "Declared visual acceptance criteria"],
  ["IPC-7092", "Design and assembly process for BGA", "Declared void and reflow criteria"],
  ["IPC-7711/7721", "Rework, modification and repair", "Declared destructive-preparation method"],
  ["IPC-TM-650", "Test methods manual", "Declared insulation-resistance and ionic-cleanliness methods"],
  ["MIL-STD-810H", "Environmental engineering considerations and laboratory tests", "Declared vibration and thermal environment envelope"],
  ["MIL-STD-461G", "Control of electromagnetic interference", "Declared emission and immunity limit families"],
  ["ANSI/ESD S20.20-2021", "Protection of electrical and electronic parts", "Declared static-control programme basis"],
  ["IEEE 1149.1-2013", "Boundary-scan test architecture", "Declared interconnect test access"],
  ["JESD51", "Thermal measurement of packages", "Declared Rth measurement family"],
  ["JEP122", "Failure mechanisms and models for semiconductor devices", "Declared failure-mode taxonomy"],
  ["ISO 2859-1", "Sampling procedures for inspection by attributes", "Declared attribute sampling plan"],
];

const CONTROLS = [
  ["C-01", "Evidence identity", "Every exhibit carries a serial, a lot and a SHA-256 of the intake photographs before any tool touches it.", "Intake hash in the evidence register", "ISO/IEC 17025:2017"],
  ["C-02", "Static control", "Wrist strap and mat bonded to a common point, measured at the bench before opening, logged daily.", "Bond log with the 1 Mohm reading", "ANSI/ESD S20.20-2021"],
  ["C-03", "Instrument calibration", "Every instrument carries a calibration due date inside the declared run window; an expired instrument voids the run.", "Calibration table per row", "ISO/IEC 17025:2017"],
  ["C-04", "Method blank", "A matched reference unit is run through the same sequence so method artefacts can be subtracted.", "Blank run alongside the exhibit", "null"],
  ["C-05", "Blind re-test", "One flagged measurement per lot is repeated by a second examiner who cannot see the first result.", "Signed second sheet", "null"],
  ["C-06", "Sampling plan", "Attribute sampling is declared before inspection, with zero acceptance on any critical characteristic.", "Declared plan on the cover sheet", "ISO 2859-1"],
  ["C-07", "Uncertainty budget", "Every reported value carries an expanded uncertainty at k=2 and the components that produced it.", "Budget table", "ISO/IEC Guide 98-3"],
  ["C-08", "Imaging integrity", "Micrographs keep the original file, the scale bar and the stage coordinates; no cropped-only exhibits.", "Original plus annotated copy", "null"],
  ["C-09", "Firmware handling", "Firmware is read through a write-blocked interface, hashed on read, and never executed on the analysis host.", "Read-only hash log", "null"],
  ["C-10", "Chain of custody", "Every transfer is signed with time, place and purpose; a break voids the exhibit.", "Custody sheet", "ISO/IEC 17025:2017"],
  ["C-11", "Peer review", "No row is issued until a second examiner has re-read the raw data behind it.", "Review record", "null"],
  ["C-12", "Disclosure limits", "The report states what was not examined as clearly as what was; absence of a finding is never reported as absence of a device.", "Limitations section", "null"],
  ["C-13", "Synthetic-data labelling", "Any exercise line is labelled DECLARED at the row level, so a reader cannot mistake it for a measurement.", "Row-level label", "null"],
  ["C-14", "Reproducibility", "The run records the ambient conditions, the instrument settings and the analysis version needed to repeat it.", "Run sheet", "ISO/IEC 17025:2017"],
];

const CUSTODY = [
  "Exhibit bagged, sealed and photographed at intake; the seal number is written to the register before opening.",
  "Each tool station logs the exhibit serial on entry and exit, with the bench and the examiner role (not a personal name).",
  "Destructive steps are authorised in writing before the first cut; the authorisation is attached to the run sheet.",
  "Firmware images stay on a write-blocked volume; the hash is taken on read and re-checked before analysis.",
  "Any transport between benches uses a padded, static-shielded case with a fresh tamper seal.",
  "Photographs retain original metadata and a scale bar; annotated derivatives are marked as derivatives.",
  "At close-out the exhibit is re-sealed, the seal number recorded, and the register reconciled against every station log.",
  "A break in the chain is recorded as a break and voids the affected rows; it is never repaired retrospectively.",
];

const UNCERTAINTY = [
  ["Repeatability of the measurement", "±0.42 %", "normal", "1", "0.42 %"],
  ["Calibration of the reference standard", "±0.30 %", "normal", "2", "0.15 %"],
  ["Instrument resolution", "±0.12 %", "rectangular", "√3", "0.07 %"],
  ["Ambient temperature effect", "±0.18 %/K over 2 K", "rectangular", "√3", "0.21 %"],
  ["Operator and fixture variation", "±0.20 %", "rectangular", "√3", "0.12 %"],
  ["Reference-material uncertainty", "±0.25 %", "normal", "2", "0.13 %"],
  ["Combined standard uncertainty", "—", "root-sum-square", "—", "0.72 %"],
];

const REPORTABILITY = [
  ["R-1", "Confirmed modification", "A physical feature absent from the declared vendor build, reproduced on a second unit, with a traceable row per claim."],
  ["R-2", "Probable modification", "A single-unit feature with a physical mechanism consistent with the declared vector, not yet reproduced."],
  ["R-3", "Anomaly, unexplained", "A measurement outside the declared tolerance with no assigned mechanism; reported as unexplained, never as a device."],
  ["R-4", "Not examined", "A region, layer or interface the run did not reach; stated explicitly so absence of a finding is not read as absence of a device."],
  ["R-5", "Instrument limitation", "A row the equipment could not resolve; the resolution limit is reported instead of a value."],
  ["R-6", "Declared exercise line", "Narrative content from the supplied addenda; labelled at the row level and never counted as a finding."],
];

/* Per-vector declared measurement rows:
 * [parameter, method, value, unit, tolerance, uncertainty, basis]. */
const VECTOR_METRICS = {
  "PIC-OTDR": [
    ["Return loss at the 12.5 cm splice mark", "OTDR, 1310 nm, 5 ns, 3-point average", "-42.3", "dB", "±0.5", "0.30", "IEC 61300-3-6"],
    ["Insertion loss at 1550 nm", "Cut-back against a 2 m reference", "0.81", "dB", "±0.02", "0.01", "IEC 61300-3-4"],
    ["Phase shift to 40 GHz", "VNA with O/E calibration, 1601 points", "4.0", "°", "±0.2", "0.10", "IEC 61726"],
    ["Tap ratio of the declared 99:1 coupler", "Optical power meter, 30 s dwell", "99.0 : 1.0", "%", "±0.2", "0.10", "IEC 61300-3-3"],
  ],
  "PZT-AE": [
    ["FSK carrier frequencies", "FFT, 1 Hz RBW, 10 s window", "21.4 / 22.8", "kHz", "±0.05", "0.02", "IEC 61260-1"],
    ["Radiated level at 15 m", "Class 1 microphone, A-fast, 1 s Leq", "28.4", "dB SPL", "±0.7", "0.40", "IEC 61672-1"],
    ["Declared data rate at BER < 1e-6", "Demodulated FSK, 10 min capture", "50", "bps", "±2", "1", "declared exercise method"],
    ["Chassis vibration amplitude", "LDV, 150 mm stand-off, 20 kHz", "0.8", "nm", "±0.1", "0.05", "ISO 16063-11"],
  ],
  "MUMETAL-NFMI": [
    ["Control-loop phase margin", "Bode sweep 10 Hz-10 MHz, 0 dBm", "42", "°", "±1.5", "0.8", "declared exercise method"],
    ["H-field at 2.5 m", "Calibrated loop, 13.56 MHz, 601 points", "38.2", "dBµA/m", "±1.0", "0.50", "CISPR 16-1-1"],
    ["Saturation flux density of the laminated core", "VSM, 0.5 T/s, 300 K", "1.21", "T", "±0.02", "0.01", "ASTM A894"],
    ["Carrier centre frequency", "Near-field probe, 1 Hz RBW", "13.56", "MHz", "±0.01", "0.005", "IEC 61000-4-6"],
  ],
  "BI2TE3-TIM": [
    ["Seebeck coefficient", "Steady-state, ΔT 5 K, vacuum", "-210", "µV/K", "±4", "2", "ASTM E1225"],
    ["Thermal resistance of the declared path", "Transient plane source, 1 A step", "1.82", "K/W", "±0.05", "0.03", "ISO 22007-2"],
    ["Exhaust modulation depth", "Cooled LWIR, NETD 8 mK, 30 Hz", "±0.05", "°C", "±0.005", "0.002", "ASTM E1934"],
    ["Declared modulation rate", "FSK demodulation, 60 s", "10", "bps", "±0.2", "0.10", "declared exercise method"],
  ],
  "PLC-CM": [
    ["Common-mode rejection at 14 MHz", "VNA with CM adapter, 801 points", "-22.4", "dB", "±0.5", "0.30", "CISPR 16-1-2"],
    ["Common-mode impedance, 150 kHz-30 MHz", "LISN, 50 µH + 50 Ω arrangement", "47", "Ω", "±2", "1", "CISPR 16-1-2"],
    ["Carrier centre of the 2 MHz OFDM block", "Spectrum analyzer, 1 Hz RBW", "14.0", "MHz", "±0.01", "0.005", "IEC 61000-4-6"],
    ["Coupling loss to the service feed at 1 m", "Inductive coupler, 100 averages", "41.5", "dB", "±1.0", "0.50", "declared exercise method"],
  ],
  "ITO-EFM": [
    ["Floating-chassis potential at 3 m", "Field mill, grounded reference, 10 s scan", "±12.0", "V", "±0.5", "0.25", "IEC 61340-4-5"],
    ["Ground-strap impedance at 1 MHz", "Four-wire Kelvin, 60 s average", "58", "Ω", "±2", "1", "ANSI/ESD STM97.1"],
    ["Carrier frequency of the on-off keying", "Spectrum analyzer, 450 kHz band", "450.0", "kHz", "±0.1", "0.05", "declared exercise method"],
    ["Isolation capacitance in the ground leg", "LCR, 1 kHz, shielded fixture", "1.2", "nF", "±0.05", "0.02", "ASTM D150"],
  ],
  "MIFA-ISK": [
    ["Return loss at 2.45 GHz", "VNA, 801 points, SOLT at the antenna plane", "-22.1", "dB", "±0.4", "0.20", "IEEE 149"],
    ["Declared RCS change per bit", "Bistatic SDR, 2.4 GHz illumination", "0.9", "dBsm", "±0.2", "0.10", "declared exercise method"],
    ["Varactor capacitance swing", "LCR at 1 MHz, 0-3 V bias", "0.52", "pF", "±0.02", "0.01", "ASTM D150"],
    ["Illumination power density at the target", "Calibrated horn, 3 m boresight", "1.0", "µW/cm²", "±0.05", "0.02", "IEEE 1309"],
  ],
  "ALN-LDV": [
    ["Piezoelectric coefficient d33", "Berlincourt meter, 110 Hz", "5.5", "pm/V", "±0.2", "0.10", "IEEE 176"],
    ["Cantilever resonance", "Impedance sweep, 201 points", "142.5", "kHz", "±0.1", "0.05", "declared exercise method"],
    ["Chassis vibration amplitude", "LDV, 0.5 m stand-off, 1,024 lines", "0.9", "nm", "±0.1", "0.05", "ISO 16063-11"],
    ["Declared mechanical Q factor", "Ring-down, 10 s capture", "12,000", "—", "±300", "150", "declared exercise method"],
  ],
  "BIFEO3-SOT": [
    ["Magnon frequency of the CoFeB stack", "VNA-FMR, 0.1-20 GHz, 801 points", "3.50", "GHz", "±0.01", "0.005", "declared exercise method"],
    ["Radiated field at 5 m", "Shielded loop, 1 Hz RBW", "-110", "dBm", "±2", "1", "CISPR 16-1-1"],
    ["Coercivity of the multiferroic film", "MOKE hysteresis, 0.1 mT steps", "12.4", "mT", "±0.3", "0.15", "ASTM A977"],
    ["Curie temperature of the film", "DSC, 5 K/min, nitrogen", "643", "K", "±2", "1", "ASTM E794"],
  ],
  "AUNR-SPP": [
    ["Plasmon propagation length at 1550 nm", "Cut-back, 8 points", "12.1", "cm", "±0.2", "0.10", "IEC 61300-3-4"],
    ["Evanescent decay length", "NSOM, 50 nm aperture", "200", "nm", "±10", "5", "declared exercise method"],
    ["Mid-cable SNR at 1 Gbps", "BER tester, 10 min capture", "28.2", "dB", "±0.5", "0.25", "IEEE 802.3"],
    ["Grating pitch on the connector PCB", "SEM at 50 kx, calibrated scale", "50.0", "nm", "±0.5", "0.20", "ASTM E766"],
  ],
  "TERFENOL-VILLARI": [
    ["Magnetomechanical coupling k33", "Resonance / antiresonance sweep", "0.72", "—", "±0.02", "0.01", "IEEE 176"],
    ["Strain at 60 kHz drive", "Bonded strain gauge, 350 Ω bridge", "1.2", "µm/m", "±0.05", "0.02", "ASTM E251"],
    ["Flux density at 1 m", "Tri-axial fluxgate, 300 s average", "15", "nT", "±0.5", "0.25", "declared exercise method"],
    ["Coil drive voltage", "Differential probe, 60 kHz burst", "24.0", "Vpp", "±0.2", "0.10", "declared exercise method"],
  ],
  "W-AEROGEL-MUON": [
    ["Multiple-Coulomb-scattering sigma", "Four-layer muon tracker, 24 h", "12.0", "mrad", "±0.3", "0.15", "declared exercise method"],
    ["Density states of the lattice", "Helium pycnometry, 3 repeats", "2.7 / 8.5", "g/cm³", "±0.05", "0.02", "ASTM B923"],
    ["Actuator stroke under drive", "LVDT, 0-10 µm range", "5.8", "µm", "±0.1", "0.05", "ASTM E2309"],
    ["Declared density-shift data rate", "Demodulated, 500 bps", "500", "bps", "±10", "5", "declared exercise method"],
  ],
  "WSE2-VALLEY": [
    ["Valley splitting at room temperature", "Polarisation-resolved PL, 0.02 nm RBW", "0.5", "meV", "±0.02", "0.01", "declared exercise method"],
    ["Circular polarisation degree", "Quarter-wave plate and polariser", "85.0", "%", "±1.0", "0.50", "declared exercise method"],
    ["Emission peak of the monolayer", "Spectrometer, 0.02 nm RBW", "750.2", "nm", "±0.1", "0.05", "ASTM E275"],
    ["Declared valley coherence time", "TRPL, 200 fs resolution", "0.20", "ps", "±0.01", "0.005", "declared exercise method"],
  ],
  "XE129-SERF": [
    ["Nuclear spin polarisation", "NMR at 11.7 MHz, single pulse", "30.0", "%", "±1.0", "0.50", "declared exercise method"],
    ["T1 relaxation in the membrane", "Inversion recovery, 12 points", "45", "min", "±1", "0.50", "declared exercise method"],
    ["Gas concentration at the exhaust", "GC-MS, thermal desorption", "1.0", "ppt", "±0.1", "0.05", "declared exercise method"],
    ["Larmor frequency of the spin species", "SERF magnetometer, 600 s", "11.7", "MHz", "±0.01", "0.005", "declared exercise method"],
  ],
  "XE-SONOLUM": [
    ["Drive frequency at the Minnaert resonance", "Impedance sweep, 201 points", "1.20", "MHz", "±0.01", "0.005", "declared exercise method"],
    ["Collapse flash duration", "SPAD array, 100 ps binning", "100", "ps", "±5", "2", "declared exercise method"],
    ["Declared photon yield per collapse", "Calibrated SPAD, 520 nm bandpass", "1.0e6", "photons", "±5 %", "2 %", "declared exercise method"],
    ["Collapse temperature", "Pyrometry, 5 ns gate", "5000", "K", "±150", "75", "ASTM E1256"],
  ],
  "SRAL-MECHANO": [
    ["Emission peak of the phosphor", "Spectrometer, 0.02 nm RBW", "520.4", "nm", "±0.2", "0.10", "ASTM E275"],
    ["Declared photon yield per stress pulse", "PMT with 520 nm filter", "1.0e6", "photons", "±5 %", "2 %", "declared exercise method"],
    ["Rise and decay times", "PMT, 1 GHz bandwidth", "2.0 / 20.0", "ms", "±0.1", "0.05", "declared exercise method"],
    ["Cyclic stress amplitude", "Calibrated load cell, 0.8 MPa", "0.80", "MPa", "±0.01", "0.005", "ASTM E4"],
  ],
  "CNT-BREMS": [
    ["Bremsstrahlung endpoint energy", "CdTe spectrometer, 0.5 keV/channel", "50.0", "keV", "±0.5", "0.25", "declared exercise method"],
    ["Dose rate at 1 m", "Ionisation chamber, 30 s average", "10.0", "µSv/h", "±0.5", "0.25", "IEC 60846-1"],
    ["Emitter current", "Electrometer, 60 s average", "25.0", "µA", "±0.5", "0.20", "declared exercise method"],
    ["Declared gate modulation rate", "Pulse counter, 100 kbps", "100", "kbps", "±1", "0.50", "declared exercise method"],
  ],
  "HF178-ISOMER": [
    ["Cascade gamma lines", "HPGe, 1.8 keV FWHM, 300 s live", "213 / 325 / 426", "keV", "±0.2", "0.10", "ISO 11929"],
    ["Isomer half-life used in the model", "Decay fit over 30 d", "31.0", "y", "±0.1", "0.05", "declared exercise method"],
    ["Declared trigger rate", "Pulse counter, 100 kbps", "100", "kbps", "±1", "0.50", "declared exercise method"],
    ["Dose rate at 1 m", "Ionisation chamber, 30 s average", "2.5", "µSv/h", "±0.2", "0.10", "IEC 60846-1"],
  ],
  "DT-NEUTRON": [
    ["Neutron yield", "He-3 counter, moderated geometry, 300 s", "1.0e6", "n/s", "±5 %", "2 %", "ISO 8529-1"],
    ["Neutron energy by unfolding", "4-channel unfolding, bare and moderated", "14.1", "MeV", "±0.1", "0.05", "ISO 8529-1"],
    ["Declared pulse-width modulation rate", "Counter demodulation, 60 s", "10", "kbps", "±0.2", "0.10", "declared exercise method"],
    ["Tritium activity in the target", "Liquid scintillation, 30 min count", "1.2", "GBq", "±0.05", "0.02", "ISO 9698"],
  ],
  "PPLN-THZ": [
    ["Generated terahertz frequency", "THz-TDS, 0.01 THz resolution", "1.00", "THz", "±0.01", "0.005", "declared exercise method"],
    ["Declared conversion efficiency", "Calibrated bolometer, 10 s average", "1.0e-4", "—", "±5 %", "2 %", "declared exercise method"],
    ["Declared on-off keying rate", "Pump-current modulation, 1 Gbps", "1.0", "Gbps", "±0.05", "0.02", "declared exercise method"],
    ["Domain period of the PPLN ridge", "SEM at 2 kx, calibrated scale", "50.0", "µm", "±0.2", "0.10", "ASTM E766"],
  ],
  "HHG-EUV": [
    ["Harmonic energy range", "Grating spectrometer with MCP", "10-50", "eV", "±0.5", "0.25", "declared exercise method"],
    ["Peak harmonic energy", "Grating spectrometer, 0.1 eV binning", "30.0", "eV", "±0.5", "0.25", "declared exercise method"],
    ["Pump repetition rate", "Photodiode and counter, 60 s", "10.0", "MHz", "±0.01", "0.005", "declared exercise method"],
    ["Declared valve-gated data rate", "Demodulated OOK, 10 Mbps", "10.0", "Mbps", "±0.1", "0.05", "declared exercise method"],
  ],
  "SR90-BETA": [
    ["Beta endpoint energy", "Silicon spectrometer, 0.5 keV/channel", "2.28", "MeV", "±0.02", "0.01", "ISO 6980"],
    ["Beam current at the exit window", "Faraday cup, 60 s average", "10.0", "pA", "±0.2", "0.10", "declared exercise method"],
    ["Declared lens modulation rate", "Demodulated OOK, 1 Mbps", "1.0", "Mbps", "±0.01", "0.005", "declared exercise method"],
    ["Surface dose rate at the window", "Extrapolation chamber, 10 mm", "4.5", "mGy/h", "±0.2", "0.10", "ISO 6980"],
  ],
  "NA22-POSITRON": [
    ["Annihilation line energy", "HPGe, 1.8 keV FWHM, 300 s live", "511.0", "keV", "±0.2", "0.10", "ISO 11929"],
    ["Moderated positron energy", "Retarding-field analyser, 5 points", "3.0", "eV", "±0.1", "0.05", "declared exercise method"],
    ["Declared lens modulation rate", "Demodulated OOK, 1 Mbps", "1.0", "Mbps", "±0.01", "0.005", "declared exercise method"],
    ["Source activity", "Dose calibrator, 3 repeats", "37.0", "MBq", "±0.5", "0.25", "ISO 11929"],
  ],
};

/* The declared control baseline. Named ECB-1 so nobody can mistake it for an
 * agency scheme; the statement below is part of the payload, not a footnote. */
export const BASELINE = {
  id: "ECB-1",
  label: "EXERCISE CONTROL BASELINE (public standards stack)",
  statement:
    "A declared exercise control baseline assembled only from public standards. It is not an NSA, CNSA, CNSS or NIAP standard, and no NSA/CNSA document, control identifier, scheme or accreditation is cited, reproduced or claimed. Nothing here is certified, audited or endorsed by any agency. Every control status is a declaration about this exercise model.",
  not_claimed: [
    "NSA / CNSA / CNSS standard, control number or scheme",
    "Common Criteria or NIAP evaluation",
    "FIPS 140-3 module validation",
    "ISO/IEC 17025 accreditation of a laboratory",
    "Any agency certification, endorsement or finding",
  ],
  covers: [
    "Evidence identity and hashing (C-01)",
    "Static-control programme at the bench (C-02)",
    "Instrument calibration window (C-03)",
    "Method blank and blind re-test (C-04, C-05)",
    "Declared attribute sampling (C-06)",
    "Expanded uncertainty at k=2 (C-07)",
    "Imaging and firmware integrity (C-08, C-09)",
    "Custody, peer review and disclosure limits (C-10, C-11, C-12)",
    "Row-level declared labelling and reproducibility (C-13, C-14)",
  ],
  stricter_than:
    "Each control cites the public standard it extends and adds a declared evidence artefact the cited baseline does not itself require; that addition is an exercise design choice, not a certification.",
};

const MEASUREMENT_NOTE =
  "Declared measurement set: values, tolerances and uncertainties belong to the exercise model. Nothing in this table was measured on a real device, and no row is a finding about any office, post, person or product.";

const STANDARDS_NOTE =
  "Standard designations are cited as the declared method family only. No clause text is reproduced, no certificate is claimed, and no NSA/CNSA standard is referenced.";

function isoDay(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function familyFor(vector) {
  return FAMILY_OF[vector.code] ?? "MECHANICAL";
}

export function forensicSuite(office, vector, units, now = Date.now()) {
  const family = familyFor(vector);
  const instruments = INSTRUMENTS[family];
  const seed = h256(`forensic|${office.id}|${vector.code}`);
  const byte = (index) => parseInt(seed.slice(index * 2, index * 2 + 2), 16);

  const intakeAt = now - (3 + (byte(5) % 18)) * 86400000;
  const sample = {
    exhibit: `EX-${seed.slice(0, 4).toUpperCase()}-${String(1000 + byte(2) * 3).slice(0, 4)}`,
    lot: `LOT-${seed.slice(4, 8).toUpperCase()}`,
    build: `REV ${String.fromCharCode(65 + (byte(3) % 6))}${byte(4) % 9}`,
    board_class: "IPC class 3, declared",
    lab: `LAB-${["N1", "N2", "E1", "A1"][byte(4) % 4]}`,
    intake: isoDay(intakeAt),
    close_out: isoDay(now),
    ambient_c: (21 + (byte(6) % 18) / 10).toFixed(1),
    ambient_rh: String(36 + (byte(7) % 12)),
    esd_class: "ANSI/ESD S20.20-2021, declared programme",
    declared_units: units,
  };

  const instrumentation = instruments.map(([instrument, specification, setting, purpose], index) => ({
    instrument,
    specification,
    setting,
    calibration: `cal due ${isoDay(now + (45 + ((byte(8) + index * 7) % 300)) * 86400000)}`,
    purpose,
  }));

  const workflow = WORKFLOW.map(([id, stage, method, output, basis], index) => ({
    id,
    stage,
    method,
    instrument: instrumentation[index % instrumentation.length].instrument,
    output,
    basis,
  }));

  const measured = VECTOR_METRICS[vector.code] ?? [];
  const general = [
    ["Ambient temperature at inspection", "Pt100, four-wire, 1 Hz logging", sample.ambient_c, "°C", "±0.2", "0.10", "ISO/IEC 17025:2017"],
    ["Relative humidity at inspection", "Capacitive probe, 1 Hz logging", sample.ambient_rh, "%RH", "±1.5", "0.80", "ISO/IEC 17025:2017"],
    ["Solder-joint void fraction, BGA field", "X-ray CT, 5 µm voxel, 3 planes", `${3 + (byte(9) % 8)}.0`, "%", "±0.5", "0.30", "IPC-7092"],
    ["Surface insulation resistance", "Electrometer, 500 V bias, 60 s", `${2 + (byte(10) % 8)}0`, "GΩ", "±5 %", "2 %", "IPC-TM-650"],
  ];

  const measurements = [...measured, ...general].map(
    ([parameter, method, value, unit, tolerance, uncertainty, basis]) => ({
      parameter,
      method,
      value,
      unit,
      tolerance,
      uncertainty,
      basis,
    }),
  );

  return {
    version: FORENSIC_VERSION,
    declared: true,
    family,
    family_label: FAMILY_LABEL[family] ?? family,
    note: MEASUREMENT_NOTE,
    standards_note: STANDARDS_NOTE,
    sample,
    workflow,
    instrumentation,
    measurements,
    standards: STANDARDS.map(([standard, scope, declared_use]) => ({
      standard,
      scope,
      declared_use,
      status: "declared basis · not certified",
    })),
    controls: CONTROLS.map(([id, control, requirement, evidence, basis]) => ({
      id,
      control,
      requirement,
      evidence,
      basis,
      status: "DECLARED · exercise only",
    })),
    custody: CUSTODY,
    uncertainty: UNCERTAINTY.map(([component, estimate, distribution, divisor, contribution]) => ({
      component,
      estimate,
      distribution,
      divisor,
      contribution,
    })),
    sampling: {
      plan: "ISO 2859-1, single sampling, normal inspection, general inspection level II",
      lot: `${units} declared units`,
      sample: `${Math.max(8, Math.round(units / 4))} units`,
      accept: 0,
      reject: 1,
      basis: "Critical characteristics carry zero acceptance in this declared plan.",
    },
    reportability: REPORTABILITY.map(([id, classification, requirement]) => ({ id, classification, requirement })),
    baseline: BASELINE,
    counts: {
      stages: workflow.length,
      instruments: instrumentation.length,
      measurements: measurements.length,
      standards: STANDARDS.length,
      controls: CONTROLS.length,
      custody_steps: CUSTODY.length,
    },
  };
}
