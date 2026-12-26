export const COMPANY_STATUSES = [
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const STATUS_PRIORITY: Record<CompanyStatus, number> = {
  Active: 0,
  'Under Liquidation': 1,
  Amalgamated: 2,
  'Strike Off': 3,
};

export interface Company {
  cin: string;
  name: string;
  oldName: string | null;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paidUpCapitalInr: number;
}

export interface IndexedToken {
  canonical: string;
  rawStart: number;
  rawEnd: number;
  isFiller: boolean;
}

export interface IndexedText {
  raw: string;
  canonicalFull: string;
  canonicalCore: string;
  tokens: IndexedToken[];
  coreTokens: IndexedToken[];
}

export interface IndexedCompany extends Company {
  cinNormalized: string;
  nameIndex: IndexedText;
  oldNameIndex: IndexedText | null;
}

export type MatchField = 'cin' | 'name' | 'old_name';
export type MatchKind =
  | 'exact'
  | 'prefix'
  | 'core'
  | 'token'
  | 'substring'
  | 'fuzzy';

export interface TextRange {
  start: number;
  end: number;
}

export interface SearchResult {
  company: IndexedCompany;
  score: number;
  matchedField: MatchField;
  matchKind: MatchKind;
  matchedDistance: number;
  highlights: {
    cin: TextRange[];
    name: TextRange[];
    old_name: TextRange[];
  };
}

export interface FilterState {
  q: string;
  state: string | null;
  status: CompanyStatus | null;
}

export interface QueryPreprocessResult {
  raw: string;
  cleaned: string;
  cinQuery: string;
  isCinExact: boolean;
  isCinLikePrefix: boolean;
  isCinNumericFragment: boolean;
  wasTruncated: boolean;
  detectedCin: string | null;
  tokens: IndexedToken[];
  coreTokens: IndexedToken[];
  fillerTokens: IndexedToken[];
  canonicalFull: string;
  canonicalCore: string;
}

export interface FacetCounts {
  states: Record<string, number>;
  statuses: Record<CompanyStatus, number>;
}

export interface FilterRecovery {
  clearStateUnlocks: number;
  clearStatusUnlocks: number;
  clearAllUnlocks: number;
  matchingStates: Array<{ state: string; count: number }>;
  matchingStatuses: Array<{ status: CompanyStatus; count: number }>;
}

export interface SearchSuggestion {
  term: string;
  count: number;
}

export interface SearchResponse {
  query: QueryPreprocessResult;
  results: SearchResult[];
  unfilteredCount: number;
  isFilterHiddenZero: boolean;
  recovery: FilterRecovery;
  facets: FacetCounts;
  suggestions: SearchSuggestion[];
  hasDuplicateNames: boolean;
}
