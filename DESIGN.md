---
version: alpha
name: Server-Dashboard-design-analysis
description: A clean, data-dense monitoring dashboard inspired by Stripe's card elevation and tabular-numeric rigor, Cal.com's generous whitespace and surface-card hierarchy, and Linear's surface-ladder depth. Built for Expo/React Native with light canvas (#F3F4F9), white elevated cards (16-20px radius, soft shadows), purple primary (#7B2CBF) for CPU/primary charts, teal secondary (#2EC4B6) for RAM/Storage, and semantic status pills. All numeric text uses `fontVariant: ['tabular-nums']`.

colors:
  # Canvas & Surfaces
  canvas: "#F3F4F9"
  canvas-secondary: "#ECEEF7"
  surface: "#FFFFFF"
  surface-hover: "#FAFAFC"
  border: "#E4E7EF"
  border-strong: "#D1D5E0"

  # Text
  text-primary: "#1E2022"
  text-secondary: "#8D99AE"
  text-muted: "#A8AEBF"

  # Brand Accents
  primary: "#7B2CBF"
  primary-soft: "#E8D5F9"
  primary-press: "#5A1CB0"
  secondary: "#2EC4B6"
  secondary-soft: "#D1F4F1"
  secondary-press: "#249D91"

  # Semantic / Status
  success: "#10B981"
  success-soft: "#E0F7F4"
  success-text: "#1A8F82"
  warning: "#F59E0B"
  warning-soft: "#FFF1E0"
  warning-text: "#D97706"
  error: "#EF4444"
  error-soft: "#FFE4E6"
  error-text: "#E11D48"

  # Chart Series (explicit for dataviz)
  chart-cpu: "#7B2CBF"
  chart-ram: "#2EC4B6"
  chart-storage: "#7B2CBF"
  chart-network: "#2EC4B6"
  chart-gpu: "#F59E0B"

typography:
  # Display / Headlines
  display-xl:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 32
    fontWeight: "700"
    lineHeight: 38
    letterSpacing: -0.5
  display-lg:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 24
    fontWeight: "700"
    lineHeight: 30
    letterSpacing: -0.3
  display-md:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 20
    fontWeight: "600"
    lineHeight: 26
    letterSpacing: -0.2
  display-sm:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 18
    fontWeight: "600"
    lineHeight: 24
    letterSpacing: -0.1

  # Card / Section Titles
  card-title:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 14
    fontWeight: "600"
    lineHeight: 20
    letterSpacing: 0.2
  card-subtitle:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 12
    fontWeight: "500"
    lineHeight: 16
    letterSpacing: 0.3
    textTransform: "uppercase"

  # Body / UI Text
  body-lg:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 16
    fontWeight: "400"
    lineHeight: 24
    letterSpacing: 0
  body-md:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 14
    fontWeight: "400"
    lineHeight: 20
    letterSpacing: 0
  body-sm:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 12
    fontWeight: "400"
    lineHeight: 16
    letterSpacing: 0
  caption:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 11
    fontWeight: "500"
    lineHeight: 14
    letterSpacing: 0.4
    textTransform: "uppercase"

  # Numeric / Tabular (MANDATORY: fontVariant: ['tabular-nums'])
  numeric-xl:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 36
    fontWeight: "700"
    lineHeight: 42
    letterSpacing: -0.5
    fontVariant: ["tabular-nums"]
  numeric-lg:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 28
    fontWeight: "700"
    lineHeight: 34
    letterSpacing: -0.3
    fontVariant: ["tabular-nums"]
  numeric-md:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 20
    fontWeight: "600"
    lineHeight: 26
    letterSpacing: -0.2
    fontVariant: ["tabular-nums"]
  numeric-sm:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 14
    fontWeight: "600"
    lineHeight: 18
    letterSpacing: 0
    fontVariant: ["tabular-nums"]
  numeric-xs:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 12
    fontWeight: "600"
    lineHeight: 16
    letterSpacing: 0
    fontVariant: ["tabular-nums"]

  # Buttons
  button-md:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 14
    fontWeight: "600"
    lineHeight: 20
    letterSpacing: 0
  button-sm:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: 12
    fontWeight: "600"
    lineHeight: 16
    letterSpacing: 0

  # Monospace (code, IDs, logs)
  mono-sm:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: 12
    fontWeight: "400"
    lineHeight: 18
    letterSpacing: 0
  mono-xs:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: 10
    fontWeight: "400"
    lineHeight: 14
    letterSpacing: 0

