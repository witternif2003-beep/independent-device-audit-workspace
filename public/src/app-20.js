/* State addendum dossier HTML: same structure as the Georgia dossier. */

function ucsDossierHtml(payload) {
  const header = payload.header;
  const record = payload.record;
  const live = payload.live;
  const authority = payload.authority ?? { agency: "", authority_ref: "" };
  const officer = record.officer;
  const funds = record.funds;
  const quarantined = live.state === "QUARANTINED";
  const liveRows = [
    ["Node", `<span class="badge ${quarantined ? "is-overdue" : "is-clear"}">${esc(live.state)}</span>`],
    ["Advisory", `<code>${esc(live.cve)}</code>`],
    ["Vendor / product", esc(`${live.vendor} \u2014 ${live.product}`)],
    ["Added / due", esc(`${live.date_added} \u2192 ${live.due_date}`)],
    ["Derived status", quarantined ? "withheld" : esc(live.status)],
    ["EPSS", quarantined ? "\u2014" : esc(live.epss === null ? "unscored" : live.epss)],
    ["Days remaining", quarantined ? "\u2014" : esc(live.days_remaining)],
    ["Desk score / band", quarantined ? "withheld (no score)" : `${esc(live.score)} \u00b7 ${esc(live.band)}`],
    ["Packet digest", `<code>${esc(live.digest.slice(0, 32))}\u2026</code>`],
    ["FEC", `injected ${esc(live.fec.injected)} \u00b7 corrected ${esc(live.fec.corrected)} \u00b7 ${esc(live.fec.frame_bytes)} B`],
    ["ML-DSA-65", esc(live.seal.alg)],
    ["Seal", `<code>${esc(live.seal.signature_prefix)}\u2026</code>`],
  ];

  const auxHtml = record.auxiliary.map((aux) => `<section class="dossier-live">
    <div class="dossier-live-head"><span>AUXILIARY UNDERCOVER SUPPORT \u00b7 ${esc(aux.id)}</span><span class="dossier-live-tag">DECLARED</span></div>
    <div class="dossier-kv">${renderKv([
      ["Auxiliary ID", esc(aux.id)],
      ["Role", esc(aux.role)],
      ["Location (exercise)", esc(aux.location)],
      ["Coordinates (exercise)", esc(`${aux.coordinates[0]}, ${aux.coordinates[1]}`)],
      ["Mission detail", esc(aux.mission)],
      ["Mission window", esc(aux.window)],
      ["Status", esc(aux.status)],
    ])}</div>
    ${dossierTable(
      ["Linked address (exercise)", "Type", "Mission detail", "Support", "Window"],
      aux.addresses.map((a) => [a.address, a.type, a.mission, a.support, a.window]),
    )}
    <p class="dossier-foot">${esc(aux.note)}</p>
  </section>`).join("");

  const linkedAddresses = record.auxiliary.flatMap((aux) =>
    aux.addresses.map((a) => [aux.id, a.type, a.address, a.support, a.mission]),
  );

  const jumpSections = [
    ["1", "Term"],
    ["2", "Auxiliary support"],
    ["3", "Vehicles"],
    ["4", "Transactions"],
    ["5", "25 indicators"],
    ["6", "175 controls"],
    ["7", "Impact & method"],
    ["8", "Charges & status"],
  ];
  const jump = `<nav class="uc-jump" aria-label="Dossier sections">${jumpSections
    .map(([n, label]) => `<button type="button" data-ucs-jump="ucs-sec-${n}">${n} \u00b7 ${esc(label)}</button>`)
    .join("")}</nav>`;

  return `<article class="gf-dossier-body">
    <div class="gf-dossier-head">
      <div class="dossier-mark"><span class="dossier-tag">DECLARED EXERCISE</span> ANOMALY ${esc(header.addendum)} \u00b7 ${esc(authority.state ?? record.state_name ?? "").toUpperCase()} \u00b7 ${esc(record.sector.short)} \u00b7 ${esc(record.county.toUpperCase())} COUNTY \u00b7 DEEP DIVE 1:1</div>
      <h3 class="dossier-subject">${esc(header.subject)}</h3>
      <div class="dossier-sub">REPORT ${esc(header.report)} \u00b7 WINDOW ${esc(header.window)} \u00b7 MEASURED ${esc(live.measured_at)} \u00b7 TICK ${esc(live.tick_ms / 1000)}s</div>
    </div>

    <div class="dossier-kv">
      ${renderKv([
        ["CLASSIFICATION", "EXERCISE//DECLARED-UNDERCOVER", "is-warn"],
        ["STATE AUTHORITY", esc(authority.agency)],
        ["AUTHORITY REFERENCE", esc(authority.authority_ref)],
        ["REGISTER", esc(header.batch_line)],
        ["DISTRIBUTION", esc(header.distribution)],
        ["PRIORITY", esc(header.priority), "is-warn"],
        ["DATA AS OF", esc(header.data_as_of)],
        ["DETAIL SCALE", esc(header.detail_scale)],
      ])}
      <p class="dossier-mark-note">${esc(header.marking_note)}</p>
    </div>

    <section class="dossier-jurisdiction">
      <div class="dossier-live-head"><span>AFRICAN AMERICAN HOUSEHOLD \u00b7 EXERCISE RECORD</span><span class="dossier-live-tag">${esc(record.entity.id)}</span></div>
      <div class="dossier-kv">${renderKv([
        ["Entity", esc(record.entity.name)],
        ["Category", esc(record.entity.category)],
        ["Address (exercise)", esc(record.entity.address)],
        ["County / seat", `${esc(record.county)} County \u2014 ${esc(record.seat)}`],
        ["Household size", esc(record.entity.size)],
        ["Adults / dependents", `${esc(record.entity.adults)} / ${esc(record.entity.dependents)}`],
        ["Occupation", esc(record.entity.occupation)],
        ["Employer (exercise)", esc(record.entity.employer)],
        ["Tenure", esc(record.entity.tenure)],
        ["Years in county", esc(record.entity.years_in_county)],
        ["Cycle", `${esc(record.round)} \u2014 the register revisits every county with a new case`],
      ])}</div>
      <p class="dossier-foot">${esc(record.entity.note)}</p>
    </section>

    <section class="dossier-live">
      <div class="dossier-live-head"><span>UNDERCOVER OFFICER ADDENDUM DOSSIER \u00b7 FULL DETAILS</span><span class="dossier-live-tag">DECLARED</span></div>
      <div class="dossier-kv">${renderKv([
        ["Officer ID (exercise)", esc(officer.id)],
        ["Callsign (exercise)", esc(officer.callsign)],
        ["Role", esc(officer.role)],
        ["Assignment", esc(officer.assignment)],
        ["Cover type", esc(officer.cover_type)],
        ["Assigned county", esc(officer.county)],
        ["Current location (exercise)", `<b>${esc(officer.current_location)}</b>`],
        ["Coordinates (exercise)", esc(`${officer.coordinates[0]}, ${officer.coordinates[1]}`)],
        ["Last check-in (UTC)", esc(ucsTime(officer.last_checkin))],
        ["Check-in window", `${esc(officer.checkin_window_min)} minutes`],
        ["Handler", esc(officer.handler)],
        ["State authority", esc(authority.agency)],
        ["Status", esc(officer.status)],
        ["Days deployed", esc(officer.days_deployed)],
        ["Addendum dossier fields", `${esc(officer.dossier_fields)} fields \u00b7 ${esc(officer.dossier_complete_pct)}% complete`],
      ])}</div>
      <p class="dossier-foot">${esc(officer.note)}</p>
    </section>

    <section class="dossier-live">
      <div class="dossier-live-head"><span>LIVE GATE \u00b7 MEASURED THIS TICK</span><span class="dossier-live-tag">${esc(payload.profile_basis)}</span></div>
      <div class="dossier-kv">${renderKv(liveRows)}</div>
      <p class="dossier-foot">One live CISA KEV advisory routed to this node: it is a statement about the advisory, not about any person, household, officer, auxiliary, agency or county.</p>
    </section>

    <section class="dossier-live">
      <div class="dossier-live-head"><span>DETECTION SOURCE \u00b7 LIVE CATALOG</span><span class="dossier-live-tag">MEASURED</span></div>
      <div class="dossier-kv">${renderKv([
        ["Source", esc(payload.detection?.source ?? "\u2014")],
        ["Advisory", `<code>${esc(payload.detection?.advisory ?? "\u2014")}</code>`],
        ["Vendor / product", esc(payload.detection ? `${payload.detection.vendor} \u2014 ${payload.detection.product}` : "\u2014")],
        ["Detected", esc(payload.detection?.detected_at ?? "\u2014")],
      ])}</div>
      <p class="dossier-foot">${esc(payload.detection?.basis ?? "")}</p>
    </section>

    <section class="dossier-declared">
      <div class="dossier-banner">DECLARED \u2014 EXERCISE NARRATIVE \u00b7 NOT VALIDATED \u00b7 NOT AN UNDERCOVER FILE</div>
      ${jump}

      <h4 id="ucs-sec-1">1. Term, definition and undercover context</h4>
      <p class="dossier-p"><b>${esc(record.term)}</b> \u2014 ANOMALY ${esc(header.addendum)} [${esc(record.status)}] \u00b7 risk ${esc(record.category)} \u00b7 ${esc(record.date)}.</p>
      <p class="dossier-p">${esc(record.definition)}</p>
      <div class="dossier-sample">${renderKv([
        ["Authority reference", esc(authority.authority_ref)],
        ["State agency", esc(authority.agency)],
        ["Household record", esc(record.entity.id)],
        ["Officer addendum", esc(officer.id)],
        ["Auxiliary support records", esc(record.auxiliary.length)],
        ["Indicators / controls", `${esc(record.metrics.count)} indicators \u00b7 ${esc(record.practice_summary.total)} controls`],
      ])}</div>

      <h4 id="ucs-sec-2">2. Auxiliary undercover support \u2014 identifiers, locations and missions</h4>
      <p class="dossier-p">Every auxiliary undercover support identity carries its register identifier, its declared location, its mission detail and every address linked to that mission. All entries are exercise narrative.</p>
      ${dossierTable(["Auxiliary ID", "Type", "Linked address (exercise)", "Support", "Mission detail"], linkedAddresses)}
      ${auxHtml}

      <h4 id="ucs-sec-3">3. Cover vehicles</h4>
      ${dossierTable(
        ["Vehicle ID", "Type", "Plate (exercise)", "Assigned to", "Location (exercise)", "Telematics gap"],
        record.vehicles.map((v) => [v.id, v.type, v.plate, v.assigned_to, v.location, `${v.telematics_gap_min} minutes`]),
      )}

      <h4 id="ucs-sec-4">4. All monetary transactions \u2014 today</h4>
      ${dossierTable(
        ["Time (UTC)", "Type", "Counterparty (exercise)", "Amount", "Channel", "Flag"],
        record.transactions.map((row) => [ucsTime(row.time), row.type, row.counterparty, money(row.amount), row.channel, row.flag]),
      )}
      <div class="dossier-sample">${renderKv([
        ["Cash float", money(funds.cash_float)],
        ["Buy money", money(funds.buy_money)],
        ["Source payments", money(funds.source_payments)],
        ["Total exercise funds", `<b>${esc(money(funds.total))}</b>`],
        ["Flagged in ledger", money(funds.flagged_total)],
      ])}</div>
      <p class="dossier-foot">The ledger applies the reporting thresholds it names. No report was filed: these are declared exercise transactions, and no bank, exchange or agency was queried.</p>

      <h4 id="ucs-sec-5">5. All 25 undercover operations indicators at 10,000% detail</h4>
      <p class="dossier-p">${esc(record.metrics.basis)}</p>
      <div class="gf-indicators">${record.metrics.rows.map(gfIndicatorBlock).join("")}</div>
      <p class="dossier-foot">${esc(record.metrics.observed)} of 25 observed on this record. Negative results are kept so the reader can see what the collection did not see; the indicator set is published, the observations are declared.</p>

      <h4 id="ucs-sec-6">6. 175 applied controls \u2014 700% practice uplift</h4>
      <p class="dossier-p">${esc(record.practice_summary.basis)} Each family below lists all 25 controls; open a family to read every applied practice.</p>
      <div class="uc-tools">
        <button class="button button-small" type="button" data-ucs-toggle="open">Expand all controls</button>
        <button class="button button-small" type="button" data-ucs-toggle="close">Collapse all controls</button>
      </div>
      <div class="gf-practices">
        ${record.practices.map((family) => `<details>
          <summary><b>${esc(family.key)}</b><span>${esc(family.count)} applied \u00b7 ${esc(family.standard)}</span></summary>
          <ol class="dossier-list dossier-ordered">${family.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ol>
        </details>`).join("")}
      </div>

      <h4 id="ucs-sec-7">7. Impact and undercover forensic method</h4>
      <ul class="dossier-list">${record.impact.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
      <ol class="dossier-list dossier-ordered">${record.forensic_methodology.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>

      <h4 id="ucs-sec-8">8. Charges, chain and declared status</h4>
      <p class="dossier-p">Declared status on the record: ${record.charges.map((charge) => `<b>${esc(charge)}</b>`).join("; ")}.</p>
      <p class="dossier-p">Case chain: ${esc(record.entity.id)} \u00b7 ${esc(record.sector.short)} \u00b7 ${esc(record.county)} County, ${esc(record.state_name)} \u00b7 pass ${esc(record.round)} \u00b7 batch ${esc(record.batch)} of no ceiling. These are exercise fields, not an allegation, a charging decision or a court record.</p>

      <p class="dossier-foot">${esc(payload.note)}</p>
    </section>
  </article>`;
}
