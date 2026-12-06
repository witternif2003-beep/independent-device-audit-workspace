const state = {
  report: null,
  activeView: "overview",
  toastTimer: null,
  eventSource: null,
  readOnly: false
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function makeElement(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined && content !== null) node.textContent = String(content);
  return node;
}

function formatNumber(value, digits = 0) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "--";
  return Number(value).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function formatTime(value) {
  if (!value) return "--";
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf())) return String(value);
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC"
  }).format(date) + " UTC";
}

function shortHash(value, length = 25) {
  if (!value) return "--";
  const text = String(value);
  return text.length > length ? `${text.slice(0, length)}...` : text;
}

function statusClass(status) {
  if (status === "PASS_100") return "is-pass";
  if (status === "FAIL") return "is-fail";
  return "is-degraded";
}

function statusLabel(status) {
  if (status === "PASS_100") return "PASS 100";
  return status || "NO DATA";
}

function statusBadge(status) {
  return makeElement("span", `status-badge ${statusClass(status)}`, statusLabel(status));
}

function showToast(message, isError = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.toggle("is-error", isError);
  toast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4200);
}

function setView(viewName) {
  const view = viewName === "import" ? "import" : viewName;
  if (!$("#view-" + view)) return;
  state.activeView = view;
  $$(".page-view").forEach((section) => {
    const active = section.id === `view-${view}`;
    section.classList.toggle("is-visible", active);
    section.hidden = !active;
  });
  $$(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.view === view));
  const labels = { evidence: "EVIDENCE & METHOD", deployment: "DEPLOYMENT REGISTER" };
  $("#view-crumb").textContent = labels[view] ?? view.toUpperCase();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderStaticCatalogs() {
  const batteryLabels = [
    "Identity / chain of custody: serial, TPM/secure-element ID, firmware hash; fail on provenance mismatch.",
    "DC rail accuracy: Vnom, Vmin/Vmax, load step; fail beyond OEM/IEC limits.",
    "Ripple / transient response: mVpp, droop, overshoot, recovery; fail beyond rail budget.",
    "Clock / timing / jitter: ppm, ps RMS, dBc/Hz, drift; fail on sync/link instability.",
    "Thermal integrity: hotspot, delta-T, margin, cycling; fail on derating exceedance.",
    "EMI / EMC / ESD: emissions and immunity; fail on radiated or conducted exceedance.",
    "Signal integrity: eye height/width, rise time, crosstalk, reflections; fail on BER margin loss.",
    "Memory / storage: bit errors, retention, interface errors; fail on uncorrectable errors.",
    "Sensor / actuator calibration: offset, gain, linearity, Allan deviation; fail beyond calibration limits.",
    "Firmware / telemetry: measured boot, TEE freshness, signed telemetry; fail on attestation or HMAC anomaly."
  ];
  const metrics = [
    "DC rail accuracy / load regulation",
    "Ripple and noise (mVpp)",
    "Transient load response",
    "PDN / decoupling impedance vs frequency",
    "Ground bounce / return path",
    "Clock jitter / phase noise",
    "Signal eye / rise-time margin",
    "Crosstalk NEXT/FEXT / bit-error rate",
    "Impedance / reflection / TDR",
    "Connector / contact resistance / insertion loss",
    "Battery / supercap ESR / capacity",
    "Thermal imaging / hotspot / delta-T",
    "Thermal / power cycling",
    "EMI emissions / susceptibility",
    "ESD / transient immunity",
    "PCB / solder integrity",
    "Semiconductor curve trace / leakage",
    "ADC / DAC linearity",
    "Sensor calibration / drift / Allan deviation",
    "Secure-element / measured-boot interface"
  ];
  const mappings = [
    ["VULN-01 DOM / log injection", "10", "EE-08, EE-10", "Telemetry integrity; connector/contact evidence"],
    ["VULN-03 TOCTOU race", "4, 6", "EE-03, EE-06", "Transient response and clock stability"],
    ["VULN-04 resource exhaustion", "5, 10", "EE-12", "Thermal hotspot and derating evidence"],
    ["VULN-05 TEE attestation", "1, 10", "EE-20, EE-01", "Measured-boot interface and rail integrity"],
    ["VULN-06 sensor / oracle integrity", "9", "EE-19", "Calibration, drift, and Allan deviation"]
  ];
  const batteryList = $("#battery-list");
  const metricList = $("#metric-catalog");
  const mappingBody = $("#vulnerability-mapping-body");
  batteryLabels.forEach((label) => batteryList.append(makeElement("li", "", label)));
  metrics.forEach((label) => metricList.append(makeElement("li", "", label)));
  mappings.forEach((row) => {
    const tr = document.createElement("tr");
    row.forEach((value) => tr.append(makeElement("td", "", value)));
    mappingBody.append(tr);
  });
}

