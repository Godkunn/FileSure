import { useCallback, useEffect, useRef, useState } from 'react';
import type { CompanyStatus, FilterState } from '../types/company';
import {
  parseUrlSearchState,
  serializeUrlSearchState,
} from '../lib/urlState';

const QUERY_DEBOUNCE_MS = 250;

function writeUrl(next: FilterState) {
  if (typeof window === 'undefined') return;
  const serialized = serializeUrlSearchState(next);
  const nextUrl = `${window.location.pathname}${serialized}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl !== currentUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
}

export function useUrlSearchState(
  validStates: readonly string[],
  validStatuses: readonly CompanyStatus[]
) {
  const [filter, setFilter] = useState<FilterState>(() => {
    if (typeof window === 'undefined') {
      return { q: '', state: null, status: null };
    }
    return parseUrlSearchState(
      window.location.search,
      validStates,
      validStatuses
    );
  });

  const latestRef = useRef<FilterState>(filter);
  const timerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const commit = useCallback(
    (next: FilterState, options?: { immediate?: boolean }) => {
      latestRef.current = next;
      setFilter(next);
      clearPendingTimer();

      if (options?.immediate) {
        writeUrl(next);
      } else {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          writeUrl(latestRef.current);
        }, QUERY_DEBOUNCE_MS);
      }
    },
    [clearPendingTimer]
  );

  const setQuery = useCallback(
    (q: string, options?: { immediate?: boolean }) => {
      commit({ ...latestRef.current, q }, options);
    },
    [commit]
  );

  const setStateFilter = useCallback(
    (state: string | null) => {
      commit({ ...latestRef.current, state }, { immediate: true });
    },
    [commit]
  );

  const setStatusFilter = useCallback(
    (status: CompanyStatus | null) => {
      commit({ ...latestRef.current, status }, { immediate: true });
    },
    [commit]
  );

  const resetFilters = useCallback(() => {
    commit(
      { ...latestRef.current, state: null, status: null },
      { immediate: true }
    );
  }, [commit]);

  const applyAll = useCallback(
    (next: FilterState) => {
      commit(next, { immediate: true });
    },
    [commit]
  );

  useEffect(() => {
    const handlePopState = () => {
      clearPendingTimer();
      const parsed = parseUrlSearchState(
        window.location.search,
        validStates,
        validStatuses
      );
      latestRef.current = parsed;
      setFilter(parsed);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      clearPendingTimer();
    };
  }, [clearPendingTimer, validStates, validStatuses]);

  return {
    filter,
    setQuery,
    setStateFilter,
    setStatusFilter,
    resetFilters,
    applyAll,
  };
}
