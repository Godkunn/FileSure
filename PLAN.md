# FileSure Company Search — Architecture Plan

Frontend-only company search experience built with **React + Vite + TypeScript + Tailwind CSS**, tested with **Vitest**, and deployed statically on **Vercel**.

---

## 1. Dataset Audit (`companies.csv`)

Verified against the 600-row CSV (`61,117` bytes, ASCII, UTF-8 without BOM, LF line endings, no quoted fields):

- **Columns**: `company_number, name, old_name, state, incorporated, status, paid_up_capital_inr`
  - Note: the status column is named `status` (not `company_status`).
- **Identifiers (`company_number`)**: 600/600 unique, all 21-char standard MCA CINs matching `/^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/` (`U`: 600; `PTC`: 506, `PLC`: 94). State code and incorporation year in every CIN match `state` and `incorporated` with 0 mismatches.
- **Statuses (4)**: `Active` (339), `Amalgamated` (91), `Under Liquidation` (85), `Strike Off` (85).
- **States (10)**: `Delhi` (70), `Uttar Pradesh` (70), `Gujarat` (67), `Rajasthan` (65), `Karnataka` (62), `Maharashtra` (60), `West Bengal` (57), `Tamil Nadu` (52), `Kerala` (52), `Telangana` (45).
- **Incorporated dates**: `1985-01-05` to `2024-12-17`, all `YYYY-MM-DD`.
- **Paid-up capital (`paid_up_capital_inr`)**: Integer INR from `200000` (₹2 L) to `49900000` (₹4.99 Cr), median `23300000` (₹2.33 Cr); 126 rows `< ₹1 Cr`, 474 rows `>= ₹1 Cr`.
- **Name patterns & collisions**:
  - `name` max length: 45 chars; `old_name` max length: 37 chars; longest full CSV row: 146 chars.
  - Only special characters are `(` and `)` in `name` (20 rows use `(India)`).
  - **90** rows have `old_name`: `Private Limited` (42), `Pvt Ltd` (35), `Limited` (13), no periods or brackets.
  - **132** exact duplicate `name` groups (26 groups contain duplicates within the *same* state, distinguished by CIN, status, incorporation date, and capital).
  - **138** duplicate groups after normalizing punctuation/brackets (7 groups differ only by `(India)` vs `India`, e.g., `Indrayani Packaging (India) Private Limited` vs `Indrayani Packaging India Private Limited`).
  - **53** rows have an `old_name` that collides (after `Pvt Ltd` → `Private Limited` normalization) with *another* company's current `name` (e.g., `Harbourly Electricals Private Limited` is both a current Rajasthan company and the `old_name` of a Telangana company and a Kerala company).
  - **56** same-state near-twin groups sharing the first two words (e.g., `Vasundhra Agro Private Limited` vs `Vasundhra Agro India Limited` in Karnataka).
  - **5** normalized `old_name` strings are shared by multiple companies (e.g., `Rangoliya Steels Private Limited` / `Pvt Ltd` appears as `old_name` on 3 rows).
- **Token vocabulary**: 25 brand words (length 6–10, minimum pairwise Damerau-Levenshtein distance **3**: `manthan` vs `aarohan`) and 12 sector words (length 4–11, minimum pairwise distance **4**: `agro` vs `infra`).

Because the CSV is only ~61 KB raw (~12 KB gzipped), bundling it via Vite (`import rawCsv from '../../companies.csv?raw'`) eliminates runtime network latency, loading flashes, and backend infrastructure while keeping search instant (<1 ms per keystroke).

---

## 2. Folder Structure

Keep domain logic (parsing, normalization, scoring, formatting, URL sync) completely framework-free under `src/lib/` so Vitest runs directly in Node without needing a DOM for search tests.