function renderOverview(report) {
  const summary = report.summary;
  $("#stat-devices").textContent = formatNumber(summary.distinct_devices);
  $("#stat-review").textContent = formatNumber(summary.devices_not_100);
  $("#stat-fail").textContent = formatNumber(summary.fail_count);
  $("#stat-deployed").textContent = formatNumber(summary.deployed_device_records);
  $("#nav-device-count").textContent = formatNumber(summary.devices_not_100);
  $("#coverage-count").textContent = formatNumber(summary.office_labels_with_data);
  $("#nav-deployed-count").textContent = formatNumber(summary.deployed_device_records);

  const integrityPill = $("#integrity-pill");
  integrityPill.classList.toggle("is-valid", report.integrity.valid && report.integrity.checked_imports > 0);
  integrityPill.classList.toggle("is-invalid", !report.integrity.valid);
  $("#integrity-label").textContent = !report.integrity.valid
    ? "CHAIN INVALID"
    : report.integrity.checked_imports > 0
      ? "CHAIN VERIFIED"
      : "CHAIN UNINITIALIZED";

  const profile = $("#status-profile");
  profile.replaceChildren();
  const profileItems = [
    ["PASS_100", summary.pass_100_count, ""],
    ["DEGRADED", summary.degraded_count, "is-degraded"],
    ["FAIL", summary.fail_count, "is-fail"]
  ];
  const maximum = Math.max(1, ...profileItems.map((item) => item[1]));
  profileItems.forEach(([label, count, color]) => {
    const row = makeElement("div", "status-row");
    row.append(makeElement("span", "status-name", label));
    const track = makeElement("div", "status-track");
    const fill = makeElement("div", `status-fill ${color}`);
    fill.style.width = `${count === 0 ? 0 : Math.max(4, (count / maximum) * 100)}%`;
    track.append(fill);
    row.append(track, makeElement("span", "status-total", formatNumber(count)));
    profile.append(row);
  });

  const officeRows = report.offices.filter((office) => office.devices_audited > 0)
    .sort((a, b) => b.devices_not_100 - a.devices_not_100 || b.devices_audited - a.devices_audited)
    .slice(0, 5);
  if (officeRows.length < 5) {
    for (const office of report.offices) {
      if (officeRows.length >= 5) break;
      if (!officeRows.some((item) => item.office === office.office)) officeRows.push(office);
    }
  }
  const officeList = $("#mini-office-list");
  officeList.replaceChildren();
  officeRows.forEach((office) => {
    const row = makeElement("div", `mini-office-row ${office.devices_audited ? "has-data" : ""}`);
    row.append(makeElement("span", "", office.office));
    const track = makeElement("span", "mini-track");
    const fill = document.createElement("i");
    fill.style.width = office.devices_audited ? `${Math.max(8, (office.devices_not_100 / Math.max(1, office.devices_audited)) * 100)}%` : "0%";
    track.append(fill);
    row.append(track, makeElement("strong", "", office.devices_audited ? `${office.devices_not_100}/${office.devices_audited}` : "--"));
    officeList.append(row);
  });

  const recent = $("#recent-import");
  recent.replaceChildren();
  const latest = report.imports[0];
  if (!latest) {
    recent.className = "empty-ledger";
    recent.append(makeElement("span", "empty-ledger-mark", "--"));
    const copy = makeElement("div");
    copy.append(makeElement("strong", "", "Awaiting first evidence package"));
    copy.append(makeElement("p", "", "Imported file digest, authorization reference, and chain seal will appear here."));
    recent.append(copy);
  } else {
    recent.className = "import-preview";
    const source = makeElement("div");
    source.append(makeElement("span", "", "SOURCE FILE"), makeElement("strong", "", latest.filename));
    const time = makeElement("div");
    time.append(makeElement("span", "", "RECEIVED"), makeElement("strong", "", formatTime(latest.received_at)));
    const digest = makeElement("div");
    digest.append(makeElement("span", "", "SOURCE SHA-256"), makeElement("code", "", latest.source_file_sha256));
    recent.append(source, time, digest, makeElement("span", "chain-badge", report.integrity.valid ? "CHAIN OK" : "CHAIN ERROR"));
  }
  renderLiveEvents(report);
}

