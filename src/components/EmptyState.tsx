import type {
  CompanyStatus,
  FilterRecovery,
  SearchSuggestion,
} from '../types/company';
import { CloseIcon, FilterOffIcon, SearchIcon } from './Icons';
import { STATUS_DOT_CLASS } from './StatusBadge';

interface EmptyStateProps {
  query: string;
  selectedState: string | null;
  selectedStatus: CompanyStatus | null;
  isFilterHiddenZero: boolean;
  recovery: FilterRecovery;
  suggestions: SearchSuggestion[];
  onClearState: () => void;
  onClearStatus: () => void;
  onResetFilters: () => void;
  onClearQuery: () => void;
  onSelectState: (state: string) => void;
  onSelectStatus: (status: CompanyStatus) => void;
  onApplySuggestion: (term: string) => void;
}

const FILTER_TOKEN_STYLES: Record<CompanyStatus, string> = {
  Active: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
  Amalgamated: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]',
  'Under Liquidation': 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
  'Strike Off': 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]',
};

function truncateDisplay(value: string, max = 48): string {
  return value.length > max ? `${value.slice(0, max).trimEnd()}…` : value;
}

function matchWord(count: number): string {
  return count === 1 ? 'match' : 'matches';
}

export function EmptyState({
  query,
  selectedState,
  selectedStatus,
  isFilterHiddenZero,
  recovery,
  suggestions,
  onClearState,
  onClearStatus,
  onResetFilters,
  onClearQuery,
  onSelectState,
  onSelectStatus,
  onApplySuggestion,
}: EmptyStateProps) {
  const displayQuery = truncateDisplay(query);

  if (isFilterHiddenZero) {
    const activeLabels: string[] = [];
    if (selectedState) activeLabels.push(`State: ${selectedState}`);
    if (selectedStatus) activeLabels.push(`Status: ${selectedStatus}`);
    const filterSummary = activeLabels.join(' and ');

    const onlyStatusBlocks =
      selectedStatus !== null &&
      selectedState === null &&
      recovery.clearStatusUnlocks > 0;
    const onlyStateBlocks =
      selectedState !== null &&
      selectedStatus === null &&
      recovery.clearStateUnlocks > 0;
    const bothActive = selectedState !== null && selectedStatus !== null;

    return (
      <section className="mx-auto max-w-xl rounded-xl border border-[#E5E7EB] bg-white px-6 py-10 text-center sm:px-10 sm:py-12">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#F8FAFC] text-[#627188]">
          <FilterOffIcon className="h-5 w-5" />
        </div>

        <h2 className="mt-4 text-[18px] leading-[24px] font-semibold tracking-[-0.01em] text-[#0F172A] text-balance">
          {displayQuery ? (
            <>
              No results for ‘{displayQuery}’ with {filterSummary}
            </>
          ) : (
            <>No companies match {filterSummary}</>
          )}
        </h2>

        <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-[18px] text-[#475569] text-pretty">
          The active {bothActive ? 'filters are' : 'filter is'} hiding{' '}
          <span className="font-medium text-[#0F172A] tabular-nums">
            {recovery.clearAllUnlocks}
          </span>{' '}
          matching {recovery.clearAllUnlocks === 1 ? 'company' : 'companies'} in
          the MCA dataset.
        </p>

        {/* Active restrictive filter tokens */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {selectedState && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#9333EA]/30 bg-[#FAECFF] py-1 pr-1 pl-3 text-xs font-medium text-[#490080]">
              <span>State: {selectedState}</span>
              <button
                type="button"
                onClick={onClearState}
                aria-label={`Remove State: ${selectedState}`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-white/70"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            </span>
          )}
          {selectedStatus && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border py-1 pr-1 pl-3 text-xs font-medium ${FILTER_TOKEN_STYLES[selectedStatus]}`}
            >
              <span>Status: {selectedStatus}</span>
              <button
                type="button"
                onClick={onClearStatus}
                aria-label={`Remove Status: ${selectedStatus}`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-white/70"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>

        {/* Primary one-click unlock CTA */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {onlyStatusBlocks && (
            <button
              type="button"
              onClick={onClearStatus}
              className="rounded-lg bg-[#9333EA] px-5 py-2.5 text-[13px] font-medium text-white transition-colors duration-100 hover:bg-[#7E22CE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
            >
              Clear Status filter ({recovery.clearStatusUnlocks}{' '}
              {matchWord(recovery.clearStatusUnlocks)} found)
            </button>
          )}

          {onlyStateBlocks && (
            <button
              type="button"
              onClick={onClearState}
              className="rounded-lg bg-[#9333EA] px-5 py-2.5 text-[13px] font-medium text-white transition-colors duration-100 hover:bg-[#7E22CE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
            >
              Clear State filter ({recovery.clearStateUnlocks}{' '}
              {matchWord(recovery.clearStateUnlocks)} found)
            </button>
          )}

          {bothActive && (
            <>
              <button
                type="button"
                onClick={onResetFilters}
                className="rounded-lg bg-[#9333EA] px-5 py-2.5 text-[13px] font-medium text-white transition-colors duration-100 hover:bg-[#7E22CE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
              >
                Clear all filters ({recovery.clearAllUnlocks}{' '}
                {matchWord(recovery.clearAllUnlocks)} found)
              </button>
              {recovery.clearStatusUnlocks > 0 && (
                <button
                  type="button"
                  onClick={onClearStatus}
                  className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#0F172A] transition-colors duration-100 hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                >
                  Clear Status ({recovery.clearStatusUnlocks})
                </button>
              )}
              {recovery.clearStateUnlocks > 0 && (
                <button
                  type="button"
                  onClick={onClearState}
                  className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#0F172A] transition-colors duration-100 hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                >
                  Clear State ({recovery.clearStateUnlocks})
                </button>
              )}
            </>
          )}
        </div>

        {/* Direct switch chips showing where hidden results live */}
        {onlyStatusBlocks && recovery.matchingStatuses.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#627188]">
            <span>Switch directly to:</span>
            {recovery.matchingStatuses.map((item) => (
              <button
                key={item.status}
                type="button"
                onClick={() => onSelectStatus(item.status)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors duration-100 hover:border-[#9333EA] ${FILTER_TOKEN_STYLES[item.status]}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[item.status]}`}
                  aria-hidden="true"
                />
                <span>
                  {item.status} ({item.count})
                </span>
              </button>
            ))}
          </div>
        )}

        {onlyStateBlocks && recovery.matchingStates.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#627188]">
            <span>Found in:</span>
            {recovery.matchingStates.slice(0, 5).map((item) => (
              <button
                key={item.state}
                type="button"
                onClick={() => onSelectState(item.state)}
                className="rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-1 font-medium text-[#0F172A] tabular-nums transition-colors duration-100 hover:border-[#9333EA] hover:bg-[#FAECFF] hover:text-[#490080]"
              >
                {item.state} ({item.count})
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-xl rounded-xl border border-[#E5E7EB] bg-white px-6 py-10 text-center sm:px-10 sm:py-12">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#F8FAFC] text-[#627188]">
        <SearchIcon className="h-5 w-5" />
      </div>

      <h2 className="mt-4 text-[18px] leading-[24px] font-semibold tracking-[-0.01em] text-[#0F172A]">
        No companies found for ‘{displayQuery}’
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-[18px] text-[#475569]">
        We searched current legal names, former names, and 21-character CINs.
        Check spelling or try a shorter keyword.
      </p>

      {suggestions.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#627188]">
          <span>Try searching:</span>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.term}
              type="button"
              onClick={() => onApplySuggestion(suggestion.term)}
              className="rounded-full border border-[#9333EA]/30 bg-[#FAECFF] px-3 py-1 font-medium text-[#490080] tabular-nums transition-colors duration-100 hover:border-[#9333EA]"
            >
              {suggestion.term} ({suggestion.count})
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onClearQuery}
          className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] font-medium text-[#0F172A] transition-colors duration-100 hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
        >
          Clear search
        </button>
        {(selectedState || selectedStatus) && (
          <button
            type="button"
            onClick={onResetFilters}
            className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] font-medium text-[#475569] transition-colors duration-100 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            Reset filters
          </button>
        )}
      </div>
    </section>
  );
}