```text
FileSure/
├── companies.csv                 # Source dataset (single source of truth, 600 rows)
├── PLAN.md                       # This architecture document
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts                # Also configures Vitest
├── vercel.json                   # SPA rewrite rule (optional; clean fallback)
├── src/
│   ├── main.tsx
│   ├── index.css                 # Tailwind directives + theme tokens
│   ├── App.tsx                   # Page shell & state wiring
│   ├── types/
│   │   └── company.ts            # Company, IndexedCompany, SearchMatch, FilterState
│   ├── data/
│   │   └── loadCompanies.ts      # Imports companies.csv?raw, parses & builds index once
│   ├── lib/
│   │   ├── parseCsv.ts           # Strict, zero-dep CSV parser (handles quoted commas/CRLF/headers)
│   │   ├── normalize.ts          # Tokenization with original character spans, alias expansion, CIN normalization
│   │   ├── fuzzy.ts              # Length-aware Damerau-Levenshtein distance & similarity guard
│   │   ├── search.ts             # Scoring engine, match-field metadata, filter-hidden counts, tie-breaking
│   │   ├── format.ts             # Indian Lakhs/Crores formatter, exact INR tooltip, date formatter
│   │   └── urlState.ts           # Pure parse/serialize helpers for ?q=&state=&status=
│   ├── hooks/
│   │   └── useUrlSearchState.ts  # Syncs q (debounced 250ms), state & status (immediate) via replaceState
│   ├── components/
│   │   ├── SearchHeader.tsx      # Search input, clear button, quick-example chips, paste/trim notice
│   │   ├── FilterBar.tsx         # State & status selects/pills with live facet counts + reset button
│   │   ├── ResultsMeta.tsx       # Result count, duplicate-name disambiguation hint, active filter chips
│   │   ├── CompanyCard.tsx       # Displays CIN (+ copy), status badge, state, capital, date, "Formerly:" line
│   │   ├── HighlightedText.tsx   # Safe React slice renderer using <mark> (no dangerouslySetInnerHTML)
│   │   ├── StatusBadge.tsx       # Consistent accessible badges for the 4 MCA statuses
│   │   ├── EmptyState.tsx        # Handles filter-hidden zero results, true zero results & suggestions
│   │   └── Pagination.tsx        # Clean client-side paging (e.g. 25 or 50 rows per page)
│   └── __tests__/
│       ├── search.test.ts        # Real CSV regression suite (10 core scenarios)
│       ├── format.test.ts        # Lakhs/Crores edge cases
│       └── urlState.test.ts      # URL query round-trip & validation tests
```

---

## 3. Data Types & Match Metadata

```ts
export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export interface Company {
  cin: string;                 // company_number (21-char)
  name: string;
  oldName: string | null;      // null when empty in CSV
  state: string;
  incorporated: string;        // YYYY-MM-DD
  status: CompanyStatus;
  paidUpCapitalInr: number;
}

export interface IndexedToken {
  canonical: string;           // lowercased, alias-expanded ("pvt" -> "private")
  rawStart: number;            // inclusive index in original unnormalized string
  rawEnd: number;              // exclusive index in original unnormalized string
  isFiller: boolean;           // true for "private" | "limited" | "india"
}

export interface IndexedText {
  raw: string;
  canonicalFull: string;       // space-joined canonical tokens
  canonicalCore: string;       // space-joined non-filler tokens
  tokens: IndexedToken[];
}

export interface IndexedCompany extends Company {
  cinNormalized: string;       // uppercased, alphanumeric only
  nameIndex: IndexedText;
  oldNameIndex: IndexedText | null;
}

export type MatchField = 'cin' | 'name' | 'old_name';
export type MatchKind = 'exact' | 'prefix' | 'core' | 'token' | 'substring' | 'fuzzy';

export interface TextRange {
  start: number;
  end: number;
}

export interface SearchResult {
  company: IndexedCompany;
  score: number;
  matchedField: MatchField;
  matchKind: MatchKind;
  matchedDistance: number;     // 0 for non-fuzzy; Damerau-Levenshtein sum for fuzzy
  highlights: {
    cin: TextRange[];
    name: TextRange[];
    old_name: TextRange[];
  };
}
```

### Safe Text Highlighting (No `dangerouslySetInnerHTML`)

