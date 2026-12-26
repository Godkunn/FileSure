import { describe, expect, it } from 'vitest';
import { getCompanySearchIndex } from '../data/loadCompanies';
import { MAX_QUERY_LENGTH } from '../lib/normalize';
import { parseUrlSearchState, serializeUrlSearchState } from '../lib/urlState';

const index = getCompanySearchIndex();

describe('URL search state helpers', () => {
  it('round-trips valid q, state, and status parameters', () => {
    const original = {
      q: 'Parvatiya Trading',
      state: 'Karnataka',
      status: 'Active' as const,
    };
    const qs = serializeUrlSearchState(original);
    expect(qs).toBe('?q=Parvatiya+Trading&state=Karnataka&status=Active');
    expect(parseUrlSearchState(qs, index.states, index.statuses)).toEqual(
      original
    );
  });

  it('omits empty or default parameters cleanly', () => {
    expect(
      serializeUrlSearchState({ q: '   ', state: null, status: null })
    ).toBe('');
    expect(
      serializeUrlSearchState({ q: 'Girnar', state: null, status: null })
    ).toBe('?q=Girnar');
  });

  it('clamps overly long q parameters on both parse and serialize', () => {
    const huge = 'a'.repeat(500);
    const parsed = parseUrlSearchState(
      `?q=${huge}`,
      index.states,
      index.statuses
    );
    expect(parsed.q.length).toBe(MAX_QUERY_LENGTH);

    const serialized = serializeUrlSearchState({
      q: huge,
      state: null,
      status: null,
    });
    expect(new URLSearchParams(serialized).get('q')?.length).toBe(
      MAX_QUERY_LENGTH
    );
  });

  it('ignores unknown state and status parameters safely', () => {
    const parsed = parseUrlSearchState(
      '?q=Everline&state=Atlantis&status=Dormant',
      index.states,
      index.statuses
    );
    expect(parsed).toEqual({
      q: 'Everline',
      state: null,
      status: null,
    });
  });

  it('strips control characters and normalizes internal whitespace in q', () => {
    const parsed = parseUrlSearchState(
      '?q=%09Vasundhra%0A%20%20Agro%20',
      index.states,
      index.statuses
    );
    expect(parsed.q).toBe('Vasundhra Agro');
  });
});
