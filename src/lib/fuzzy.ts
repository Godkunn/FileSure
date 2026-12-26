import { MAX_FUZZY_TOKEN_LEN } from './normalize';

export const MIN_FUZZY_SIMILARITY = 0.7;

export function damerauLevenshtein(a: string, b: string): number {
  const lenA = a.length;
  const lenB = b.length;

  if (a === b) return 0;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
    new Array<number>(lenB + 1).fill(0)
  );

  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }

      dp[i][j] = val;
    }
  }

  return dp[lenA][lenB];
}

export function getMaxEditDistance(lenA: number, lenB: number): number {
  const minLen = Math.min(lenA, lenB);
  if (minLen < 4) return 0;
  if (minLen <= 6) return 1;
  return 2;
}

export interface FuzzyMatchOutcome {
  matched: boolean;
  distance: number;
}

export function matchFuzzyToken(
  queryToken: string,
  targetToken: string
): FuzzyMatchOutcome {
  if (
    queryToken.length > MAX_FUZZY_TOKEN_LEN ||
    targetToken.length > MAX_FUZZY_TOKEN_LEN
  ) {
    return { matched: false, distance: Number.POSITIVE_INFINITY };
  }

  const maxDist = getMaxEditDistance(queryToken.length, targetToken.length);
  if (maxDist === 0 || Math.abs(queryToken.length - targetToken.length) > maxDist) {
    return { matched: false, distance: Number.POSITIVE_INFINITY };
  }

  const distance = damerauLevenshtein(queryToken, targetToken);
  if (distance > maxDist) {
    return { matched: false, distance };
  }

  const similarity = 1 - distance / Math.max(queryToken.length, targetToken.length);
  return {
    matched: similarity >= MIN_FUZZY_SIMILARITY,
    distance,
  };
}