Because `normalize.ts` records `[rawStart, rawEnd]` offsets against the **original** CSV string for every canonical token:

1. `"Everline Foods Pvt Ltd"` tokenizes `Pvt` (`[15, 18]`, canonical `"private"`) and `Ltd` (`[19, 22]`, canonical `"limited"`).
   - If the user searches `"Everline Foods Private Limited"`, the highlighter still returns ranges covering `"Everline"`, `"Foods"`, `"Pvt"`, and `"Ltd"` (merged where adjacent).
2. `"Girnar Infra (India) Limited"` strips `(` and `)` during tokenization without shifting character offsets.
   - Searching `"Girnar Infra India"` or `"Girnar Infra (India)"` highlights `Girnar`, `Infra`, and `India` accurately without constructing any `RegExp` from user input (immune to regex-injection, ReDoS, and unescaped parentheses).
3. `<HighlightedText text={value} ranges={ranges} />` merges overlapping ranges, clamps to `[0, text.length]`, sorts ascending, and renders plain React text nodes interspersed with `<mark>` elements.
4. When `matchedField === 'old_name'`, `CompanyCard` promotes the line to a prominent **`Formerly: <HighlightedText ... />`** row with a small `"Matched former name"` tag. When `oldName` exists but the *current* `name` matched, `Formerly: ...` is still shown in muted secondary text (unhighlighted) for legal clarity.

---

## 4. Query Normalization & Scoring Design

### 4.1 Preprocessing & Long-Paste Defense

1. Read raw input; strip control chars and collapse line breaks/tabs/commas/pipes to single spaces.
2. **CIN extraction scan (bounded)**: before truncating, scan up to `MAX_PASTE_SCAN_LENGTH = 4000` characters for `/\b[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}\b/i`.
   - If input length `> MAX_QUERY_LENGTH (200)` and a valid CIN is detected inside the pasted text (e.g., pasted legal notice, email signature, or CSV row), expose `detectedCin` so the UI offers a one-click `"Search CIN U77625KA1992PTC100548"` action (non-destructive).
3. **Hard processing cap**: truncate effective query string to `MAX_QUERY_LENGTH = 200` chars (comfortably above the longest name of 45 chars, longest `old_name` of 37 chars, and longest CSV row of 146 chars) and surface `wasTruncated: true` so the UI displays a subtle inline notice.
4. **Whitespace-only queries**: treat as empty query (show browse state, do not emit `?q=` to URL).
5. **CIN normalization**: strip spaces, hyphens, underscores, and uppercase (`u77625-ka-1992-ptc-100548` → `U77625KA1992PTC100548`).
6. **Name normalization**:
   - Lowercase.
   - Replace `(`, `)`, `.`, `,`, `-`, `&`, `/` with spaces (Wait: keep `&` mapped cleanly if future rows contain it; current CSV only has `(` and `)`).
   - Expand legal aliases at token boundaries:
     - `pvt` → `private`
     - `ltd` → `limited`
   - Tag filler/modifier tokens: `private`, `limited`, `india`. All remaining tokens are **core tokens** (brand + sector).
   - Keep `coreTokens` for matching, and keep `fillerTokens` for exact full-name matching and modifier tie-breaking (so `"Private Limited"` beats `"Limited"` when the user typed `"Pvt Ltd"`).
   - **Token safety caps**: cap fuzzy evaluation to queries with `<= 8` core tokens and token lengths `<= 32` chars to prevent quadratic blowup on pathological pasted strings.

### 4.2 Fuzzy Tolerance Rules (Damerau-Levenshtein)

Using optimal string alignment / Damerau-Levenshtein (counts adjacent transpositions like `kaveryia` → `kaveriya` and `chemcials` → `chemicals` as distance **1**):

| `min(q.length, target.length)` | Max allowed distance | Min similarity `1 - d / max(len)` |
| --- | --- | --- |
| `< 4` | `0` (exact/prefix only) | — |
| `4 – 6` | `1` | `0.70` |
| `>= 7` | `2` | `0.70` |

