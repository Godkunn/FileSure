# FileSure — Company Search

A fast, high-trust company search web application designed for **FileSure (`filesure.in`)** — built for Indian Chartered Accountants, lawyers, and business owners to look up, disambiguate, and inspect **600 Indian MCA corporate records** with zero backend latency.

> **Live App (GitHub Pages):** [godkunn.github.io/FileSure](https://godkunn.github.io/FileSure/)  
> **Live Design (Google Stitch):** [FileSure MCA Company Search](https://stitch.google.com/projects/571706958413361460) · Local exports in [`design/stitch/`](./design/stitch/)  
> **Architecture & System Design:** [`docs/SYSTEM_DESIGN.md`](./docs/SYSTEM_DESIGN.md) · [`PLAN.md`](./PLAN.md)

---

## Highlights & Real-World Edge Cases Handled

- **Instant zero-backend search (<1 ms)** — Bundles `companies.csv` (61 KB raw) statically via Vite `?raw` import, parses it once with a strict RFC-4180 CSV parser, and indexes everything in memory.
- **Exact duplicate & near-twin disambiguation** — Handles all **132** exact duplicate-name groups (including **26** within the same state) and **56** same-state near-twin pairs (e.g., `Vasundhra Agro Private Limited` vs `Vasundhra Agro India Limited` in Karnataka) with a clear disambiguation banner and `Active`-first deterministic ranking.
- **Former-name (`old_name`) search & legal alias normalization** — Normalizes `Pvt Ltd` ↔ `Private Limited` across **90** renamed companies, ranks current exact names above colliding former names (**53** real collisions in the CSV!), and promotes a highlighted **`Formerly: ...`** row with a **`Matched former name`** badge.
- **Safe offset-mapped text highlighting (no `dangerouslySetInnerHTML`)** — Tokenizes strings while recording original `[rawStart, rawEnd]` spans so `Pvt Ltd` highlights even when queried as `Private Limited`, and `(India)` brackets stay completely immune to regex injection or crashes.
- **Typo tolerance without false positives** — Length-aware Damerau-Levenshtein matching handles single edits and transpositions (`vasundhara agro` → `Vasundhra Agro`, `kaveryia trading` → `Kaveriya Trading`) with zero false hits on unrelated names (`reliance`, `infosys`, `wipro`, etc.).
- **21-character MCA CIN decoder & Company Dossier Inspector** — Sticky desktop side panel (`lg:`+) and responsive mobile bottom sheet decoding all 5 structural segments (`U` Unlisted, 5-digit NIC code, State/RoC, incorporation year, `PTC`/`PLC` class, 6-digit registration number), company age, paid-up capital scale bar, clickable **Related Entities** (same legal name, near-twins, former-name collisions), and 1-click **Copy CIN** / **Copy Summary**.
- **Indian currency & date formatting** — Formats `paid_up_capital_inr` in Lakhs/Crores (`₹2 L`, `₹40 L`, `₹99 L`, `₹1.01 Cr`, `₹3.30 Cr`, `₹4.99 Cr`) with exact `en-IN` INR hover tooltips (`₹4,67,00,000`) and timezone-safe `DD MMM YYYY` dates.
- **Filter-hidden zero recovery** — Distinguishes true zero results from filter-blocked results (e.g., `"Everline Foods"` + `Status: Strike Off` displays `"No results for ‘Everline Foods’ with Status: Strike Off"` with a prominent **`Clear Status filter (1 match found)`** button and direct status/state switch chips).
- **Long-paste & embedded-CIN defense** — Scans up to `4,000` chars of pasted legal notices/emails/CSV rows for a valid 21-char CIN before clamping query processing to `200` chars, surfacing a 1-click `"Search detected CIN ..."` button and skipping fuzzy matching on oversized inputs.
- **URL-synced state & power-user keyboard UX** — Syncs `q` (debounced `250ms`), `state`, and `status` (immediate) to `?q=&state=&status=` via `replaceState` with `popstate` support; supports `/` or `⌘K`/`Ctrl+K`, `↑↓`, `Enter`, and `Esc`.
- **High-trust B2B fintech polish** — Sticky `56px` header, custom accessible `StateDropdown` (single crisp chevron, live tabular counts), wrapped unclipped status pills on mobile, subtle `6px` arrow-free cross-browser scrollbars, `scrollbar-gutter: stable`, and a clean 3-column FileSure footer with working quick lookups.

---

## Screenshots

### Desktop (`1440×900`) — Duplicate Disambiguation & Company Dossier Inspector
![Desktop search with duplicate disambiguation banner, Copy feedback, 21-char CIN decoder, and Related Entities](docs/screenshots/desktop-duplicate-dossier.png)

### Desktop (`1440×900`) — Former-Name Match (`Everline Foods` → `Pvt Ltd` Normalization)
![Former name match highlight in card and dossier](docs/screenshots/desktop-former-name.png)

### Desktop (`1440×900`) — Filter-Hidden Zero Recovery
![Filter-hidden zero state card with Clear Status filter button and Active chip](docs/screenshots/desktop-filter-hidden-zero.png)

### Desktop (`1440×900`) — Sticky Header, Decoded Dossier & Minimal Footer
![Sticky FileSure header, full CIN decoder with related entities, and 3-column footer](docs/screenshots/desktop-header-footer.png)

### Mobile (`390×844`) — Search, Bottom-Sheet Dossier & Footer
<p align="center">
  <img src="docs/screenshots/mobile-initial.png" alt="Mobile initial browse view with single-chevron state dropdown and wrapped status pills" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-dossier-sheet.png" alt="Mobile bottom-sheet Company Dossier showing 21-char CIN decoder" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-footer.png" alt="Mobile responsive FileSure footer with quick lookups and keyboard shortcuts" width="260" />
</p>

---

## Dataset Summary (`companies.csv`)

| Metric | Verified Value |
| --- | --- |
| Total records | **600** unique companies (`61,117` bytes, ASCII, UTF-8, LF) |
| Columns | `company_number, name, old_name, state, incorporated, status, paid_up_capital_inr` |
| Identifiers | `600/600` valid 21-char MCA CINs (`U`: `600`; `PTC`: `506`, `PLC`: `94`) |
| Statuses (4) | `Active` (`339`), `Amalgamated` (`91`), `Under Liquidation` (`85`), `Strike Off` (`85`) |
| States (10) | `Delhi` (`70`), `Uttar Pradesh` (`70`), `Gujarat` (`67`), `Rajasthan` (`65`), `Karnataka` (`62`), `Maharashtra` (`60`), `West Bengal` (`57`), `Tamil Nadu` (`52`), `Kerala` (`52`), `Telangana` (`45`) |
| Incorporated range | `1985-01-05` to `2024-12-17` |
| Paid-up capital | `₹2 L` (`200000`) to `₹4.99 Cr` (`49900000`), median `₹2.33 Cr` |
| Former names (`old_name`) | `90` rows (`Private Limited`: `42`, `Pvt Ltd`: `35`, `Limited`: `13`) |
| Bracketed names `(India)` | `20` rows (`7` duplicate groups differ only by `(India)` vs `India`) |
| Exact duplicate name groups | `132` (`26` groups have duplicates in the *same* state) |
| `old_name` ↔ current `name` collisions | `53` rows |
| Same-state near-twin groups | `56` groups sharing the first two words |

---

## System Architecture

```mermaid
flowchart LR
    CSV["companies.csv\n(600 rows, 61 KB)"] -->|"Vite ?raw import"| Parser["parseCsv.ts"]
    Parser --> Index["buildCompanyIndex()\nSpan-mapped tokens + CIN"]
    URL["URL Params\n?q=&state=&status="] <-->|"useUrlSearchState"| App["App.tsx"]
    Index --> Engine["searchCompanies()\n12-tier scorer + fuzzy + recovery"]
    App -->|"FilterState"| Engine
    Engine -->|"results, facets,\nrecovery, suggestions"| UI["Cards · Filters · EmptyState"]
    Index --> CIN["cinDecoder.ts\n5-segment CIN + lineage"]
    UI -->|"Selected CIN"| CIN
    CIN --> Dossier["CompanyDossier\nSticky Panel / Bottom Sheet"]
```

Read the full deep dive in **[`docs/SYSTEM_DESIGN.md`](./docs/SYSTEM_DESIGN.md)** — covering all 12 scoring tiers, span-preserving normalization, fuzzy edit-distance thresholds, CIN segment parsing, URL sync race-condition handling, and recovery logic.

---

## Design System & Stitch Files

All design assets from Google Stitch are checked into [`design/`](./design/):

- [`design/README.md`](./design/README.md) — Live Stitch project link, canvas node map, and token summary
- [`design/stitch/DESIGN.md`](./design/stitch/DESIGN.md) — Verbatim Stitch Design System (`#FFFFFF`, `#E5E7EB`, `#0F172A`, `#9333EA`, `Inter` + `Source Code Pro`)
- [`design/stitch/DesktopSearchDossier.html`](./design/stitch/DesktopSearchDossier.html) — `1440×900` split workspace + dossier mockup
- [`design/stitch/DesktopFormerNameRecovery.html`](./design/stitch/DesktopFormerNameRecovery.html) — `1440×900` former-name & filter-hidden zero mockup
- [`design/stitch/MobileSearchDossier.html`](./design/stitch/MobileSearchDossier.html) — `390×884` mobile search & dossier sheet mockup

---

## Project Structure

```text
FileSure/
├── companies.csv                 # Single source of truth (600 MCA records)
├── PLAN.md                       # Initial architecture plan & CSV audit
├── README.md                     # Project overview, screenshots & setup
├── vercel.json                   # SPA rewrite rule for Vercel
├── design/
│   ├── README.md                 # Stitch project metadata & node map
│   └── stitch/                   # DESIGN.md + 3 exported Stitch HTML screens
├── docs/
│   ├── SYSTEM_DESIGN.md          # Detailed system design & algorithms
│   └── screenshots/              # Verified desktop & mobile UI screenshots
└── src/
    ├── types/company.ts          # Domain types & status priority
    ├── data/loadCompanies.ts     # Static ?raw CSV import + cached index
    ├── hooks/useUrlSearchState.ts# Debounced q + immediate state/status URL sync
    ├── lib/                      # Framework-free search, parser, fuzzy & CIN modules
    │   ├── parseCsv.ts
    │   ├── normalize.ts
    │   ├── fuzzy.ts
    │   ├── search.ts
    │   ├── cinDecoder.ts
    │   ├── format.ts
    │   └── urlState.ts
    ├── components/               # Stitch-aligned React UI components
    │   ├── SearchHeader.tsx
    │   ├── FilterBar.tsx
    │   ├── StateDropdown.tsx
    │   ├── ResultsMeta.tsx
    │   ├── CompanyCard.tsx
    │   ├── CompanyDossier.tsx
    │   ├── HighlightedText.tsx
    │   ├── StatusBadge.tsx
    │   ├── EmptyState.tsx
    │   ├── Pagination.tsx
    │   ├── Footer.tsx
    │   ├── Icons.tsx
    │   └── clipboard.ts
    └── __tests__/                # Vitest suites against real companies.csv
        ├── search.test.ts        # 11 tests (10 core scenarios + extras)
        ├── cinDecoder.test.ts    # 10 tests (all 600 CINs + lineage + summary)
        ├── format.test.ts        # 4 tests (Lakhs/Crores boundaries & dates)
        └── urlState.test.ts      # 5 tests (round-trip, clamp & validation)
```

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Testing**: Vitest 5 (Node environment, zero-DOM fast domain tests)
- **Typography**: `Inter` + `Source Code Pro` (`tabular-nums`)
- **Design**: Google Stitch (`DESIGN_V2`)
- **Deployment**: Static SPA on Vercel (`vercel.json` included)

---

## Getting Started

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Run all 30 Vitest unit tests against real companies.csv
npm test

# Typecheck
npm run typecheck

# Production build (runs tsc --noEmit && vite build)
npm run build

# Preview production build locally
npm run preview
```

---

## Test Coverage (30 / 30 Passing)

| Suite | Tests | Key Verified Scenarios |
| --- | :---: | --- |
| `search.test.ts` | 11 | Exact CIN with separators, `Parvatiya Trading` duplicates + `(India)` sibling, `Vasundhra Agro` near-twins, `Everline Foods` `Pvt Ltd` alias highlighting, `Harbourly Electricals` current-vs-`old_name` collision, `Indrayani Packaging (India)` brackets, `vasundhara agro` & `kaveryia trading` typos + negative control, filter-hidden zeros (`Everline Foods` + `Strike Off`, `Girnar Infra` + `Gujarat`), 1,500-char embedded CIN & 2,000-char gibberish clamp, CIN prefix & partial suggestions |
| `cinDecoder.test.ts` | 10 | Decodes all `600/600` real CSV CINs with 0 mismatches, `PTC`/`PLC` labels, invalid CIN handling, deterministic `ageYears`, `findRelatedCompanies` (same-name, near-twins, bidirectional collisions), `formatEntitySummary` |
| `format.test.ts` | 4 | CSV capital extremes (`₹2 L`–`₹4.99 Cr`), `1 Cr` rounding guard (`9_999_900` → `₹1 Cr`), `en-IN` exact tooltips, timezone-safe ISO date formatting |
| `urlState.test.ts` | 5 | `?q=&state=&status=` round-trip, omitting defaults, clamping long `q`, ignoring unknown filters, stripping control chars |

---

## Deploying

### GitHub Pages (Automated via GitHub Actions)
[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) runs `npm test`, `npm run typecheck`, and `npx vite build --base=/FileSure/` on every push to `main` and publishes `./dist`.

1. In GitHub, open **Settings → Pages → Build and deployment**.
2. Set **Source** to **GitHub Actions** (do *not* deploy raw source from `main / (root)` or `/src/main.tsx` will 404).
3. Push to `main` (or trigger **Actions → Deploy to GitHub Pages → Run workflow**).

### Vercel
1. Import **`https://github.com/Godkunn/FileSure`** into Vercel.
2. Vercel auto-detects **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
3. [`vercel.json`](./vercel.json) routes all paths to `index.html` cleanly.
