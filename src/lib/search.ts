import {
  COMPANY_STATUSES,
  STATUS_PRIORITY,
  type Company,
  type CompanyStatus,
  type FacetCounts,
  type FilterRecovery,
  type FilterState,
  type IndexedCompany,
  type IndexedText,
  type IndexedToken,
  type MatchField,
  type MatchKind,
  type QueryPreprocessResult,
  type SearchResponse,
  type SearchResult,
  type SearchSuggestion,
  type TextRange,
} from '../types/company';
import { matchFuzzyToken } from './fuzzy';
import {
  MAX_FUZZY_TOKENS,
  indexText,
  mergeRanges,
  normalizeCin,
  preprocessQuery,
} from './normalize';

export interface CompanySearchIndex {
  companies: IndexedCompany[];
  states: string[];
  statuses: readonly CompanyStatus[];
}

export function buildCompanyIndex(companies: Company[]): CompanySearchIndex {
  const indexed: IndexedCompany[] = companies.map((company) => ({
    ...company,
    cinNormalized: normalizeCin(company.cin),
    nameIndex: indexText(company.name),
    oldNameIndex: company.oldName ? indexText(company.oldName) : null,
  }));

  const stateSet = new Set<string>();
  for (const c of indexed) {
    stateSet.add(c.state);
  }

  return {
    companies: indexed,
    states: Array.from(stateSet).sort((a, b) => a.localeCompare(b)),
    statuses: COMPANY_STATUSES,
  };
}

interface TextScoreCandidate {
  score: number;
  matchKind: MatchKind;
  distance: number;
  ranges: TextRange[];
}

interface TokenMatchAttempt {
  matched: boolean;
  totalDistance: number;
  hasFuzzy: boolean;
  inOrder: boolean;
  ranges: TextRange[];
}

function attemptTokenMatch(
  queryTokens: IndexedToken[],
  targetTokens: IndexedToken[],
  allowFuzzy: boolean
): TokenMatchAttempt {
  const used = new Set<number>();
  const matchedIndices: number[] = [];
  const ranges: TextRange[] = [];
  let totalDistance = 0;
  let hasFuzzy = false;

  for (const qt of queryTokens) {
    let bestIdx = -1;
    let bestRank = 99;
    let bestDist = Number.POSITIVE_INFINITY;
    let bestEnd = 0;

    for (let i = 0; i < targetTokens.length; i++) {
      if (used.has(i)) continue;
      const tt = targetTokens[i];

      if (tt.canonical === qt.canonical) {
        bestIdx = i;
        bestRank = 0;
        bestDist = 0;
        bestEnd = tt.rawEnd;
        break;
      }

      if (
        qt.canonical.length >= 2 &&
        tt.canonical.startsWith(qt.canonical) &&
        bestRank > 1
      ) {
        bestIdx = i;
        bestRank = 1;
        bestDist = 0;
        bestEnd = Math.min(tt.rawEnd, tt.rawStart + qt.canonical.length);
        continue;
      }

      if (allowFuzzy && !qt.isFiller && !tt.isFiller && bestRank >= 2) {
        const fuzzy = matchFuzzyToken(qt.canonical, tt.canonical);
        if (fuzzy.matched && fuzzy.distance < bestDist) {
          bestIdx = i;
          bestRank = 2;
          bestDist = fuzzy.distance;
          bestEnd = tt.rawEnd;
        }
      }
    }

    if (bestIdx === -1) {
      return {
        matched: false,
        totalDistance: 0,
        hasFuzzy: false,
        inOrder: false,
        ranges: [],
      };
    }

    used.add(bestIdx);
    matchedIndices.push(bestIdx);
    ranges.push({ start: targetTokens[bestIdx].rawStart, end: bestEnd });
    totalDistance += bestDist;
    if (bestRank === 2) {
      hasFuzzy = true;
    }
  }

  let inOrder = true;
  for (let i = 1; i < matchedIndices.length; i++) {
    if (matchedIndices[i] < matchedIndices[i - 1]) {
      inOrder = false;
      break;
    }
  }

  return { matched: true, totalDistance, hasFuzzy, inOrder, ranges };
}