- Filler tokens (`private`, `limited`, `india`) **never** trigger fuzzy-only matches, preventing typos like `"indai"` from noisily matching 190 companies on their modifier word.
- Because the 25 brand words have a minimum pairwise distance of **3** and the 12 sector words have a minimum pairwise distance of **4**, these thresholds absorb realistic spelling slips (`vasundhara`→`vasundhra`, `sahyadria`→`sahyadriya`, `parvatya`→`parvatiya`, `quilon`→`quillon`, `harborly`→`harbourly`, `westbrok`→`westbrooke`, `sahaydria`→`sahyadriya`) with zero cross-brand confusion and zero false positives against unrelated company names (`reliance`, `infosys`, `wipro`, `zomato`, `flipkart`, etc.).

### 4.3 Ranked Scoring Tiers

We use **strict AND semantics across core query tokens** (all core tokens must match a field via exact, prefix, or fuzzy within threshold). A company is scored on `cin`, `name`, and `old_name`, and keeps its highest-scoring match.

| Priority | Tier | Condition | Base Score | `matchedField` / `matchKind` |
| --- | --- | --- | --- | --- |
| 1 | CIN exact | `cinQuery === company.cinNormalized` | `1000` | `cin` / `exact` |
| 2 | Name exact (normalized) | `canonicalFull(q) === nameIndex.canonicalFull` | `900` | `name` / `exact` |
| 3 | CIN prefix | Query matches `/^[UL]\d{3,}/` and `cinNormalized.startsWith(cinQuery)` | `850 + coverage*30` | `cin` / `prefix` |
| 4 | Old name exact (normalized) | `canonicalFull(q) === oldNameIndex.canonicalFull` | `820` | `old_name` / `exact` |
| 5 | Name exact core match | `canonicalCore(q) === nameIndex.canonicalCore` | `760` | `name` / `core` |
| 6 | Name prefix | `nameIndex.canonicalFull.startsWith(canonicalFull(q))` | `720` | `name` / `prefix` |
| 7 | CIN numeric suffix / substring | Pure digits `4–6` chars appearing in `cinNormalized` | `700` | `cin` / `substring` |
| 8 | Old name exact core / prefix | Core match or prefix match on `oldNameIndex` | `660` | `old_name` / `core` or `prefix` |
| 9 | Name all core tokens (exact/prefix) | All core tokens match distinct `nameIndex` tokens | `600` | `name` / `token` |
| 10 | Old name all core tokens (exact/prefix) | All core tokens match distinct `oldNameIndex` tokens | `520` | `old_name` / `token` |
| 11 | Name fuzzy match | All core tokens match `nameIndex` with ≥1 fuzzy token | `400 - 40*dist` | `name` / `fuzzy` |
| 12 | Old name fuzzy match | All core tokens match `oldNameIndex` with ≥1 fuzzy token | `310 - 40*dist` | `old_name` / `fuzzy` |

**Small in-tier adjustments (max ±25, never jumping tiers):**
- `+15` if literal raw substring/punctuation matches (e.g., typing `(India)` nudges `(India)` ahead of plain `India`).
- `+10` if filler/entity suffix agrees (e.g., query specifies `private` and target is `PTC` / contains `private`).
- `-15` if query explicitly specifies `private` and target lacks `private` (or query specifies only `limited` without `private` and target is `Private Limited`), keeping near-twins visible while putting the requested legal entity first.
- `+10` if matched core tokens appear in query order.

**Deterministic tie-breakers (when `score` ties):**
1. Status priority: `Active` (0) → `Under Liquidation` (1) → `Amalgamated` (2) → `Strike Off` (3).
   - Helps CAs immediately spot the live entity when multiple companies share the exact same name.
2. `paidUpCapitalInr` descending.
3. `name` ascending (locale-invariant), then `cin` ascending (guaranteed total order).

