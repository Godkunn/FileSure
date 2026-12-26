import { useEffect, useState, type RefObject } from 'react';
import { MAX_QUERY_LENGTH } from '../lib/normalize';
import { CinScanIcon, CloseIcon, SearchIcon } from './Icons';

interface ExampleChip {
  label: string;
  query: string;
  display: string;
  mono?: boolean;
}

const EXAMPLE_CHIPS: ExampleChip[] = [
  {
    label: 'CIN',
    query: 'U77625KA1992PTC100548',
    display: 'U77625KA1992PTC100548',
    mono: true,
  },
  {
    label: 'Duplicate',
    query: 'Parvatiya Trading Private Limited',
    display: 'Parvatiya Trading Private Limited',
  },
  {
    label: 'Former name',
    query: 'Everline Foods',
    display: 'Everline Foods',
  },
  {
    label: 'Typo',
    query: 'vasundhara agro',
    display: 'vasundhara agro',
  },
];

interface SearchHeaderProps {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  wasTruncated: boolean;
  detectedCin: string | null;
  onQueryChange: (value: string) => void;
  onClearQuery: () => void;
  onSelectExample: (value: string) => void;
  onUseDetectedCin: (cin: string) => void;
}

function useIsMacPlatform(): boolean {
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    const platform =
      (navigator as Navigator & { userAgentData?: { platform?: string } })
        .userAgentData?.platform ?? navigator.platform ?? '';
    setIsMac(/mac|iphone|ipad|ipod/i.test(platform));
  }, []);

  return isMac;
}

export function SearchHeader({
  inputRef,
  query,
  wasTruncated,
  detectedCin,
  onQueryChange,
  onClearQuery,
  onSelectExample,
  onUseDetectedCin,
}: SearchHeaderProps) {
  const [isFocused, setIsFocused] = useState(false);
  const isMac = useIsMacPlatform();

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-4">
      <div className="flex flex-col gap-3">
        {/* Compact semantic heading row */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#0F172A] sm:text-[24px] sm:leading-[30px]">
              Company Search
            </h1>
            <p className="text-[13px] text-[#475569] sm:text-sm">
              Instant lookup across 600 Indian MCA companies by legal name,
              former name, or 21-char CIN.
            </p>
          </div>
        </div>

        {/* Search input row + inline detected CIN / trim notice */}
        <div className="flex flex-col gap-2">
          <label htmlFor="company-search-input" className="sr-only">
            Search 600 companies by name, former name, or 21-char CIN
          </label>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
            <div
              className={`flex h-11 w-full min-w-0 shrink-0 items-center gap-2.5 rounded-lg border bg-white px-3 transition-[border-color,box-shadow] duration-100 ease-out sm:h-12 sm:px-3.5 lg:w-auto lg:shrink lg:flex-1 ${
                isFocused
                  ? 'border-[#9333EA] ring-2 ring-[#9333EA]/15'
                  : 'border-[#CBD5E1] hover:border-[#94A3B8]'
              }`}
            >
              <SearchIcon
                className={`h-[18px] w-[18px] shrink-0 transition-colors duration-100 ${
                  isFocused ? 'text-[#9333EA]' : 'text-[#627188]'
                }`}
              />
              <input
                ref={inputRef}
                id="company-search-input"
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder="Search 600 companies by name, former name, or 21-char CIN..."
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#0F172A] placeholder:text-[#627188] focus:outline-none sm:text-[15px]"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClearQuery();
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#627188] transition-colors duration-100 hover:bg-[#F1F5F9] hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              )}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-center gap-1 sm:flex"
              >
                <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 font-mono text-[11px] font-medium text-[#627188]">
                  /
                </kbd>
                <kbd className="hidden h-6 items-center justify-center rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 font-mono text-[11px] font-medium text-[#627188] md:inline-flex">
                  {isMac ? '⌘K' : 'Ctrl+K'}
                </kbd>
              </div>
            </div>

            {detectedCin && (
              <button
                type="button"
                onClick={() => onUseDetectedCin(detectedCin)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-[#9333EA]/30 bg-[#FAECFF] px-3 py-2 text-xs font-medium text-[#490080] transition-colors duration-100 hover:border-[#9333EA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40 sm:h-11 lg:h-12 lg:self-auto"
              >
                <CinScanIcon className="h-3.5 w-3.5 shrink-0 text-[#9333EA]" />
                <span>Search detected CIN</span>
                <span className="font-mono text-[12px] font-medium tabular-nums">
                  {detectedCin}
                </span>
              </button>
            )}
          </div>

          {wasTruncated && (
            <p
              role="status"
              className="self-start rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs text-[#475569]"
            >
              Search limited to the first {MAX_QUERY_LENGTH} characters.
            </p>
          )}
        </div>

        {/* Example Query Chips */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="mr-0.5 text-xs font-medium text-[#627188]">
            Try:
          </span>
          {EXAMPLE_CHIPS.map((chip) => {
            const isActive = query.trim() === chip.query;
            return (
              <button
                key={chip.query}
                type="button"
                onClick={() => onSelectExample(chip.query)}
                className={`inline-flex max-w-full items-center gap-1 rounded-md border px-2.5 py-1 text-xs transition-colors duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40 ${
                  isActive
                    ? 'border-[#9333EA] bg-[#FAECFF] text-[#490080]'
                    : 'border-[#E5E7EB] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                }`}
              >
                <span
                  className={`shrink-0 text-[11px] font-medium ${
                    isActive ? 'text-[#7E22CE]' : 'text-[#627188]'
                  }`}
                >
                  {chip.label}:
                </span>
                <span
                  className={`truncate font-medium ${
                    chip.mono ? 'font-mono text-[11px] tabular-nums' : ''
                  } ${isActive ? 'text-[#490080]' : 'text-[#0F172A]'}`}
                >
                  {chip.display}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
