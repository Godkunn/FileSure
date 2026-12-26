import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function buildPageNumbers(
  current: number,
  total: number
): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];

  if (current > 3) {
    pages.push('ellipsis');
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) {
    pages.push('ellipsis');
  }

  pages.push(total);
  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const items = buildPageNumbers(currentPage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-4"
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] font-medium text-[#475569] transition-colors duration-100 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <ChevronLeftIcon className="h-4 w-4" />
        <span>Previous</span>
      </button>

      <div className="hidden items-center gap-1 sm:flex">
        {items.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-[13px] text-[#627188]"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === currentPage ? 'page' : undefined}
              className={`h-9 min-w-9 rounded-lg border px-2.5 text-[13px] font-medium tabular-nums transition-colors duration-100 ${
                item === currentPage
                  ? 'border-[#9333EA] bg-[#FAECFF] text-[#490080]'
                  : 'border-transparent text-[#475569] hover:border-[#E5E7EB] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              {item}
            </button>
          )
        )}
      </div>

      <span className="text-xs font-medium text-[#627188] tabular-nums sm:hidden">
        Page {currentPage} of {totalPages}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] font-medium text-[#475569] transition-colors duration-100 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span>Next</span>
        <ChevronRightIcon className="h-4 w-4" />
      </button>
    </nav>
  );
}