rounded:
  xs: 4
  sm: 6
  md: 8
  lg: 12
  xl: 16
  xxl: 20
  pill: 9999

spacing:
  xxs: 2
  xs: 4
  sm: 8
  md: 12
  lg: 16
  xl: 24
  xxl: 32
  section: 48

elevation:
  level-0:
    shadowColor: "#000"
    shadowOffset: { width: 0, height: 0 }
    shadowOpacity: 0
    shadowRadius: 0
    elevation: 0
  level-1:
    shadowColor: "#1E2022"
    shadowOffset: { width: 0, height: 1 }
    shadowOpacity: 0.05
    shadowRadius: 2
    elevation: 1
  level-2:
    shadowColor: "#1E2022"
    shadowOffset: { width: 0, height: 4 }
    shadowOpacity: 0.08
    shadowRadius: 8
    elevation: 3
  level-3:
    shadowColor: "#1E2022"
    shadowOffset: { width: 0, height: 8 }
    shadowOpacity: 0.1
    shadowRadius: 16
    elevation: 5

components:
  # Cards
  card-default:
    backgroundColor: "{colors.surface}"
    borderRadius: "{rounded.xl}"
    padding: "{spacing.lg}"
    borderWidth: 1
    borderColor: "{colors.border}"
    elevation: "{elevation.level-2}"
  card-compact:
    backgroundColor: "{colors.surface}"
    borderRadius: "{rounded.lg}"
    padding: "{spacing.md}"
    borderWidth: 1
    borderColor: "{colors.border}"
    elevation: "{elevation.level-1}"
  card-elevated:
    backgroundColor: "{colors.surface}"
    borderRadius: "{rounded.xxl}"
    padding: "{spacing.xl}"
    borderWidth: 0
    elevation: "{elevation.level-3}"

  # Pills / Badges (status)
  pill-online:
    backgroundColor: "{colors.success-soft}"
    borderRadius: "{rounded.pill}"
    paddingHorizontal: "{spacing.md}"
    paddingVertical: "{spacing.xs}"
  pill-online-text:
    color: "{colors.success-text}"
    typography: "{typography.caption}"
  pill-pending:
    backgroundColor: "{colors.warning-soft}"
    borderRadius: "{rounded.pill}"
    paddingHorizontal: "{spacing.md}"
    paddingVertical: "{spacing.xs}"
  pill-pending-text:
    color: "{colors.warning-text}"
    typography: "{typography.caption}"
  pill-down:
    backgroundColor: "{colors.error-soft}"
    borderRadius: "{rounded.pill}"
    paddingHorizontal: "{spacing.md}"
    paddingVertical: "{spacing.xs}"
  pill-down-text:
    color: "{colors.error-text}"
    typography: "{typography.caption}"

  # Connection Pill
  connection-pill:
    backgroundColor: "{colors.canvas-secondary}"
    borderRadius: "{rounded.md}"
    paddingHorizontal: "{spacing.md}"
    paddingVertical: "{spacing.xs}"
    borderWidth: 1
    borderColor: "{colors.border}"
    flexDirection: "row"
    alignItems: "center"
  connection-dot-online:
    width: 7
    height: 7
    borderRadius: 3.5
    backgroundColor: "{colors.success}"
    marginRight: "{spacing.xs}"
  connection-dot-offline:
    width: 7
    height: 7
    borderRadius: 3.5
    backgroundColor: "{colors.error}"
    marginRight: "{spacing.xs}"
  connection-text:
    color: "{colors.text-secondary}"
    fontSize: 11
    fontWeight: "500"

  # Buttons
  button-primary:
    backgroundColor: "{colors.primary}"
    borderRadius: "{rounded.md}"
    paddingHorizontal: "{spacing.lg}"
    paddingVertical: "{spacing.sm}"
    flexDirection: "row"
    alignItems: "center"
    justifyContent: "center"
  button-primary-text:
    color: "#FFFFFF"
    typography: "{typography.button-md}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    borderRadius: "{rounded.md}"
    paddingHorizontal: "{spacing.lg}"
    paddingVertical: "{spacing.sm}"
    borderWidth: 1
    borderColor: "{colors.border}"
    flexDirection: "row"
    alignItems: "center"
    justifyContent: "center"
  button-secondary-text:
    color: "{colors.text-primary}"
    typography: "{typography.button-md}"

  # Inputs
  text-input:
    backgroundColor: "{colors.surface}"
    borderRadius: "{rounded.md}"
    paddingHorizontal: "{spacing.md}"
    paddingVertical: "{spacing.sm}"
    borderWidth: 1
    borderColor: "{colors.border}"
    color: "{colors.text-primary}"
    typography: "{typography.body-md}"
  text-input-focused:
    backgroundColor: "{colors.surface}"
    borderRadius: "{rounded.md}"
    paddingHorizontal: "{spacing.md}"
    paddingVertical: "{spacing.sm}"
    borderWidth: 1.5
    borderColor: "{colors.primary}"
    color: "{colors.text-primary}"
    typography: "{typography.body-md}"

  # Charts
  sparkline:
    height: 42
  donut:
    size: 110
    strokeWidth: 10

  # Tabs
  tab-bar:
    backgroundColor: "{colors.canvas-secondary}"
    borderRadius: "{rounded.md}"
    padding: "{spacing.xxs}"
    borderWidth: 1
    borderColor: "{colors.border}"
    flexDirection: "row"
    gap: "{spacing.xxs}"
  tab-item:
    paddingHorizontal: "{spacing.md}"
    paddingVertical: "{spacing.xs}"
    borderRadius: "{rounded.sm}"
    alignItems: "center"
    justifyContent: "center"
  tab-item-active:
    backgroundColor: "{colors.surface}"
    borderWidth: 1
    borderColor: "rgba(0,0,0,0.04)"
  tab-text:
    color: "{colors.text-muted}"
    fontSize: 12
    fontWeight: "500"
  tab-text-active:
    color: "{colors.text-primary}"
    fontWeight: "600"

  # Toast
  toast:
    backgroundColor: "{colors.surface}"
    borderRadius: "{rounded.md}"
    paddingHorizontal: "{spacing.lg}"
    paddingVertical: "{spacing.md}"
    borderWidth: 1
    borderColor: "{colors.border}"
    elevation: "{elevation.level-3}"
    flexDirection: "row"
    alignItems: "center"
    maxWidth: 500

