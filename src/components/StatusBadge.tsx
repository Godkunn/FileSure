import type { CompanyStatus } from '../types/company';

interface StatusBadgeProps {
  status: CompanyStatus;
  compact?: boolean;
}

export const STATUS_DOT_CLASS: Record<CompanyStatus, string> = {
  Active: 'bg-[#065F46]',
  Amalgamated: 'bg-[#1E40AF]',
  'Under Liquidation': 'bg-[#92400E]',
  'Strike Off': 'bg-[#991B1B]',
};

const STATUS_STYLES: Record<CompanyStatus, string> = {
  Active: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
  Amalgamated: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]',
  'Under Liquidation': 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
  'Strike Off': 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]',
};

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  return (
    <span
      role="status"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px] leading-tight' : 'px-2.5 py-0.5 text-xs'
      } ${STATUS_STYLES[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[status]}`}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}