function collectFillerHighlights(
  queryFillers: IndexedToken[],
  targetTokens: IndexedToken[]
): { ranges: TextRange[]; matchedAll: boolean } {
  const ranges: TextRange[] = [];
  if (queryFillers.length === 0) {
    return { ranges, matchedAll: true };
  }

  const used = new Set<number>();
  let matchedCount = 0;

  for (const qf of queryFillers) {
    for (let i = 0; i < targetTokens.length; i++) {
      if (used.has(i)) continue;
      if (targetTokens[i].canonical === qf.canonical) {
        used.add(i);
        matchedCount++;
        ranges.push({
          start: targetTokens[i].rawStart,
          end: targetTokens[i].rawEnd,
        });
        break;
      }
    }
  }

  return { ranges, matchedAll: matchedCount === queryFillers.length };
}

function computeModifierAdjustment(
  query: QueryPreprocessResult,
  target: IndexedText
): number {
  let adjustment = 0;

  const qRawLower = query.cleaned.toLowerCase();
  const tRawLower = target.raw.toLowerCase();
  if (qRawLower.length >= 2 && tRawLower.includes(qRawLower)) {
    adjustment += 15;
  }

  const qHasPrivate = query.fillerTokens.some((t) => t.canonical === 'private');
  const qHasLimited = query.fillerTokens.some((t) => t.canonical === 'limited');
  const qHasIndia = query.fillerTokens.some((t) => t.canonical === 'india');

  const tHasPrivate = target.tokens.some((t) => t.canonical === 'private');
  const tHasLimited = target.tokens.some((t) => t.canonical === 'limited');
  const tHasIndia = target.tokens.some((t) => t.canonical === 'india');

  if (qHasPrivate) {
    adjustment += tHasPrivate ? 10 : -15;
  } else if (qHasLimited) {
    adjustment += !tHasPrivate && tHasLimited ? 10 : -15;
  }

  if (qHasIndia && tHasIndia) {
    adjustment += 10;
  }

  return adjustment;
}

