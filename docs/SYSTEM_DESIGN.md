# System Design & Architecture — FileSure Company Search

This document details the engineering architecture behind **FileSure Company Search**, complementing the initial planning doc ([`../PLAN.md`](../PLAN.md)) and visual specification ([`../design/stitch/DESIGN.md`](../design/stitch/DESIGN.md)).

---

## 1. High-Level Architecture

For a 600-row corporate dataset (`61,117` bytes raw, ~12 KB gzipped), a backend API would add cold-start latency, deployment complexity, and round-trip search lag without meaningful benefit. The app compiles `companies.csv` directly into the static Vite bundle via `?raw` import, parses and indexes it once in memory on startup, and runs every search, facet count, recovery lookup, and CIN decode synchronously in under ~1 ms.

```mermaid
flowchart LR
    CSV["companies.csv\n(600 rows, 61 KB)"] -->|"Vite ?raw import"| Parser["parseCsv.ts\nStrict RFC-4180 parser"]
    Parser --> Index["buildCompanyIndex()\nCIN + span-preserving tokens"]
    URL["Browser URL\n?q=&state=&status="] <-->|"useUrlSearchState\n(q: 250ms debounce)"| App["App.tsx"]
    Index --> Search["searchCompanies()\n12-tier scorer + fuzzy + recovery"]
    App -->|"FilterState"| Search
    Search -->|"SearchResponse\nresults, facets, recovery, suggestions"| UI["React UI\nCards, Filters, EmptyState"]
    Index --> Decoder["cinDecoder.ts\n21-char CIN decoder + related entities"]
    UI -->|"Selected CIN"| Decoder
    Decoder --> Dossier["CompanyDossier\nSticky Panel / Mobile Sheet"]
```

---

## 2. Module Boundaries

All core logic lives under `src/lib/` with **zero React or DOM dependencies**, so Vitest executes directly in Node in milliseconds.

| Layer | Files | Responsibility |
| --- | --- | --- |
| **Types** | `src/types/company.ts` | Canonical interfaces (`Company`, `IndexedCompany`, `SearchResult`, `SearchResponse`, `FilterRecovery`, `STATUS_PRIORITY`) |
| **Data Loader** | `src/data/loadCompanies.ts` | Imports `companies.csv?raw`, parses once, caches singleton `CompanySearchIndex` |
| **CSV Parser** | `src/lib/parseCsv.ts` | Strips optional UTF-8 BOM, handles CRLF/LF and quoted commas, validates required headers, statuses, and non-negative safe integer capitals |
| **Normalizer** | `src/lib/normalize.ts` | Records `[rawStart, rawEnd]` offsets while stripping punctuation/brackets, expands `pvt` → `private` and `ltd` → `limited`, extracts CINs inside long pastes |
| **Fuzzy Matcher** | `src/lib/fuzzy.ts` | Optimal string alignment (Damerau-Levenshtein) treating transpositions as edit distance `1`, length-aware distance caps, `0.70` similarity floor |
| **Search Engine** | `src/lib/search.ts` | Strict-AND core token matching across 12 ranked tiers, deterministic tie-breaking, duplicate detection, live facet counts, filter-hidden recovery, partial suggestions |
| **CIN Intelligence** | `src/lib/cinDecoder.ts` | Parses 21-char MCA CIN segments, computes `ageYears`, discovers related entities (`sameNameEntities`, `sameStateNearTwins`, `formerNameCollisions`), builds 1-click CA summaries |
| **Formatters** | `src/lib/format.ts` | Indian `₹` Lakhs/Crores formatter (with `9_999_500` rounding guard), `en-IN` tooltip formatter, timezone-safe `DD MMM YYYY` date formatter |
| **URL Codec** | `src/lib/urlState.ts` | Pure `parseUrlSearchState` / `serializeUrlSearchState` validating `state`/`status`, omitting defaults, clamping `q` |
| **URL Hook** | `src/hooks/useUrlSearchState.ts` | Race-free `replaceState` sync (`q` debounced `250ms`; `state`/`status` immediate; `popstate` aware) |
| **UI Components** | `src/components/*` | Presentational React components implementing Stitch `DESIGN.md` with zero `dangerouslySetInnerHTML` |

