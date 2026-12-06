function renderFabric() {
  const snapshot = state.snapshot;
  if (!snapshot) return;
  const { integrity, ledger, storage, pqc } = snapshot;

  $("fec-grid").innerHTML = renderKv([
    ["Family", `<code>${esc(integrity.frames_checked ? "LDPC(512,256,sparse-6,7)" : "LDPC")}</code>`],
    ["Frames checked", `${integrity.frames_checked}`],
    ["Corrected bits", `${integrity.bit_errors_corrected}`],
    ["Injected per packet", "2\u20134"],
    ["Decoder", "hard decision bit-flipping, threshold 3"],
  ]);

  $("storage-grid").innerHTML = renderKv([
    ["Scheme", `<code>${esc(storage.family)}</code>`],
    ["Shards", `${storage.data_shards} data + ${storage.parity_shards} parity`],
    ["Erased in proof", `${storage.erased}`],
    ["Recovered", storage.ok ? "byte-identical" : "mismatch", storage.ok ? "is-good" : "is-bad"],
    ["Object lock", "declared in infra/terraform \u2014 not applied", "is-warn"],
  ]);

  $("pqc-grid").innerHTML = renderKv([
    ["Seal signature", `<code>${esc(pqc.keys.algorithm)}</code> / ${esc(pqc.keys.standard)}`],
    ["Signature bytes", `${esc(pqc.keys.public_key_bytes ? 3309 : 0)}`],
    ["Key mode", esc(pqc.keys.mode)],
    ["Public fingerprint", `<code>${esc(pqc.keys.public_key_fingerprint)}</code>`],
    ["Handshake", `${esc(pqc.algorithm)} \u00b7 ${esc(pqc.standard)}`],
    ["Ciphertext bytes", `${pqc.ciphertext_bytes}`],
    ["Round trip", pqc.roundtrip_ok ? "shared secret matched" : "mismatch", pqc.roundtrip_ok ? "is-good" : "is-bad"],
  ]);

  $("ledger-grid").innerHTML = renderKv([
    ["Height", `${ledger.height}`],
    ["Epoch", `${ledger.epoch} \u00b7 ${ledger.epoch_length} records`],
    ["Latest seal", `<code>${esc(shortHash(ledger.latest_seal, 18, 10))}</code>`],
    ["Acceptance", `${ledger.acceptance_rate}%`, ledger.acceptance_rate > 95 ? "is-good" : "is-warn"],
    ["Accepted / rejected", `${ledger.accepted_in_epoch} / ${ledger.rejected_in_epoch}`],
    ["Signatures", `${integrity.signatures} ML-DSA-65`, "is-good"],
  ]);
  $("ledger-epoch-label").textContent = `EPOCH ${ledger.epoch}`;
}

function renderAuthority() {
  const authority = state.authority;
  const panel = $("authority-panel");
  const stateLabel = $("authority-state");
  if (!authority) {
    panel.innerHTML = `<div class="chain-empty">Authority feed not reachable from this session.</div>`;
    stateLabel.textContent = "UNAVAILABLE";
    return;
  }
  const live = authority.state === "LIVE_AUTHORITY_REACHABLE";
  stateLabel.textContent = live ? "LIVE FEED REACHABLE" : "SNAPSHOT FALLBACK";
  panel.innerHTML = renderKv([
    ["Publisher", esc(authority.publisher)],
    ["Feed", `<code>${esc(authority.feed)}</code>`],
    ["Catalog version", `${esc(authority.live_version ?? authority.snapshot_version)} ${live ? "" : "(snapshot)"}`],
    ["Released", esc(authority.live_released ?? authority.snapshot_released)],
    ["Entries", `${esc(authority.live_count ?? authority.snapshot_count)}`],
    [
      "Drift vs snapshot",
      authority.drift === null ? "unknown" : `${authority.drift} new advisory${authority.drift === 1 ? "" : "ies"} on the feed`,
      authority.drift === 0 ? "is-good" : "is-warn",
    ],
    ["EPSS enrichment", authority.epss?.ok ? `${authority.epss.scored} CVEs scored by FIRST` : `unavailable (${esc(authority.epss?.error ?? "no data")})`, authority.epss?.ok ? "is-good" : "is-warn"],
  ]);
  $("side-catalog").textContent = authority.publisher ?? "CISA KEV";
  $("side-version").textContent = `catalog ${authority.snapshot_version ?? ""} \u00b7 ${authority.snapshot_count ?? 0} entries`;
}
