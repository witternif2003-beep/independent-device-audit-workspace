# Target Monorepo Architecture Specification

This document details the target monorepo architecture (`/integrity-system`) for separating the read-only dashboard UI from the ingestion gateway, stream-processing pipeline, and admin control plane.

## Monorepo Layout (Turborepo)

```
/integrity-system
├── /apps
│   ├── /dashboard          # React + Vite (Read-Only Dashboard UI)
│   ├── /ingress-gateway    # Node.js/Fastify (mTLS, Signature & Schema Validation)
│   ├── /stream-processor   # Go / Rust (High-throughput Validation & Hash Chaining)
│   └── /read-api           # Node.js (Server-Sent Events / WebSockets for UI)
├── /packages
│   ├── /db-schema          # Prisma / PostgreSQL (Append-only WORM tables)
│   ├── /contracts          # Protobuf / Zod (Strict field-level contracts)
│   └── /gimbl-auth         # Middleware for the admin control plane
├── docker-compose.yml      # Local dev environment (Kafka, Postgres, Redis)
└── turbo.json
```

## Architectural Components

1. **Ingress Gateway (`/apps/ingress-gateway`)**:
   - Validates mTLS and HMAC source signatures.
   - Enforces strict Zod/Protobuf schema validation (fail-closed).
   - Computes SHA-256 record hashes before emitting to Kafka event streams.
   - Routes schema failures and unauthorized payloads to a quarantine dead-letter queue (DLQ).

2. **Stream Processor (`/apps/stream-processor`)**:
   - Consumes from `validated-evidence-stream`.
   - Checks idempotency keys to prevent duplicate processing.
   - Computes append-only chain seals linked to prior record hashes.
   - Writes to append-only WORM PostgreSQL tables.
   - Publishes updates to Redis Pub/Sub for real-time read API consumers.

3. **Read API (`/apps/read-api`)**:
   - Subscribes to Redis Pub/Sub channels.
   - Streams updates to the frontend via Server-Sent Events (SSE) or WebSockets.
   - Enforces display rules: quarantined or unverified fields emit quarantine events rather than authoritative data.

4. **Frontend Dashboard (`/apps/dashboard`)**:
   - React + Vite dashboard displaying overview, office coverage, device register, and deployment views.
   - Subscribes to real-time update streams.
   - Displays quarantine warnings when data fails validation contract checks.

5. **Gimbl Admin Control Plane (`/packages/gimbl-auth`)**:
   - Enforces OIDC + MFA authentication.
   - Requires dual-control approvals for schema or policy changes.
   - Validates administrative requests against policy-as-code.
   - Emits immutable, WORM-backed audit logs for every admin action.

## Deployment Target Topology

- **Frontend**: Static / Jamstack deployment on Vercel (`/apps/dashboard`), configured for read-only preview.
- **Backend Services**: AWS ECS or Kubernetes for `/apps/ingress-gateway`, `/apps/stream-processor`, and `/apps/read-api`.
- **Database**: Amazon Aurora PostgreSQL with WORM compliance mode.
- **Message Broker**: Apache Kafka / AWS MSK.
- **Cache**: Redis ElastiCache for real-time SSE broadcasting.