function renderLiveEvents(report) {
  const list = $("#live-event-list");
  list.replaceChildren();
  const events = report.imports.slice(0, 6);
  if (!events.length) {
    list.append(makeElement("div", "chain-empty", "Waiting for a validated authorized import. No monitoring is active."));
    return;
  }
  events.forEach((event) => {
    const row = makeElement("article", "live-event");
    const main = makeElement("div", "live-event-main");
    main.append(makeElement("strong", "", formatTime(event.received_at)));
    main.append(makeElement("span", "", `${event.accepted_rows} accepted | ${event.review_rows ?? "--"} review | ${event.fail_rows ?? "--"} fail | ${event.deployed_rows ?? "--"} deployed`));
    const source = makeElement("div", "live-event-source");
    source.append(makeElement("code", "", `${event.filename} | ${shortHash(event.source_file_sha256, 30)}`));
    if (event.standards_profile) {
      source.append(makeElement("span", "profile-badge", `PROFILE ${event.standards_profile.profile_id}@${event.standards_profile.profile_version}`));
    }
    row.append(main, source);
    list.append(row);
  });
}

function renderDevices(report) {
  const search = $("#device-search").value.trim().toLowerCase();
  const filter = $("#device-status-filter").value;
  const devices = report.devices.filter((device) => {
    const matchesStatus = filter === "all" || (filter === "review" ? device.needs_review : device.audit_status === filter);
    const searchable = [device.office, device.state_or_territory, device.asset_id, device.device_id, device.model, device.hardware_class, device.firmware_hash]
      .join(" ").toLowerCase();
    return matchesStatus && (!search || searchable.includes(search));
  });
  const body = $("#device-table-body");
  body.replaceChildren();
  devices.forEach((device) => {
    const row = document.createElement("tr");
    row.tabIndex = 0;
    row.setAttribute("aria-label", `Open device ${device.device_id} from ${device.office}`);
    const identity = makeElement("td");
    const identityBlock = makeElement("div", "device-cell");
    identityBlock.append(makeElement("strong", "", device.office));
    identityBlock.append(makeElement("small", "", `${device.device_id} / ${device.asset_id}`));
    identityBlock.append(makeElement("code", "", `${device.site} | ${device.model}`));
    identity.append(identityBlock);
    const hardware = makeElement("td", "", device.hardware_class);
    const score = makeElement("td", "score-cell", `${formatNumber(device.operation_score, 1)} / 100`);
    const confidence = makeElement("td", "confidence-cell", `${formatNumber(device.compromised_confidence, 1)}%`);
    const anomaly = makeElement("td", "confidence-cell", `${formatNumber(device.weighted_anomaly_score, 1)}%`);
    const status = makeElement("td");
    status.append(statusBadge(device.audit_status));
    row.append(identity, hardware, score, confidence, anomaly, status, makeElement("td", "row-open", ">"));
    row.addEventListener("click", () => openDeviceDetail(device));
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDeviceDetail(device);
      }
    });
    body.append(row);
  });
  $("#device-result-count").textContent = `${formatNumber(devices.length)} RECORD${devices.length === 1 ? "" : "S"}`;
  $("#device-table-empty").hidden = devices.length > 0;
}

function appendDetailMeta(grid, label, value, asCode = false) {
  const box = makeElement("div", "detail-meta");
  box.append(makeElement("span", "", label));
  box.append(makeElement(asCode ? "code" : "strong", "", value ?? "--"));
  grid.append(box);
}

function appendMetricValue(container, label, value) {
  const block = makeElement("div");
  block.append(makeElement("span", "", label));
  const pre = makeElement("pre", "", typeof value === "string" ? value : JSON.stringify(value, null, 2));
  block.append(pre);
  container.append(block);
}

