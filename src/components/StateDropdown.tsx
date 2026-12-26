import { useEffect, useId, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon } from './Icons';

interface StateDropdownProps {
  states: readonly string[];
  selectedState: string | null;
  stateCounts: Record<string, number>;
  totalCount: number;
  onChange: (state: string | null) => void;
}

export function StateDropdown({
  states,
  selectedState,
  stateCounts,
  totalCount,
  onChange,
}: StateDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const options: Array<{ value: string | null; label: string; count: number }> = [
    { value: null, label: 'All states', count: totalCount },
    ...states.map((s) => ({
      value: s,
      label: s,
      count: stateCounts[s] ?? 0,
    })),
  ];

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === selectedState)
  );
  const currentOption = options[selectedIndex] ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const openMenu = () => {
    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const selectOption = (value: string | null) => {
    onChange(value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % options.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const chosen = options[activeIndex];
        if (chosen) {
          selectOption(chosen.value);
        }
        break;
      }
      case 'Tab':
        setOpen(false);
        break;
    }
  };

  return (
    <div ref={containerRef} className="relative w-full shrink-0 sm:w-52">
      <button
        ref={buttonRef}
        id="state-filter"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-[13px] font-medium transition-colors duration-100 focus:outline-none focus-visible:border-[#9333EA] focus-visible:ring-2 focus-visible:ring-[#9333EA]/15 ${
          selectedState
            ? 'border-[#9333EA] bg-[#FAECFF]/40 text-[#0F172A]'
            : open
              ? 'border-[#9333EA] text-[#0F172A] ring-2 ring-[#9333EA]/15'
              : 'border-[#E5E7EB] text-[#0F172A] hover:border-[#CBD5E1]'
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="truncate">{currentOption.label}</span>
          <span className="shrink-0 text-xs font-normal text-[#627188] tabular-nums">
            ({currentOption.count})
          </span>
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-[#627188] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#9333EA]' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Filter by state"
          className="absolute left-0 z-40 mt-1.5 max-h-72 w-full min-w-[220px] overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-[0_8px_24px_-4px_rgba(15,23,42,0.08)]"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === selectedState;
            const isActive = idx === activeIndex;
            return (
              <li
                key={opt.value ?? '__all__'}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectOption(opt.value);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-100 ${
                  isSelected
                    ? 'bg-[#FAECFF] font-medium text-[#490080]'
                    : isActive
                      ? 'bg-[#F8FAFC] text-[#0F172A]'
                      : 'text-[#475569]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2 truncate">
                  <CheckIcon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-[#9333EA]' : 'text-transparent'
                    }`}
                  />
                  <span className="truncate">{opt.label}</span>
                </span>
                <span
                  className={`shrink-0 text-xs tabular-nums ${
                    isSelected
                      ? 'text-[#7E22CE]'
                      : opt.count === 0
                        ? 'text-[#94A3B8]'
                        : 'text-[#627188]'
                  }`}
                >
                  {opt.count}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
