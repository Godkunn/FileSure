import type { CompanyStatus, FacetCounts } from '../types/company';
import { StateDropdown } from './StateDropdown';

interface FilterBarProps {
  states: readonly string[];
  statuses: readonly CompanyStatus[];
  selectedState: string | null;
  selectedStatus: CompanyStatus | null;
  facets: FacetCounts;
  onStateChange: (state: string | null) => void;
  onStatusChange: (status: CompanyStatus | null) => void;
  onResetFilters: () => void;
}

export function FilterBar({
  states,
  statuses,
  selectedState,
  selectedStatus,
  facets,
  onStateChange,
  onStatusChange,
  onResetFilters,
}: FilterBarProps) {
  const allStatesTotal = Object.values(facets.states).reduce(
    (sum, n) => sum + n,
    0
  );
  const allStatusesTotal = Object.values(facets.statuses).reduce(
    (sum, n) => sum + n,
    0
  );
  const hasActiveFilters = selectedState !== null || selectedStatus !== null;

  return (
    <div className="border-t border-[#E5E7EB]/70">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2.5 px-4 py-2.5 sm:px-6 sm:py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:min-w-0 lg:flex-1">
          {/* State Dropdown */}
          <StateDropdown
            states={states}
            selectedState={selectedState}
            stateCounts={facets.states}
            totalCount={allStatesTotal}
            onChange={onStateChange}
          />

          <span
            className="hidden h-5 w-px bg-[#E5E7EB] sm:block"
            aria-hidden="true"
          />

          {/* Status Filter Pills — wrapped cleanly so all 5 stay unclipped on 390px */}
          <div
            role="group"
            aria-label="Filter by company status"
            className="flex flex-wrap items-center gap-1.5"
          >
            <StatusPill
              label="All"
              count={allStatusesTotal}
              active={selectedStatus === null}
              onClick={() => onStatusChange(null)}
            />
            {statuses.map((statusName) => (
              <StatusPill
                key={statusName}
                label={statusName}
                count={facets.statuses[statusName] ?? 0}
                active={selectedStatus === statusName}
                onClick={() => onStatusChange(statusName)}
              />
            ))}
          </div>
        </div>

        {/* Reset Filters */}
        <div
          className={`shrink-0 items-center justify-end lg:pl-3 ${
            hasActiveFilters ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded px-1.5 py-1 text-[13px] font-medium text-[#7E22CE] transition-colors duration-100 hover:bg-[#FAECFF] hover:text-[#490080] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
            >
              Reset filters
            </button>
          ) : (
            <span className="text-xs text-[#627188] select-none">
              All filters clear
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface StatusPillProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

function StatusPill({ label, count, active, onClick }: StatusPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40 sm:px-3 sm:py-1.5 ${
        active
          ? 'border-[#9333EA] bg-[#FAECFF] text-[#490080]'
          : 'border-[#E5E7EB] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
      }`}
    >
      <span>{label}</span>
      <span
        className={`tabular-nums ${
          active ? 'text-[#7E22CE]' : 'text-[#627188]'
        }`}
      >
        {count}
      </span>
    </button>
  );
}
