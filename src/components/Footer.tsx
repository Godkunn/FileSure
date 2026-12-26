import { useEffect, useState } from 'react';
import { ExternalLinkIcon, FileSureLogoMark } from './Icons';

interface FooterProps {
  companyCount: number;
  stateCount: number;
  statusCount: number;
  pageSize: number;
  onQuickQuery: (query: string) => void;
  onResetAll: () => void;
}

const QUICK_LINKS = [
  { label: 'Exact CIN lookup', query: 'U77625KA1992PTC100548' },
  { label: 'Duplicate disambiguation', query: 'Parvatiya Trading Private Limited' },
  { label: 'Former-name search', query: 'Everline Foods' },
  { label: 'Typo recovery', query: 'vasundhara agro' },
] as const;

export function Footer({
  companyCount,
  stateCount,
  statusCount,
  pageSize,
  onQuickQuery,
  onResetAll,
}: FooterProps) {
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    const platform =
      (navigator as Navigator & { userAgentData?: { platform?: string } })
        .userAgentData?.platform ?? navigator.platform ?? '';
    setIsMac(/mac|iphone|ipad|ipod/i.test(platform));
  }, []);

  const jump = (fn: () => void) => {
    fn();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-auto border-t border-[#E5E7EB] bg-[#F8FAFC]/70">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
          {/* Brand & dataset summary */}
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <FileSureLogoMark className="h-6 w-6 shrink-0" />
              <span className="text-[15px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                FileSure
              </span>
              <span
                className="h-3.5 w-px bg-[#CBD5E1]"
                aria-hidden="true"
              />
              <span className="text-xs font-medium text-[#627188]">
                Company Search
              </span>
            </div>
            <p className="mt-3 text-[13px] leading-[19px] text-[#475569]">
              Fast corporate registry lookup built for Indian Chartered
              Accountants, lawyers, and business owners. Powered by a sample
              dataset of{' '}
              <span className="font-medium text-[#0F172A] tabular-nums">
                {companyCount}
              </span>{' '}
              MCA records with CIN decoding, former-name matching, and Indian
              currency formatting.
            </p>
          </div>

          {/* Quick jump links */}
          <div>
            <h3 className="text-[11px] font-semibold tracking-wider text-[#627188] uppercase">
              Quick Lookups
            </h3>
            <ul className="mt-3 space-y-2 text-[13px]">
              <li>
                <button
                  type="button"
                  onClick={() => jump(onResetAll)}
                  className="rounded text-[#475569] transition-colors duration-100 hover:text-[#7E22CE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
                >
                  Browse all {companyCount} companies
                </button>
              </li>
              {QUICK_LINKS.map((item) => (
                <li key={item.query}>
                  <button
                    type="button"
                    onClick={() => jump(() => onQuickQuery(item.query))}
                    className="rounded text-[#475569] transition-colors duration-100 hover:text-[#7E22CE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Keyboard shortcuts */}
          <div>
            <h3 className="text-[11px] font-semibold tracking-wider text-[#627188] uppercase">
              Keyboard Shortcuts
            </h3>
            <ul className="mt-3 space-y-2 text-[13px] text-[#475569]">
              <li className="flex items-center justify-between gap-4 max-w-[240px]">
                <span>Focus search</span>
                <span className="flex shrink-0 items-center gap-1">
                  <kbd className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#475569]">
                    /
                  </kbd>
                  <kbd className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#475569]">
                    {isMac ? '⌘K' : 'Ctrl+K'}
                  </kbd>
                </span>
              </li>
              <li className="flex items-center justify-between gap-4 max-w-[240px]">
                <span>Navigate results</span>
                <kbd className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#475569]">
                  ↑ ↓
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-4 max-w-[240px]">
                <span>Inspect dossier</span>
                <kbd className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#475569]">
                  Enter
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-4 max-w-[240px]">
                <span>Close or clear</span>
                <kbd className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#475569]">
                  Esc
                </kbd>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom meta bar */}
      <div className="border-t border-[#E5E7EB]/80 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 px-4 py-3.5 text-xs text-[#627188] sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <a
              href="https://filesure.in"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded font-mono text-[11.5px] font-medium text-[#475569] transition-colors duration-100 hover:text-[#7E22CE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
            >
              <span>filesure.in</span>
              <ExternalLinkIcon className="h-3 w-3" />
            </a>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">
              {stateCount} states · {statusCount} statuses · {pageSize} results/page
            </span>
          </div>

          <p className="text-[11.5px] text-[#627188]">
            Instant client-side search · Sample dataset for evaluation
          </p>
        </div>
      </div>
    </footer>
  );
}
