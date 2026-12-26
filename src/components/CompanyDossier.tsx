import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  decodeCin,
  findRelatedCompanies,
  formatEntitySummary,
} from '../lib/cinDecoder';
import {
  formatExactInr,
  formatIncorporatedDate,
  formatIndianCapital,
} from '../lib/format';
import type { CompanySearchIndex } from '../lib/search';
import type { IndexedCompany } from '../types/company';
import { copyTextToClipboard } from './clipboard';
import {
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  HistoryIcon,
  SummaryDocIcon,
} from './Icons';
import { STATUS_DOT_CLASS, StatusBadge } from './StatusBadge';

// Dataset max is ₹4.99 Cr (₹4,99,00,000); use clean ₹5 Cr scale ceiling.
const DATASET_MAX_CAPITAL_INR = 50_000_000;

interface CompanyDossierProps {
  index: CompanySearchIndex;
  company: IndexedCompany;
  matchedOnOldName: boolean;
  isOffPageRelated: boolean;
  onSelectCompany: (company: IndexedCompany) => void;
  onSearchCin: (cin: string) => void;
  onBackToResults?: () => void;
  onClose?: () => void;
  mode: 'panel' | 'sheet';
}

function formatAgeLabel(ageYears: number | null): string {
  if (ageYears === null) return 'Age unavailable';
  if (ageYears === 0) return 'Under 1 yr old';
  return ageYears === 1 ? 'Company age: 1 yr' : `Company age: ${ageYears} yrs`;
}