function scoreTextField(
  query: QueryPreprocessResult,
  target: IndexedText,
  isPrimaryName: boolean
): TextScoreCandidate | null {
  if (query.tokens.length === 0) {
    return null;
  }

  const modifierAdj = computeModifierAdjustment(query, target);

  // Filler-only query (e.g. "India", "Private Limited", "Pvt Ltd")
  if (query.coreTokens.length === 0) {
    const attempt = attemptTokenMatch(query.tokens, target.tokens, false);
    if (!attempt.matched) return null;
    const base = isPrimaryName ? 600 : 520;
    return {
      score: base + (attempt.inOrder ? 10 : 0) + (modifierAdj > 0 ? 5 : 0),
      matchKind: 'token',
      distance: 0,
      ranges: mergeRanges(attempt.ranges, target.raw),
    };
  }

  // Exact normalized full name match
  if (query.canonicalFull === target.canonicalFull) {
    const base = isPrimaryName ? 900 : 820;
    return {
      score: base + modifierAdj + 10,
      matchKind: 'exact',
      distance: 0,
      ranges: mergeRanges(
        target.tokens.map((t) => ({ start: t.rawStart, end: t.rawEnd })),
        target.raw
      ),
    };
  }

  // Exact normalized core match (ignoring legal suffix / "India" differences)
  if (
    query.canonicalCore.length > 0 &&
    query.canonicalCore === target.canonicalCore
  ) {
    const base = isPrimaryName ? 760 : 660;
    const coreRanges = target.coreTokens.map((t) => ({
      start: t.rawStart,
      end: t.rawEnd,
    }));
    const filler = collectFillerHighlights(query.fillerTokens, target.tokens);
    return {
      score: base + modifierAdj + 10,
      matchKind: 'core',
      distance: 0,
      ranges: mergeRanges([...coreRanges, ...filler.ranges], target.raw),
    };
  }

  // Full normalized prefix match
  if (target.canonicalFull.startsWith(query.canonicalFull)) {
    const base = isPrimaryName ? 720 : 660;
    const attempt = attemptTokenMatch(query.tokens, target.tokens, false);
    const ranges = attempt.matched
      ? attempt.ranges
      : target.coreTokens
          .slice(0, query.coreTokens.length)
          .map((t) => ({ start: t.rawStart, end: t.rawEnd }));
    return {
      score: base + modifierAdj + 10,
      matchKind: 'prefix',
      distance: 0,
      ranges: mergeRanges(ranges, target.raw),
    };
  }

  // All core tokens match (exact or prefix, any order)
  const exactOrPrefix = attemptTokenMatch(
    query.coreTokens,
    target.coreTokens,
    false
  );
  if (exactOrPrefix.matched) {
    const filler = collectFillerHighlights(query.fillerTokens, target.tokens);
    const base = isPrimaryName ? 600 : 520;
    return {
      score: base + (exactOrPrefix.inOrder ? 10 : 0) + modifierAdj,
      matchKind: 'token',
      distance: 0,
      ranges: mergeRanges(
        [...exactOrPrefix.ranges, ...filler.ranges],
        target.raw
      ),
    };
  }

  // Fuzzy fallback (only when token count is bounded to avoid O(n*m) abuse)
  if (query.coreTokens.length <= MAX_FUZZY_TOKENS) {
    const fuzzyAttempt = attemptTokenMatch(
      query.coreTokens,
      target.coreTokens,
      true
    );
    if (fuzzyAttempt.matched && fuzzyAttempt.hasFuzzy) {
      const filler = collectFillerHighlights(query.fillerTokens, target.tokens);
      const base = isPrimaryName ? 400 : 310;
      const distPenalty = fuzzyAttempt.totalDistance * 40;
      return {
        score:
          base -
          distPenalty +
          (fuzzyAttempt.inOrder ? 5 : 0) +
          (modifierAdj > 0 ? Math.min(modifierAdj, 10) : modifierAdj),
        matchKind: 'fuzzy',
        distance: fuzzyAttempt.totalDistance,
        ranges: mergeRanges(
          [...fuzzyAttempt.ranges, ...filler.ranges],
          target.raw
        ),
      };
    }
  }

  return null;
}

function scoreCompany(
  company: IndexedCompany,
  query: QueryPreprocessResult
): SearchResult | null {
  let bestScore = -1;
  let matchedField: MatchField | null = null;
  let matchKind: MatchKind = 'exact';
  let matchedDistance = 0;

  const highlights: SearchResult['highlights'] = {
    cin: [],
    name: [],
    old_name: [],
  };

  // CIN exact match
  if (query.isCinExact && company.cinNormalized === query.cinQuery) {
    return {
      company,
      score: 1000,
      matchedField: 'cin',
      matchKind: 'exact',
      matchedDistance: 0,
      highlights: {
        cin: [{ start: 0, end: company.cin.length }],
        name: [],
        old_name: [],
      },
    };
  }

  // CIN prefix match
  if (
    query.isCinLikePrefix &&
    company.cinNormalized.startsWith(query.cinQuery)
  ) {
    const coverage = query.cinQuery.length / company.cinNormalized.length;
    bestScore = 850 + Math.round(coverage * 30);
    matchedField = 'cin';
    matchKind = 'prefix';
    highlights.cin = [{ start: 0, end: query.cinQuery.length }];
  }

  // CIN numeric fragment (e.g. last 6 registration digits)
  if (bestScore < 0 && query.isCinNumericFragment) {
    const idx = company.cinNormalized.indexOf(query.cinQuery);
    if (idx !== -1) {
      bestScore = 700;
      matchedField = 'cin';
      matchKind = 'substring';
      highlights.cin = [{ start: idx, end: idx + query.cinQuery.length }];
    }
  }

  const nameScore = scoreTextField(query, company.nameIndex, true);
  if (nameScore) {
    highlights.name = nameScore.ranges;
    if (nameScore.score > bestScore) {
      bestScore = nameScore.score;
      matchedField = 'name';
      matchKind = nameScore.matchKind;
      matchedDistance = nameScore.distance;
    }
  }

  if (company.oldNameIndex) {
    const oldScore = scoreTextField(query, company.oldNameIndex, false);
    if (oldScore) {
      highlights.old_name = oldScore.ranges;
      if (oldScore.score > bestScore) {
        bestScore = oldScore.score;
        matchedField = 'old_name';
        matchKind = oldScore.matchKind;
        matchedDistance = oldScore.distance;
      }
    }
  }

  if (!matchedField || bestScore < 0) {
    return null;
  }

  return {
    company,
    score: bestScore,
    matchedField,
    matchKind,
    matchedDistance,
    highlights,
  };
}

