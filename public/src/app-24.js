/* ---------------------------------------------------------------- */
/* 12 — FBI indicators (ATL): static meta panel renderers            */
/* Evidence Audit Protocol, v2026-12-23. Preview only.                */
/* Live register, dossier and stream logic: app-25-atl-live.js.        */
/* Component-class level. No device-level or non-public data.         */
/* ---------------------------------------------------------------- */

/* ---------------------------------------------------------------- */
/* Panel renderers                                                   */
/* ---------------------------------------------------------------- */

function atlGradeBadge(grade) {
  const text = String(grade ?? "");
  const cls = /UNRESOLVED|not collected|Protected/i.test(text)
    ? "is-overdue"
    : /verified|\[H\]/.test(text)
      ? "is-clear"
      : /\[M\]/.test(text)
        ? "is-open"
        : "is-class";
  return `<span class="badge ${cls}">${esc(text)}</span>`;
}

function atlUl(items) {
  return `<ul class="atl-list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
}

function atlUlRaw(items) {
  return `<ul class="atl-list">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
}

function atlSubhead(title, note = "") {
  return `<h4 class="atl-subhead">${esc(title)}${note ? ` <small>${esc(note)}</small>` : ""}</h4>`;
}

function atlArchitectureHtml(meta) {
  const arch = meta.architecture;
  const layerCards = arch.layers.map((layer) => `
    <article class="atl-layer">
      <header class="atl-layer-head"><span class="atl-layer-id">${esc(layer.id)}</span><div><h3>${esc(layer.name)}</h3><span>${esc(layer.domain)}</span></div>${atlGradeBadge("COMPONENT-CLASS")}</header>
      <p class="atl-layer-summary">${esc(layer.summary)}</p>
      <div class="atl-callout"><b>LIVE CHANNEL: ${esc((meta.layer_live ?? {})[layer.id]?.state ?? "NOT_MEASURED")}</b> — ${esc((meta.layer_live ?? {})[layer.id]?.note ?? "No live sensor is defined for this layer.")}</div>
      <h5>Components (component-class, graded)</h5>
      <ul class="atl-component-list">${layer.components.map(([text, grade]) => `<li><span>${esc(text)}</span> ${atlGradeBadge(grade)}</li>`).join("")}</ul>
      <dl class="atl-layer-kv">
        <div><dt>Dependencies</dt><dd>${esc(layer.dependencies)}</dd></div>
        <div><dt>Cascade</dt><dd>${esc(layer.cascade)}</dd></div>
        <div><dt>Planned delta</dt><dd>${esc(layer.delta)}</dd></div>
        <div><dt>Tabletop</dt><dd>${esc(layer.tabletop)}</dd></div>
        <div><dt>Playbook</dt><dd>${esc(layer.playbook)}</dd></div>
        <div><dt>Evidence</dt><dd>${esc(layer.evidence.join(" · "))}</dd></div>
      </dl>
      ${atlTable(["ADVERSARY INTEREST", "CONTROL", "FRAMEWORK ANCHOR", "EVIDENCE"], layer.controls.map((row) => row.map((cell) => esc(cell))), "atl-control-table")}
    </article>`).join("");
  return `
    <p class="atl-lead">${esc(meta.scope)}</p>
    <div class="atl-callout"><b>SCIENTIFIC ACCOUNTING PROOF:</b> ${esc(arch.scientific_proof)}</div>
    ${atlSubhead("Accounting matrix — category-complete coverage", "prompt §14")}
    ${atlTable(["DOMAIN", "PUBLICLY ACCOUNTED ITEMS", "UNRESOLVED ITEMS", "COVERAGE STATUS"], arch.accounting.map((row) => row.map((cell) => esc(cell))), "atl-accounting-table")}
    ${atlSubhead("Nine component-class layers", "L0 to L8")}
    <div class="atl-layer-stack">${layerCards}</div>
    ${atlSubhead("Cross-layer dependency model", "what degrades, what follows")}
    ${atlTable(["IF THIS LAYER DEGRADES", "IMMEDIATE DOWNSTREAM EFFECT"], arch.cross_layer.map((row) => [esc(row[0]), esc(row[1])]), "atl-cross-table")}
    ${atlSubhead("Planned changes that will alter the architecture", "gap list §11")}
    ${atlTable(["ITEM", "STATUS AS OF 23 DEC 2026", "CONFIDENCE"], arch.planned.map((row) => [esc(row.item), esc(row.status), atlGradeBadge(row.grade)]), "atl-planned-table")}
    ${atlSubhead("UNRESOLVED — not publicly verifiable", "recorded as gaps, not as missing security")}
    <div class="atl-unresolved">${atlUl(arch.unresolved)}</div>
    <p class="atl-foot">No device locations, coverage maps, alarm points, SCADA registers or VLAN IDs appear anywhere in this architecture. Those remain Protected Information.</p>`;
}