function openDeviceDetail(device) {
  const dialog = $("#device-dialog");
  $("#detail-title").textContent = `${device.device_id} / ${device.office}`;
  const content = $("#detail-content");
  content.replaceChildren();

  const meta = makeElement("div", "detail-meta-grid");
  appendDetailMeta(meta, "OFFICE / STATE", `${device.office}, ${device.state_or_territory}`);
  appendDetailMeta(meta, "ASSET ID", device.asset_id);
  appendDetailMeta(meta, "SITE", device.site);
  appendDetailMeta(meta, "MODEL", device.model);
  appendDetailMeta(meta, "HARDWARE CLASS", device.hardware_class);
  appendDetailMeta(meta, "OPERATION SCORE", `${formatNumber(device.operation_score, 1)} / 100`);
  appendDetailMeta(meta, "SOURCE-REPORTED CONFIDENCE", `${formatNumber(device.compromised_confidence, 1)}%`);
  appendDetailMeta(meta, "WEIGHTED ANOMALY SCORE", `${formatNumber(device.weighted_anomaly_score, 1)}% | ${device.confidence_band}`);
  appendDetailMeta(meta, "SOURCE CONFIDENCE BAND", device.source_confidence_band);
  appendDetailMeta(meta, "STANDARDS PROFILE", device.standards_profile ? `${device.standards_profile.profile_id}@${device.standards_profile.profile_version}` : "SOURCE STATUSES");
  appendDetailMeta(meta, "DERIVED STATUS", device.audit_status);
  appendDetailMeta(meta, "SOURCE STATUS", `${device.source_audit_status}${device.status_mismatch ? " (mismatch)" : ""}`);
  appendDetailMeta(meta, "SECURE BOOT", device.secure_boot_state);
  appendDetailMeta(meta, "TEE ATTESTATION STATE", device.tee_attestation_state);
  appendDetailMeta(meta, "TEE ATTESTATION AGE", `${formatNumber(device.tee_attestation_age, 1)} days`);
  appendDetailMeta(meta, "DEPLOYMENT STATUS", device.deployment_status);
  appendDetailMeta(meta, "CONTRACT / AWARDEE (SOURCE-REPORTED)", `${device.contract_id || "--"} / ${device.awardee || "--"}`);
  appendDetailMeta(meta, "STANDARDS BASIS (SOURCE-REPORTED)", device.standards_basis || "--");
  appendDetailMeta(meta, "LAST CALIBRATION", device.last_calibration_date);
  appendDetailMeta(meta, "FIRMWARE HASH", device.firmware_hash, true);
  content.append(meta);

  const exceptionHeading = makeElement("div", "detail-section-heading");
  exceptionHeading.append(makeElement("strong", "", "EXCEEDED CEILINGS / MALFUNCTION"));
  exceptionHeading.append(makeElement("span", "", device.exceeded_max_ceiling_metrics.length ? device.exceeded_max_ceiling_metrics.join(" | ") : "No ceiling names supplied"));
  content.append(exceptionHeading);
  const metricHeading = makeElement("div", "detail-section-heading");
  metricHeading.append(makeElement("strong", "", "20 ELECTRICAL-ENGINEERING METRICS"));
  metricHeading.append(makeElement("span", "", "Source evidence fields; values not independently calibrated"));
  content.append(metricHeading);

  const list = makeElement("div", "metric-detail-list");
  device.forensic_deep_dive_20.forEach((metric) => {
    const detail = document.createElement("details");
    detail.className = "metric-detail";
    const summary = document.createElement("summary");
    summary.append(makeElement("code", "", metric.metric_id));
    summary.append(makeElement("span", "", metric.metric_name));
    summary.append(statusBadge(metric.status === "pass" ? "PASS_100" : metric.status === "fail" ? "FAIL" : "DEGRADED"));
    detail.append(summary);
    const body = makeElement("div", "metric-detail-body");
    appendMetricValue(body, "MEASURED", metric.measured);
    appendMetricValue(body, "LIMIT / SOURCE", metric.limit);
    appendMetricValue(body, "UNCERTAINTY", metric.uncertainty);
    appendMetricValue(body, "SEVERITY", metric.severity);
    appendMetricValue(body, "SUSPECTED CAUSE", metric.suspected_cause);
    appendMetricValue(body, "CONFIDENCE PCT", metric.confidence_pct);
    appendMetricValue(body, "WEIGHT / SOURCE", `${metric.weight} / ${metric.weight_source}`);
    if (metric.measurement_evaluations) appendMetricValue(body, "PROFILE MEASUREMENT CHECKS", metric.measurement_evaluations);
    appendMetricValue(body, "EVIDENCE HASH (SYNTAX ONLY)", metric.evidence_hash);
    detail.append(body);
    list.append(detail);
  });
  content.append(list);

  const provenanceHeading = makeElement("div", "detail-section-heading");
  provenanceHeading.append(makeElement("strong", "", "PROVENANCE LINKS"));
  content.append(provenanceHeading);
  const provenance = makeElement("div", "detail-meta-grid");
  appendDetailMeta(provenance, "SOURCE FILE SHA-256", device.source_file_sha256, true);
  appendDetailMeta(provenance, "RECORD SHA-256", device.record_sha256, true);
  appendDetailMeta(provenance, "IMPORT ID", device.import_id, true);
  appendDetailMeta(provenance, "IMPORTED AT", formatTime(device.imported_at));
  appendDetailMeta(provenance, "DEVICE EVIDENCE HASH (SYNTAX ONLY)", device.evidence_hash, true);
  appendDetailMeta(provenance, "PROCUREMENT SOURCE URL (UNVERIFIED)", device.procurement_source_url || "--", true);
  content.append(provenance);

  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function renderOffices(report) {
  const search = $("#office-search").value.trim().toLowerCase();
  const offices = report.offices.filter((office) => `${office.office} ${office.state_or_territory}`.toLowerCase().includes(search));
  const grid = $("#office-grid");
  grid.replaceChildren();
  offices.forEach((office) => {
    const hasData = office.devices_audited > 0;
    const card = makeElement("button", `office-card ${hasData ? "has-data" : ""}`);
    card.type = "button";
    card.setAttribute("aria-label", `${office.office}, ${office.state_or_territory}, ${hasData ? `${office.devices_audited} records` : "no data"}. Open device register.`);
    const top = makeElement("span", "office-card-top");
    const name = makeElement("strong", "", office.office);
    const stateLabel = makeElement("span", "office-state", office.state_or_territory);
    top.append(name, stateLabel);
    const bottom = makeElement("span", "office-card-bottom");
    bottom.append(makeElement("strong", "", hasData ? formatNumber(office.devices_audited) : "--"));
    bottom.append(makeElement("span", "office-state-label", hasData ? `${office.devices_not_100} REVIEW` : "NO DATA"));
    card.append(top, bottom);
    if (hasData) {
      const bands = makeElement("span", "office-risk-summary",
        `80+ ${office.source_confidence_80plus_corroboration_required} | 40-79 ${office.suspect_count} | 5-39 ${office.degraded_count} | <5 ${office.pass_marginal_count}`);
      const diagnostics = makeElement("span", "office-risk-summary office-risk-secondary",
        `SB ${office.secure_boot_fail_count} | min score ${formatNumber(office.min_operation_score, 1)} | max TEE ${formatNumber(office.max_tee_attestation_age_days, 1)}d`);
      card.append(bands, diagnostics);
    }
    card.addEventListener("click", () => {
      if (!hasData) {
        showToast(`${office.office} remains NO DATA. Import an authorized audit export to populate it.`);
        return;
      }
      $("#device-search").value = office.office;
      $("#device-status-filter").value = "all";
      setView("devices");
      renderDevices(state.report);
    });
    grid.append(card);
  });
  $("#office-result-count").textContent = `${offices.length} OF 56 LABELS`;
}

function renderDeployments(report) {
  const search = $("#deployment-search").value.trim().toLowerCase();
  const filter = $("#deployment-filter").value;
  const records = report.deployed_devices.filter((device) => {
    const searchable = [device.office, device.state_or_territory, device.device_id, device.asset_id,
      device.site, device.hardware_class, device.model, device.contract_id, device.awardee]
      .join(" ").toLowerCase();
    return (filter === "all" || device.needs_review) && (!search || searchable.includes(search));
  }).sort((left, right) => left.office.localeCompare(right.office)
    || left.hardware_class.localeCompare(right.hardware_class)
    || left.device_id.localeCompare(right.device_id));

  const table = $("#deployment-table-body");
  table.replaceChildren();
  records.forEach((device) => {
    const row = document.createElement("tr");
    row.tabIndex = 0;
    row.setAttribute("aria-label", `Open deployed device ${device.device_id} from ${device.office}`);
    const location = makeElement("td");
    const locationBlock = makeElement("div", "device-cell");
    locationBlock.append(makeElement("strong", "", `${device.office}, ${device.state_or_territory}`));
    locationBlock.append(makeElement("small", "", device.site));
    locationBlock.append(makeElement("code", "", device.device_id));
    location.append(locationBlock);
    const hardware = makeElement("td");
    const hardwareBlock = makeElement("div", "device-cell");
    hardwareBlock.append(makeElement("strong", "", device.hardware_class));
    hardwareBlock.append(makeElement("small", "", device.model));
    hardware.append(hardwareBlock);
    const procurement = makeElement("td");
    const procurementBlock = makeElement("div", "device-cell");
    procurementBlock.append(makeElement("strong", "", device.contract_id || "NO CONTRACT REFERENCE"));
    procurementBlock.append(makeElement("small", "", device.awardee || "No awardee supplied"));
    procurementBlock.append(makeElement("code", "", device.standards_basis || "Standards basis not supplied"));
    procurement.append(procurementBlock);
    const score = makeElement("td", "score-cell", `${formatNumber(device.operation_score, 1)} / 100`);
    const confidence = makeElement("td", "confidence-cell", `${formatNumber(device.compromised_confidence, 1)}%`);
    const status = makeElement("td");
    status.append(statusBadge(device.audit_status));
    row.append(location, hardware, procurement, score, confidence, status);
    row.addEventListener("click", () => openDeviceDetail(device));
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDeviceDetail(device);
      }
    });
    table.append(row);
  });
  $("#deployment-result-count").textContent = `${formatNumber(records.length)} DEPLOYED RECORD${records.length === 1 ? "" : "S"}`;
  $("#deployment-table-empty").hidden = records.length > 0;
  $("#deployment-count").textContent = formatNumber(report.summary.deployed_device_records);
  $("#deployment-office-count").textContent = formatNumber(report.summary.deployed_offices_with_data);
  $("#deployment-unknown-count").textContent = formatNumber(report.summary.devices_with_unknown_deployment);
  const provenanceGaps = report.deployed_devices.filter((device) => !device.contract_id || !device.awardee || !device.standards_basis).length;
  $("#deployment-provenance-gaps").textContent = formatNumber(provenanceGaps);

  const coverageBody = $("#deployment-coverage-body");
  coverageBody.replaceChildren();
  report.deployment_by_office_class.forEach((group) => {
    const row = document.createElement("tr");
    row.append(
      makeElement("td", "", `${group.office}, ${group.state_or_territory}`),
      makeElement("td", "", group.hardware_class),
      makeElement("td", "score-cell", formatNumber(group.devices_deployed)),
      makeElement("td", "score-cell", formatNumber(group.not_100_count)),
      makeElement("td", "confidence-cell", formatNumber(group.source_confidence_80plus_corroboration_required)),
      makeElement("td", "score-cell", formatNumber(group.secure_boot_fail_count)),
      makeElement("td", "score-cell", formatNumber(group.min_operation_score, 1)),
      makeElement("td", "", group.models.join(", "))
    );
    coverageBody.append(row);
  });
  $("#deployment-coverage-empty").hidden = report.deployment_by_office_class.length > 0;
}

