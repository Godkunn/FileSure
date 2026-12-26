import { InfoIcon } from './Icons';

interface ResultsMetaProps {
  cleanedQuery: string;
  totalResults: number;
  totalCorpus: number;
  pageStart: number;
  pageEnd: number;
  hasDuplicateNames: boolean;
  hasFuzzyResults: boolean;
  selectedState: string | null;
  selectedStatus: string | null;
}

function truncateLabel(value: string, max = 40): string {
  return value.length > max ? `${value.slice(0, max).trimEnd()}…` : value;
}

export function ResultsMeta({
  cleanedQuery,
  totalResults,
  totalCorpus,
  pageStart,
  pageEnd,
  hasDuplicateNames,
  hasFuzzyResults,
  selectedState,
  selectedStatus,
}: ResultsMetaProps) {
  const hasQuery = cleanedQuery.length > 0;
  const hasFilters = selectedState !== null || selectedStatus !== null;

  return (
    <div className="mb-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-[13px] text-[#475569]">
          {totalResults === 0 ? (
            <>No matching companies</>
          ) : hasQuery ? (
            <>
              Showing{' '}
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {totalResults > pageEnd - pageStart + 1
                  ? `${pageStart}–${pageEnd} of ${totalResults}`
                  : totalResults}
              </span>{' '}
              {totalResults === 1 ? 'result' : 'results'} for{' '}
              <span className="font-medium text-[#0F172A]">
                “{truncateLabel(cleanedQuery)}”
              </span>
            </>
          ) : (
            <>
              Showing{' '}
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {pageStart}–{pageEnd}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {totalResults}
              </span>
              {hasFilters ? ` (filtered from ${totalCorpus})` : ''} companies
            </>
          )}
        </p>

        {hasFuzzyResults && totalResults > 0 && (
          <span className="rounded-full border border-[#9333EA]/25 bg-[#FAECFF] px-2.5 py-0.5 text-[11px] font-medium text-[#490080]">
            Includes closest spelling matches
          </span>
        )}
      </div>

      {hasDuplicateNames && (
        <div className="flex items-start gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#475569]">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#9333EA]" />
          <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <span>
              <strong className="font-semibold text-[#0F172A]">
                Multiple entities
              </strong>{' '}
              share a similar or identical legal name — verify{' '}
              <strong className="font-medium text-[#0F172A]">CIN</strong>,{' '}
              <strong className="font-medium text-[#0F172A]">state</strong>, and{' '}
              <strong className="font-medium text-[#0F172A]">status</strong>{' '}
              before filing.
            </span>
            <span className="text-xs font-medium text-[#627188] tabular-nums">
              {totalResults} of {totalCorpus}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