function atlThreatHtml(meta) {
  const tm = meta.threat_model;
  const layerTables = meta.architecture.layers.map((layer) => `
    ${atlSubhead(`${layer.id} — ${layer.name}`, "adversary interest → control → evidence")}
    ${atlTable(["ADVERSARY INTEREST", "CONTROL", "FRAMEWORK ANCHOR", "EVIDENCE"], layer.controls.map((row) => row.map((cell) => esc(cell))), "atl-control-table")}`).join("");
  return `
    <p class="atl-lead">${esc(tm.framing)}</p>
    <div class="atl-chip-row">${tm.frameworks.map((item) => `<span class="atl-v5-chip">${esc(item)}</span>`).join("")}</div>
    ${atlSubhead("1. Threat-actor classes", "defensive assumption set")}
    ${atlTable(["CLASS", "INTEREST", "DEPTH OF ACCESS NEEDED"], tm.actors.map((row) => row.map((cell) => esc(cell))), "atl-actor-table")}
    <p class="atl-foot">${esc(tm.defensive_question)}</p>
    ${atlSubhead("2. Layer-by-layer threat model and controls")}
    ${layerTables}
    ${atlSubhead("3. CISA Cross-Sector CPG mapping", "applicable 1.0 subset")}
    ${atlTable(["CPG", "WHAT IT MEANS FOR ATL", "CONTROL", "LAYER(S)"], tm.cpg.map((row) => row.map((cell) => esc(cell))), "atl-cpg-table")}
    ${atlSubhead("4. IEC 62443-3-3 control mapping", "OT zone/conduit focus")}
    ${atlTable(["REQUIREMENT", "TITLE", "APPLIES TO", "LAYER(S)"], tm.iec.map((row) => row.map((cell) => esc(cell))), "atl-iec-table")}
    ${atlSubhead("5. NIST CSF 2.0 function rollup", "strongest control / weakest area")}
    ${atlTable(["FUNCTION", "STRONGEST CONTROLS AT ATL", "WEAKEST AREA FROM THE AUDIT"], tm.csf.map((row) => row.map((cell) => esc(cell))), "atl-csf-table")}
    ${atlSubhead("6. Priority remediation roadmap", "ranked by consequence × likelihood")}
    ${atlTable(["#", "ACTION", "LAYER(S)", "FRAMEWORK ANCHOR", "EVIDENCE TO PRODUCE"], tm.roadmap.map((row) => row.map((cell) => esc(cell))), "atl-roadmap-table")}
    <div class="atl-two-col">
      <div><h5>Adversary already assumed to know</h5>${atlUl(tm.assume_known)}</div>
      <div><h5>Controls must deny</h5>${atlUl(tm.must_deny)}</div>
    </div>
    ${atlSubhead("What this document does not do")}
    ${atlUl(tm.not_do)}`;
}