function renderEvidence(report) {
  const integrity = report.integrity;
  const dot = $("#chain-dot");
  dot.classList.toggle("is-valid", integrity.valid && integrity.checked_imports > 0);
  dot.classList.toggle("is-invalid", !integrity.valid);
  $("#chain-state").textContent = !integrity.valid
    ? "Integrity check failed"
    : integrity.checked_imports > 0
      ? `Verified ${integrity.checked_imports} import${integrity.checked_imports === 1 ? "" : "s"} and ${integrity.checked_records} records`
      : "No chain to verify";
  $("#chain-detail").textContent = integrity.reason;

  const list = $("#chain-list");
  list.replaceChildren();
  if (!report.imports.length) {
    list.append(makeElement("div", "chain-empty", "No import events. The first validated import will link to GENESIS."));
    return;
  }
  report.imports.forEach((event, index) => {
    const entry = makeElement("article", "chain-entry");
    entry.append(makeElement("span", "chain-entry-index", String(report.imports.length - index).padStart(2, "0")));
    const main = makeElement("div", "chain-entry-main");
    main.append(makeElement("strong", "", event.filename));
    const profileLabel = event.standards_profile
      ? ` | Profile: ${event.standards_profile.profile_id}@${event.standards_profile.profile_version}`
      : " | Source metric statuses";
    main.append(makeElement("span", "", `${formatTime(event.received_at)} | ${event.accepted_rows} rows | Authorization reference: ${event.authorization_id}${profileLabel}`));
    const meta = makeElement("div", "chain-entry-meta");
    meta.append(makeElement("code", "", `FILE ${event.source_file_sha256}`));
    meta.append(makeElement("code", "", `CHAIN ${event.chain_hash}`));
    meta.append(makeElement("span", "", `PREVIOUS ${shortHash(event.previous_hash, 32)} | ${event.file_format.toUpperCase()}`));
    entry.append(main, meta);
    list.append(entry);
  });
}

