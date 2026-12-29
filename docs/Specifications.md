# Specifications: OpenGate NaaS Fraud And Silent-Auth Layer

## Problem / Objective
Banks, lenders, insurers, and fintechs operating on top of mobile networks rely heavily on interceptable SMS OTPs and lack real-time visibility into SIM swaps, recycled numbers, and subscriber tenure. This platform exposes standardised GSMA Open Gateway / CAMARA APIs behind an authenticated, metered, and audited API gateway so partner backends can perform silent authentication and real-time fraud checks while feeding privacy-preserving risk signals to an external AI fraud engine.

## Target Users & Primary Flows

### 1. External Partner Backend (B2B API Consumer)
1. Partner authenticates with `POST /oauth/token` using `client_credentials` (or initiates CIBA back-channel silent auth via `POST /oauth/bc-authorize` then exchanges `auth_req_id`).
2. Gateway issues a short-lived scoped JWT (`RS256` in production; `HS256` with CSPRNG secret in local pilot).
3. Partner calls `POST /number-verification/v2/verify` with plain E.164 `phoneNumber` or SHA-256 `hashedPhoneNumber`.
4. Verification engine checks active network session via the southbound adapter, logs an append-only audit entry with masked/hashed MSISDN only, records a metered billable unit, emits a tokenised fraud event to the outbox, and returns `{ "devicePhoneNumberVerified": true|false }`.
5. For high-value transactions, partner calls `POST /sim-swap/v2/check` (`maxAge` 1–2400 hours) and optionally `POST /sim-swap/v2/retrieve-date`, `POST /number-recycling/v1/check`, and `POST /kyc-tenure/v1/check`.

### 2. Partner Developer (Portal User)
1. Registers at `/register` with explicit Terms Of Service, EULA, and Privacy Policy acceptance (persisted with timestamp and version).
2. Signs in at `/login` and lands on `/portal` showing API call volume, metered usage, error rate, and quick actions.
3. Creates and rotates API Client credentials at `/portal/credentials` (client secret displayed once, stored bcrypt-hashed).
4. Tests live CAMARA endpoints at `/portal/sandbox` against seeded mock subscriber profiles.
5. Inspects partner-isolated masked audit records at `/portal/logs` and interactive API contracts at `/portal/docs`.

### 3. Platform Operator (Admin Role)
1. Admin accounts are seeded only (never self-registerable).
2. Opens `/portal/admin` (enforced server-side in route handlers and services) to review Security Posture, active/suspended partners, global append-only audit events, and AI fraud-signal outbox delivery status.

## Prioritized Goals
- **P0**: Number Verification v2 (`verify`), SIM Swap v2 (`check`, `retrieve-date`), OAuth 2.0 / CIBA token gateway with strict scope checks, append-only audit log, usage metering, fraud-signal outbox emitter, and mockable southbound core adapter.
- **P0**: Self-service Developer Portal, Interactive Sandbox, API Credentials manager, OpenAPI 3.1 docs browser, Auth + Legal pages (Terms, EULA, Privacy), and Admin Security Console.
- **P1**: Number Recycling v1 (`check`) and KYC Tenure v1 (`check`) extended signal endpoints (implemented behind clean seams so Phase 3 is already testable locally).
- **P2 (Deferred / Honest Seams)**: Real operator HLR/HSS/BSS connectors, production Keycloak/OIDC federation, live AI GPU Kafka/NATS streaming, Java Card STK applet OTA signing pipeline, and federated cross-entity risk graph. Clearly labeled as Planned / Sandbox in UI and docs.

## Non-Goals / Scope Fences
- Do not build a payment rail or mobile-money switch.
- Do not replace the operator's existing AI fraud engine.
- Do not download external npm packages; use only `.dependancies/next-js` via junction.
- Do not fake live 2FA, live email delivery, or live telco core connections — label local simulations honestly.
- Do not store raw authentication secrets, passwords, or unnecessary raw MSISDNs in logs or API audit records.

## Functional & Security Requirements

### REQ-001: Silent Number Verification
- **Given** a valid Bearer JWT with scope `number-verification:verify:read` and a payload containing `phoneNumber` (E.164) or `hashedPhoneNumber` (64-char hex SHA-256)
- **When** the caller sends `POST /number-verification/v2/verify`
- **Then** the API returns HTTP `200` with `{ "devicePhoneNumberVerified": boolean }`, records a metered usage entry, writes a masked/hashed audit record, and emits a fraud signal event. Missing/invalid scope returns HTTP `403`. Invalid input returns HTTP `400`.