function atlProgramHtml(meta) {
  const pr = meta.program;
  const roe = pr.roe.map(([key, title, items]) => `<div class="atl-roe"><h5>${esc(key)} — ${esc(title)}</h5>${atlUl(items)}</div>`).join("");
  const tablets = atlTable(["#", "SCENARIO", "PRIMARY LAYERS", "EXPECTED FAILURE TO PROBE"], pr.tabletops.map((row) => row.map((cell) => esc(cell))), "atl-tabletop-table");
  return `
    <div class="atl-callout"><b>STATUS AT v2026-12-23:</b> every register item is DOCUMENTED as requirement. No artifact has been produced in this exercise, no tabletop has been run and no baseline has been measured. A program that claims operation without the artifact is the opposite of a healthy program.</div>
    ${atlSubhead("9. Remediation tracking register", "ten ranked items")}
    ${atlTable(["#", "ACTION", "OWNER ROLE", "EVIDENCE ARTIFACT", "STATUS AT v2026-12-23"], pr.register.map((row) => row.map((cell) => esc(cell))), "atl-register-table")}
    <h5>Tracking discipline</h5>${atlUl(pr.tracking)}
    ${atlSubhead("10. Authorised assessment — rules of engagement", "unfilled template")}
    <div class="atl-roe-grid">${roe}</div>
    ${atlSubhead("11. Evidence artifact catalog", "what each control's proof looks like")}
    ${atlTable(["CONTROL CLASS", "EVIDENCE ARTIFACT", "WHAT GOOD LOOKS LIKE"], pr.evidence_catalog.map((row) => row.map((cell) => esc(cell))), "atl-evidence-table")}
    ${atlSubhead("12. Measurement definitions", "so monitoring becomes checkable")}
    ${atlTable(["METRIC", "DEFINITION", "SOURCE"], pr.metrics.map((row) => row.map((cell) => esc(cell))), "atl-metrics-table")}
    ${atlSubhead("13. Governance cadence", "proposed rhythm")}
    ${atlTable(["CADENCE", "FORUM", "FOCUS"], pr.governance.map((row) => row.map((cell) => esc(cell))), "atl-governance-table")}
    ${atlSubhead("15. Tabletop exercise program", "twelve defensive scenarios")}
    ${tablets}
    <h5>Design and rotation rules</h5>${atlUl(pr.tabletop_rules)}
    ${atlSubhead("16. Layer-level incident response playbooks", "structural skeleton")}
    ${atlTable(["LAYER / AREA", "PLAYBOOK STRUCTURE NOTES"], pr.playbooks.map((row) => row.map((cell) => esc(cell))), "atl-playbook-table")}
    ${atlSubhead("17. Training and awareness program", "a control with an artifact")}
    ${atlTable(["AUDIENCE", "CONTENT", "CADENCE", "EVIDENCE"], pr.training.map((row) => row.map((cell) => esc(cell))), "atl-training-table")}
    ${atlSubhead("18. Supplier assurance program", "separate from vendor access")}
    ${atlTable(["TIER", "DEFINITION / EXAMPLES", "ASSURANCE DEPTH"], pr.suppliers.map((row) => row.map((cell) => esc(cell))), "atl-supplier-table")}
    <h5>Assurance mechanics (Tier 1)</h5>${atlUl(pr.supplier_mechanics)}
    ${atlSubhead("19. Audit calendar and annual cycle", "template, adjust to fiscal year")}
    ${atlTable(["MONTH", "PROGRAM ACTIVITY", "EVIDENCE PRODUCED"], pr.calendar.map((row) => row.map((cell) => esc(cell))), "atl-calendar-table")}
    ${atlSubhead("20. Crisis communications and public information", "the OPSEC gate")}
    ${atlUl(pr.comms)}
    ${atlSubhead("21. Program health indicators", "is the program operating as designed")}
    ${atlTable(["INDICATOR", "DEFINITION", "HEALTHY SIGNAL", "CONCERNING SIGNAL"], pr.health.map((row) => row.map((cell) => esc(cell))), "atl-health-table")}
    <p class="atl-foot">${esc(pr.health_state)}</p>
    ${atlSubhead("22. What this program does not close")}
    ${atlUl(pr.open)}`;
}

