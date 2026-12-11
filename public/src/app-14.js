
function gfIndicatorBlock(metric) {
  const tone = metric.status === "OBSERVED" ? "is-overdue" : "is-clear";
  return `<article class="gf-indicator">
    <header>
      <span class="gf-ind-code">${esc(metric.code)}</span>
      <h5>${esc(metric.metric)}</h5>
      <span class="badge ${tone}">${esc(metric.status)}</span>
    </header>
    <div class="gf-ind-grid">
      ${renderKv([
        ["Category", esc(metric.category)],
        ["Observed", `<b>${esc(metric.display_value)}</b>`],
        ["Baseline", esc(metric.baseline)],
        ["Deviation", `${esc(metric.deviation_pct)}%`],
        ["Threshold", esc(metric.threshold)],
        ["Authority", esc(metric.standard)],
      ])}
    </div>
    <p class="gf-ind-def">${esc(metric.definition)}</p>
    ${metric.sector_framing ? `<p class="gf-ind-framing"><b>Sector application.</b> ${esc(metric.sector_framing)}</p>` : ""}
    <p class="gf-ind-evidence"><b>Observed evidence.</b> ${esc(metric.evidence)}</p>
  </article>`;
}

function gfDossierHtml(payload) {
  const header = payload.header;
  const record = payload.record;
  const live = payload.live;
  const book = record.balance_sheet;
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

  return `<article class="gf-dossier-body">
    <div class="gf-dossier-head">
      <div class="dossier-mark"><span class="dossier-tag">DECLARED EXERCISE</span> ANOMALY ${esc(header.addendum)} \u00b7 ${esc(record.sector.short)} \u00b7 ${esc(record.county.toUpperCase())} COUNTY</div>
      <h3 class="dossier-subject">${esc(header.subject)}</h3>
      <div class="dossier-sub">REPORT ${esc(header.report)} \u00b7 WINDOW ${esc(header.window)} \u00b7 MEASURED ${esc(live.measured_at)} \u00b7 TICK ${esc(live.tick_ms / 1000)}s</div>
    </div>

    <div class="dossier-kv">
      ${renderKv([
        ["CLASSIFICATION", "EXERCISE//DECLARED-FINANCE", "is-warn"],
        ["REGISTER", esc(header.batch_line)],
        ["DISTRIBUTION", esc(header.distribution)],
        ["PRIORITY", esc(header.priority), "is-warn"],
        ["DATA AS OF", esc(header.data_as_of)],
        ["DETAIL SCALE", esc(header.detail_scale)],
      ])}
      <p class="dossier-mark-note">${esc(header.marking_note)}</p>
    </div>

    <section class="dossier-jurisdiction">
      <div class="dossier-live-head"><span>ENTITY \u00b7 ${esc(record.sector.label.toUpperCase())}</span><span class="dossier-live-tag">${esc(record.entity.id)}</span></div>
      <div class="dossier-kv">${renderKv([
        ["Entity", esc(record.entity.name)],
        ["Type", esc(record.entity.kind)],
        ["Role", esc(record.entity.role)],
        ["County / seat", `${esc(record.county)} County \u2014 ${esc(record.seat)}`],
        ["Owner", esc(record.entity.owner)],
        ["Address (exercise)", esc(record.entity.address)],
        ["Fiscal year", esc(record.entity.fiscal_year)],
        ["Employees", record.entity.employees === null ? "\u2014" : esc(record.entity.employees)],
        ["Budget / inflow", money(record.entity.budget)],
        ["Payroll", record.entity.payroll === null ? "\u2014" : money(record.entity.payroll)],
        ["Procurement", record.entity.procurement === null ? "\u2014" : money(record.entity.procurement)],
        ["Grants", record.entity.grants === null ? "\u2014" : money(record.entity.grants)],
        ["Fund balance", money(record.entity.fund_balance)],
        ["Materiality", money(record.entity.materiality)],
        ["Oversight", esc(record.entity.oversight)],
        ["Cycle", `${esc(record.round)} \u2014 the register revisits every entity with a new case`],
      ])}</div>
    </section>

    <section class="dossier-live">
      <div class="dossier-live-head"><span>LIVE GATE \u00b7 MEASURED THIS TICK</span><span class="dossier-live-tag">${esc(payload.profile_basis)}</span></div>
      <div class="dossier-kv">${renderKv(liveRows)}</div>
      <p class="dossier-foot">One live CISA KEV advisory routed to this node: it is a statement about the advisory, not about any household, bank or county.</p>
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
      <div class="dossier-banner">DECLARED \u2014 EXERCISE NARRATIVE \u00b7 NOT VALIDATED \u00b7 NOT A CREDIT, TAX OR BANK RECORD</div>

      <h4>1. Term, definition and espionage finance context</h4>
      <p class="dossier-p"><b>${esc(record.term)}</b> \u2014 ANOMALY ${esc(header.addendum)} [${esc(record.status)}] \u00b7 risk ${esc(record.category)} \u00b7 ${esc(record.date)}.</p>
      <p class="dossier-p">${esc(record.definition)}</p>
      <div class="dossier-sample">${renderKv([
        ["Institutions reviewed", esc(record.finance_context.institutions.join("; "))],
        ["Accounts / statements", `${esc(record.finance_context.accounts_reviewed)} accounts \u00b7 ${esc(record.finance_context.statements_reviewed)} statements`],
        ["Crypto wallets", esc(record.finance_context.crypto_wallets)],
        ["Linked addresses", esc(record.finance_context.linked_addresses)],
        ["Indicators / controls", `${esc(record.finance_context.indicator_count)} indicators \u00b7 ${esc(record.finance_context.practice_count)} controls`],
      ])}</div>

      <h4>2. Balance sheet \u2014 all assets and liabilities</h4>
      <p class="dossier-p">${esc(book.basis)}. Every asset and liability line is valued in U.S. dollars as of ${esc(book.as_of)}. The net position is assets less liabilities. The entity budget, payroll, procurement, grants, employees, fund balance and materiality are set out below and reuse the same ten asset, eight liability and six income slots for every sector.</p>
      <div class="dossier-sample">${renderKv([
        ["Budget / inflow", money(record.sector_accounting.budget)],
        ["Payroll", record.sector_accounting.payroll === null ? "\u2014" : money(record.sector_accounting.payroll)],
        ["Procurement", record.sector_accounting.procurement === null ? "\u2014" : money(record.sector_accounting.procurement)],
        ["Grants", record.sector_accounting.grants === null ? "\u2014" : money(record.sector_accounting.grants)],
        ["Employees", esc(record.sector_accounting.employees)],
        ["Fund balance", money(record.sector_accounting.fund_balance)],
        ["Materiality", money(record.sector_accounting.materiality)],
        ["Fiscal year", esc(record.sector_accounting.fiscal_year)],
        ["Oversight", esc(record.sector_accounting.oversight)],
      ])}</div>
      <h5>Assets</h5>
      ${dossierTable(["Asset line", "Value (USD)", "Share of assets"], book.assets.map((row) => [row.label, money(row.value), `${row.share_pct}%`]))}
      <h5>Liabilities</h5>
      ${dossierTable(["Liability line", "Balance (USD)", "Rate", "Share of debt"], book.liabilities.map((row) => [row.label, money(row.value), row.rate_pct ? `${row.rate_pct}%` : "\u2014", `${row.share_pct}%`]))}
      <div class="dossier-sample">${renderKv([
        ["Total assets", money(book.assets_total)],
        ["Total liabilities", money(book.liabilities_total)],
        ["Net worth", `<b>${esc(money(book.net_worth))}</b>`, book.net_worth >= 0 ? "is-good" : "is-bad"],
        ["Liquid assets", money(book.liquid_assets)],
        ["Debt to assets", `${esc(book.debt_to_asset_pct)}%`],
        ["Currency", esc(book.currency)],
      ])}</div>

      <h4>3. Income, tax accounting and unreported income</h4>
      <p class="dossier-p">${esc(record.income_statement.basis)}. Every revenue line is valued in U.S. dollars.</p>
      ${dossierTable(["Income line", "Amount (USD)"], record.income_statement.rows.map((row) => [row.label, money(row.value)]))}
      <div class="dossier-sample">${renderKv([
        ["Reported income", money(record.income_statement.total_reported)],
        ["With unreported income", money(record.income_statement.total_with_unreported)],
        ["Effective tax rate", `${esc(record.income_statement.effective_tax_rate_pct)}%`],
      ])}</div>
      <h5>Tax accounting</h5>
      <div class="dossier-sample">${renderKv([
        ["Adjusted gross income", money(record.tax_accounting.agi)],
        ["Taxable income", money(record.tax_accounting.taxable_income)],
        ["Withheld", money(record.tax_accounting.withheld)],
        ["Credits", money(record.tax_accounting.credits)],
        ["Underpayment", money(record.tax_accounting.underpayment)],
        ["Georgia income tax", money(record.tax_accounting.georgia_tax)],
        ["Modelled penalty", money(record.tax_accounting.penalty)],
        ["Unreported income", money(record.tax_accounting.unreported_income)],
        ["Forms on file", esc(record.tax_accounting.forms.join(" \u00b7 "))],
      ])}</div>

      <h4>4. All monetary transactions \u2014 today</h4>
      ${dossierTable(
        ["Time (UTC)", "Type", "Counterparty", "Amount", "Channel", "Flag"],
        record.transactions.map((row) => [gfTime(row.time), row.type, row.counterparty, money(row.amount), row.channel, row.flag]),
      )}

      <h4>5. Suspicious transaction register</h4>
      ${dossierTable(
        ["Reference", "Kind", "Amount", "Window", "Authority"],
        record.suspicious_transactions.map((row) => [row.id, row.kind, money(row.amount), row.window, row.basis]),
      )}
      <p class="dossier-foot">The register applies the reporting thresholds it names. No report was filed: these are declared exercise transactions, and no bank or exchange was queried.</p>

      <h4>6. Virtual currency \u2014 every wallet and transfer</h4>
      ${dossierTable(
        ["Chain", "Wallet", "Balance", "Inflow", "Outflow", "Exposure"],
        record.crypto.holdings.map((row) => [row.chain, `${row.wallet.slice(0, 18)}\u2026`, money(row.balance_usd), money(row.inflow_usd), money(row.outflow_usd), row.exposure]),
      )}
      <div class="dossier-sample">${renderKv([
        ["Total digital assets", money(record.crypto.total_usd)],
        ["Travel-rule gaps", esc(record.crypto.travel_rule_gaps)],
        ["Mixer exposure", esc(record.crypto.mixer_exposure)],
      ])}</div>

      <h4>7. Investment positions</h4>
      ${dossierTable(
        ["Symbol", "Position", "Type", "Units", "Value", "Unrealised"],
        record.investments.positions.map((row) => [row.symbol, row.name, row.type, row.units, money(row.value_usd), money(row.unrealized_usd)]),
      )}
      <div class="dossier-sample">${renderKv([
        ["Portfolio value", money(record.investments.total_usd)],
        ["Annualised turnover", `${esc(record.investments.turnover_pct)}%`],
        ["Fees paid", money(record.investments.fees_usd)],
      ])}</div>

      <h4>8. Purchases \u2014 every item and every linked address</h4>
      ${dossierTable(["Purchase", "Delivered to", "Amount", "Window"], record.purchases.rows.map((row) => [row.item, row.address, money(row.amount), row.month]))}
      <h5>Purchases by address</h5>
      ${dossierTable(["Address label", "Address", "Purchases", "Spend"], record.purchases.by_address.map((row) => [row.label, row.address, row.purchases, money(row.spend_usd)]))}
      <div class="dossier-sample">${renderKv([["Total purchases", money(record.purchases.total_usd)]])}</div>

      <h4>9. All 25 finance indicators at 10,000% detail</h4>
      <p class="dossier-p">${esc(record.metrics.basis)}</p>
      <div class="gf-indicators">${record.metrics.rows.map(gfIndicatorBlock).join("")}</div>
      <p class="dossier-foot">${esc(record.metrics.observed)} of 25 observed on this record. Negative results are kept so the reader can see what the collection did not see; the indicator set is published, the observations are declared.</p>

      <h4>10. 175 applied controls \u2014 700% practice uplift</h4>
      <p class="dossier-p">${esc(record.practice_summary.basis)} Each family below lists all 25 controls; open a family to read every applied practice.</p>
      <div class="gf-practices">
        ${record.practices.map((family) => `<details>
          <summary><b>${esc(family.key)}</b><span>${esc(family.count)} applied \u00b7 ${esc(family.standard)}</span></summary>
          <ol class="dossier-list dossier-ordered">${family.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ol>
        </details>`).join("")}
      </div>

      <h4>11. Impact and financial forensic method</h4>
      <ul class="dossier-list">${record.impact.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
      <ol class="dossier-list dossier-ordered">${record.forensic_methodology.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>

      <h4>12. Charges, chain and declared status</h4>
      <p class="dossier-p">Declared charges on the record: ${record.charges.map((charge) => `<b>${esc(charge)}</b>`).join("; ")}.</p>
      <p class="dossier-p">Case chain: ${esc(record.entity.id)} \u00b7 ${esc(record.sector.short)} \u00b7 ${esc(record.county)} County \u00b7 pass ${esc(record.round)} \u00b7 batch ${esc(record.batch)} of no ceiling. These are exercise fields, not a charging decision, a tax assessment, an audit opinion or a court record.</p>

      <p class="dossier-foot">${esc(payload.note)}</p>
    </section>
  </article>`;
}
