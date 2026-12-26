import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCompanySearchIndex } from './data/loadCompanies';
import { useUrlSearchState } from './hooks/useUrlSearchState';
import { searchCompanies } from './lib/search';
import type { IndexedCompany } from './types/company';
import { CompanyCard } from './components/CompanyCard';
import {
  CompanyDossierPanel,
  CompanyDossierSheet,
} from './components/CompanyDossier';
import { EmptyState } from './components/EmptyState';
import { FilterBar } from './components/FilterBar';
import { Footer } from './components/Footer';
import { ExternalLinkIcon, FileSureLogoMark } from './components/Icons';
import { Pagination } from './components/Pagination';
import { ResultsMeta } from './components/ResultsMeta';
import { SearchHeader } from './components/SearchHeader';

const PAGE_SIZE = 25;
const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';
const index = getCompanySearchIndex();

function isDesktopViewport(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

export default function App() {
  const {
    filter,
    setQuery,
    setStateFilter,
    setStatusFilter,
    resetFilters,
    applyAll,
  } = useUrlSearchState(index.states, index.statuses);

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCin, setSelectedCin] = useState<string | null>(null);
  const [desktopDossierOpen, setDesktopDossierOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() => isDesktopViewport());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleChange = () => setIsDesktop(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());

  const response = useMemo(() => searchCompanies(index, filter), [filter]);

  // Reset to page 1 and restore default selection whenever query or filters change.
  useEffect(() => {
    setCurrentPage(1);
    setSelectedCin(null);
    setDesktopDossierOpen(true);
    setMobileSheetOpen(false);
  }, [filter.q, filter.state, filter.status]);

  const totalResults = response.results.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const endIdx = Math.min(startIdx + PAGE_SIZE, totalResults);
  const pageItems = response.results.slice(startIdx, endIdx);

  const hasFuzzyResults = useMemo(
    () => response.results.some((r) => r.matchKind === 'fuzzy'),
    [response.results]
  );

  // Resolve inspected company: explicit selection across full 600-row index
  // (so clicking related siblings off-page works seamlessly), else first visible result.
  const activeResultOnPage = useMemo(() => {
    if (!selectedCin) return pageItems[0] ?? null;
    return pageItems.find((r) => r.company.cin === selectedCin) ?? null;
  }, [pageItems, selectedCin]);

  const activeCompany: IndexedCompany | null = useMemo(() => {
    if (activeResultOnPage) return activeResultOnPage.company;
    if (selectedCin) {
      return index.companies.find((c) => c.cin === selectedCin) ?? pageItems[0]?.company ?? null;
    }
    return pageItems[0]?.company ?? null;
  }, [activeResultOnPage, selectedCin, pageItems]);

  const isOffPageRelated =
    selectedCin !== null &&
    activeCompany !== null &&
    activeResultOnPage === null;

  const matchedOnOldName = activeResultOnPage?.matchedField === 'old_name';

  const scrollCardIntoView = useCallback((cin: string) => {
    const node = cardRefs.current.get(cin);
    node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  const handleSelectCard = useCallback((cin: string) => {
    setSelectedCin(cin);
    if (isDesktopViewport()) {
      setDesktopDossierOpen(true);
    } else {
      setMobileSheetOpen(true);
    }
  }, []);

  const handleSelectRelated = useCallback(
    (company: IndexedCompany) => {
      setSelectedCin(company.cin);
      if (isDesktopViewport()) {
        setDesktopDossierOpen(true);
      } else {
        setMobileSheetOpen(true);
      }
      // If the clicked related company is on the current page, subtly bring it into view.
      if (pageItems.some((item) => item.company.cin === company.cin)) {
        scrollCardIntoView(company.cin);
      }
    },
    [pageItems, scrollCardIntoView]
  );

  const handleSearchCin = useCallback(
    (cin: string) => {
      applyAll({ q: cin, state: null, status: null });
      setMobileSheetOpen(false);
    },
    [applyAll]
  );

  const handlePageChange = useCallback((page: number) => {
    const nextPage = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(nextPage);
    setSelectedCin(null);
    if (resultsTopRef.current) {
      const rect = resultsTopRef.current.getBoundingClientRect();
      if (rect.top < 72) {
        resultsTopRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }
  }, [totalPages]);

  // Unified power-user keyboard UX for CAs/lawyers:
  // - `/` or `Cmd/Ctrl+K`: focuses search input
  // - `ArrowDown` / `ArrowUp`: navigates visible results list
  // - `Enter`: opens active card's Company Dossier
  // - `Esc`: closes dossier first (if open), else clears query, else blurs input
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const isSearchInput = target === searchInputRef.current;
      const isOtherEditable =
        !isSearchInput &&
        (tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target?.isContentEditable);

      // Cmd/Ctrl + K always focuses search input.
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      // `/` focuses search input when not already typing.
      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isSearchInput &&
        !isOtherEditable
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      // `Esc`: mobile sheet first -> off-page related / desktop dossier (when not typing) -> clear query -> blur.
      if (event.key === 'Escape') {
        if (mobileSheetOpen) {
          event.preventDefault();
          setMobileSheetOpen(false);
          return;
        }
        if (isOtherEditable) {
          return;
        }
        if (!isSearchInput && desktopDossierOpen && isDesktopViewport() && selectedCin !== null) {
          event.preventDefault();
          setDesktopDossierOpen(false);
          return;
        }
        if (filter.q.length > 0) {
          event.preventDefault();
          setQuery('', { immediate: true });
          return;
        }
        if (isSearchInput) {
          searchInputRef.current?.blur();
        }
        return;
      }

      // Arrow navigation across visible results (works in search input or page body, not inside dropdowns/buttons).
      const isInteractiveControl =
        tag === 'BUTTON' ||
        tag === 'A' ||
        tag === 'SELECT' ||
        target?.getAttribute('role') === 'option';

      if (
        (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isOtherEditable &&
        !mobileSheetOpen &&
        (isSearchInput || !isInteractiveControl) &&
        pageItems.length > 0
      ) {
        event.preventDefault();
        const currentIdx = activeResultOnPage
          ? pageItems.findIndex(
              (item) => item.company.cin === activeResultOnPage.company.cin
            )
          : -1;
        const nextIdx =
          event.key === 'ArrowDown'
            ? currentIdx < 0
              ? 0
              : Math.min(pageItems.length - 1, currentIdx + 1)
            : currentIdx < 0
              ? pageItems.length - 1
              : Math.max(0, currentIdx - 1);
        const nextCin = pageItems[nextIdx]?.company.cin;
        if (nextCin) {
          setSelectedCin(nextCin);
          if (isDesktopViewport()) {
            setDesktopDossierOpen(true);
          }
          scrollCardIntoView(nextCin);
        }
        return;
      }

      // Enter opens the selected card's Company Dossier.
      if (
        event.key === 'Enter' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isOtherEditable &&
        !mobileSheetOpen &&
        (isSearchInput || !isInteractiveControl) &&
        activeCompany !== null
      ) {
        event.preventDefault();
        setSelectedCin(activeCompany.cin);
        if (isDesktopViewport()) {
          setDesktopDossierOpen(true);
        } else {
          setMobileSheetOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeCompany,
    activeResultOnPage,
    desktopDossierOpen,
    filter.q,
    mobileSheetOpen,
    pageItems,
    scrollCardIntoView,
    selectedCin,
    setQuery,
  ]);

  const setCardRef = useCallback(
    (cin: string) => (node: HTMLElement | null) => {
      if (node) {
        cardRefs.current.set(cin, node);
      } else {
        cardRefs.current.delete(cin);
      }
    },
    []
  );

  const showDesktopDossier =
    totalResults > 0 && activeCompany !== null && desktopDossierOpen;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white text-[#0F172A]">
      {/* Crisp Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <a
              href={import.meta.env.BASE_URL}
              onClick={(e) => {
                e.preventDefault();
                applyAll({ q: '', state: null, status: null });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="-ml-1.5 inline-flex shrink-0 items-center gap-2.5 rounded-md px-1.5 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
            >
              <FileSureLogoMark className="h-7 w-7 shrink-0" />
              <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">
                FileSure
              </span>
            </a>
            <span
              className="hidden h-4 w-px bg-[#E5E7EB] md:inline-block"
              aria-hidden="true"
            />
            <span className="hidden truncate text-[13px] font-medium text-[#627188] md:inline">
              Corporate Directory
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-1 text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]"
                aria-hidden="true"
              />
              <span className="sm:hidden">{index.companies.length} records</span>
              <span className="hidden sm:inline">
                {index.companies.length} MCA records
              </span>
            </span>

            <span
              className="hidden h-4 w-px bg-[#E5E7EB] sm:inline-block"
              aria-hidden="true"
            />

            <a
              href="https://filesure.in"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 font-mono text-[12px] font-medium text-[#475569] whitespace-nowrap transition-colors duration-100 hover:border-[#E5E7EB] hover:bg-[#F8FAFC] hover:text-[#7E22CE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
            >
              <span>filesure.in</span>
              <ExternalLinkIcon className="h-3 w-3 text-[#627188]" />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Unified Search & Filter Band */}
        <section className="border-b border-[#E5E7EB] bg-[#F8FAFC]/60">
          <SearchHeader
            inputRef={searchInputRef}
            query={filter.q}
            wasTruncated={response.query.wasTruncated}
            detectedCin={response.query.detectedCin}
            onQueryChange={(val) => setQuery(val)}
            onClearQuery={() => setQuery('', { immediate: true })}
            onSelectExample={(val) =>
              applyAll({ q: val, state: null, status: null })
            }
            onUseDetectedCin={handleSearchCin}
          />

          <FilterBar
            states={index.states}
            statuses={index.statuses}
            selectedState={filter.state}
            selectedStatus={filter.status}
            facets={response.facets}
            onStateChange={setStateFilter}
            onStatusChange={setStatusFilter}
            onResetFilters={resetFilters}
          />
        </section>

        {/* Main Workspace */}
        <div
          ref={resultsTopRef}
          className="mx-auto max-w-[1440px] scroll-mt-[72px] px-4 py-5 sm:px-6 sm:py-6"
        >
          {totalResults === 0 ? (
            <div className="py-2 sm:py-6">
              <EmptyState
                query={response.query.cleaned}
                selectedState={filter.state}
                selectedStatus={filter.status}
                isFilterHiddenZero={response.isFilterHiddenZero}
                recovery={response.recovery}
                suggestions={response.suggestions}
                onClearState={() => setStateFilter(null)}
                onClearStatus={() => setStatusFilter(null)}
                onResetFilters={resetFilters}
                onClearQuery={() => setQuery('', { immediate: true })}
                onSelectState={setStateFilter}
                onSelectStatus={setStatusFilter}
                onApplySuggestion={(term) =>
                  setQuery(term, { immediate: true })
                }
              />
            </div>
          ) : (
            <div
              className={
                showDesktopDossier
                  ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]'
                  : 'mx-auto max-w-4xl'
              }
            >
              {/* Results Column */}
              <div className="min-w-0">
                <ResultsMeta
                  cleanedQuery={response.query.cleaned}
                  totalResults={totalResults}
                  totalCorpus={index.companies.length}
                  pageStart={startIdx + 1}
                  pageEnd={endIdx}
                  hasDuplicateNames={response.hasDuplicateNames}
                  hasFuzzyResults={hasFuzzyResults}
                  selectedState={filter.state}
                  selectedStatus={filter.status}
                />

                <div className="space-y-2.5 sm:space-y-3">
                  {pageItems.map((result) => {
                    const isCardActive =
                      activeResultOnPage?.company.cin === result.company.cin;
                    return (
                      <CompanyCard
                        key={result.company.cin}
                        result={result}
                        isSelected={isDesktop && desktopDossierOpen && isCardActive}
                        isMobileSelected={!isDesktop && mobileSheetOpen && isCardActive}
                        onSelect={handleSelectCard}
                        cardRef={setCardRef(result.company.cin)}
                      />
                    );
                  })}
                </div>

                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </div>

              {/* Sticky Desktop Company Dossier Inspector */}
              {showDesktopDossier && activeCompany && (
                <CompanyDossierPanel
                  index={index}
                  company={activeCompany}
                  matchedOnOldName={matchedOnOldName}
                  isOffPageRelated={isOffPageRelated}
                  onSelectCompany={handleSelectRelated}
                  onSearchCin={handleSearchCin}
                  onBackToResults={
                    isOffPageRelated ? () => setSelectedCin(null) : undefined
                  }
                  onClose={() => setDesktopDossierOpen(false)}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Mobile / Tablet Bottom-Sheet Company Dossier */}
      {totalResults > 0 && activeCompany && (
        <CompanyDossierSheet
          open={mobileSheetOpen}
          index={index}
          company={activeCompany}
          matchedOnOldName={matchedOnOldName}
          isOffPageRelated={isOffPageRelated}
          onSelectCompany={handleSelectRelated}
          onSearchCin={handleSearchCin}
          onBackToResults={
            isOffPageRelated ? () => setSelectedCin(null) : undefined
          }
          onClose={() => setMobileSheetOpen(false)}
        />
      )}

      <Footer
        companyCount={index.companies.length}
        stateCount={index.states.length}
        statusCount={index.statuses.length}
        pageSize={PAGE_SIZE}
        onQuickQuery={(q) => applyAll({ q, state: null, status: null })}
        onResetAll={() => applyAll({ q: '', state: null, status: null })}
      />
    </div>
  );
}