function atlOperatorHtml(meta) {
  const op = meta.operator;
  const phase = (label, rows) => `${atlSubhead(label)}${atlTable(["ACTION", "OWNER", "OUTPUT"], rows.map((row) => row.map((cell) => esc(cell))), "atl-phase-table")}`;
  return `
    <p class="atl-lead">ATL is not a single decision-maker. Every program action needs a named DOA internal owner (accountable) and, where applicable, a contracted operator (delivering). Confusing the two is the most common failure.</p>
    ${atlSubhead("23. The operator's starting position", "entities and authority")}
    ${atlTable(["ENTITY", "ROLE IN THE PROGRAM", "AUTHORITY"], op.entities.map((row) => row.map((cell) => esc(cell))), "atl-operator-table")}
    <p class="atl-foot">${esc(op.decision_note)}</p>
    ${atlSubhead("24. Decision rights", "who says yes to what")}
    ${atlTable(["DECISION", "AUTHORITY", "CONSULTED", "INFORMED"], op.decisions.map((row) => row.map((cell) => esc(cell))), "atl-decision-table")}
    ${atlSubhead("25. First 30 / 60 / 90 days", "the operator's Monday-morning sequence")}
    ${phase("Days 1-30 — charter and baseline", op.phases.d30)}
    ${phase("Days 31-60 — first two items move", op.phases.d60)}
    ${phase("Days 61-90 — first artifacts and first tabletop", op.phases.d90)}
    <p class="atl-foot">Day 90 is about starting, not finishing: charter signed, owner named, two register items in flight, one tabletop with after-action, one baseline metric, interim OPSEC review.</p>
    ${atlSubhead("26. Organisational structure", "three tiers")}
    ${atlTable(["TIER", "STRUCTURE"], op.org.map((row) => row.map((cell) => esc(cell))), "atl-org-table")}
    <p class="atl-foot">${esc(op.program_office)}</p>
    ${atlSubhead("27. Funding and procurement path", "order of magnitude")}
    ${atlTable(["CATEGORY", "PURPOSE", "TYPICAL FUNDING SOURCE"], op.funding.map((row) => row.map((cell) => esc(cell))), "atl-funding-table")}
    <h5>Procurement constraints</h5>${atlUl(op.procurement_constraints)}
    ${atlSubhead("28. What the operator cannot delegate", "authorisation facts, not controls")}
    ${atlTable(["ITEM", "WHY IT CANNOT BE DELEGATED"], op.non_delegable.map((row) => row.map((cell) => esc(cell))), "atl-nondelegable-table")}
    ${atlSubhead("29. Realistic constraints", "a city department, not a private enterprise")}
    ${atlUl(op.constraints)}
    ${atlSubhead("30. The single-page action list", "first ten actions")}
    <ol class="atl-action-list">${op.action_list.map(([action, owner]) => `<li>${esc(action)} <b>&mdash; ${esc(owner)}</b></li>`).join("")}</ol>
    <p class="atl-foot">This list is not the program. The program is the twelve-month cycle, the register, the evidence catalog and the governance cadence. This list is the first ten actions that make the rest possible.</p>`;
}