**Design choice — keeping `state` out of `q` matching**:
`state` stays a dedicated facet filter rather than mixing into text scoring. That avoids confusing highlights and keeps filter-hidden recovery counts exact and predictable. (Optional future enhancement: detect a trailing state token in `q` and offer a one-click `"Filter by state: Karnataka"` pill instead of silently filtering.)

---

## 5. UX States, Filter-Hidden Recovery & URL Sync

### 5.1 URL Synchronization (`q`, `state`, `status`)

- No router library needed — use a focused `useUrlSearchState` hook backed by `URLSearchParams` and `window.history.replaceState`.
- **Canonical param rules**:
  - `?q=...` omitted when empty or whitespace-only; trimmed and clamped to `MAX_QUERY_LENGTH = 200`.
  - `?state=...` omitted when unset/`All`; validated against the 10 states present in the CSV (unknown values safely ignored on load).
  - `?status=...` omitted when unset/`All`; validated against the 4 statuses present in the CSV (unknown values safely ignored on load).
- **Update cadence**:
  - In-memory filtering runs synchronously on every keystroke (`0 ms` lag for 600 rows).
  - `q` syncs to the URL after a `250 ms` debounce (avoids spamming `replaceState` while typing).
  - `state` and `status` sync immediately.
  - Listen to `popstate` so browser Back/Forward stays aligned.
- **Default browse view**: When `q`, `state`, and `status` are all empty, display all 600 companies sorted by status priority → name asc → CIN asc, paginated at 25 per page, plus clickable sample queries showcasing edge cases (exact CIN, duplicate name, former name, typo).

### 5.2 Empty States & Filter-Hidden Zero Results

Every search evaluates `unfilteredMatches = searchCompanies(index, q)` first, then applies `state` and `status` filters. Because 600 rows take <1 ms, we can accurately compute exact recovery counts:

1. **Filter-hidden zero results** (`filtered.length === 0 && unfiltered.length > 0`):
   - Never display a generic "No companies found."
   - Show the exact blocking context: e.g., *`No results for "Everline Foods" with Status: Strike Off`*.
   - Compute and display actionable recovery buttons:
     - If clearing **Status** alone unlocks matches: **`Clear Status filter (1 match)`** (plus status breakdown pills, e.g., `Active: 1`).
     - If clearing **State** alone unlocks matches: **`Clear State filter (3 matches)`** (plus top state chips, e.g., `Delhi: 1, Kerala: 1, Tamil Nadu: 1`).
     - If both must be cleared: **`Clear all filters (N matches)`**.
2. **True zero results** (`q` non-empty and `unfiltered.length === 0`):
   - Explain what was searched (`company names, former names, and 21-char CINs`).
   - If the query has multiple words and a single core token (e.g., `Vasundhra`) has matches, offer a one-click suggestion chip: *`Try searching "Vasundhra" (37 matches)`*.
   - Provide a **`Clear search`** button (preserving or optionally clearing filters).
3. **Long pasted query / embedded CIN**:
   - Inline, non-alarmist notice beneath the search input: *`Query trimmed to 200 characters for search.`*
   - If a 21-char CIN was detected inside a longer pasted snippet, show a prominent one-click chip: *`Search detected CIN U77625KA1992PTC100548`*.
4. **Duplicate / near-twin disambiguation hint**:
   - When `>= 2` visible results share the same normalized `name` (or `>= 2` visible results share the same `state` + first two words), display a subtle info strip in `ResultsMeta`: *`Multiple entities share a similar name — verify CIN, state, and status before selecting.`*
   - Every `CompanyCard` prominently surfaces: `name` (highlighted), `Formerly: old_name` (if present), monospace 21-char **CIN with one-click copy**, **Status badge**, **State**, **Incorporated date** (e.g., `08 Aug 1992`), and **Paid-up Capital** (e.g., `₹4.67 Cr` with `title="₹4,67,00,000"`).