---

## 3. Span-Preserving Normalization & Safe Highlighting

A naive `indexOf` highlighter fails on two real Indian corporate patterns:
1. Querying `"Everline Foods Private Limited"` against `old_name = "Everline Foods Pvt Ltd"` — the token strings differ in length (`Private` vs `Pvt`, `Limited` vs `Ltd`).
2. Querying `"Indrayani Packaging (India)"` or `"Indrayani Packaging India"` — compiling user input into a `RegExp` risks syntax crashes on parentheses and ReDoS attacks.

**Solution:** `tokenizeWithSpans()` scans `/[A-Za-z0-9]+/g` directly against the unnormalized string and stores `{ canonical, rawStart, rawEnd, isFiller }` per token:

```text
Raw:     "Everline Foods Pvt Ltd"
Indices:  0      8 9   14 15 18 19 22
Tokens:  [everline 0..8], [foods 9..14], [private 15..18, filler], [limited 19..22, filler]
```

Scoring matches on `canonical` tokens and emits `rawStart`/`rawEnd` ranges back to the original string. `mergeRanges()` clamps, sorts, and merges adjacent whitespace-separated spans. `<HighlightedText />` slices the plain string into React text nodes and `<mark>` elements — **zero `dangerouslySetInnerHTML`, zero regex compilation of user input**.

---

## 4. Query Guardrails & Long-Paste Defense

| Guardrail | Limit | Behavior |
| --- | --- | --- |
| Embedded CIN scan | `MAX_PASTE_SCAN_LENGTH = 4000` | Before truncation, scans pasted emails/legal notices for `/\b[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}\b/i` and surfaces a 1-click `"Search detected CIN ..."` action |
| Effective query cap | `MAX_QUERY_LENGTH = 200` | Above the longest company name (`45` chars), `old_name` (`37` chars), and full CSV row (`146` chars); sets `wasTruncated: true` so the UI informs the user |
| Fuzzy token count cap | `MAX_FUZZY_TOKENS = 8` | Skips Damerau-Levenshtein evaluation on noisy long pastes to avoid $O(n \cdot m)$ lag |
| Fuzzy token length cap | `MAX_FUZZY_TOKEN_LEN = 32` | Skips edit-distance computation on oversized tokens |
| Whitespace-only input | trimmed `""` | Treated as browse mode; omits `?q=` from URL |

---

## 5. Ranked Scoring Tiers

Queries use **strict AND semantics** across core (non-filler) tokens. Filler tokens (`private`, `limited`, `india`) never trigger fuzzy-only matches, preventing modifier typos from matching hundreds of unrelated entities.

| Priority | Tier | Base Score | `matchedField` / `matchKind` |
| --- | --- | ---: | --- |
| 1 | Exact 21-char CIN (case & separator tolerant) | `1000` | `cin` / `exact` |
| 2 | Current `name` exact normalized | `900` | `name` / `exact` |
| 3 | CIN prefix (`/^[UL]\d{3,}/`) | `850 + coverage × 30` | `cin` / `prefix` |
| 4 | Former `old_name` exact normalized | `820` | `old_name` / `exact` |
| 5 | Current `name` exact core match | `760` | `name` / `core` |
| 6 | Current `name` prefix match | `720` | `name` / `prefix` |
| 7 | CIN numeric fragment (4–6 digits) | `700` | `cin` / `substring` |
| 8 | Former `old_name` exact core / prefix | `660` | `old_name` / `core` \| `prefix` |
| 9 | Current `name` all core tokens (exact/prefix) | `600` | `name` / `token` |
| 10 | Former `old_name` all core tokens (exact/prefix) | `520` | `old_name` / `token` |
| 11 | Current `name` fuzzy match | `400 − 40 × dist` | `name` / `fuzzy` |
| 12 | Former `old_name` fuzzy match | `310 − 40 × dist` | `old_name` / `fuzzy` |