function renderReport() {
  if (!state.report) return;
  renderOverview(state.report);
  renderDevices(state.report);
  renderOffices(state.report);
  renderDeployments(state.report);
  renderEvidence(state.report);
}

async function loadReport() {
  try {
    const response = await fetch("/api/report", { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) throw new Error(`Report request failed (${response.status}).`);
    state.report = await response.json();
    renderReport();
  } catch (error) {
    showToast(error.message || "Audit report could not be loaded.", true);
  }
}

function setStreamStatus(connected) {
  const pill = $("#stream-pill");
  pill.classList.remove("is-readonly");
  pill.classList.toggle("is-connected", connected);
  pill.classList.toggle("is-disconnected", !connected);
  $("#stream-label").textContent = connected ? "LOCAL IMPORT STREAM" : "IMPORT STREAM RECONNECTING";
}

function setReadOnlyPreview() {
  state.readOnly = true;
  $("#read-only-banner").hidden = false;
  const pill = $("#stream-pill");
  pill.classList.remove("is-connected", "is-disconnected");
  pill.classList.add("is-readonly");
  $("#stream-label").textContent = "READ-ONLY PREVIEW";
  $$('[data-view="import"]').forEach((button) => {
    button.disabled = true;
    button.setAttribute("aria-disabled", "true");
    button.title = "Imports are disabled in the read-only deployment.";
  });
  $("#import-submit").disabled = true;
}

async function connectLiveImportStream() {
  let health;
  try {
    const response = await fetch("/api/health", { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) throw new Error(`Health request failed (${response.status}).`);
    health = await response.json();
  } catch {
    setStreamStatus(false);
    return;
  }
  if (health.mode === "read-only-preview") {
    setReadOnlyPreview();
    return;
  }
  if (health.mode !== "offline-authorized-imports-only") {
    setStreamStatus(false);
    return;
  }
  if (!("EventSource" in window)) {
    setStreamStatus(false);
    $("#stream-label").textContent = "LIVE STREAM UNSUPPORTED";
    return;
  }
  const stream = new EventSource("/api/events");
  state.eventSource = stream;
  stream.addEventListener("stream-ready", async () => {
    setStreamStatus(true);
    await loadReport();
  });
  stream.addEventListener("audit-imported", async (event) => {
    setStreamStatus(true);
    await loadReport();
    const update = JSON.parse(event.data);
    showToast(`Authorized import received: ${update.review_rows} records need review; ${update.fail_rows} derived FAIL.`);
  });
  stream.onerror = () => setStreamStatus(false);
}

function setupNavigation() {
  $$('[data-view]').forEach((button) => {
    button.addEventListener("click", (event) => {
      if (button.tagName === "A") event.preventDefault();
      setView(button.dataset.view);
    });
  });
}

function setupImportForm() {
  const form = $("#import-form");
  const fileInput = $("#audit-file");
  const drop = $("#file-drop");
  const fileName = $("#file-name");
  const fileMeta = $("#file-meta");
  const result = $("#import-result");

  const setFileLabel = (file) => {
    if (!file) {
      fileName.textContent = "Choose a CSV or JSON export";
      fileMeta.textContent = "Up to 12 MiB | JSON may include an approved standards_profile";
      return;
    }
    fileName.textContent = file.name;
    fileMeta.textContent = `${formatNumber(file.size / 1024, 1)} KiB | ${file.type || "file type by extension"}`;
  };
  fileInput.addEventListener("change", () => setFileLabel(fileInput.files[0]));
  ["dragenter", "dragover"].forEach((eventName) => drop.addEventListener(eventName, (event) => {
    event.preventDefault();
    drop.classList.add("is-dragging");
  }));
  ["dragleave", "drop"].forEach((eventName) => drop.addEventListener(eventName, (event) => {
    event.preventDefault();
    drop.classList.remove("is-dragging");
  }));
  drop.addEventListener("drop", (event) => {
    const file = event.dataTransfer.files[0];
    if (!file) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    setFileLabel(file);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    result.hidden = true;
    result.classList.remove("is-error");
    if (!form.reportValidity()) return;
    const file = fileInput.files[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      result.textContent = "The selected file exceeds the 12 MiB upload limit.";
      result.hidden = false;
      result.classList.add("is-error");
      return;
    }
    const extension = file.name.toLowerCase().split(".").at(-1);
    if (!["csv", "json"].includes(extension)) {
      result.textContent = "Only .csv and .json files are accepted.";
      result.hidden = false;
      result.classList.add("is-error");
      return;
    }

    const submit = $("#import-submit");
    submit.disabled = true;
    submit.textContent = "Validating export...";
    try {
      const response = await fetch("/api/import", {
        method: "POST",
        headers: {
          "X-Declared-Authorized": "true",
          "X-Authorization-Id": encodeURIComponent($("#authorization-id").value.trim()),
          "X-Scope-Note": encodeURIComponent($("#scope-note").value.trim()),
          "X-File-Name": encodeURIComponent(file.name),
          "X-Audit-Format": extension
        },
        body: file,
        cache: "no-store"
      });
      const payload = await response.json();
      result.hidden = false;
      if (!response.ok) {
        result.classList.add("is-error");
        result.replaceChildren(makeElement("strong", "", payload.error || "Import failed."));
        if (payload.issues?.length) {
          const issues = makeElement("ul");
          payload.issues.forEach((issue) => issues.append(makeElement("li", "", issue)));
          result.append(issues);
        }
        return;
      }

      result.append(makeElement("strong", "", `${payload.accepted_rows} row${payload.accepted_rows === 1 ? "" : "s"} accepted.`));
      result.append(makeElement("span", "", ` ${payload.ignored_out_of_scope_rows} out-of-scope row${payload.ignored_out_of_scope_rows === 1 ? "" : "s"} ignored. Local chain: ${payload.integrity.valid ? "verified" : "invalid"}.`));
      if (payload.import.standards_profile) {
        result.append(makeElement("span", "", ` Applied profile ${payload.import.standards_profile.profile_id}@${payload.import.standards_profile.profile_version}.`));
      } else {
        result.append(makeElement("span", "", " No standards profile applied; source metric statuses were retained."));
      }
      form.reset();
      setFileLabel(null);
      await loadReport();
      showToast("Audit export validated and linked to the local evidence chain.");
      window.setTimeout(() => setView("overview"), 850);
    } catch (error) {
      result.hidden = false;
      result.classList.add("is-error");
      result.textContent = error.message || "The import request failed.";
    } finally {
      submit.disabled = false;
      submit.replaceChildren(document.createTextNode("Validate & import "), makeElement("span", "", "^"));
    }
  });
}

function triggerExport(kind) {
  window.location.assign(`/api/export?kind=${encodeURIComponent(kind)}`);
}

function setupEvents() {
  $("#device-search").addEventListener("input", () => state.report && renderDevices(state.report));
  $("#device-status-filter").addEventListener("change", () => state.report && renderDevices(state.report));
  $("#office-search").addEventListener("input", () => state.report && renderOffices(state.report));
  $("#deployment-search").addEventListener("input", () => state.report && renderDeployments(state.report));
  $("#deployment-filter").addEventListener("change", () => state.report && renderDeployments(state.report));
  $("#export-devices").addEventListener("click", () => triggerExport("devices"));
  $("#export-devices-csv").addEventListener("click", () => triggerExport("devices-csv"));
  $("#export-offices").addEventListener("click", () => triggerExport("offices"));
  $("#export-deployments").addEventListener("click", () => triggerExport("deployments"));
  $("#export-deployed-not-100").addEventListener("click", () => triggerExport("deployed-not-100"));
  $("#export-deployment-coverage").addEventListener("click", () => triggerExport("deployment-coverage"));
  $("#export-report").addEventListener("click", () => triggerExport("report"));
  $("#dialog-close").addEventListener("click", () => $("#device-dialog").close());
  $("#device-dialog").addEventListener("click", (event) => {
    if (event.target === $("#device-dialog")) $("#device-dialog").close();
  });
}

setupNavigation();
setupImportForm();
setupEvents();
renderStaticCatalogs();
loadReport();
connectLiveImportStream();
