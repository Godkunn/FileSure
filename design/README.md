# FileSure Design Assets (Google Stitch)

Source design project created in **Google Stitch**:  
**https://stitch.google.com/projects/571706958413361460**

All files in [`./stitch/`](./stitch/) were exported directly from the Stitch project and used as the visual specification for the production React + Tailwind v4 implementation in [`../src/`](../src/).

## Canvas Nodes

| Canvas Node ID | File | Viewport | Purpose |
| --- | --- | --- | --- |
| `node_1644039837690784552` | [`stitch/DESIGN.md`](./stitch/DESIGN.md) | `960×540` | Canonical color, typography (`Inter` + `Source Code Pro`), spacing, radius, elevation, motion, and voice tokens |
| `node_4818662528769700830` | [`stitch/DesktopSearchDossier.html`](./stitch/DesktopSearchDossier.html) | `1440×900` | Split workspace with hero search bar, filter bar, duplicate-name disambiguation banner, entity cards, and sticky right-hand Company Dossier Inspector |
| `node_2883541352848522345` | [`stitch/DesktopFormerNameRecovery.html`](./stitch/DesktopFormerNameRecovery.html) | `1440×900` | Former-name match row (`Everline Foods Pvt Ltd`), same-state near-twins (`Vasundhra Agro`), and filter-hidden zero recovery card |
| `node_5314909096466881960` | [`stitch/MobileSearchDossier.html`](./stitch/MobileSearchDossier.html) | `390×884` | Single-column mobile search, wrapped unclipped status pills, cards with 1-click Copy CIN, and bottom-sheet Company Dossier modal |

## Token Highlights

- **Primary brand**: `#9333EA` (`hover: #7E22CE`, soft container: `#FAECFF`, ink on tint: `#490080`)
- **Canvas & hairline depth**: `#FFFFFF`, `#F8FAFC`, `#F1F5F9`, `#E5E7EB`, `#CBD5E1` (zero gradients, zero heavy shadows)
- **Ink**: `#0F172A` primary, `#475569` secondary, `#627188` muted
- **Semantic statuses**:
  - `Active` — `#ECFDF5` / `#065F46` / `#A7F3D0`
  - `Amalgamated` — `#EFF6FF` / `#1E40AF` / `#BFDBFE`
  - `Under Liquidation` — `#FFFBEB` / `#92400E` / `#FDE68A`
  - `Strike Off` — `#FEF2F2` / `#991B1B` / `#FECACA`
- **Former-name highlight**: `#FEF3C7` / `#78350F`
- **Typography**: `Inter` for UI copy and entity names; `Source Code Pro` with `tabular-nums` for 21-character CINs, NIC/RoC codes, and `<kbd>` hints

## Production Refinements Beyond Static Mockups

1. Live 600-row CSV indexing and client-side scoring instead of static rows.
2. Custom accessible `StateDropdown` listbox (`aria-haspopup="listbox"`, keyboard nav, single chevron across all OS/browser combinations).
3. Sticky `56px` header paired with `top-[72px]` dossier offset and `scroll-mt-[72px]` pagination anchor.
4. Thin `6px` arrow-free cross-browser scrollbars (`@supports` guard for Chromium + Firefox fallback) and `scrollbar-gutter: stable`.
5. Minimal 3-column FileSure footer with working quick-lookup actions and keyboard-shortcut reference.