function compareResults(a: SearchResult, b: SearchResult): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }

  const statusDiff =
    STATUS_PRIORITY[a.company.status] - STATUS_PRIORITY[b.company.status];
  if (statusDiff !== 0) {
    return statusDiff;
  }

  if (b.company.paidUpCapitalInr !== a.company.paidUpCapitalInr) {
    return b.company.paidUpCapitalInr - a.company.paidUpCapitalInr;
  }

  if (a.company.name !== b.company.name) {
    return a.company.name.localeCompare(b.company.name);
  }

  return a.company.cin.localeCompare(b.company.cin);
}

function compareBrowse(a: IndexedCompany, b: IndexedCompany): number {
  const statusDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
  if (statusDiff !== 0) {
    return statusDiff;
  }
  if (a.name !== b.name) {
    return a.name.localeCompare(b.name);
  }
  return a.cin.localeCompare(b.cin);
}

function detectDuplicateNames(results: SearchResult[]): boolean {
  if (results.length < 2) return false;

  const fullNames = new Set<string>();
  const statePrefixPairs = new Set<string>();

  for (const r of results) {
    const full = r.company.nameIndex.canonicalFull;
    if (fullNames.has(full)) {
      return true;
    }
    fullNames.add(full);

    const core = r.company.nameIndex.coreTokens;
    if (core.length >= 2) {
      const key = `${r.company.state}|${core[0].canonical} ${core[1].canonical}`;
      if (statePrefixPairs.has(key)) {
        return true;
      }
      statePrefixPairs.add(key);
    }
  }

  return false;
}

function computeFacets(
  index: CompanySearchIndex,
  unfiltered: SearchResult[],
  stateFilter: string | null,
  statusFilter: CompanyStatus | null
): FacetCounts {
  const states: Record<string, number> = {};
  for (const s of index.states) {
    states[s] = 0;
  }
  const statuses: Record<CompanyStatus, number> = {
    Active: 0,
    Amalgamated: 0,
    'Strike Off': 0,
    'Under Liquidation': 0,
  };

  for (const item of unfiltered) {
    const c = item.company;
    if (!statusFilter || c.status === statusFilter) {
      states[c.state] = (states[c.state] ?? 0) + 1;
    }
    if (!stateFilter || c.state === stateFilter) {
      statuses[c.status] = (statuses[c.status] ?? 0) + 1;
    }
  }

  return { states, statuses };
}

