# Screenshots & Visual Evidence

Visual artifacts supporting the AI chat and engineering log in [FileSure Company Search — Complete AI Chat & Engineering Log (1).pdf](../FileSure%20Company%20Search%20%E2%80%94%20Complete%20AI%20Chat%20%26%20Engineering%20Log%20(1).pdf).

## `app/` — Live Built App States (Desktop & Mobile)
- `01-desktop-home.png` — Initial desktop view (600 companies, live state/status counts, header & search bar)
- `02-desktop-exact-cin.png` — Exact 21-char CIN match & normalization
- `03-desktop-duplicates-dossier.png` — `Parvatiya Trading Private Limited` duplicates, disambiguation banner, Active-first ranking & Company Dossier
- `04-desktop-former-name.png` — `Everline Foods` → `Quillon Agro India Private Limited` (`Pvt Ltd` ↔ `Private Limited` matching)
- `05-desktop-filter-hidden-zero.png` — `Everline Foods` + `Strike Off` zero state with 1-click unlock (`Clear Status filter (1 match found)`)
- `06-desktop-typo-tolerance.png` — `vasundhara agro` typo matching Karnataka near-twins
- `07-desktop-long-paste-cin.png` — Long pasted legal notice with embedded CIN detection & 200-char clamping
- `08-desktop-state-dropdown.png` — Custom accessible `StateDropdown.tsx` (single chevron, live counts, thin arrow-free scrollbar)
- `09-mobile-home.png` — 390px mobile layout (unclipped wrapped status pills, zero horizontal overflow)
- `10-mobile-dossier-sheet.png` — 390px mobile bottom-sheet Company Dossier & CIN decoder
- `11-mobile-footer.png` — 390px mobile footer

## `bugs/` — Real Bugs Caught & Before/After Evidence
- `01-mobile-double-arrow-clipped-pill.png` — Early mobile QA capture showing native double dropdown arrow, clipped `Strike Off` pill, and thick arrowed scrollbar
- `02-desktop-double-arrow-before.png` — Early desktop capture showing native Chromium `<select>` triangle next to custom SVG chevron
- `03-desktop-dropdown-fixed-thick-scrollbar.png` — After replacing native `<select>` with custom listbox (thick Chromium scrollbar still visible prior to `@supports` fix)
- `04-gh-pages-blank-page.png` — Live GitHub Pages blank white page before subpath build fix
- `05-gh-pages-devtools-404.jpg` — DevTools console showing `404` on `main.tsx` before adding `.github/workflows/deploy.yml`
- `06-gh-pages-404-before-after.png` — Side-by-side summary of the GitHub Pages 404 bug and the `deploy.yml` fix
- `07-mobile-flex-dropdown-scrollbars.png` — Summary of the 3 UI/browser regressions caught (21px `flex-1` collapse, double arrow, `@supports` scrollbar fix)

## `designs/` — Design & Verification Boards
- `01-cin-decoder-and-palette.png` — 5-segment CIN Decoder breakdown, paid-up capital scale bar, and Stitch `DESIGN.md` palette
- `02-mobile-390px-showcase.png` — Dual 390px mobile showcase (search & wrapped pills + bottom-sheet dossier)
- `03-vitest-30-of-30-passing.png` — Real `npm test` run summary (4/4 suites, 30/30 passing in 605ms against `companies.csv`)

> Raw Google Stitch exports and `DESIGN.md` live in [`/design/stitch/`](../../design/stitch/).
