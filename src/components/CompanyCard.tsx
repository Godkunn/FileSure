import { useEffect, useRef, useState } from 'react';
import {
  formatExactInr,
  formatIncorporatedDate,
  formatIndianCapital,
} from '../lib/format';
import type { SearchResult } from '../types/company';
import { copyTextToClipboard } from './clipboard';
import { HighlightedText } from './HighlightedText';
import { ArrowRightIcon, CheckIcon, CopyIcon, HistoryIcon } from './Icons';
import { StatusBadge } from './StatusBadge';

interface CompanyCardProps {
  result: SearchResult;
  isSelected: boolean;
  isMobileSelected?: boolean;
  onSelect: (cin: string) => void;
  cardRef?: (node: HTMLElement | null) => void;
}

export function CompanyCard({
  result,
  isSelected,
  isMobileSelected = false,
  onSelect,
  cardRef,
}: CompanyCardProps) {
  const { company, matchedField, matchKind, highlights } = result;
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyCin = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const ok = await copyTextToClipboard(company.cin);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1800);
  };

  const matchedOnOldName = matchedField === 'old_name';
  const showFuzzyBadge = matchKind === 'fuzzy';

  const isActive = isSelected || isMobileSelected;

  return (
    <article
      ref={cardRef}
      onClick={() => onSelect(company.cin)}
      data-selected={isActive ? 'true' : 'false'}
      className={`group cursor-pointer rounded-lg border px-4 py-3.5 transition-[border-color,background-color,box-shadow] duration-100 ease-out sm:px-5 sm:py-4 ${
        isActive
          ? 'border-[#9333EA] bg-[#FAECFF]/25 ring-1 ring-[#9333EA]/15'
          : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]/70'
      }`}
    >
      {/* Header row: Legal Name + Status Badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] leading-[22px] font-semibold tracking-[-0.005em] text-[#0F172A]">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(company.cin);
                }}
                aria-pressed={isActive}
                className="rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40"
              >
                <HighlightedText
                  text={company.name}
                  ranges={highlights.name}
                  variant="purple"
                />
              </button>
            </h2>
            {showFuzzyBadge && matchedField === 'name' && (
              <span className="rounded border border-[#9333EA]/25 bg-[#FAECFF] px-1.5 py-0.5 text-[11px] font-medium text-[#490080]">
                Closest match
              </span>
            )}
          </div>

          {/* CIN + 1-click Copy CIN */}
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12.5px] font-medium tracking-tight text-[#475569] tabular-nums sm:text-[13px]">
              <HighlightedText
                text={company.cin}
                ranges={highlights.cin}
                variant="purple"
              />
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={
                copied
                  ? `Copied CIN ${company.cin}`
                  : `Copy CIN ${company.cin}`
              }
              title={copied ? 'Copied!' : 'Copy CIN'}
              className={`inline-flex h-6 items-center gap-1 rounded border px-1.5 text-[11px] font-medium transition-colors duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]/40 ${
                copied
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                  : 'border-[#E5E7EB] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
              }`}
            >
              {copied ? (
                <>
                  <CheckIcon className="h-3 w-3" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <CopyIcon className="h-3 w-3" />
                  <span>Copy CIN</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="shrink-0">
          <StatusBadge status={company.status} />
        </div>
      </div>

      {/* Former name row */}
      {company.oldName &&
        (matchedOnOldName ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1.5 text-[13px] text-[#78350F]">
            <HistoryIcon className="h-3.5 w-3.5 shrink-0 text-[#92400E]" />
            <span>
              <span className="font-medium text-[#92400E]">Formerly:</span>{' '}
              <HighlightedText
                text={company.oldName}
                ranges={highlights.old_name}
                variant="yellow"
              />
            </span>
            <span className="inline-flex items-center rounded border border-[#FCD34D] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
              {showFuzzyBadge
                ? 'Matched former name (approx.)'
                : 'Matched former name'}
            </span>
          </div>
        ) : (
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[#627188]">
            <HistoryIcon className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
            <span>
              Formerly:{' '}
              <HighlightedText
                text={company.oldName}
                ranges={highlights.old_name}
                variant="yellow"
              />
            </span>
          </p>
        ))}

      {/* Metadata footer */}
      <dl className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-[#F1F5F9] pt-2.5 text-[13px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#475569]">
          <div className="flex items-center gap-1">
            <dt className="sr-only">State</dt>
            <dd>{company.state}</dd>
          </div>
          <div className="flex items-center gap-1">
            <dt className="sr-only">Incorporated</dt>
            <dd className="tabular-nums">
              Inc. {formatIncorporatedDate(company.incorporated)}
            </dd>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <dt className="sr-only">Paid-up Capital</dt>
            <dd
              title={formatExactInr(company.paidUpCapitalInr)}
              className="font-semibold text-[#0F172A] tabular-nums"
            >
              {formatIndianCapital(company.paidUpCapitalInr)}
            </dd>
          </div>

          <span
            aria-hidden="true"
            className={`hidden items-center gap-0.5 text-xs font-medium transition-opacity duration-100 lg:inline-flex ${
              isSelected
                ? 'text-[#7E22CE] opacity-100'
                : 'text-[#627188] opacity-0 group-hover:opacity-100'
            }`}
          >
            <span>{isSelected ? 'Inspecting' : 'Inspect'}</span>
            <ArrowRightIcon className="h-3 w-3" />
          </span>
        </div>
      </dl>
    </article>
  );
}