function atlEspionageHtml(meta) {
  const es = meta.espionage;
  const tm = meta.threat_model;
  const layerRows = meta.architecture.layers.map((layer) => [
    `<b>${esc(layer.id)}</b> ${esc(layer.short)}`,
    layer.controls.map((row) => esc(row[0])).join("<br>"),
    layer.controls.map((row) => esc(row[1])).join("<br>"),
    layer.controls.map((row) => esc(row[3])).join("<br>"),
  ]);
  return `
    <p class="atl-lead">${esc(es.indicator_note)}</p>
    <div class="atl-callout"><b>DEFENSIVE LENS ONLY.</b> Espionage context here is counterintelligence detection, correlation and control at component-class level. It does not collect non-public data, does not list target priorities and does not give exploitation steps. The request's <b>10,000%</b> expansion is delivered as an enumerated engineering upgrade — measured live channels, 2 s signed frames, 25 indicators × 9 layers, live channel map, real alert rules, live dossier gate and research items W7-W10 — not as a claim of 10,000 times more information.</div>
    ${atlSubhead("What an adversary is assumed to already know", "public baseline")}
    ${atlUl(tm.assume_known)}
    ${atlSubhead("What controls must deny", "non-public lanes")}
    ${atlUl(tm.must_deny)}
    ${atlSubhead("ATL-specific interest and denial by layer", "component-class")}
    ${atlTable(["LAYER", "WHAT WOULD BE VALUABLE", "WHAT DENIES OR REDUCES IT", "EVIDENCE"], layerRows, "atl-lens-table")}
    ${atlSubhead("Evidence audit — claims withheld", "never claimed in this tab")}
    <div class="atl-chip-row">${es.withheld.map((item) => `<span class="atl-v5-chip is-block">${esc(item)}</span>`).join("")}</div>
    ${atlSubhead("Claim ladder", "L0 to L3")}
    ${atlTable(["CLAIM", "STATE", "MEANING"], es.claim_ladder.map((row) => row.map((cell) => esc(cell))), "atl-claim-table")}
    ${atlSubhead("Reverse engineering scope", "defensive artifact analysis only")}
    <p class="atl-lead">${esc(es.reverse_engineering.scope)}</p>
    <div class="atl-two-col">
      <div><h5>Lab-only defensive steps</h5><ol class="atl-action-list">${es.reverse_engineering.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol></div>
      <div><h5>Prohibited</h5>${atlUl(es.reverse_engineering.prohibited)}<h5>Non-public lane</h5><p class="atl-foot">${esc(es.evidence_audit.non_public_lane)}. Device topology, camera coordinates, alarm points, VLAN IDs, SCADA setpoints and TSA ASP contents are not collected.</p></div>
    </div>
    ${atlSubhead("Evidence audit protocol", "bounded evidence audit")}
    <p class="atl-lead"><b>${esc(es.evidence_audit.mode)}</b> — ${esc(es.evidence_audit.note)}</p>
    <p class="atl-foot">${esc(es.evidence_audit.markings)}</p>`;
}

function atlIndicatorsHtml(meta) {
  const channelList = (meta.live_channels ?? []).map((row) => (typeof atlLiveChannelRow === "function" ? atlLiveChannelRow(row) : row));
  const channels = Object.fromEntries(channelList.map((row) => [row.code, row]));
  const measured = channelList.filter((row) => row.measured);
  const provisioned = channelList.filter((row) => row.provisioned);
  const rows = meta.indicators.map((ind) => {
    const ch = channels[ind.code];
    return [
      `<b>${esc(ind.code)}</b><br><small>${esc(ind.category)}</small>`,
      `<b>${esc(ind.name)}</b><br><small>${esc(ind.fbi_basis)}</small>`,
      ch?.provisioned
        ? `<span class="badge is-clear">${ch.measured ? "MEASURED + PROVISIONED" : "PROVISIONED"}</span><br><small><b>${esc(ch.channel)}</b> — ${esc(ch.sensor)}</small>`
        : `<span class="badge is-class">NOT_MEASURED</span><br><small>${esc(ch?.reason ?? "No live sensor in this deployment.")}</small>`,
      `${esc(ind.airport_context)}`,
      `Technique ${esc(ind.technique ?? "—")}<br><small>Metric: ${esc(ind.metric ?? "—")}<br>Binding <code>${esc(ch?.authority?.binding_short ?? "—")}</code> &middot; ${esc(ch?.authority?.answer ?? "pending")} sources &middot; ${esc(String(ch?.state ?? "").replaceAll("_", " "))}</small>`,
      `${esc(ind.threshold)}<br><small>${esc(ind.control)}</small>`,
      atlSourceLinks(ind.sources),
    ];
  });
  return `
    <p class="atl-lead">${esc(meta.indicator_note)}</p>
    <div class="atl-callout"><b>LIVE CHANNEL MAP:</b> all ${provisioned.length} of ${channelList.length} indicators are auto-provisioned from published source authority with derived threshold, technique, metric, control, evidence and a SHA-256 authority binding; each authority URL is live-checked. ${measured.map((row) => `<b>${esc(row.code)}</b> ${esc(row.channel)}`).join(" and ") || "No operational channel"} also have operational measured channels on this sensor plane every 2 s. A source-authority channel measures document reachability and binding, not ATL behavior.</div>
    ${atlTable(["CODE", "INDICATOR AND FBI BASIS", "LIVE CHANNEL", "ATL COMPONENT-CLASS CONTEXT", "DERIVED DATA AND BINDING", "THRESHOLD AND CONTROL", "SOURCES"], rows, "atl-indicator-table")}
    ${atlSubhead("Comprehensive anomaly documentation — all 25", "ATL systems, logs, people and behavior accounted for; not observed or collected")}
    <div class="atl-anom-docs">
      ${meta.indicators.map((ind) => {
        const doc = channels[ind.code]?.documentation ?? (meta.anomaly_documentation ?? []).find((row) => row.code === ind.code);
        if (!doc) return "";
        return `<details class="atl-anom-detail" data-atl-doc="${esc(ind.code)}"><summary><b>${esc(ind.code)}</b> ${esc(ind.name)} <small>&middot; ${esc(doc.fbi_metric ?? ind.metric ?? "—")} &middot; ${esc(ind.category)}</small></summary>${atlAnomalyDocHtml(doc)}</details>`;
      }).join("")}
    </div>
    <p class="atl-foot">Every dossier applies all 25 rows. All 25 carry a source-authority channel and binding; on a live frame the swept indicator also carries its current reachability state. M04 and M11 add an operational measured channel. Each anomaly also carries comprehensive documentation: plain-language decode of the published FBI wording (not decryption; no ciphertext exists), ATL accounting across all nine layers L0-L8, candidate log sources, role classes, behavioral prompts, candidate admissible-evidence classes, time, location, methodology and defensive reverse engineering. ATL systems, logs, people and behavior are accounted for but NOT observed or collected, and no evidence is collected here. Absence of an indicator is not proof of anything, and presence is not proof of wrongdoing.</p>`;
}