---

## Overview

This design system targets a **server monitoring dashboard** built with Expo/React Native. It blends three reference systems:

- **Stripe**: Card elevation with soft shadows, tabular-numeric rigor (`fontVariant: ['tabular-nums']` mandatory), single-primary-CTA hierarchy, pill-shaped buttons, and a spacing system that breathes.
- **Cal.com**: Generous whitespace, surface-card hierarchy (`surface-card` = light gray elevated cards), friendly modern SaaS feel, product-UI-in-card philosophy.
- **Linear**: Surface-ladder depth (canvas → surface → surface-hover), hairline borders for separation over heavy shadows, dense information architecture.

**Key Characteristics:**
- Light canvas (`#F3F4F9`) with secondary sidebar surface (`#ECEEF7`)
- White elevated cards (`#FFFFFF`), 16–20px border-radius, soft shadows, 1px hairline borders
- Purple primary (`#7B2CBF`) for CPU, primary chart series, highlights
- Teal secondary (`#2EC4B6`) for RAM/Storage, secondary chart series, active states
- Semantic status pills: Online (teal-soft/#1A8F82), Pending (amber-soft/#D97706), Down (red-soft/#E11D48)
- All numeric text **must** use `fontVariant: ['tabular-nums']`
- Inter as the single type family (display through mono), JetBrains Mono for code/logs

## Colors

### Canvas & Surfaces
| Token | Value | Use |
|-------|-------|-----|
| `canvas` | `#F3F4F9` | Main page background |
| `canvas-secondary` | `#ECEEF7` | Sidebar, tab bar, secondary panels |
| `surface` | `#FFFFFF` | All elevated cards, modals, sheets |
| `surface-hover` | `#FAFAFC` | Hover/pressed card states |
| `border` | `#E4E7EF` | Default 1px card borders, dividers |
| `border-strong` | `#D1D5E0` | Focus rings, active tab borders |

### Text
| Token | Value | Use |
|-------|-------|-----|
| `text-primary` | `#1E2022` | Headlines, primary values, body |
| `text-secondary` | `#8D99AE` | Labels, secondary info, timestamps |
| `text-muted` | `#A8AEBF` | Placeholders, disabled, fine print |

### Brand Accents
| Token | Value | Use |
|-------|-------|-----|
| `primary` | `#7B2CBF` | Primary CTA, CPU metric, primary chart series, key highlights |
| `primary-soft` | `#E8D5F9` | Primary backgrounds, tags, chart fills (10–15% opacity) |
| `primary-press` | `#5A1CB0` | Pressed state of primary actions |
| `secondary` | `#2EC4B6` | Secondary CTA, RAM/Storage metrics, secondary chart series, active states |
| `secondary-soft` | `#D1F4F1` | Secondary backgrounds, tags, chart fills |
| `secondary-press` | `#249D91` | Pressed state of secondary actions |

### Semantic / Status
| Token | Value | Use |
|-------|-------|-----|
| `success` | `#10B981` | Online indicators, success states |
| `success-soft` | `#E0F7F4` | Online pill background |
| `success-text` | `#1A8F82` | Online pill text |
| `warning` | `#F59E0B` | Pending/warning states |
| `warning-soft` | `#FFF1E0` | Pending pill background |
| `warning-text` | `#D97706` | Pending pill text |
| `error` | `#EF4444` | Down/error states |
| `error-soft` | `#FFE4E6` | Down pill background |
| `error-text` | `#E11D48` | Down pill text |

### Chart Series (Explicit for Dataviz Consistency)
| Token | Value | Series |
|-------|-------|--------|
| `chart-cpu` | `#7B2CBF` | CPU usage (primary) |
| `chart-ram` | `#2EC4B6` | RAM usage (secondary) |
| `chart-storage` | `#7B2CBF` | Storage (primary) |
| `chart-network` | `#2EC4B6` | Network I/O (secondary) |
| `chart-gpu` | `#F59E0B` | GPU/Temperature (warning) |

## Typography

### Font Families
- **Primary**: Inter (system-ui fallback) — all UI, display, body, numeric
- **Mono**: JetBrains Mono — code snippets, container IDs, logs, timestamps

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
|-------|------|--------|-------------|----------------|-----|
| `display-xl` | 32 | 700 | 38 | -0.5 | Page title |
| `display-lg` | 24 | 700 | 30 | -0.3 | Section header |
| `display-md` | 20 | 600 | 26 | -0.2 | Card group title |
| `display-sm` | 18 | 600 | 24 | -0.1 | Compact section label |
| `card-title` | 14 | 600 | 20 | +0.2 | Metric/Resource card label |
| `card-subtitle` | 12 | 500 | 16 | +0.3 | Uppercase category tags |
| `body-lg` | 16 | 400 | 24 | 0 | Lead paragraph |
| `body-md` | 14 | 400 | 20 | 0 | Default body text |
| `body-sm` | 12 | 400 | 16 | 0 | Secondary body |
| `caption` | 11 | 500 | 14 | +0.4 | Uppercase micro-labels |
| `numeric-xl` | 36 | 700 | 42 | -0.5 | **Hero metric** (tabular-nums) |
| `numeric-lg` | 28 | 700 | 34 | -0.3 | **Large metric** (tabular-nums) |
| `numeric-md` | 20 | 600 | 26 | -0.2 | **Card metric** (tabular-nums) |
| `numeric-sm` | 14 | 600 | 18 | 0 | **Inline metric** (tabular-nums) |
| `numeric-xs` | 12 | 600 | 16 | 0 | **Tiny metric** (tabular-nums) |
| `button-md` | 14 | 600 | 20 | 0 | Primary/secondary button |
| `button-sm` | 12 | 600 | 16 | 0 | Compact button |
| `mono-sm` | 12 | 400 | 18 | 0 | Code, IDs |
| `mono-xs` | 10 | 400 | 14 | 0 | Logs, timestamps |

### Principles
1. **Tabular figures are mandatory** for any numeric display — `fontVariant: ['tabular-nums']` on all `numeric-*` tokens.
2. **Inter weight 600/700** for headlines and metrics; weight 400 for body.
3. **Negative tracking on display** (-0.5 to -0.1) for editorial density.
4. **Positive tracking on micro-copy** (+0.2 to +0.4) for uppercase labels.
5. **Single type family** — no mixing of display vs body faces.

## Layout

### Spacing System
- **Base unit**: 4px (with 2px sub-token for fine work)
- **Tokens**: `xxs:2` · `xs:4` · `sm:8` · `md:12` · `lg:16` · `xl:24` · `xxl:32` · `section:48`
- **Card internal padding**: `lg` (16) default, `md` (12) compact, `xl` (24) elevated
- **Section gap**: `section` (48) between major bands
- **Gutter between cards**: `lg` (16) in grids

### Grid & Container
- **Max content width**: 1200px centered
- **Card grids**: 2-up on tablet (≥768), 1-up on mobile, up to 4-up on desktop (≥1024)
- **Sidebar breakpoint**: ≥1024px shows persistent sidebar; below, collapses to tab bar

### Whitespace Philosophy
Generous but purposeful — `section` (48px) between page bands, `xl` (24px) between card groups, `lg` (16px) inside cards. The light canvas breathes; cards provide density.

## Elevation & Depth

| Level | Treatment | Use |
|-------|-----------|-----|
| 0 (flat) | No shadow, hairline border only | Inline elements, flat cards |
| 1 (card) | `shadow: 0 1px 2px rgba(30,32,34,0.05)`, 1px border | Default cards (`card-default`) |
| 2 (elevated) | `shadow: 0 4px 8px rgba(30,32,34,0.08)`, 1px border | Hovered cards, modals (`card-elevated`) |
| 3 (modal/sheet) | `shadow: 0 8px 16px rgba(30,32,34,0.1)`, no border | Sheets, dropdowns, toasts |

**Philosophy**: Depth via surface ladder + hairline borders + subtle shadows. No heavy drop shadows, no neumorphism, no glassmorphism. The 1px border on cards IS the primary separator.

## Shapes

### Border Radius Scale
| Token | Value | Use |
|-------|-------|-----|
| `xs` | 4 | Tiny chips, inline tags |
| `sm` | 6 | Compact buttons, tab items |
| `md` | 8 | Standard buttons, inputs, pills |
| `lg` | 12 | Compact cards, sparkline containers |
| `xl` | 16 | **Default card radius** |
| `xxl` | 20 | Elevated cards, modals, sheets |
| `pill` | 9999 | Status pills, connection pill, tab bar wrapper |

### Photography & Illustration Geometry
- **Donut charts**: 110px diameter, 10px stroke, rounded caps
- **Sparklines**: 42px height, full-width container
- **Avatars/icons**: 32–36px, `pill` radius
- **Product UI fragments**: Not applicable (this is a monitoring dashboard)

## Components

### Cards
- **`card-default`**: White surface, `xl` (16) radius, `lg` (16) padding, 1px border, Level 1 shadow. **Default for all metric/resource cards.**
- **`card-compact`**: White surface, `lg` (12) radius, `md` (12) padding, 1px border, Level 0 shadow. Dense grids, nested cards.
- **`card-elevated`**: White surface, `xxl` (20) radius, `xl` (24) padding, no border, Level 3 shadow. Modals, sheets, featured panels.

### Pills / Badges (Status)
Three semantic states — **never** use accent colors for status:
- **Online**: `success-soft` bg + `success-text` (#1A8F82)
- **Pending**: `warning-soft` bg + `warning-text` (#D97706)
- **Down**: `error-soft` bg + `error-text` (#E11D48)

All use `pill` radius, `caption` typography (uppercase, 11px, 500 weight, +0.4 tracking).

### Connection Pill
- Background: `canvas-secondary`, `md` (8) radius, 1px border
- Dot: 7px, `success` (online) or `error` (offline)
- Text: `text-secondary`, 11px, 500 weight

### Buttons
- **Primary**: `primary` bg, white text, `md` (8) radius, `lg`/`sm` padding
- **Secondary**: `surface` bg, `text-primary` text, 1px `border`, `md` radius
- Pressed states: `primary-press` / `surface-hover`

### Inputs
- Background: `surface`, `md` (8) radius, 1px `border`
- Focus: 1.5px `primary` border, no shadow ring

### Charts
- **Sparkline**: 42px height, gradient fill (15% → 0% opacity), 1.8px stroke, rounded caps
- **Donut**: 110px, 10px stroke, rounded caps, primary/secondary series colors
- **Series colors**: Explicit `chart-*` tokens (never generic `primary`/`secondary`)

### Tabs
- Bar: `canvas-secondary`, `md` (8) radius, 1px border, `xxs` (2) padding
- Items: `sm` (6) radius, `md`/`xs` padding
- Active: `surface` bg, 1px subtle border, `text-primary` + 600 weight
- Inactive: transparent, `text-muted` + 500 weight

### Toast
- `surface` bg, `md` (8) radius, 1px border, Level 3 elevation
- Leading dot: `primary` (info), `success` (success), `warning` (pending), `error` (error)

## Do's and Don'ts

### Do
- Use `numeric-*` tokens with `fontVariant: ['tabular-nums']` for **every** number (metrics, percentages, timestamps, counts).
- Reserve `primary` (#7B2CBF) for CPU/primary series and primary CTAs only.
- Reserve `secondary` (#2EC4B6) for RAM/Storage/secondary series and active states only.
- Use the three semantic pills (Online/Pending/Down) for **all** status indicators.
- Apply `card-default` as the baseline card; escalate to `card-elevated` only for modals/sheets.
- Keep hairline borders (`border` #E4E7EF) on cards — they're the primary separator.
- Use `canvas-secondary` (#ECEEF7) for sidebar, tab bar, and secondary panel backgrounds.

### Don't
- Don't use `primary` or `secondary` as status colors — they're for metrics/CTAs only.
- Don't render numbers without `fontVariant: ['tabular-nums']` — it breaks alignment in tables/cards.
- Don't use border-radius beyond `xxl` (20) — larger radii read as consumer-app.
- Don't add heavy shadows (`elevation > 5` equivalent) — depth is subtle.
- Don't mix type families — Inter for everything, JetBrains Mono for code only.
- Don't use `text-muted` for metric values — use `text-primary` with appropriate `numeric-*` token.
- Don't create new semantic colors — the three status pills cover all states.

## Responsive Behavior

### Breakpoints
| Name | Width | Key Changes |
|------|-------|-------------|
| Mobile | < 768px | 1-up card grids, tab bar navigation, collapsed sidebar |
| Tablet | 768–1023px | 2-up card grids, tab bar, optional sidebar drawer |
| Desktop | 1024–1439px | 3–4-up card grids, persistent sidebar, full tab labels |
| Wide | ≥ 1440px | Max 1200px content width, generous outer margins |

### Touch Targets
- Buttons: minimum 44×44px (via `lg` padding + `md` radius)
- Tab items: minimum 44×44px
- Pills: minimum 32px height
- Inputs: minimum 44px height

### Collapsing Strategy
- Card grids reduce columns, never scale cards down
- Sidebar → tab bar at < 1024px
- Tab labels truncate with ellipsis on narrow viewports
- Display type scales: `display-xl` 32 → 24 on mobile

## Iteration Guide

1. **One component at a time** — reference by `components:` token name.
2. **Tokens everywhere** — never inline hex; use `{colors.token}`, `{typography.token}`, `{spacing.token}`, `{rounded.token}`, `{elevation.token}`.
3. **Numeric = tabular** — every number gets a `numeric-*` token.
4. **Status = three pills** — no custom status colors.
5. **Cards default to `card-default`** — elevate only with purpose.
6. **Run lint** — `npx @google/design.md lint DESIGN.md` after edits.

## Known Gaps
- Dark mode not specified (dashboard is light-only for now)
- Animation/transition tokens not defined
- Specific chart tooltip/interaction specs not defined
- Accessibility contrast audit pending for all token pairs