function DossierBody({
  index,
  company,
  matchedOnOldName,
  isOffPageRelated,
  onSelectCompany,
  onSearchCin,
  onBackToResults,
  onClose,
  mode,
  headingId,
  closeButtonRef,
}: CompanyDossierProps & {
  headingId: string;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const [copiedCin, setCopiedCin] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const cinTimerRef = useRef<number | null>(null);
  const summaryTimerRef = useRef<number | null>(null);

  // Reset copy confirmation whenever user switches to a different entity.
  useEffect(() => {
    setCopiedCin(false);
    setCopiedSummary(false);
    setAnnouncement('');
    if (cinTimerRef.current !== null) {
      window.clearTimeout(cinTimerRef.current);
      cinTimerRef.current = null;
    }
    if (summaryTimerRef.current !== null) {
      window.clearTimeout(summaryTimerRef.current);
      summaryTimerRef.current = null;
    }
  }, [company.cin]);

  useEffect(() => {
    return () => {
      if (cinTimerRef.current !== null) window.clearTimeout(cinTimerRef.current);
      if (summaryTimerRef.current !== null)
        window.clearTimeout(summaryTimerRef.current);
    };
  }, []);

  const decoded = useMemo(
    () => decodeCin(company.cin, { incorporated: company.incorporated }),
    [company.cin, company.incorporated]
  );

  const related = useMemo(
    () => findRelatedCompanies(index, company, 10),
    [index, company]
  );

  const capitalRatio = Math.max(
    0,
    Math.min(1, company.paidUpCapitalInr / DATASET_MAX_CAPITAL_INR)
  );
  const capitalPercentExact = Math.round(capitalRatio * 100);
  const barWidthPercent =
    company.paidUpCapitalInr > 0 ? Math.max(2, capitalRatio * 100) : 0;

  const handleCopyCin = async () => {
    const ok = await copyTextToClipboard(company.cin);
    if (!ok) return;
    setCopiedCin(true);
    setAnnouncement(`Copied CIN ${company.cin}`);
    if (cinTimerRef.current !== null) window.clearTimeout(cinTimerRef.current);
    cinTimerRef.current = window.setTimeout(() => {
      setCopiedCin(false);
      cinTimerRef.current = null;
    }, 1800);
  };

  const handleCopySummary = async () => {
    const summary = formatEntitySummary(company, decoded);
    const ok = await copyTextToClipboard(summary);
    if (!ok) return;
    setCopiedSummary(true);
    setAnnouncement(`Copied entity summary for ${company.name}`);
    if (summaryTimerRef.current !== null)
      window.clearTimeout(summaryTimerRef.current);
    summaryTimerRef.current = window.setTimeout(() => {
      setCopiedSummary(false);
      summaryTimerRef.current = null;
    }, 1800);
  };

  const railParts = decoded
    ? [
        { code: decoded.listingCode, hint: decoded.listingLabel },
        { code: decoded.nicCode, hint: 'NIC' },
        { code: decoded.stateCode, hint: 'RoC' },
        { code: String(decoded.incorporationYear), hint: 'Year' },
        { code: decoded.entityCode, hint: 'Class' },
        { code: decoded.registrationNumber, hint: 'Reg. No.' },
      ]
    : [];

  const hasRelatedGroups =
    related.sameNameEntities.length > 0 ||
    related.sameStateNearTwins.length > 0 ||
    related.formerNameCollisions.length > 0;

  return (
    <>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>

      {/* Sticky Header */}
      <div
        className={`shrink-0 border-b border-[#E5E7EB] bg-white px-4 sm:px-5 ${
          mode === 'panel' ? 'pt-3 pb-3' : 'pt-3.5 pb-4 sm:pt-4'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-[#627188] uppercase">
                Company Dossier
              </span>
              {isOffPageRelated && (
                <span className="rounded border border-[#9333EA]/25 bg-[#FAECFF] px-1.5 py-0.5 text-[11px] font-medium text-[#490080]">
                  Related entity
                </span>
              )}
            </div>
            <h2
              id={headingId}
              className={`mt-0.5 font-semibold tracking-[-0.01em] text-[#0F172A] ${
                mode === 'panel'
                  ? 'text-[16px] leading-[22px]'
                  : 'text-[17px] leading-[23px] sm:text-[18px] sm:leading-[24px]'
              }`}
            >
              {company.name}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <StatusBadge status={company.status} compact={mode === 'sheet'} />
            {onClose && (
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close company dossier"
                title="Close (Esc)"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#627188] transition-colors duration-100 hover:bg-[#F1F5F9] hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {isOffPageRelated && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onSearchCin(company.cin)}
              className="font-medium text-[#7E22CE] hover:text-[#490080] hover:underline"
            >
              Filter results to this CIN
            </button>
            {onBackToResults && (
              <>
                <span className="text-[#CBD5E1]" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onBackToResults}
                  className="text-[#475569] hover:text-[#0F172A] hover:underline"
                >
                  Back to first match
                </button>
              </>
            )}
          </div>
        )}

        {/* 1-click Copy Actions */}
        <div
          className={`grid grid-cols-2 gap-2 ${
            mode === 'panel' ? 'mt-2.5' : 'mt-3.5'
          }`}
        >
          <button
            type="button"
            onClick={handleCopyCin}
            aria-label={
              copiedCin
                ? `Copied CIN ${company.cin}`
                : `Copy CIN ${company.cin}`
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40 ${
              mode === 'panel' ? 'h-8' : 'h-9'
            } ${
              copiedCin
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#E5E7EB] bg-white text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
            }`}
          >
            {copiedCin ? (
              <>
                <CheckIcon className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <CopyIcon className="h-3.5 w-3.5 text-[#627188]" />
                <span>Copy CIN</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            aria-label={
              copiedSummary
                ? `Copied entity summary for ${company.name}`
                : `Copy entity summary for ${company.name}`
            }
            title="Copy structured plain-text entity summary"
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40 ${
              mode === 'panel' ? 'h-8' : 'h-9'
            } ${
              copiedSummary
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#9333EA] bg-[#9333EA] text-white hover:border-[#7E22CE] hover:bg-[#7E22CE]'
            }`}
          >
            {copiedSummary ? (
              <>
                <CheckIcon className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <SummaryDocIcon className="h-3.5 w-3.5" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        {/* Former Name History */}
        {company.oldName && (
          <section
            className={`border-b px-4 py-3 sm:px-5 ${
              matchedOnOldName
                ? 'border-[#FDE68A] bg-[#FFFBEB]'
                : 'border-[#E5E7EB] bg-white'
            }`}
          >
            <div className="flex items-start gap-2">
              <HistoryIcon
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  matchedOnOldName ? 'text-[#92400E]' : 'text-[#627188]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[11px] font-semibold tracking-wider uppercase ${
                      matchedOnOldName ? 'text-[#92400E]' : 'text-[#627188]'
                    }`}
                  >
                    Former Name History
                  </span>
                  {matchedOnOldName && (
                    <span className="rounded border border-[#FCD34D] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
                      Matched former name
                    </span>
                  )}
                </div>
                <p
                  className={`mt-0.5 text-[13px] font-medium ${
                    matchedOnOldName ? 'text-[#78350F]' : 'text-[#0F172A]'
                  }`}
                >
                  {company.oldName}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 21-Character CIN Decoder */}
        <section
          className={`border-b border-[#E5E7EB] bg-[#F8FAFC]/60 px-4 sm:px-5 ${
            mode === 'panel' ? 'py-2.5' : 'py-3.5'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h3 className="text-[11px] font-semibold tracking-wider text-[#627188] uppercase">
              21-Char CIN Decoder
            </h3>
            <span className="font-mono text-[11.5px] font-medium text-[#7E22CE] tabular-nums">
              {decoded ? decoded.cin : company.cin}
            </span>
          </div>

          {decoded ? (
            <>
              {/* Connected 6-part visual token strip */}
              <div
                aria-hidden="true"
                className="mt-2 grid grid-cols-[1fr_1.15fr_0.75fr_1fr_0.9fr_1.3fr] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white"
              >
                {railParts.map((part, idx) => (
                  <div
                    key={part.hint}
                    className={`flex min-w-0 flex-col items-center justify-center px-1 text-center ${
                      mode === 'panel' ? 'py-1.5' : 'py-2'
                    } ${
                      idx < railParts.length - 1
                        ? 'border-r border-[#E5E7EB]'
                        : ''
                    } ${
                      part.hint === 'Unlisted' || part.hint === 'Listed'
                        ? 'bg-[#FAECFF]/50'
                        : ''
                    }`}
                  >
                    <span className="font-mono text-[12px] font-semibold text-[#0F172A] tabular-nums sm:text-[12.5px]">
                      {part.code}
                    </span>
                    <span className="truncate text-[10px] font-medium text-[#627188]">
                      {part.hint}
                    </span>
                  </div>
                ))}
              </div>

              {/* Authoritative 5-segment breakdown */}
              <dl className="mt-2 divide-y divide-[#E5E7EB]/80 rounded-lg border border-[#E5E7EB] bg-white">
                {decoded.segments.map((seg) => (
                  <div
                    key={seg.key}
                    className={`flex items-baseline justify-between gap-2 px-3 ${
                      mode === 'panel'
                        ? 'py-1.5 text-[11.5px]'
                        : 'py-2 text-[12px]'
                    }`}
                  >
                    <dt className="shrink-0 font-medium text-[#475569]">
                      {seg.label}
                    </dt>
                    <dd className="min-w-0 text-right leading-[16px]">
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        {seg.value}
                      </span>
                      <span className="text-[#CBD5E1]"> · </span>
                      <span className="text-[#627188]">{seg.description}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p className="mt-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs text-[#627188]">
              Unable to decode this identifier as a standard 21-character Indian
              MCA CIN.
            </p>
          )}
        </section>

        {/* Incorporation & Paid-Up Capital */}
        <section
          className={`grid grid-cols-1 gap-3 border-b border-[#E5E7EB] px-4 sm:grid-cols-2 sm:px-5 ${
            mode === 'panel' ? 'py-2.5' : 'py-3.5'
          }`}
        >
          <div>
            <h3 className="text-[11px] font-semibold tracking-wider text-[#627188] uppercase">
              Incorporation Date
            </h3>
            <p className="mt-0.5 text-[15px] font-semibold text-[#0F172A] tabular-nums">
              {formatIncorporatedDate(company.incorporated)}
            </p>
            <p className="text-[12px] text-[#475569] tabular-nums">
              {formatAgeLabel(decoded?.ageYears ?? null)}
            </p>
          </div>

          <div className="min-w-0 sm:border-l sm:border-[#F1F5F9] sm:pl-4">
            <h3 className="text-[11px] font-semibold tracking-wider text-[#627188] uppercase">
              Paid-up Capital
            </h3>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p className="text-[15px] font-semibold text-[#0F172A] tabular-nums">
                {formatIndianCapital(company.paidUpCapitalInr)}
              </p>
              <span className="font-mono text-[11px] text-[#627188] tabular-nums">
                {formatExactInr(company.paidUpCapitalInr)}
              </span>
            </div>

            <div className="mt-1.5 space-y-0.5">
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]"
                role="meter"
                aria-label="Paid-up capital relative to 5 crore rupee dataset range"
                aria-valuemin={0}
                aria-valuemax={DATASET_MAX_CAPITAL_INR}
                aria-valuenow={company.paidUpCapitalInr}
              >
                <div
                  className="h-full rounded-full bg-[#9333EA]"
                  style={{ width: `${barWidthPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-[#627188] tabular-nums">
                {capitalPercentExact === 0 && company.paidUpCapitalInr > 0
                  ? '<1%'
                  : `${capitalPercentExact}%`}{' '}
                of ₹5 Cr dataset range
              </p>
            </div>
          </div>
        </section>

        {/* Related Corporate Entities */}
        <section
          className={`px-4 sm:px-5 ${mode === 'panel' ? 'py-2.5' : 'py-3.5'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold tracking-wider text-[#627188] uppercase">
              Related Entities
            </h3>
            <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium text-[#475569] tabular-nums">
              {related.totalRelated}
            </span>
          </div>

          {!hasRelatedGroups ? (
            <p className="mt-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#627188]">
              No duplicate-name entities, same-state near-twins, or former-name
              collisions in this 600-record dataset.
            </p>
          ) : (
            <div className="mt-2 space-y-2.5">
              {related.sameNameEntities.length > 0 && (
                <RelatedEntityGroup
                  title="Same Legal Name"
                  items={related.sameNameEntities}
                  showName={false}
                  onSelectCompany={onSelectCompany}
                />
              )}

              {related.sameStateNearTwins.length > 0 && (
                <RelatedEntityGroup
                  title="Same-State Near-Twins"
                  items={related.sameStateNearTwins}
                  showName={true}
                  onSelectCompany={onSelectCompany}
                />
              )}

              {related.formerNameCollisions.length > 0 && (
                <RelatedEntityGroup
                  title="Former-Name Collisions"
                  items={related.formerNameCollisions}
                  showName={true}
                  onSelectCompany={onSelectCompany}
                />
              )}
            </div>
          )}
        </section>
      </div>

      {/* Desktop Keyboard Hints Footer */}
      {mode === 'panel' && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2 text-[11.5px] text-[#627188] sm:px-5">
          <span>
            <kbd className="rounded border border-[#E5E7EB] bg-white px-1 py-0.5 font-mono text-[10.5px] text-[#475569]">
              /
            </kbd>{' '}
            Search
          </span>
          <span>
            <kbd className="rounded border border-[#E5E7EB] bg-white px-1 py-0.5 font-mono text-[10.5px] text-[#475569]">
              ↑↓
            </kbd>{' '}
            Navigate
          </span>
          <span>
            <kbd className="rounded border border-[#E5E7EB] bg-white px-1 py-0.5 font-mono text-[10.5px] text-[#475569]">
              Enter
            </kbd>{' '}
            Inspect
          </span>
          <span>
            <kbd className="rounded border border-[#E5E7EB] bg-white px-1 py-0.5 font-mono text-[10.5px] text-[#475569]">
              Esc
            </kbd>{' '}
            Close / Clear
          </span>
        </div>
      )}
    </>
  );
}

interface RelatedEntityGroupProps {
  title: string;
  items: IndexedCompany[];
  showName: boolean;
  onSelectCompany: (company: IndexedCompany) => void;
}

function RelatedEntityGroup({
  title,
  items,
  showName,
  onSelectCompany,
}: RelatedEntityGroupProps) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-medium text-[#475569]">
        {title}{' '}
        <span className="text-[#627188] tabular-nums">({items.length})</span>
      </p>
      <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
        {items.map((item) => (
          <button
            key={item.cin}
            type="button"
            onClick={() => onSelectCompany(item)}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors duration-100 hover:bg-[#F8FAFC] focus:bg-[#FAECFF]/40 focus:outline-none"
          >
            <div className="min-w-0 flex-1">
              {showName && (
                <p className="truncate text-[12.5px] font-semibold text-[#0F172A]">
                  {item.name}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#0F172A]">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_CLASS[item.status]}`}
                    aria-hidden="true"
                  />
                  <span>
                    {item.state} · {item.status}
                  </span>
                </span>
                <span className="text-[11.5px] font-medium text-[#627188] tabular-nums">
                  {formatIndianCapital(item.paidUpCapitalInr)}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[11.5px] text-[#627188] tabular-nums">
                {item.cin}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[11.5px] font-medium text-[#7E22CE]">
              <span>Inspect</span>
              <ArrowRightIcon className="h-3 w-3" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function CompanyDossierPanel(
  props: Omit<CompanyDossierProps, 'mode'>
) {
  const headingId = useId();
  return (
    <aside
      aria-labelledby={headingId}
      className="sticky top-[72px] hidden max-h-[calc(100vh-5.5rem)] flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white lg:flex"
    >
      <DossierBody {...props} mode="panel" headingId={headingId} />
    </aside>
  );
}

export function CompanyDossierSheet(
  props: Omit<CompanyDossierProps, 'mode'> & { open: boolean }
) {
  const headingId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!props.open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog cleanly.
    const raf = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [props.open]);

  if (!props.open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      {/* Backdrop Scrim */}
      <button
        type="button"
        aria-label="Close company dossier backdrop"
        onClick={props.onClose}
        className="fs-scrim-enter fixed inset-0 bg-[#0F172A]/40"
      />

      {/* Bottom Sheet */}
      <div className="fs-sheet-enter relative z-10 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl border-t border-[#CBD5E1] bg-white shadow-[0_-8px_24px_-4px_rgba(15,23,42,0.08)]">
        <div
          className="flex shrink-0 justify-center pt-2.5 pb-1"
          aria-hidden="true"
        >
          <span className="h-1 w-10 rounded-full bg-[#CBD5E1]" />
        </div>
        <DossierBody
          {...props}
          mode="sheet"
          headingId={headingId}
          closeButtonRef={closeButtonRef}
        />
      </div>
    </div>
  );
}