function computeRecovery(
  unfiltered: SearchResult[],
  stateFilter: string | null,
  statusFilter: CompanyStatus | null
): FilterRecovery {
  const stateCounts = new Map<string, number>();
  const statusCounts = new Map<CompanyStatus, number>();

  let clearStateUnlocks = 0;
  let clearStatusUnlocks = 0;

  for (const item of unfiltered) {
    const c = item.company;
    if (!statusFilter || c.status === statusFilter) {
      clearStateUnlocks++;
      stateCounts.set(c.state, (stateCounts.get(c.state) ?? 0) + 1);
    }
    if (!stateFilter || c.state === stateFilter) {
      clearStatusUnlocks++;
      statusCounts.set(c.status, (statusCounts.get(c.status) ?? 0) + 1);
    }
  }

  const matchingStates = Array.from(stateCounts.entries())
    .map(([state, count]) => ({ state, count }))
    .sort((a, b) => b.count - a.count || a.state.localeCompare(b.state));

  const matchingStatuses = Array.from(statusCounts.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]);

  return {
    clearStateUnlocks,
    clearStatusUnlocks,
    clearAllUnlocks: unfiltered.length,
    matchingStates,
    matchingStatuses,
  };
}

function computeSuggestions(
  index: CompanySearchIndex,
  query: QueryPreprocessResult
): SearchSuggestion[] {
  if (query.coreTokens.length < 2) {
    return [];
  }

  const seen = new Set<string>();
  const suggestions: SearchSuggestion[] = [];

  for (const token of query.coreTokens) {
    if (seen.has(token.canonical) || seen.size >= 5) continue;
    seen.add(token.canonical);

    const subQuery = preprocessQuery(token.canonical);
    let count = 0;
    for (const company of index.companies) {
      if (scoreCompany(company, subQuery) !== null) {
        count++;
      }
    }

    if (count > 0) {
      const displayTerm =
        token.canonical.charAt(0).toUpperCase() + token.canonical.slice(1);
      suggestions.push({ term: displayTerm, count });
    }
  }

  return suggestions.sort((a, b) => a.count - b.count);
}

export function searchCompanies(
  index: CompanySearchIndex,
  filter: FilterState
): SearchResponse {
  const query = preprocessQuery(filter.q);
  const stateFilter =
    filter.state && index.states.includes(filter.state) ? filter.state : null;
  const statusFilter = filter.status;

  let unfiltered: SearchResult[];

  if (query.cleaned.length === 0) {
    unfiltered = [...index.companies].sort(compareBrowse).map((company) => ({
      company,
      score: 0,
      matchedField: 'name' as const,
      matchKind: 'exact' as const,
      matchedDistance: 0,
      highlights: { cin: [], name: [], old_name: [] },
    }));
  } else {
    unfiltered = [];
    for (const company of index.companies) {
      const result = scoreCompany(company, query);
      if (result) {
        unfiltered.push(result);
      }
    }
    unfiltered.sort(compareResults);
  }

  const results = unfiltered.filter((item) => {
    if (stateFilter && item.company.state !== stateFilter) return false;
    if (statusFilter && item.company.status !== statusFilter) return false;
    return true;
  });

  const isFilterHiddenZero =
    results.length === 0 &&
    unfiltered.length > 0 &&
    (stateFilter !== null || statusFilter !== null);

  const recovery = isFilterHiddenZero
    ? computeRecovery(unfiltered, stateFilter, statusFilter)
    : {
        clearStateUnlocks: 0,
        clearStatusUnlocks: 0,
        clearAllUnlocks: 0,
        matchingStates: [],
        matchingStatuses: [],
      };

  const facets = computeFacets(index, unfiltered, stateFilter, statusFilter);
  const suggestions =
    query.cleaned.length > 0 && unfiltered.length === 0
      ? computeSuggestions(index, query)
      : [];

  return {
    query,
    results,
    unfilteredCount: unfiltered.length,
    isFilterHiddenZero,
    recovery,
    facets,
    suggestions,
    hasDuplicateNames:
      query.cleaned.length > 0 ? detectDuplicateNames(results) : false,
  };
}
