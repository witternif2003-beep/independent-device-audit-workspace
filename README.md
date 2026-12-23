# Integrity Desk — Omega Live Authority Feed

A live evidence desk over the **CISA Known Exploited Vulnerabilities** catalog. One advisory enters every
3 seconds through an HMAC source check, a closed schema, an FEC frame round trip and an ML-DSA-65 seal before
it can render. Anything that fails a gate is quarantined with the proof of the check that refused it.

The deployment is a static frontend plus stateless Node functions. **Nothing here is a substitute for the
full Omega fabric**; see [Declared vs applied](#declared-vs-applied).

## What runs

| Layer | Implementation | Notes |
| --- | --- | --- |
| Authority source | `lib/omega/kev.mjs` | Bundled CISA KEV snapshot (catalog of record) + live drift check against the CISA feed |
| Enrichment | `lib/omega/kev.mjs` | FIRST EPSS scores, 10-minute cache, shown as context only |
| Transport FEC | `lib/omega/fec.mjs` | LDPC-style sparse frame (512,256), hard-decision bit-flipping, corrections of 2–4 bits |
| Storage FEC | `lib/omega/fec.mjs` | Cauchy Reed-Solomon (8+4) MDS erasure code, proven by erasing four shards per snapshot |
| Schema | `lib/omega/schema.mjs` | Closed contract: every field required, unknown fields rejected |
| Provenance | `lib/omega/pqc.mjs` | ML-DSA-65 (FIPS 204) signatures, 3,309 bytes; ML-KEM-768 (FIPS 203) handshake, 1,088-byte ciphertext |
| Ledger | `lib/omega/ledger.mjs` | Epoch-anchored SHA-256 chain (512 records per epoch), rebuildable from the clock alone |
| Control plane | `lib/omega/admin.mjs` | MFA, dual control, sealed-path refusal, ML-DSA-signed audit chain |
| Telemetry | `lib/omega/telemetry.mjs` | procfs counters where mounted; eBPF reported as unavailable |

## Endpoints

| Route | Purpose |
| --- | --- |
| `GET /api/snapshot` | Full window: records, seals, integrity counters, quarantine |
| `GET /api/feed` | SSE: `snapshot` on connect, then one `update`/`quarantine` event per tick |
| `GET /api/record?seq=` | One packet with its ML-DSA signature and verification result |
| `GET /api/verify` | Rebuilds the epoch and verifies every seal and signature |
| `GET /api/authority` | Live CISA drift check and EPSS health |
| `GET /api/telemetry` | Host metrics and capability state |
| `GET,POST /api/admin` | OMEGA policy decisions and the signed audit log |
| `POST /api/ingest` | Signed write gateway; returns **503 until `INGRESS_HMAC_SECRET` is set** |
| `GET /api/anomalies` | Live source rows: KEV fields + EPSS only, with all 56 offices and 63 posts as recipients |
| `GET /api/anomaly-feed` | SSE: full snapshot, then a `check` event every tick; a new snapshot only when the source changes |

## Live anomaly watch

`lib/omega/anomalies.mjs` derives every row from published source fields only: CISA's `dateAdded`,
`dueDate`, `knownRansomwareCampaignUse` and `forensicTriage`, plus the current FIRST EPSS score. A row
exists only when one of those fields crosses a stated threshold. Each row carries the source field, the
action the desk would take, and links to the NVD record and the EPSS API.

The 56 domestic offices (`data/field-offices.json`) and 63 international posts (`data/intl-posts.json`)
are **recipient labels** from the public directories. They all receive the same live queue. No office or
post was contacted, no per-office telemetry exists, and no row is attributed to a specific office.

**Honest scope:** there is no SIGINT, intercept, collection or office sensor feed in this deployment.
The Addendum 64 controls are listed on the desk as supplied requirements with their real status
(`NOT APPLIED`), not as simulated detections or exercise results. The retired dossier and mesh endpoints
answer `410 SIMULATION_REMOVED`.

## Run locally

```bash
npm install
npm run dev        # http://0.0.0.0:3009
npm test           # 21 unit tests
npm run build      # copies public/ to dist/
```

Optional environment:

```bash
OMEGA_SEAL_SEED=...       # derives the ML-DSA / ML-KEM key material (default: dev seed)
INGRESS_HMAC_SECRET=...   # enables the write gateway; unset means every write is refused
```

## Refreshing the authority catalog

`data/kev-snapshot.json` is the catalog of record so every stateless instance derives the same chain.
To refresh it:

```bash
curl -fsS https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json -o /tmp/kev.json
node scripts/refresh-catalog.mjs /tmp/kev.json
npm test
```

`/api/authority` reports drift between the snapshot and the live feed, so a stale catalog is visible rather
than silent.

## Declared vs applied

Written as infrastructure code, **never applied** — no cloud credentials exist in this workspace:

- `infra/terraform/main.tf` — S3 Object Lock (COMPLIANCE, 10 years), KMS key, MSK cluster. The KMS key is
  RSA-4096 because AWS has no ML-DSA key spec; the ML-DSA signatures in this repo are produced in-process.
- `infra/k8s/tetragon-worm-guard.yaml` — Tetragon `TracingPolicy` that kills writers to the WORM mount.
- `infra/k8s/istio-pqc-mtls.yaml` — `PeerAuthentication` STRICT mTLS. It does **not** claim mesh-level PQC;
  the post-quantum exchange happens at the application layer where it can be verified.
- `.github/workflows/build.yml` — tests, build, SBOM, provenance; image signing is behind `ENABLE_IMAGE_SIGNING`.

Not present at all: Kafka, Aurora/Postgres, Redis, a durable WORM store, eBPF sensors, FPGA/SmartNIC offload,
and the Rust FEC bridge. The seal window is clock-derived, so it is reproducible but not persistent: a record
is canonical only inside its 512-record epoch.

## Limits worth stating

- The FEC decoder is hard-decision bit flipping over a small sparse matrix. It corrects a handful of bits; it
  is not a soft-decision decoder and makes no line-rate claim.
- PQC keys derive from a process seed. Every instance agrees, but this is a demo key hierarchy, not an
  HSM-backed ceremony, and there is no revocation path.
- Disposition (CLEARED / OPEN / OVERDUE) is derived here from the sealed deadline, ransomware flag and live
  EPSS. It is this desk's screen, not a CISA finding.
- This is an independent monitor. It is not operated by, endorsed by, or affiliated with CISA, NIST or FIRST.
- There is no SIGINT, intercept, collection or per-office sensor source. The 119 offices and posts are
  recipient labels only; no office-specific incident, asset or signal data is present.
- Severity, ordering and action text are this desk's screen over source fields. They are not CISA findings
  and do not predict an attack.
