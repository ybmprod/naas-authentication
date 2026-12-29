# OpenGate NaaS — Fraud And Silent-Auth Layer

A B2B Network-as-a-Service fraud-prevention and silent-authentication platform exposing standardised GSMA Open Gateway / CAMARA APIs (`Number Verification`, `SIM Swap`, `Number Recycling`, `KYC Tenure`) behind an OAuth 2.0 / OIDC CIBA gateway, paired with a self-service developer portal, interactive sandbox, usage metering, append-only auditing, and an operator admin console.

> **Honest Local Pilot Notice:** This workspace build runs in **Sandbox Mode** against synthetic MySQL subscriber profiles. Live operator HLR/HSS/BSS connectors, TOTP/WebAuthn 2FA, Resend email, PostHog analytics, and Java Card / STK applet OTA delivery are modeled behind clean configuration seams and labeled honestly as `Sandbox`, `Disabled`, or `Planned`.

## Project Documents
- [Specifications.md](docs/Specifications.md) — Executable specs, primary flows, P0/P1/P2 scope, REQ-001 to REQ-008
- [Architecture.md](docs/Architecture.md) — Clean Architecture boundaries, DDD contexts, ADRs, failure modes
- [Design.md](docs/Design.md) — Vercel Geist light/dark design tokens, UX Engine rules, responsive behavior
- [OpenApi.yaml](docs/OpenApi.yaml) — OpenAPI 3.1 contract for OAuth, CIBA, and CAMARA endpoints

## Local Development Setup

This project reuses the shared offline dependency backup via a Windows directory junction (`node_modules` -> `../.dependancies/next-js/node_modules`) and writes generated Prisma Client code inside `src/generated/prisma`.

```powershell
# Run inside D:\162\Documentaries\WebsiteDevelopment\L\Laragon\www\naas-authentication
npx --no-install prisma generate
npx --no-install prisma db push --skip-generate
npx --no-install tsx prisma/seed.ts
npm run dev
```

## Verification Commands

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

## Seeded Sandbox Accounts (Local Pilot Only)
- **Partner Developer**: `developer@zambezibank.local` / `BankDemo!2026`
- **Operator Admin**: `admin@opengate.local` / `AdminPass!2026`
- **OAuth 2.0 API Client**: `zdb_sandbox_client_01` / `zdb_sandbox_secret_2026`

## Seeded Test MSISDN Profiles
- `+263771234101` — Verified low-risk account (4-year tenure, STK applet provisioned)
- `+263771234102` — Recent SIM swap (18 hours ago; triggers `Deny`)
- `+263771234103` — Network session mismatch (`devicePhoneNumberVerified: false`)
- `+263771234104` — Recycled prepaid number (reassigned 35 days ago)
- `+263771234105` — New low-tenure SIM (14 days old; triggers `StepUp`)

## CAMARA Gateway Endpoints
- `POST /oauth/bc-authorize` — Initiate OIDC CIBA back-channel silent auth
- `POST /oauth/token` — Issue scoped Bearer JWT (`client_credentials` or CIBA grant)
- `POST /number-verification/v2/verify` — Plain E.164 or SHA-256 silent verification
- `POST /sim-swap/v2/check` — Boolean SIM swap check over `maxAge` (1–2400h)
- `POST /sim-swap/v2/retrieve-date` — Latest SIM change ISO-8601 timestamp
- `POST /number-recycling/v1/check` — Number recycling check since `referenceDate`
- `POST /kyc-tenure/v1/check` — KYC tenure check with advisory risk score
