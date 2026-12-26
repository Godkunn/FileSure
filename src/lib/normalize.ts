import type {
  IndexedText,
  IndexedToken,
  QueryPreprocessResult,
  TextRange,
} from '../types/company';

export const MAX_QUERY_LENGTH = 200;
export const MAX_PASTE_SCAN_LENGTH = 4000;
export const MAX_FUZZY_TOKENS = 8;
export const MAX_FUZZY_TOKEN_LEN = 32;

export const CIN_FULL_REGEX = /^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const CIN_EMBEDDED_REGEX = /\b[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}\b/i;
const CIN_PREFIX_REGEX = /^[UL]\d{3,}[A-Z0-9]*$/;
const CIN_NUMERIC_FRAGMENT_REGEX = /^\d{4,6}$/;

const LEGAL_ALIASES: Record<string, string> = {
  pvt: 'private',
  ltd: 'limited',
};

export const FILLER_TOKENS = new Set<string>(['private', 'limited', 'india']);

export function normalizeCin(raw: string): string {
  return raw.replace(/[\s\-_/.]+/g, '').toUpperCase();
}

export function tokenizeWithSpans(raw: string): IndexedToken[] {
  const tokens: IndexedToken[] = [];
  const regex = /[A-Za-z0-9]+/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    const lower = match[0].toLowerCase();
    const canonical = LEGAL_ALIASES[lower] ?? lower;
    tokens.push({
      canonical,
      rawStart: match.index,
      rawEnd: match.index + match[0].length,
      isFiller: FILLER_TOKENS.has(canonical),
    });
  }

  return tokens;
}

export function indexText(raw: string): IndexedText {
  const tokens = tokenizeWithSpans(raw);
  const coreTokens = tokens.filter((t) => !t.isFiller);

  return {
    raw,
    canonicalFull: tokens.map((t) => t.canonical).join(' '),
    canonicalCore: coreTokens.map((t) => t.canonical).join(' '),
    tokens,
    coreTokens,
  };
}

export function mergeRanges(ranges: TextRange[], text: string): TextRange[] {
  if (ranges.length === 0 || text.length === 0) {
    return [];
  }

  const clamped = ranges
    .map((r) => ({
      start: Math.max(0, Math.min(text.length, r.start)),
      end: Math.max(0, Math.min(text.length, r.end)),
    }))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  if (clamped.length === 0) {
    return [];
  }

  const merged: TextRange[] = [clamped[0]];

  for (let i = 1; i < clamped.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = clamped[i];
    const gap = text.slice(prev.end, curr.start);

    if (curr.start <= prev.end || /^\s+$/.test(gap)) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push(curr);
    }
  }

  return merged;
}

export function preprocessQuery(rawInput: string): QueryPreprocessResult {
  const raw = typeof rawInput === 'string' ? rawInput : '';
  const scanSlice = raw.slice(0, MAX_PASTE_SCAN_LENGTH);
  const embeddedMatch = CIN_EMBEDDED_REGEX.exec(scanSlice);
  const embeddedCin = embeddedMatch ? embeddedMatch[0].toUpperCase() : null;

  const sanitizedFull = raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/[,|;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const wasTruncated = sanitizedFull.length > MAX_QUERY_LENGTH;
  const cleaned = wasTruncated
    ? sanitizedFull.slice(0, MAX_QUERY_LENGTH).trimEnd()
    : sanitizedFull;

  const cinQuery = normalizeCin(cleaned);
  const isSingleCinLikeShape = /^[A-Za-z0-9\s\-_/.]+$/.test(cleaned);
  const isCinExact =
    cleaned.length > 0 &&
    cleaned.length <= 40 &&
    isSingleCinLikeShape &&
    CIN_FULL_REGEX.test(cinQuery);
  const isCinLikePrefix =
    !isCinExact &&
    isSingleCinLikeShape &&
    !cleaned.includes(' ') &&
    cinQuery.length >= 4 &&
    cinQuery.length <= 21 &&
    CIN_PREFIX_REGEX.test(cinQuery);
  const isCinNumericFragment =
    !isCinExact &&
    isSingleCinLikeShape &&
    CIN_NUMERIC_FRAGMENT_REGEX.test(cinQuery);

  const detectedCin = embeddedCin && !isCinExact ? embeddedCin : null;
  const tokens = tokenizeWithSpans(cleaned);
  const coreTokens = tokens.filter((t) => !t.isFiller);
  const fillerTokens = tokens.filter((t) => t.isFiller);

  return {
    raw,
    cleaned,
    cinQuery,
    isCinExact,
    isCinLikePrefix,
    isCinNumericFragment,
    wasTruncated,
    detectedCin,
    tokens,
    coreTokens,
    fillerTokens,
    canonicalFull: tokens.map((t) => t.canonical).join(' '),
    canonicalCore: coreTokens.map((t) => t.canonical).join(' '),
  };
}