5. **Indian currency formatting (`format.ts`)**:
   - `>= ₹1 Cr` (`10_000_000`): format as `₹X.XX Cr`, stripping `.00` (`10_000_000` → `₹1 Cr`, `10_100_000` → `₹1.01 Cr`, `33_000_000` → `₹3.30 Cr`, `49_900_000` → `₹4.99 Cr`).
   - `< ₹1 Cr`: guard against `₹100 L` rounding (`9_999_500+` promotes to `₹1 Cr`); otherwise format as `₹X L` / `₹X.XX L` stripping trailing zeros (`200_000` → `₹2 L`, `4_000_000` → `₹40 L`, `9_900_000` → `₹99 L`).
   - Exact tooltip uses `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })` (e.g., `₹4,67,00,000`).
6. **Live facet counts**:
   - State dropdown shows counts scoped to the current `q` + `status`.
   - Status dropdown/pills show counts scoped to the current `q` + `state`.
   - Immediately prevents users from clicking dead filter combinations blindly.

---

## 6. 10 Real Vitest Test Cases (Verified from `companies.csv`)

All assertions run directly against the real 600-row `companies.csv` loaded through `loadCompanies()`.

| # | Test Case | Input (`q` + filters) | Expected Outcome (Verified Rows) |
| --- | --- | --- | --- |
| 1 | **Exact 21-char CIN lookup (case + separator tolerant)** | `q: "u77625-ka-1992-ptc-100548"` | 1 exact match: `U77625KA1992PTC100548` (`Parvatiya Trading Private Limited`, Karnataka, Active, `46700000`). `matchedField: 'cin'`, `matchKind: 'exact'`, `score: 1000`. |
| 2 | **Exact duplicate name across states & statuses (+ `(India)` sibling)** | `q: "Parvatiya Trading Private Limited"` | Top 4 are exact matches sorted Active → Amalgamated → Strike Off (capital desc): `U77625KA1992PTC100548` (KA, Active, ₹4.67 Cr), `U42326GJ1987PTC107946` (GJ, Active, ₹4.26 Cr), `U77445KL2011PTC134935` (KL, Amalgamated, ₹2.43 Cr), `U32060KA1993PTC130414` (KA, Strike Off, ₹40 L). Fifth is `U89253WB2024PTC177131` (`Parvatiya Trading (India) Private Limited`, WB, Strike Off). |
| 3 | **Near-twin entities in the same state** | `q: "Vasundhra Agro"`, `state: "Karnataka"` | Returns 2 Karnataka Active entities: `U32382KA2017PLC106987` (`Vasundhra Agro India Limited`, ₹3.30 Cr) and `U74772KA2005PTC106850` (`Vasundhra Agro Private Limited`, ₹1.81 Cr). With `q: "Vasundhra Agro Private Limited"` (no state filter), current exact matches (`U74772KA2005PTC106850`, `U40733RJ1986PTC180830`) rank above `old_name` match `U22249TG2009PTC150005` (`Everline Packaging Private Limited`, `old_name: "Vasundhra Agro Pvt Ltd"`) and near-twin `U32382KA2017PLC106987`. |
| 4 | **Former name search with `Private Limited` ↔ `Pvt Ltd` normalization & safe highlights** | `q: "Everline Foods Private Limited"` | Returns 1 match: `U91543WB1991PTC100411` (`Quillon Agro India Private Limited`, `old_name: "Everline Foods Pvt Ltd"`, WB, Active, ₹4.74 Cr). `matchedField: 'old_name'`; `highlights.old_name` covers `"Everline"`, `"Foods"`, `"Pvt"`, and `"Ltd"`. |
| 5 | **`old_name` colliding with another company's current `name`** | `q: "Harbourly Electricals Private Limited"` | #1 is current exact match `U78609RJ2019PTC145210` (RJ, Active). Next are exact normalized `old_name` matches `U16488TG1997PTC100685` (`Manthan Logistics Private Limited`, TG, Active) and `U80635KL2019PTC169733` (`Vasundhra Healthcare Private Limited`, `old_name: "Harbourly Electricals Pvt Ltd"`, KL, Active). Below those are current core/suffix variants (`U35672MH2006PTC114659`, `U53661WB1995PLC121783`, `U51316GJ2005PLC151786`) and `U24342WB1990PLC180556` (`old_name: "Harbourly Electricals Limited"`). |
| 6 | **Bracket normalization (`(India)` vs `India`)** | `q: "Indrayani Packaging India Private Limited"` and `q: "Indrayani Packaging (India)"` | Both match `U89691DL2001PTC106302` (`Indrayani Packaging (India) Private Limited`, DL, Active, ₹4.55 Cr) and `U80723TN2002PTC165623` (`Indrayani Packaging India Private Limited`, TN, Active, ₹4.08 Cr) with no regex errors and accurate character spans inside parentheses. |
| 7 | **Typo tolerance + negative control** | `q: "vasundhara agro"`, `q: "kaveryia trading"`, `q: "reliance industries"` | `"vasundhara agro"` matches `Vasundhra Agro` rows via `matchKind: 'fuzzy'` (DL distance 1); `"kaveryia trading"` (transposition) matches `Kaveriya Trading` rows (`U36548UP1993PTC155348`, `U80190KA2024PTC165760`, etc.); `"reliance industries"` returns `0` matches. |
| 8 | **Filter-hidden zero results (both status-blocked and state-blocked)** | (a) `q: "Everline Foods"`, `status: "Strike Off"`; (b) `q: "Girnar Infra"`, `state: "Gujarat"` | (a) `filtered: 0`, `unfiltered: 1` (`U91543WB1991PTC100411`, `Active`), `hiddenByStatus: 1`. (b) `filtered: 0`, `unfiltered: 3` (`U75355DL2019PLC103562` DL, `U67470KL2012PTC111371` KL, `U18004TN2023PTC141237` TN), `hiddenByState: 3`. |
| 9 | **Very long pasted queries (embedded CIN & gibberish cap)** | (a) 1,500-char legal text containing `U77625KA1992PTC100548`; (b) 2,000-char repeated gibberish | (a) `detectedCin === "U77625KA1992PTC100548"`, `wasTruncated: true`, completes instantaneously. (b) Clamped to 200 chars, fuzzy skipped safely, `0` matches, no freeze or throw. |
| 10 | **Indian paid-up capital formatting (Lakhs / Crores boundary)** | Real CSV values: `200000` (`U90804TG1989PTC137264`), `4000000` (`U32060KA1993PTC130414`), `9900000` (`U73067MH2021PTC174528`), `10100000` (`U25734RJ2017PTC138634`), `33000000` (`U32382KA2017PLC106987`), `49900000` (`U81184RJ1997PLC175624`) | Outputs `₹2 L`, `₹40 L`, `₹99 L`, `₹1.01 Cr`, `₹3.30 Cr`, `₹4.99 Cr`, plus full exact tooltip via `en-IN` (`₹4,67,00,000` for `46700000`). |

In addition, `urlState.test.ts` will cover `?q=&state=&status=` round-tripping, omitting defaults, trimming whitespace, clamping long `q`, and ignoring invalid `state`/`status` values.

---

## 7. Build Order & Deployment Verification

1. Scaffold Vite + React + TypeScript + Tailwind CSS + Vitest.
2. Implement `src/types/company.ts`, `src/lib/parseCsv.ts`, `src/lib/normalize.ts`, `src/lib/fuzzy.ts`, `src/lib/format.ts`, `src/lib/urlState.ts`, and `src/lib/search.ts`.
3. Write and run Vitest tests (`search.test.ts`, `format.test.ts`, `urlState.test.ts`) to lock down all 10 scenarios before building UI.
4. Implement `useUrlSearchState.ts` and UI components (`SearchHeader`, `FilterBar`, `ResultsMeta`, `CompanyCard`, `HighlightedText`, `StatusBadge`, `EmptyState`, `Pagination`) with responsive layout, keyboard-friendly controls (`/` focuses search, `Esc` clears when focused), and accessible labels (`aria-live` result count).
5. Verify `npm run build` (TypeScript + Vite production bundle), `npm test`, and preview in browser across desktop and mobile viewports before deploying to Vercel.