### REQ-002: SIM Swap Detection
- **Given** a valid Bearer JWT with scope `sim-swap:check` (or `sim-swap:retrieve-date`)
- **When** the caller sends `POST /sim-swap/v2/check` with `phoneNumber` and optional `maxAge` (1–2400, default 240)
- **Then** the API returns HTTP `200` with `{ "swapped": boolean }`. `retrieve-date` returns `{ "latestSimChange": string | null }`.

### REQ-003: Extended Signals (Number Recycling & KYC Tenure)
- **Given** a valid Bearer JWT with `number-recycling:check` or `kyc-tenure:check`
- **When** the caller sends `POST /number-recycling/v1/check` or `POST /kyc-tenure/v1/check`
- **Then** the API returns `{ "phoneNumberRecycled": boolean }` or `{ "tenureDateCheck": boolean, "tenureMonths": number, "contractActive": boolean }` along with a computed advisory `riskScore` (0–100) and `decision` (`Allow` | `StepUp` | `Deny`).

### REQ-004: OAuth 2.0 Client Credentials & CIBA Back-Channel Auth
- **Given** an active partner `clientId` and `clientSecret`
- **When** the partner calls `POST /oauth/token` with requested space-delimited scopes
- **Then** only scopes assigned to that partner are granted, a signed short-lived JWT (`exp` 15 min) is returned, and suspended/revoked clients receive HTTP `401`.
- **Given** `POST /oauth/bc-authorize` with valid client credentials and a `login_hint`
- **When** the client exchanges the returned `auth_req_id` at `POST /oauth/token`
- **Then** the gateway issues a subscriber-bound silent-auth token (`sub_hash`) without sending an SMS OTP.

### REQ-005: Partner Isolation & Least Privilege
- **Given** an authenticated partner user
- **When** they query `/api/portal/overview`, `/api/portal/credentials`, or `/api/portal/logs`
- **Then** every database query filters strictly by `partnerId` from the verified session. Access to `/api/admin/*` by non-admins returns HTTP `403`.

### REQ-006: Privacy-First Auditing & Metering
- **Given** any CAMARA API call (success or failure)
- **When** handled by the gateway
- **Then** an append-only `AuditLog` row is written containing `msisdnHash` and masked `msisdnMasked` (e.g. `+26377****101`), never raw MSISDN or client secret. Successful checks increment billable `UsageEvent` metering records.

### REQ-007: Legal Acceptance & Account Security
- **Given** a new partner user submitting `/register`
- **When** `termsAccepted` is missing or `false`
- **Then** registration is rejected with HTTP `400`. Accepted registrations persist `termsAcceptedAt` and `termsVersion`. Login enforces generic error messages, bcrypt verification, sliding-window rate limiting, and `httpOnly` + `SameSite=Lax` cookies.

### REQ-008: Responsive Accessible Developer Portal
- **Given** viewports at `320px`, `768px`, and `1440px` in both Light and Dark themes
- **When** a user navigates `/`, `/login`, `/register`, `/portal`, `/portal/sandbox`, `/portal/credentials`, `/portal/docs`, `/portal/logs`, and `/portal/admin`
- **Then** all interactive controls remain legible, keyboard-focusable (`:focus-visible`), and >= 44px touch target height on mobile, with loading, empty, error, and success states implemented.

## Constraints
- Stack: Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3, Prisma 6.19.3 (MySQL), `jose`, `bcryptjs`, `zod`, `lucide-react`, Tailwind CSS 4.3.3, Vitest 5.1.2.
- Shared offline dependencies linked via Windows junction to `D:\162\Documentaries\WebsiteDevelopment\L\Laragon\www\.dependancies\next-js\node_modules`.
- Prisma client output set to `../src/generated/prisma` to keep `.dependancies` untouched.
- Strict PascalCase / TitleCase file and folder naming (no ALL-CAPS filenames outside framework requirements).

## Definition Of Done
- `npm test` passes all unit tests covering domain logic, scopes, tokens, and input validation.
- `npm run typecheck` exits with `0`.
- `npm run lint` exits with `0`.
- `npm run build` succeeds cleanly offline.
- Database schema pushed and seeded idempotently with MySQL.
- Live HTTP smoke check verifies `/api/health`, OAuth token issuance, Number Verification, SIM Swap, scope denial (`403`), and admin guard (`403`).
- Naming scan confirms zero newly created ALL-CAPS file/folder names.