function atlResearchHtml(meta) {
  const cards = meta.research_plan.map((item) => `<article class="atl-research-card"><span class="mono-label">${esc(item.id)}</span><h4>${esc(item.title)}</h4><p>${esc(item.body)}</p></article>`).join("");
  const vrows = meta.verification_log.map((row) => [
    `<b>${esc(row.id)}</b>`,
    esc(row.claim),
    esc(row.result),
    atlGradeBadge(row.grade),
    atlSourceLinks(row.sources),
  ]);
  return `
    <p class="atl-lead">Post-doctorate research plan and workarounds to close the open gaps. Public sources only; no device-level detail is pursued and the redaction of a FOIA response is itself a finding.</p>
    <div class="atl-research-grid">${cards}</div>
    ${atlSubhead("Build-time verification log", "what the evidence audit actually checked on 23 Dec 2026")}
    ${atlTable(["ID", "CLAIM", "RESULT OF LIVE CHECK", "GRADE", "SOURCES"], vrows, "atl-verification-table")}
    ${atlSubhead("Limits of this research plan")}
    ${atlUl([
      "A true 1:1 inventory of every ATL entity is not publicly disclosable and is not claimed.",
      "Items marked PROMPT-SUPPLIED were not re-checked in this build; they stay graded [L] until W1-W5 close them.",
      "Device-level completeness is UNRESOLVED by design and cannot be proven from open sources.",
      "This tab contacts only the public authority URLs in the source registry for reachability checks (GET, range 0-1023, 5 s timeout, cached 60 s). HTTP 401/403 is recorded as access-gated and counted as answered; all other failures raise a real alert. No ATL, TSA, FAA, vendor or tenant system is contacted, and no credentials are sent.",
      "W7-W10 cover live sensor onboarding, baseline statistics, key ceremony and stream transport. A public-source failure raises a real alert; a slow public site is not evidence of an intrusion.",
    ])}`;
}

