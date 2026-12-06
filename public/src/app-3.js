async function openRecord(seq) {
  const dialog = $("record-dialog");
  const content = $("record-content");
  $("record-title").textContent = `Record ${seq}`;
  content.innerHTML = `<div class="chain-empty">Loading sealed packet…</div>`;
  dialog.showModal();
  try {
    const response = await fetch(`/api/record?seq=${encodeURIComponent(seq)}`, { headers: { accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "record unavailable");
    const record = data.record;
    $("record-title").textContent = `${record.cve_id} \u00b7 ${record.product}`;
    content.innerHTML = `
      ${renderKv([
        ["Vendor", esc(record.vendor)],
        ["Product", esc(record.product)],
        ["Class", esc(record.hardware_class)],
        ["Status", `<span class="badge ${STATUS_CLASS[record.disposition?.status] ?? ""}">${esc(record.disposition?.status ?? "OPEN")}</span>`],
        ["Severity", `<span class="badge ${SEVERITY_CLASS[record.disposition?.severity] ?? ""}">${esc(record.disposition?.severity ?? "UNSCORED")}</span>`],
        ["Added / due", `${esc(record.date_added)} \u2192 ${esc(record.due_date)}`],
        ["EPSS", record.disposition?.epss === null ? "not scored" : `${(record.disposition?.epss ?? 0).toFixed(4)} (p${(record.disposition?.epss_percentile ?? 0).toFixed(2)})`],
        ["Authority", `${esc(record.source_authority)} \u00b7 ${esc(record.catalog_version)}`],
        ["Record hash", `<code>${esc(record.record_hash)}</code>`],
        ["Chain seal", `<code>${esc(record.seal)}</code>`],
        ["FEC", `${record.checks.fec_corrected}/${record.checks.fec_injected} bits corrected \u00b7 ${esc(record.checks.fec_family)}`, record.checks.fec ? "is-good" : "is-bad"],
        ["Signature", `${esc(data.seal_signature.alg)} \u00b7 ${esc(data.seal_signature.signature_bytes)} bytes \u00b7 ${data.seal_signature_verified ? "verified" : "invalid"}`, data.seal_signature_verified ? "is-good" : "is-bad"],
      ])}
      <h3>Sealed payload</h3>
      <pre class="mono-block">${esc(JSON.stringify(record, (key, value) => (key === "seal_signature" ? undefined : value), 2))}</pre>
      <h3>ML-DSA-65 signature (base64)</h3>
      <pre class="mono-block">${esc(data.seal_signature.signature)}</pre>`;
  } catch (error) {
    content.innerHTML = `<div class="chain-empty">${esc(error.message)}</div>`;
  }
}

/* ---------------------------------------------------------------- */
/* Operations view                                                   */
/* ---------------------------------------------------------------- */

function toneForState(value) {
  if (/^(AVAILABLE|OK|LIVE)/.test(value)) return "is-good";
  if (/UNAVAILABLE|UNMOUNTED|NOT_CONFIGURED/.test(value)) return "is-warn";
  return "";
}

async function loadTelemetry() {
  try {
    const response = await fetch("/api/telemetry", { headers: { accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "telemetry failed");
    $("telemetry-grid").innerHTML = [
      ["PQC HANDSHAKES", data.counters.pqc_handshakes, "ML-KEM-768 round trips"],
      ["FEC CORRECTIONS", data.counters.fec_errors_corrected, "bits repaired in window"],
      ["SEALS WITNESSED", data.counters.worm_seals_validated, "chain positions"],
      ["QUARANTINE", data.counters.quarantine_events, "packets refused"],
    ]
      .map(
        ([label, value, note]) =>
          `<div class="tile"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`,
      )
      .join("");

    $("capability-body").innerHTML = Object.entries(data.capabilities)
      .filter(([key]) => !key.endsWith("_reason"))
      .map(([key, value]) => {
        const reasonKey = `${key}_reason`;
        return `<tr><td class="cell-mono">${esc(key)}</td><td><span class="badge ${toneForState(value) === "is-good" ? "is-clear" : "is-open"}">${esc(value)}</span></td><td style="font-size:10px;color:#7b877e">${esc(data.capabilities[reasonKey] ?? "\u2014")}</td></tr>`;
      })
      .join("");

    $("host-grid").innerHTML = renderKv([
      ["Node", esc(data.process.node)],
      ["Region", esc(data.process.region)],
      ["RSS / heap", `${data.process.rss_mb} MB / ${data.process.heap_used_mb} MB`],
      ["Event loop lag", `${data.process.event_loop_lag_ms} ms`, data.process.event_loop_lag_ms < 40 ? "is-good" : "is-warn"],
      ["procfs", data.host.available ? "mounted" : "unmounted", data.host.available ? "is-good" : "is-warn"],
      ["Load (1m)", data.host.load1 === null ? "n/a" : String(data.host.load1)],
      ["Memory available", data.host.mem_available_mb === null ? "n/a" : `${data.host.mem_available_mb} MB`],
      ["eBPF events", `${data.kernel_security_events.observed} \u00b7 ${esc(data.kernel_security_events.reason)}`, "is-warn"],
    ]);
    $("host-region").textContent = String(data.process.region).toUpperCase();
  } catch {
    $("telemetry-grid").innerHTML = `<div class="chain-empty" style="grid-column:1/-1">Telemetry unavailable.</div>`;
  }
}
