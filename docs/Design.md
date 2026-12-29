# Design System: OpenGate NaaS (Vercel Geist Aesthetic)

## Intent Discovery (UX Engine Gate)
- **Who**: Fintech/bank backend engineers, fraud-risk leads, and MNO platform administrators.
- **Goal**: Rapidly provision scoped API credentials, test silent authentication & SIM swap signals against realistic subscriber profiles, audit every API decision, and monitor security posture.
- **Primary success outcome**: A developer signs in, creates a scoped client, executes `POST /number-verification/v2/verify` and `POST /sim-swap/v2/check` in the sandbox, verifies the response + audit entry + metering update in under 2 minutes.
- **Worst-case failure**: Confusing a sandbox mock signal for a live telco core response, leaking a client secret or raw MSISDN in UI/logs, or blocking an engineer with unclear scope errors.

## Visual Character
Derived from high-trust developer infrastructure (Vercel Geist design philosophy):
- **Monochrome first**: Precision gray scale in both Light and Dark modes; semantic color reserved strictly for status (`Allow`/verified green, `StepUp`/warning amber, `Deny`/error red, rare `#0070f3` accent link).
- **Typography-first hierarchy**: Crisp tight-tracked display headings, clear UI labels, and monospace strictly for endpoints, HTTP statuses, tokens, hashes, timestamps, and JSON payloads.
- **Zero decorative noise**: No neon glows, purple gradients, or blobs. Sharp `1px` borders (`box-shadow` hairline / subtle CSS border) and calm vertical rhythm.
- **Local-first fonts**: Uses Geist-compatible local font stacks (`"Geist"`, `"Inter"`, system sans and `"Geist Mono"`, `ui-monospace`) so offline builds never stall or fail fetching Google Fonts.

## Token System (3 Layers: Primitives → Semantic → Component)

### Light Mode (Default Clean Surface)
- `--color-bg`: `#FAFAFA` (page canvas)
- `--color-surface`: `#FFFFFF` (cards, panels, sidebar)
- `--color-surface-subtle`: `#F5F5F5` (hover, table headers, code blocks)
- `--color-surface-active`: `#EBEBEB` (active nav item)
- `--color-text`: `#171717` (primary headings & body)
- `--color-text-secondary`: `#525252` (muted copy, metadata — WCAG AA verified)
- `--color-text-tertiary`: `#737373` (captions, placeholders)
- `--color-border`: `#E5E5E5` (hairline dividers)
- `--color-border-strong`: `#D4D4D4` (active/hover borders)
- `--color-primary`: `#171717` / `--color-primary-fg`: `#FFFFFF` (primary CTA)
- `--color-accent`: `#0070F3` (links, focus ring, interactive highlights)

### Dark Mode (`data-theme="dark"` / System Preference)
- `--color-bg`: `#000000`
- `--color-surface`: `#0A0A0A`
- `--color-surface-subtle`: `#141414`
- `--color-surface-active`: `#1F1F1F`
- `--color-text`: `#EDEDED`
- `--color-text-secondary`: `#A1A1A1`
- `--color-text-tertiary`: `#737373`
- `--color-border`: `#262626`
- `--color-border-strong`: `#404040`
- `--color-primary`: `#EDEDED` / `--color-primary-fg`: `#0A0A0A`
- `--color-accent`: `#3291FF`

### Semantic Status Colors
- **Success / Allow**: Light `#0D7A3E` on `#ECFDF3` | Dark `#4ADE80` on `#052E16`
- **Warning / StepUp / Sandbox**: Light `#9A5B00` on `#FFFBEB` | Dark `#FBBF24` on `#2A1D06`
- **Danger / Deny / Error**: Light `#C41E3A` on `#FEF2F2` | Dark `#F87171` on `#2F0A0A`
- **Info / Planned**: Light `#075985` on `#F0F9FF` | Dark `#38BDF8` on `#082F49`

## Typography Scale
| Role | Size | Weight | Tracking | Line Height |
| --- | --- | --- | --- | --- |
| Display / Hero | `40–56px` | `600` | `-0.04em` | `1.08` |
| Heading (H1) | `28–32px` | `600` | `-0.03em` | `1.15` |
| Heading (H2) | `20–24px` | `600` | `-0.02em` | `1.25` |
| Subheading (H3) | `16px` | `600` | `-0.01em` | `1.35` |
| Body | `14–15px` | `400` | `0` | `1.55` |
| Label / UI | `13–14px` | `500` | `0` | `1.4` |
| Caption / Meta | `12px` | `400` | `0` | `1.4` |
| Mono (code/IDs) | `12.5–13px` | `400–500` | `0` | `1.5` |

## Spacing, Radii & Elevation
- Base unit: `4px` scale (`4, 8, 12, 16, 20, 24, 32, 48, 64`).
- Radii: `6px` (buttons, inputs, badges), `8px` (cards, code panels), `12px` (modals/feature frames). Child radius ≤ parent radius.
- Focus ring: `2px solid var(--color-accent)` with `2px` offset via `:focus-visible`.

## Information Hierarchy & Navigation
- **Public landing (`/`)**: Concrete headline + live JSON contract preview + core API matrix + architecture flow + honest sandbox/roadmap disclosure + footer with legal links.
- **Desktop Portal (`>= 768px`)**: Persistent `240px` left sidebar with workspace badge, primary routes (`Overview`, `Sandbox`, `Credentials`, `Api Docs`, `Audit Logs`, conditional `Admin`), environment pill (`Sandbox Mode`), user info, Theme Toggle (`Light` / `System` / `Dark`), and Sign Out.
- **Mobile Portal (`< 768px`)**: Compact top bar + sticky bottom tab bar (4–5 primary destinations, min `44px` tap targets). Tables switch to clean horizontal scroll or compact stacked cards so `320px` phones stay crisp without page overflow.

## State Completeness & Form UX
Every data screen explicitly covers:
- **Loading**: Subtle pulse skeleton matching card/table geometry.
- **Empty**: Icon + plain-English explanation + single primary CTA (first-run vs no-filter-results).
- **Error**: Inline accessible alert with human message and Retry action.
- **Success**: Clear inline confirmation banner (e.g., copy-once client secret panel with explicit warning).
- **Forms**: External labels above every field, inline validation errors (color + icon + text), distinct disabled and loading button states, `min-height: 44px` touch targets.
- **Destructive actions**: Explicit confirmation step before revoking an API client or suspending a partner.

## Naming Rule (UI Copy)
- Use Title Case for headings, buttons, labels, and badges (e.g., "Create Client", "Run Check", "Audit Logs", "Sandbox Mode"). Never shout in ALL CAPS.
