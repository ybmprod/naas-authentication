# Architecture: OpenGate NaaS Fraud And Silent-Auth Layer

## Architectural Style & Dependency Rule
This project follows **Clean Architecture** and **Domain-Driven Design (DDD)** principles inside a cohesive Next.js 16 modular monolith so it runs cleanly on local infrastructure today and splits cleanly into Rust/Go microservices later (Phases 2–4).

```text
  [ External Bank / Fintech ]     [ Developer Portal / Admin Browser ]
               │                                   │
               ▼                                   ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │  Edge / Route Handlers (src/app/api/**) & Rewrites              │
  │  - OAuth2/OIDC JWT + Scope Enforcement, Rate Limiting           │
  │  - Zod Request Validation, Security Headers, Correlation IDs    │
  └──────────────────────────┬──────────────────────────────────────┘
                             ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │  Application Use Cases (src/services/**)                        │
  │  - VerificationUseCase, SimSwapUseCase, ExtendedSignalsUseCase  │
  │  - OAuthTokenService, AuthService, PartnerService, RateLimiter  │
  └─────────────┬─────────────────────────────────┬─────────────────┘
                ▼                                 ▼
  ┌───────────────────────────┐   ┌─────────────────────────────────┐
  │  Domain Core (src/domain) │   │  Outbound Adapters (src/adapters)│
  │  - Msisdn (pure)          │   │  - MockNetworkAdapter (HLR/HSS) │
  │  - NumberVerification     │   │  - AuditRepository (append-only)│
  │  - SimSwap                │   │  - UsageMetering                │
  │  - RiskSignals            │   │  - FraudSignalEmitter (outbox)  │
  │  - PartnerScopes          │   │  - SecurityConfig & PrismaClient│
  │  ZERO framework imports!  │   │                                 │
  └───────────────────────────┘   └─────────────────────────────────┘
```

## Bounded Contexts
1. **Identity & Access (`AuthService`, `OAuthTokenService`, `PartnerScopes`)**
   - Manages developer portal users (sessions via `httpOnly` signed JWT cookies) and B2B partner OAuth 2.0 API clients (bcrypt-hashed secrets, scoped JWTs, CIBA `auth_req_id` silent-auth flow).
2. **Subscriber Verification & Signals (`domain/NumberVerification`, `SimSwap`, `RiskSignals`)**
   - Deterministic, side-effect-free domain rules for silent phone matching (plain E.164 or SHA-256), SIM swap time-window evaluation, number recycling comparison, KYC tenure calculation, and advisory fraud scoring (`Allow` / `StepUp` / `Deny`).
3. **Southbound Operator Integration (`MockNetworkAdapter`)**
   - Abstracts operator core network lookups (HLR/HSS, BSS, active packet-data session). Swappable via the `SubscriberDirectory` port interface when real telco connectors are wired in Phase 2.
4. **Metering, Auditing & Fraud Signal Bus (`UsageMetering`, `AuditRepository`, `FraudSignalEmitter`)**
   - Append-only audit persistence (masked + SHA-256 MSISDN only, zero raw secrets).
   - Billable usage metering per partner and endpoint.
   - Outbox-backed event emitter targeting an external GPU AI fraud engine (e.g., EcoCash-style webhook URL when `FRAUD_ENGINE_WEBHOOK_URL` is set; safely queued locally otherwise).

## Architecture Decision Records (ADRs)

### ADR-001: Modular Monolith With Clean Domain Ports
- **Decision**: Build Phase 0–2 as a TypeScript Next.js 16 modular monolith with pure `src/domain` logic separated from `src/adapters` and `src/app/api`.
- **Why**: Satisfies offline dependency constraints (`.dependancies/next-js`) while keeping `NumberVerification`, `SimSwap`, and `RiskSignals` trivially portable to Rust (Axum/Tokio) microservices later.

### ADR-002: Custom Prisma Output Path
- **Decision**: Set `output = "../src/generated/prisma"` in `prisma/schema.prisma`.
- **Why**: `node_modules` is a Windows directory junction pointing to the read-only shared `.dependancies/next-js/node_modules`. Writing generated Prisma code inside `src/generated/prisma` guarantees zero pollution of the shared backup.

### ADR-003: Hashed & Masked MSISDNs In Audit Logs & Outbox Events
- **Decision**: Compute `msisdnHash = SHA-256(normalizedE164)` and `msisdnMasked = "+26377****101"` at the boundary and persist only those in `AuditLog` and `FraudSignalOutbox`.
- **Why**: Minimises PII exposure, satisfies data-protection principles (Zimbabwe Cyber and Data Protection Act), and mirrors CAMARA privacy patterns.

### ADR-004: Honest Local-First Adapter Posture
- **Decision**: External dependencies (HLR/HSS core, Kafka/NATS AI fraud bus, Resend email, PostHog analytics, TOTP 2FA, STK Java Card OTA) are modeled as config-gated adapters with truthful status labels (`Sandbox` / `Planned` / `Disabled` / `Configured`).
- **Why**: Never fake third-party security controls or claim live production telco connectivity when running locally.

### ADR-005: In-Memory Sliding-Window Rate Limiter (Pilot)
- **Decision**: Enforce rate limiting per IP/partner using a deterministic in-memory limiter (`src/services/RateLimiter.ts`).
- **Why**: Zero external Redis dependency in local mode. Swap to Redis-backed Lua script behind the same interface for multi-instance production deployment.

## Failure Modes & Resilience
- **Fraud engine webhook timeout/failure**: `FraudSignalEmitter` enforces a 3-second `AbortSignal.timeout(3000)` and stores every event in `FraudSignalOutbox` first so a downstream AI outage never blocks or fails a bank's synchronous SIM Swap check.
- **Database unavailability**: `/api/health` reports degraded status (`503`) cleanly without leaking stack traces or connection strings.
- **Malformed or oversized inputs**: Strict Zod v4 validation rejects invalid E.164 numbers, malformed SHA-256 hashes, and out-of-range `maxAge` values with CAMARA-formatted JSON errors (`400`).
- **Scope or role escalation**: Every route handler checks the verified JWT/session and required scope/role directly — middleware is never relied upon as the sole security boundary.
- **Back-of-envelope sizing (Phase 2 target)**: A stateless verification check reads one indexed subscriber record (~0.5–2 ms MySQL/Postgres, <0.2 ms Redis) and writes one append-only audit row + outbox row asynchronously; horizontal scaling supports >2,000 req/s per Rust/Go replica once moved off the local pilot DB.

## Production Hardening Checklist (Phase 2+)
- Move JWT signing to asymmetric `RS256` / `ES256` with JWKS rotation (Keycloak or Vault).
- Enable mutual TLS (mTLS) between API gateway, verification services, and operator HLR/HSS adapters.
- Replace in-memory `RateLimiter` with Redis cluster sliding window.
- Wire `FRAUD_ENGINE_WEBHOOK_URL` or Kafka/NATS topic for real-time AI scoring.
- Enable TOTP/WebAuthn 2FA for Admin accounts and set `ENABLE_HSTS=true` behind HTTPS terminator.
- Configure strict nonce-based CSP and log forwarding (OpenTelemetry / Prometheus).
