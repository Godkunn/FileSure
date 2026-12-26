import { Fragment } from 'react';
import type { TextRange } from '../types/company';

interface HighlightedTextProps {
  text: string;
  ranges: TextRange[];
  variant?: 'purple' | 'yellow';
}

const MARK_STYLES = {
  purple: 'rounded-[3px] bg-[#FAECFF] px-0.5 text-[#490080]',
  yellow: 'rounded-[3px] bg-[#FEF3C7] px-0.5 font-medium text-[#78350F]',
} as const;

export function HighlightedText({
  text,
  ranges,
  variant = 'purple',
}: HighlightedTextProps) {
  if (!ranges || ranges.length === 0) {
    return <>{text}</>;
  }

  const valid = ranges
    .map((r) => ({
      start: Math.max(0, Math.min(text.length, r.start)),
      end: Math.max(0, Math.min(text.length, r.end)),
    }))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  if (valid.length === 0) {
    return <>{text}</>;
  }

  const parts: Array<{ content: string; highlighted: boolean }> = [];
  let cursor = 0;

  for (const range of valid) {
    const start = Math.max(range.start, cursor);
    if (start >= range.end) continue;

    if (start > cursor) {
      parts.push({ content: text.slice(cursor, start), highlighted: false });
    }
    parts.push({ content: text.slice(start, range.end), highlighted: true });
    cursor = range.end;
  }

  if (cursor < text.length) {
    parts.push({ content: text.slice(cursor), highlighted: false });
  }

  return (
    <>
      {parts.map((part, idx) =>
        part.highlighted ? (
          <mark key={idx} className={MARK_STYLES[variant]}>
            {part.content}
          </mark>
        ) : (
          <Fragment key={idx}>{part.content}</Fragment>
        )
      )}
    </>
  );
}
