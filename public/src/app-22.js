/* Consumer protection dossier HTML: full brief, bold metric rows,
 * explicit absences, live authority checks and all 11 statutory authorities. */

function gcDossierHtml(payload) {
  const header = payload.header;
  const authority = payload.authority;
  const record = payload.record;
  const subject = record.subject;
  const live = payload.live_sources;
  const gate = payload.live_gate;
  const population = payload.population;
  const addendum = record.addendum ?? payload.unreported_addendum ?? null;
  const contaminants = addendum?.contaminants ?? payload.contaminants ?? null;
  const contaminantDetectedRows = (contaminants?.detected ?? []).map((row) => [
    `<span class="gc-contam-chip gc-strobe">${esc(row.class_label)}</span>`,
    `<b>${esc(row.entity)}</b><br><span class="gc-addendum-sub">${esc(row.ref)} &middot; ${esc(row.county)} &middot; ${esc(row.date)}</span>`,
    esc(row.type),
    esc(row.issue),
    esc(row.action),
    `<b>${esc(row.source)}</b>${row.url ? `<br><a href="${esc(row.url)}" target="_blank" rel="noopener">Open source</a>` : ""}`,
  ]);
  const contaminantUndetectedRows = (contaminants?.undetected ?? []).map((row) => [
    `<span class="gc-contam-chip gc-strobe">${esc(row.class_label)}</span>`,
    `<b>${esc(row.subject ?? row.entity)}</b><br><span class="gc-addendum-sub">${esc(row.ref)} &middot; ${esc(row.county || "All 159 counties")} &middot; ${esc(row.date)}</span>`,
    esc(row.type),
    esc(row.issue),
    `<b>${esc(row.absence)}</b>`,
    esc(row.source),
  ]);
  const contaminantClassCards = (contaminants?.classes ?? []).map((item) => `<article class="gc-contam-class gc-contam-${esc(item.id)}">
    <header><span class="gc-contam-chip gc-strobe">${esc(item.label)}</span><span class="badge is-open">DETECTED ${esc(item.counts.detected)} &middot; UNDETECTED ${esc(item.counts.undetected)}</span></header>
    <b>${esc(item.label)} CONTAMINANTS</b>
    <p><b>EXAMPLES:</b> ${esc(item.examples)}</p>
    <p><b>AUTHORITY:</b> ${esc(item.authority)}</p>
    <p><b>DETECTED RULE:</b> ${esc(item.detected_rule)}</p>
    <p><b>UNDETECTED RULE:</b> ${esc(item.undetected_rule)}</p>
  </article>`).join("");
  const contaminantCountyMatrix = (addendum?.counties ?? []).map((county) => `<span class="gc-county-cell${county.name === record.county ? " is-focus" : ""}"><b>${esc(county.name)}</b><em>${esc(county.seat)}</em></span>`).join("");
  const contaminantHtml = contaminants ? `
      <h4 id="gc-sec-9">9. Full addendum dossier — biological, chemical and nuclear contaminants specific</h4>
      <p class="dossier-p"><b>${esc(contaminants.label)}</b>. This full addendum dossier combines detected public recall and warning records with undetected source gaps for biological, chemical and nuclear contaminants in consumer goods. Every record is applied to all 159 counties and all active state entities as an exposure watch. The source authorities are ${esc(contaminants.source_authority)}. Data is refreshed from live GDA, FDA and NRC feeds as of ${esc(contaminants.updated_at ?? "the current batch")}. The live section 09 addendum dossier stream populates in batches of 25 anomalies with no ceiling. Click any contaminant anomaly in section 09 to open its own full addendum dossier with all industry standard best practices from the source authority. No entity is accused unless a public source names it, and no county-level contamination count is published.</p>
      <div class="gc-addendum-stats">
        <article><span class="mono-label">DETECTED CONTAMINANTS</span><strong>${esc(contaminants.counts.detected)}</strong><p>Public recall and warning records in the reference snapshot and live GDA, FDA and NRC feeds.</p></article>
        <article><span class="mono-label">UNDETECTED CONTAMINANTS</span><strong>${esc(contaminants.counts.undetected)}</strong><p>Explicit source gaps. An absence is not proof that no contamination occurred.</p></article>
        <article><span class="mono-label">COUNTIES APPLIED</span><strong>${esc(contaminants.counties)} / 159</strong><p>Every Georgia county receives the same contaminant exposure watch.</p></article>
        <article><span class="mono-label">ACTIVE STATE ENTITIES</span><strong>${esc(Number(contaminants.entity_universe?.active_entities ?? 1490658).toLocaleString("en-US"))}</strong><p>All active entities. This is not a count of contaminated entities.</p></article>
      </div>
      <div class="gc-contam-classes">${contaminantClassCards}</div>
      <h5>Detected biological, chemical and nuclear contaminants — all public records</h5>
      ${dossierTable(["<b>CLASS</b>", "<b>SUBJECT / PLACE / DATE</b>", "<b>RECORD TYPE</b>", "<b>CONTAMINANT / ISSUE</b>", "<b>ACTION</b>", "<b>SOURCE</b>"], contaminantDetectedRows)}
      <h5>Undetected biological, chemical and nuclear contaminants — all source gaps</h5>
      ${dossierTable(["<b>CLASS</b>", "<b>SUBJECT / COVERAGE / DATE</b>", "<b>RECORD TYPE</b>", "<b>ISSUE</b>", "<b>ABSENCE</b>", "<b>SOURCE</b>"], contaminantUndetectedRows)}
      <h5>159-county contaminant application matrix — exposure watch, not a local violation finding</h5>
      <p class="dossier-p">Every county below is marked <b>APPLIED — EXPOSURE WATCH</b> for detected and undetected biological, chemical and nuclear contaminants. No county-specific record is created for an unnamed business.</p>
      <div class="gc-county-matrix" aria-label="All 159 Georgia counties applied to contaminant watch">${contaminantCountyMatrix}</div>
      <p class="dossier-foot"><b>APPLICATION RULE:</b> ${esc(contaminants.application_rule)}</p>
      <ul class="dossier-list">${contaminants.limits.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
  ` : "";
  const unreportedMatters = addendum?.unreported_matters ?? [];
  const universe = addendum?.entity_universe ?? { counties: 159, active_entities: 1490658, llcs: 1157808, establishments: 397430, as_of: "December 9, 2026" };
  const unreportedRows = unreportedMatters.map((row) => [
    `<b>${esc(row.ref)}</b>`,
    `<b>${esc(row.entity)}</b><br><span class="gc-addendum-sub">${esc(row.source_title)}</span>`,
    esc(row.date),
    `${esc(row.type)}<br><span class="gc-addendum-sub">${esc(row.action)}</span><br><span class="gc-addendum-sub"><b>EXACT RELEASE TERMS:</b> ${esc(row.terms ?? row.action)}</span>`,
    `<b>${esc(row.money)}</b>`,
    `<span class="badge ${row.live_confirmed ? "is-clear" : "is-open"}">${row.live_confirmed ? "LIVE — AG FEED CONFIRMED" : "REFERENCE"}</span><br><a href="${esc(row.url)}" target="_blank" rel="noopener">Official AG release</a>`,
  ]);
  const countyMatrix = (addendum?.counties ?? []).map((county) => `<span class="gc-county-cell${county.name === record.county ? " is-focus" : ""}"><b>${esc(county.name)}</b><em>${esc(county.seat)}</em></span>`).join("");
  const unreportedLive = unreportedMatters.filter((row) => row.live_confirmed).length;
  const addendumHtml = addendum ? `
      <h4 id="gc-sec-8">8. Source-reported authority addendum — matters omitted from the prior snapshot</h4>
      <p class="dossier-p"><b>${esc(addendum.label)}</b>. These official Georgia Attorney General Consumer Protection Division releases are reported by the source authority but were omitted from the prior 64-item reference snapshot. Each release is applied to all 159 counties and all active state entities as an exposure watch. ${
        addendum.current_matter_ref
          ? `This record is source-reported authority matter <b>${esc(addendum.current_matter_ref)}</b>.`
          : "This record is not itself a source-reported authority matter. The full authority addendum applies to it with the same limits."
      } No county-level allocation, county violation count or entity-level count is published, and this application is not a finding that any county, entity or person violated the law.</p>
      <div class="gc-addendum-stats">
        <article><span class="mono-label">SOURCE-REPORTED RELEASES</span><strong>${esc(unreportedMatters.length)}</strong><p>Official AG CPD releases in the live feed that were omitted from the prior snapshot.</p></article>
        <article><span class="mono-label">LIVE CONFIRMED</span><strong>${esc(unreportedLive)} / ${esc(unreportedMatters.length)}</strong><p>Confirmed in the AG release page fetched on this request.</p></article>
        <article><span class="mono-label">COUNTIES APPLIED</span><strong>${esc(universe.counties)} / 159</strong><p>Every Georgia county receives the same exposure watch.</p></article>
        <article><span class="mono-label">ACTIVE STATE ENTITIES</span><strong>${esc(Number(universe.active_entities).toLocaleString("en-US"))}</strong><p>All active entities as of ${esc(universe.as_of)}, including ${esc(Number(universe.llcs).toLocaleString("en-US"))} LLCs. Not a violation count.</p></article>
      </div>
      <h5>Source-reported authority releases — exact release terms and limits</h5>
      ${dossierTable(["<b>REF</b>", "<b>MATTER / OFFICIAL RELEASE</b>", "<b>DATE</b>", "<b>TYPE / ACTION / EXACT RELEASE TERMS</b>", "<b>PENALTY / TERM</b>", "<b>LIVE CONFIRMATION</b>"], unreportedRows)}
      <h5>159-county application matrix — exposure watch, not a local violation finding</h5>
      <p class="dossier-p">This record belongs to <b>${esc(record.county)} County</b> (${esc(record.seat)}). Every county below is marked <b>APPLIED — EXPOSURE WATCH</b>. No county-specific record is created for an unnamed business.</p>
      <div class="gc-county-matrix" aria-label="All 159 Georgia counties applied to source-reported authority matters">${countyMatrix}</div>
      <p class="dossier-foot"><b>APPLICATION RULE:</b> ${esc(addendum.application_rule)}</p>
      <p class="dossier-foot"><b>ENTITY UNIVERSE LIMIT:</b> ${esc(universe.limit)}</p>
  ` : "";
  const quarantined = gate.state === "QUARANTINED";
  const laneClass = record.lane === "DETECTED" ? "is-detected" : record.lane === "UNDETECTED" ? "is-undetected" : "is-absence";

  const authorityRows = [
    ["<b>STATE AUTHORITY</b>", `<b>${esc(authority.agency)}</b>`],
    ["<b>PARENT</b>", esc(authority.parent)],
    ["<b>OFFICE</b>", esc(authority.address)],
    ["<b>PHONE</b>", esc(authority.phone)],
    ["<b>HOURS</b>", esc(authority.hours)],
    ["<b>SCOPE</b>", esc(authority.scope)],
    ["<b>LIMIT</b>", esc(authority.limits)],
    ["<b>OFFICIAL SITE</b>", `<a href="${esc(authority.website)}" target="_blank" rel="noopener">${esc(authority.website)}</a>`],
  ];

  const subjectRows = [
    ["<b>RECORD ID</b>", `<b>${esc(record.id)}</b>`],
    ["<b>LANE</b>", `<b>${esc(record.lane_label)}</b>`],
    ["<b>REFERENCE</b>", esc(subject.ref)],
    ["<b>SUBJECT</b>", `<b>${esc(subject.name)}</b>`],
    ["<b>PLACE</b>", esc(subject.place)],
    ["<b>COUNTY / SEAT</b>", `${esc(record.county)} County — ${esc(record.seat)}`],
    ["<b>COUNTY CENTROID (CENSUS)</b>", `${esc(record.coordinates[0])}, ${esc(record.coordinates[1])}`],
    ["<b>SCOPE OF RECORD</b>", esc(subject.scope)],
    ["<b>SOURCE DATE</b>", esc(subject.date)],
    ["<b>RECORD TYPE</b>", esc(subject.type)],
    ["<b>STATUTORY BASIS</b>", `<b>${esc(subject.statute)}</b>`],
    ["<b>MONEY / PENALTY</b>", `<b>${esc(subject.money)}</b>`],
    ["<b>SOURCE</b>", esc(subject.source)],
    ["<b>PASS</b>", `${esc(record.round)} — the register revisits every county with a new pass and no ceiling`],
  ];

  const metricRows = record.metrics.map((row) => [
    `<b>${esc(row.label)}</b>`,
    esc(row.value),
    `<span class="badge ${/ABSENT|UNVERIFIED|PARTIAL|NO MATCH|NO DETERMINATION|INCOMPLETE|NOT LINKED|NONE|UNRESOLVED/i.test(row.status) ? "is-open" : /LIVE|LOGGED|CONFIRMED/i.test(row.status) ? "is-clear" : "is-class"}">${esc(row.status)}</span>`,
  ]);

  const liveRows = [
    ["<b>LIVE SOURCE CHECK</b>", live.all_live ? `<b>LIVE — ${live.live_count}/${live.source_total} official pages responded</b>` : `<b>PARTIAL — ${live.live_count}/${live.source_total} official pages responded</b>`],
    ["<b>CHECKED AT</b>", esc(live.checked_at)],
    ["<b>LIVE MATCH FOR THIS RECORD</b>", record.live_check.matched ? `<b>YES</b> — ${esc(record.live_check.match_source)}: ${esc(record.live_check.match_title)}` : "<b>NO</b> — the live page window does not show this named item; the record remains a reference entry"],
  ];

  const sourceRows = live.sources.map((source) => [
    `<b>${esc(source.short)}</b>`,
    `<span class="badge ${source.ok ? "is-clear" : "is-overdue"}">${source.ok ? "LIVE" : "UNREACHABLE"}</span>`,
    `${esc(source.item_count)} items · HTTP ${esc(source.http_status || "ERR")} · ${esc(source.checked_at.slice(11, 19))} UTC`,
    esc(source.latest?.[0]?.title ?? source.error ?? "No page items returned."),
  ]);

  const countyPop = record.population.county.establishments;
  const populationRows = [
    ["<b>TOTAL GEORGIA ESTABLISHMENTS</b>", `<b>${esc(population.establishments.value.toLocaleString("en-US"))}</b> · ${esc(population.establishments.period)} · <b>+${esc(population.establishments.change_pct)}% annual</b> · ${esc(population.establishments.status)}`],
    ["<b>ACTIVE GEORGIA ENTITIES</b>", `<b>${esc(population.entities.value.toLocaleString("en-US"))}</b> active · <b>${esc(population.entities.llcs.toLocaleString("en-US"))}</b> LLCs · ${esc(population.entities.as_of)} · ${esc(population.entities.status)}`],
    ["<b>THIS COUNTY'S ESTABLISHMENTS</b>", `<b>${esc(countyPop.display)}</b> · ${esc(countyPop.status)}`],
    ["<b>COUNTY NOTE</b>", esc(countyPop.note)],
    ["<b>COUNTY MEDIAN</b>", `<b>536 — ${esc(population.median.status)}</b> · ${esc(population.median.note)}`],
    ["<b>COVERAGE ABSENCE</b>", esc(population.coverage_gap)],
  ];

  const statuteHtml = payload.statutes.map((statute) => `<details class="gc-dossier-statute">
    <summary><span class="gc-statute-id">${esc(statute.id)}</span><b>${esc(statute.name)}</b><span>${esc(statute.citation)}</span></summary>
    <div class="gc-statute-body">
      <p><b>AUTHORITY:</b> ${esc(statute.authority)}</p>
      <p><b>STANDARD:</b> ${esc(statute.standard)}</p>
      <h5>PROHIBITIONS / REQUIREMENTS</h5>
      <ul class="dossier-list">${statute.provisions.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
      <h5>PENALTIES / REMEDIES</h5>
      <ul class="dossier-list">${statute.penalties.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
    </div>
  </details>`).join("");

  const penaltyRows = payload.penalties.map(([label, term, status]) => [
    `<b>${esc(label)}</b>`,
    esc(term),
    `<span class="badge ${/UNVERIFIED|ABSENT|SEPARATE|CORRECTED/.test(status) ? "is-open" : "is-clear"}">${esc(status)}</span>`,
  ]);

  const jump = `<nav class="uc-jump gc-jump" aria-label="Dossier sections">
    <button type="button" data-gc-jump="gc-sec-1">1 · Brief &amp; metrics</button>
    <button type="button" data-gc-jump="gc-sec-2">2 · Live authority check</button>
    <button type="button" data-gc-jump="gc-sec-3">3 · Absences</button>
    <button type="button" data-gc-jump="gc-sec-4">4 · Business population</button>
    <button type="button" data-gc-jump="gc-sec-5">5 · 11 statutes</button>
    <button type="button" data-gc-jump="gc-sec-6">6 · Penalty matrix</button>
    <button type="button" data-gc-jump="gc-sec-7">7 · Method &amp; live gate</button>
    <button type="button" data-gc-jump="gc-sec-8">8 · Source-reported addendum</button>
    <button type="button" data-gc-jump="gc-sec-9">9 · Contaminant addendum</button>
  </nav>`;

  return `<article class="gf-dossier-body gc-dossier-body ${laneClass}">
    <div class="gf-dossier-head">
      <div class="dossier-mark"><span class="dossier-tag">${esc(record.lane)}</span> RECORD ${esc(header.addendum)} · GEORGIA · ${esc(record.county.toUpperCase())} COUNTY · DEEP DIVE 1:1</div>
      <h3 class="dossier-subject">${esc(header.subject)}</h3>
      <div class="dossier-sub">REPORT ${esc(header.report)} · WINDOW ${esc(header.window)} · MEASURED ${esc(header.data_as_of)} · LIVE CHECK ${esc(live.checked_at)}</div>
    </div>

    <div class="dossier-kv">
      ${renderKv([
        ["<b>CLASSIFICATION</b>", esc(header.classification), "is-warn"],
        ["<b>LANE</b>", `<b>${esc(record.lane_label)}</b>`],
        ["<b>REGISTER</b>", esc(header.batch_line)],
        ["<b>DISTRIBUTION</b>", esc(header.distribution)],
        ["<b>PRIORITY</b>", esc(header.priority), "is-warn"],
        ["<b>DATA AS OF</b>", esc(header.data_as_of)],
        ["<b>DETAIL SCALE</b>", esc(header.detail_scale)],
      ])}
      <p class="dossier-mark-note">${esc(header.marking_note)}</p>
    </div>

    ${jump}

    <section class="dossier-live">
      <div class="dossier-live-head"><span>STATE AUTHORITY · GEORGIA ATTORNEY GENERAL</span><span class="dossier-live-tag">PRIMARY</span></div>
      <div class="dossier-kv">${renderKv(authorityRows)}</div>
    </section>

    <section class="dossier-jurisdiction gc-lane-banner ${laneClass}">
      <div class="dossier-live-head"><span>GLASS BOUNDARY · ${esc(record.lane_label)}</span><span class="dossier-live-tag">${esc(record.id)}</span></div>
      <p class="dossier-p"><b>BOUNDARY RULE:</b> ${
        record.lane === "DETECTED"
          ? "This record appears in a logged public enforcement, recall or warning source. A recall is a product-safety action, not an automatic FBPA violation."
          : record.lane === "UNDETECTED"
            ? "This record documents a failure to report or respond, or an outbreak without a recall. It is not a court finding or a penalty order."
            : "This record documents that no public dataset exists. It is not a finding that no violation occurred."
      }</p>
    </section>

    <section class="dossier-declared">
      <h4 id="gc-sec-1">1. Full brief and full metrics</h4>
      <p class="dossier-p"><b>${esc(record.term)}</b> — ${esc(record.status)} · ${esc(record.date)}.</p>
      ${record.brief.map((line) => `<p class="dossier-p">${esc(line)}</p>`).join("")}
      <h5>Record particulars</h5>
      <div class="dossier-sample">${renderKv(subjectRows)}</div>
      <h5>Full metrics — bold labels, values and states</h5>
      <div class="gc-metrics-wrap">
        ${dossierTable(["<b>METRIC</b>", "<b>VALUE</b>", "<b>STATE</b>"], metricRows)}
      </div>
      <p class="dossier-foot">${esc(record.definition)}</p>

      <h4 id="gc-sec-2">2. Live authority check — fetched on this request</h4>
      <div class="dossier-sample">${renderKv(liveRows)}</div>
      ${dossierTable(["<b>OFFICIAL SOURCE</b>", "<b>STATUS</b>", "<b>CHECK</b>", "<b>LATEST ITEM IN WINDOW</b>"], sourceRows)}
      <p class="dossier-foot">A live page response proves only that the official page answered at the stated time. It does not make the reference snapshot complete, and it does not turn an unnamed business into a subject of the record. No agency was asked for non-public data.</p>

      <h4 id="gc-sec-3">3. Absences — what this record cannot show</h4>
      <p class="dossier-p">These absences are part of the record. Read them before treating any blank field as a clean result.</p>
      <ol class="dossier-list dossier-ordered gc-absence-list">${record.absences.map((line) => `<li><b>${esc(line)}</b></li>`).join("")}</ol>

      <h4 id="gc-sec-4">4. Business population and county coordinates</h4>
      <p class="dossier-p">The observation window is narrow. Public enforcement records touch only a fragment of Georgia's business population. These are population figures, not violation counts.</p>
      <div class="dossier-sample">${renderKv(populationRows)}</div>

      <h4 id="gc-sec-5">5. Full statutory ledger — 11 authorities</h4>
      <p class="dossier-p">Each statute below is published law. Open a card to read its operative standard, prohibitions or requirements, and penalties. The record's statutory basis is <b>${esc(subject.statute)}</b>.</p>
      <div class="gc-dossier-statutes">${statuteHtml}</div>

      <h4 id="gc-sec-6">6. Penalty matrix and enforcement reality</h4>
      ${dossierTable(["<b>PENALTY / DOCKET</b>", "<b>TERM</b>", "<b>STATUS</b>"], penaltyRows)}
      <p class="dossier-foot">${esc(payload.enforcement_note)}</p>

      <h4 id="gc-sec-7">7. Method, live gate and record limits</h4>
      <ol class="dossier-list dossier-ordered">
        <li><b>Resolve the county and lane.</b> Record serial maps to one of 159 counties and one of three lanes: detected, undetected or absence.</li>
        <li><b>Read the official authority pages.</b> The Attorney General releases page and the GDA recalls page are fetched on the request. A failed fetch is shown as unreachable or partial; no failure is hidden.</li>
        <li><b>Attach the reference snapshot item.</b> A named public record is attached only where the source names it. Otherwise a statewide or multi-state record is marked as such, and a county absence is marked as a data gap.</li>
        <li><b>State the statutory cross-walk.</b> The penal statute is named, but a recall or warning is not converted into a court finding.</li>
        <li><b>List every absence.</b> County counts, complaint data, black-market exposure and recall-to-penalty links are named when missing.</li>
        <li><b>Keep the live gate separate.</b> The CISA KEV advisory below measures the desk's live transport on this tick. It is not a fact about this business, county or violation.</li>
        <li><b>Do not move the reader.</b> New batches append without re-fetching the open dossier or shifting the page.</li>
      </ol>

      <section class="dossier-live">
        <div class="dossier-live-head"><span>LIVE GATE · MEASURED THIS TICK · NOT A FACT ABOUT THIS RECORD</span><span class="dossier-live-tag">${esc(gate.band ?? "LIVE")}</span></div>
        <div class="dossier-kv">${renderKv([
          ["<b>GATE STATE</b>", `<span class="badge ${quarantined ? "is-overdue" : "is-clear"}">${esc(gate.state)}</span>`],
          ["<b>ADVISORY</b>", `<code>${esc(gate.cve)}</code>`],
          ["<b>VENDOR / PRODUCT</b>", esc(`${gate.vendor} — ${gate.product}`)],
          ["<b>ADDED / DUE</b>", esc(`${gate.date_added} → ${gate.due_date}`)],
          ["<b>DERIVED STATUS</b>", quarantined ? "withheld" : esc(gate.status)],
          ["<b>EPSS</b>", quarantined ? "—" : esc(gate.epss === null ? "unscored" : gate.epss)],
          ["<b>DESK SCORE / BAND</b>", quarantined ? "withheld (no score)" : `${esc(gate.score)} · ${esc(gate.band)}`],
          ["<b>FEC</b>", `injected ${esc(gate.fec.injected)} · corrected ${esc(gate.fec.corrected)} · ${esc(gate.fec.frame_bytes)} B`],
          ["<b>ML-DSA-65 SEAL</b>", `<code>${esc(gate.seal.signature_prefix)}…</code>`],
        ])}</div>
        <p class="dossier-foot">One live CISA KEV advisory routed to this desk's transport. It says nothing about the named entity, county, business or consumer record.</p>
      </section>

      ${addendumHtml}
      ${contaminantHtml}

      <p class="dossier-foot">${esc(payload.note)}</p>
    </section>
  </article>`;
}
