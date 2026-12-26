---
name: "FileSure Design System"
description: "Crisp, high-precision B2B fintech and legal-tech design system for FileSure Company Search (filesure.in), built for Chartered Accountants, legal counsel, and corporate analysts."
---

## Overview

FileSure is an Indian MCA corporate data intelligence platform engineered for speed, regulatory accuracy, and zero visual friction. The aesthetic draws from Stripe, Linear, and Vanta: a pure `#FFFFFF` canvas, `#E5E7EB` hairline structural borders, deep `#0F172A` slate typography, generous breathing room, and a restrained magenta-purple (`#9333EA`) primary accent.

There are **zero gradients**, **zero decorative blurs**, and **zero gimmicks**. Every pixel serves rapid scanning of 21-character Corporate Identification Numbers (CINs), legal entity disambiguation, former-name lineage, and paid-up capital metrics.

## Colors

The palette anchors on pure white surfaces and high-contrast slate ink, with FileSure Magenta-Purple reserved strictly for primary actions, active focus rings, selected states, and current-name match highlights. Semantic status colors are reserved exclusively for MCA company status pills and match indicators.

```yaml
colors:
  primary: "#9333EA"
  on-primary: "#FFFFFF"
  primary-hover: "#7E22CE"
  primary-container: "#FAECFF"
  on-primary-container: "#490080"
  surface: "#FFFFFF"
  surface-subtle: "#F8FAFC"
  surface-muted: "#F1F5F9"
  on-surface: "#0F172A"
  on-surface-variant: "#475569"
  on-surface-muted: "#627188"
  border-subtle: "#E5E7EB"
  border-strong: "#CBD5E1"
  status-active-bg: "#ECFDF5"
  on-status-active-bg: "#065F46"
  status-active-border: "#A7F3D0"
  status-amalgamated-bg: "#EFF6FF"
  on-status-amalgamated-bg: "#1E40AF"
  status-amalgamated-border: "#BFDBFE"
  status-liquidation-bg: "#FFFBEB"
  on-status-liquidation-bg: "#92400E"
  status-liquidation-border: "#FDE68A"
  status-strikeoff-bg: "#FEF2F2"
  on-status-strikeoff-bg: "#991B1B"
  status-strikeoff-border: "#FECACA"
  highlight-former-bg: "#FEF3C7"
  on-highlight-former-bg: "#78350F"
```

## Typography

**Inter** handles all UI copy, entity names, and navigation labels for crisp legibility at dense information scales. **Source Code Pro** is used exclusively for 21-character CINs, NIC codes, RoC codes, and keyboard shortcut badges, always paired with `tabular-nums` so vertical columns of CINs and financial figures align cleanly.

```yaml
typography:
  display-sm:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.01em
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.005em
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0em
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0em
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.01em
  label-xs:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.02em
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.01em
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.01em
```

## Layout & Spacing

Desktop screens target a `1440px` canvas with a clean top utility bar (`56px` height), a centered search and filter band, and a split workspace pairing a scannable result list (`flex-1`, max ~760px) with a sticky `420px` right-hand Company Dossier Inspector. Mobile (`390px`) stacks single-column with `16px` horizontal gutters, wrapped filter pills, and a bottom-sheet Dossier overlay.

Spacing follows a strict `4px` base grid. Internal component padding uses `4px`, `8px`, `12px`, and `16px`; structural gaps between cards and panels use `12px`, `16px`, and `24px`.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
```

## Elevation & Depth

FileSure uses **low-contrast hairline outlines** (`1px solid #E5E7EB`) over `#FFFFFF` and `#F8FAFC` tonal layers rather than heavy drop shadows. Selected result cards use a crisp `#9333EA` border with a subtle `#FAECFF` wash or `1px` ring. The mobile bottom sheet and floating dropdowns use a tight, neutral ambient shadow (`0 8px 24px -4px rgba(15, 23, 42, 0.08)`).

## Shapes

Corner radii are crisp and architectural—never bubbly. Buttons, inputs, and chips use `6px` to `8px`; cards and the inspector panel use `10px` to `12px`; status pills and example query chips use `9999px` (`full`) or `6px` depending on density.

```yaml
rounded:
  xs: 4px
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel instantaneous and mechanical. Hover, focus, and copy-confirmation transitions resolve within `100ms` using `ease-out`. Sheets and panels enter over `200ms` with a crisp deceleration curve. Nothing bounces, pulses, or animates layout geometry.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Authoritative, concise, and factual—written for Chartered Accountants, company secretaries, and legal researchers. No marketing fluff, no exclamation marks.
- **Capitalisation:** Sentence case for UI labels, filter prompts, and empty states; exact legal title case for MCA company names (`Private Limited`, `Pvt Ltd`, `(India)` preserved verbatim from MCA records).
- **Numbers & Dates:** Indian numbering system (`₹4.67 Cr`, `₹40 L`, `₹4,67,00,000`) with `tabular-nums`; dates in `DD MMM YYYY` format (`08 Aug 1992`).
- **Action Labels:** Specific verb-object labels (`Copy CIN`, `Copied`, `Copy Entity Summary`, `Clear Status filter`, `Reset filters`).
- **Do's and Don'ts:**
  - **Do** preserve exact 21-character CINs in monospace with `tabular-nums`.
  - **Do** pair every status color with a clear text label (`Active`, `Amalgamated`, `Under Liquidation`, `Strike Off`).
  - **Don't** use gradients, backdrop blurs, decorative icons, or truncated company names.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