function atlCoverageHtml(meta) {
  const covered = meta.prompt_coverage.filter((row) => /^COVERED/.test(row[2])).length;
  return `
    <p class="atl-lead">${meta.prompt_coverage.length} prompt items are mapped below: ${covered} are COVERED, and the rest are explicitly bounded, partial or withheld. Nothing is silently dropped.</p>
    ${atlTable(["PROMPT ITEM", "WHERE HANDLED IN THIS TAB", "STATUS FOUND"], meta.prompt_coverage.map((row) => [esc(row[0]), esc(row[1]), esc(row[2])]), "atl-coverage-table")}
    <p class="atl-foot">A row that reads BOUNDED, PARTIAL or WITHHELD is a limit of the evidence, not an omission. "Evidence audit complete", "100% of all entities" and "classified access" are not claimed.</p>`;
}

function atlEvidenceHtml(meta) {
  const audit = meta.espionage.evidence_audit;
  const legend = atlTable(["GRADE", "MEANING"], meta.grade_legend.map((row) => [`<b>${esc(row.grade)}</b>`, esc(row.meaning)]), "atl-legend-table");
  return `
    <div class="atl-callout"><b>${esc(audit.mode)}</b><br>${esc(audit.note)}</div>
    ${atlSubhead("Claim ladder", "what a gate pass means")}
    ${atlTable(["CLAIM", "STATE", "MEANING"], audit.claim_ladder.map((row) => row.map((cell) => esc(cell))), "atl-claim-table")}
    ${atlSubhead("Claims withheld", "never claimed here")}
    <div class="atl-chip-row">${audit.withheld.map((item) => `<span class="atl-v5-chip is-block">${esc(item)}</span>`).join("")}</div>
    ${atlSubhead("Non-public lane", "Protected Information")}
    <p class="atl-lead"><b>${esc(audit.non_public_lane)}.</b> ${esc(meta.architecture.unresolved.join(" "))}</p>
    ${atlSubhead("Marking rule")}
    <p class="atl-lead">${esc(audit.markings)}</p>
    ${atlLiveLimitsHtml(meta)}
    ${atlSubhead("Definition of done")}
    <p class="atl-lead">${esc(audit.definition_of_done)}</p>
    ${atlSubhead("Confidence grade legend")}
    ${legend}
    ${atlSubhead("Scientific accounting proof")}
    <p class="atl-lead">${esc(meta.architecture.scientific_proof)}</p>
    ${atlSubhead("Build-time verification summary", "V01-V07")}
    ${atlTable(["ID", "RESULT"], meta.verification_log.map((row) => [`<b>${esc(row.id)}</b>`, `${esc(row.claim)} — ${esc(row.result)}`]), "atl-verification-table")}
    <p class="atl-foot">${esc(meta.note)}</p>`;
}

function atlSourcesHtml(meta) {
  return `
    <p class="atl-lead">${meta.sources.length} published sources back this dossier. A link proves the document exists; it does not prove every claim made about it. Where a claim was not re-checked in this build, the row says so.</p>
    ${atlTable(["SHORT", "TITLE", "GRADE", "LINK"], meta.sources.map((source) => [`<b>${esc(source.short)}</b>`, esc(source.title), atlGradeBadge(source.grade), `<a href="${esc(source.url)}" target="_blank" rel="noopener">open</a>`]), "atl-sources-table")}`;
}

function atlRenderMetaPanels() {
  const meta = state.atl.meta;
  if (!meta) return;
  const set = (id, html) => {
    const node = $(id);
    if (node && node.dataset.rendered !== "1") {
      node.innerHTML = html;
      node.dataset.rendered = "1";
    }
  };
  set("atl-architecture", atlArchitectureHtml(meta));
  set("atl-threat", atlThreatHtml(meta));
  set("atl-program", atlProgramHtml(meta));
  set("atl-operator", atlOperatorHtml(meta));
  set("atl-espionage", atlEspionageHtml(meta));
  set("atl-indicators", atlIndicatorsHtml(meta));
  set("atl-research", atlResearchHtml(meta));
  set("atl-coverage-proof", atlCoverageHtml(meta));
  set("atl-evidence", atlEvidenceHtml(meta));
  set("atl-sources", atlSourcesHtml(meta));
  atlText("atl-layer-count", meta.architecture?.layers?.length ?? 9);
  atlText("atl-indicator-count", meta.indicators?.length ?? 25);
}