Small in-tier adjustments (literal raw substring `+15`, matching legal form `+10` / mismatch `-15`, `india` agreement `+10`, in-order `+10`) refine rankings without crossing tiers.

**Deterministic tie-breakers**:
1. Status priority: `Active` → `Under Liquidation` → `Amalgamated` → `Strike Off` (live entities surface first for CAs).
2. `paidUpCapitalInr` descending.
3. `name` ascending, then `cin` ascending (guaranteed total order).

### Why `state` Is Not Mixed Into `q` Scoring
Keeping `state` strictly as a facet filter prevents ambiguous highlights and makes filter-hidden recovery counts mathematically exact.

---

## 6. Fuzzy Threshold Justification

Audit of the dataset vocabulary confirmed:
- 25 unique brand tokens (length `6–10`), minimum pairwise Damerau-Levenshtein distance = **3** (`manthan` vs `aarohan`).
- 12 unique sector tokens (length `4–11`), minimum pairwise distance = **4** (`agro` vs `infra`).

| `min(q.length, target.length)` | Max Edit Distance | Min Similarity |
| --- | :---: | :---: |
| `< 4` | `0` (exact/prefix only) | — |
| `4 – 6` | `1` | `0.70` |
| `>= 7` | `2` | `0.70` |

This absorbs real typos and adjacent transpositions (`vasundhara` → `vasundhra`, `kaveryia` → `kaveriya`, `chemcials` → `chemicals`, `sahaydria` → `sahyadriya`) while keeping zero false positives on unrelated company names (`reliance`, `infosys`, `wipro`, `zomato`, `flipkart`, etc.).

---

## 7. 21-Character MCA CIN Decoder & Entity Lineage

Every CIN in the dataset matches `/^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/`:

```text
U  77625  KA  1992  PTC  100548
│  │      │   │     │    └─ 6-digit RoC registration number
│  │      │   │     └────── Entity class (PTC = Private Limited, PLC = Public Limited)
│  │      │   └──────────── Year of incorporation (1992)
│  │      └──────────────── 2-letter State / RoC code (KA = Karnataka)
│  └─────────────────────── 5-digit NIC industry classification code
└────────────────────────── Listing status (U = Unlisted, L = Listed)
```

`findRelatedCompanies()` computes three lineage lists (excluding self, sorted `Active`-first, capital descending):
- **`sameNameEntities`**: identical canonical full legal name across states/statuses.
- **`sameStateNearTwins`**: same state + first two core tokens (e.g., `Vasundhra Agro Private Limited` vs `Vasundhra Agro India Limited` in Karnataka).
- **`formerNameCollisions`**: bidirectional match between one company's `old_name` and another company's current `name` (`53` rows in the CSV exhibit this collision!).

---

## 8. State, Facet Counts & Filter-Hidden Recovery

On every query, `searchCompanies()` evaluates the unfiltered match set first (`~0.5 ms` for 600 rows):
- **Cross-scoped facets**: `facets.states` reflects `q + status`; `facets.statuses` reflects `q + state`.
- **Filter-hidden zero recovery**: when `results.length === 0 && unfiltered.length > 0`, the UI never prints a dead-end "No companies found." It names the exact blocking filter, shows exact unlock counts (`Clear Status filter (1 match found)`), and offers clickable chips to jump directly to where matches exist (`Active (1)`, `Delhi (1)`, etc.).
- **True zero suggestions**: when `unfiltered.length === 0` on multi-word queries, each unique core token is probed individually to suggest valid single-term queries (e.g., `"Vasundhra Nonexistent"` → `Try searching: Vasundhra (37)`).
- **URL sync**: `useUrlSearchState` cancels pending `250ms` `q` debounce timers whenever `state` or `status` updates immediately, keeping `latestRef` authoritative so rapid typing + clicking a filter pill never causes a stale overwrite.
