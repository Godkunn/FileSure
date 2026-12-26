import type { CompanyStatus, FilterState } from '../types/company';
import { MAX_QUERY_LENGTH } from './normalize';

function sanitizeQueryParam(raw: string | null): string {
  if (!raw) return '';
  const cleaned = raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length > MAX_QUERY_LENGTH) {
    return cleaned.slice(0, MAX_QUERY_LENGTH).trimEnd();
  }
  return cleaned;
}

export function parseUrlSearchState(
  search: string,
  validStates: readonly string[],
  validStatuses: readonly CompanyStatus[]
): FilterState {
  const params = new URLSearchParams(search);
  const q = sanitizeQueryParam(params.get('q'));

  const stateParam = params.get('state')?.trim() ?? '';
  const state = validStates.includes(stateParam) ? stateParam : null;

  const statusParam = params.get('status')?.trim() ?? '';
  const status = (validStatuses as readonly string[]).includes(statusParam)
    ? (statusParam as CompanyStatus)
    : null;

  return { q, state, status };
}

export function serializeUrlSearchState(filter: FilterState): string {
  const params = new URLSearchParams();

  const q = sanitizeQueryParam(filter.q);
  if (q.length > 0) {
    params.set('q', q);
  }

  if (filter.state && filter.state.trim().length > 0) {
    params.set('state', filter.state.trim());
  }

  if (filter.status) {
    params.set('status', filter.status);
  }

  const encoded = params.toString();
  return encoded.length > 0 ? `?${encoded}` : '';
}
