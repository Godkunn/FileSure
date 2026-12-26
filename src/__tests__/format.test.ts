import { describe, expect, it } from 'vitest';
import { getCompanySearchIndex } from '../data/loadCompanies';
import {
  formatExactInr,
  formatIncorporatedDate,
  formatIndianCapital,
} from '../lib/format';

const index = getCompanySearchIndex();

function capitalOf(cin: string): number {
  const found = index.companies.find((c) => c.cin === cin);
  if (!found) throw new Error(`CIN ${cin} not found in CSV`);
  return found.paidUpCapitalInr;
}

describe('10. Indian paid-up capital and date formatting', () => {
  it('formats real CSV extremes and the 1 Crore boundary accurately', () => {
    expect(formatIndianCapital(capitalOf('U90804TG1989PTC137264'))).toBe('₹2 L');
    expect(formatIndianCapital(capitalOf('U32060KA1993PTC130414'))).toBe(
      '₹40 L'
    );
    expect(formatIndianCapital(capitalOf('U73067MH2021PTC174528'))).toBe(
      '₹99 L'
    );
    expect(formatIndianCapital(capitalOf('U25734RJ2017PTC138634'))).toBe(
      '₹1.01 Cr'
    );
    expect(formatIndianCapital(capitalOf('U32382KA2017PLC106987'))).toBe(
      '₹3.30 Cr'
    );
    expect(formatIndianCapital(capitalOf('U81184RJ1997PLC175624'))).toBe(
      '₹4.99 Cr'
    );
  });

  it('handles exact 1 Cr, fractional Lakhs, rounding edge, and invalid values', () => {
    expect(formatIndianCapital(10_000_000)).toBe('₹1 Cr');
    expect(formatIndianCapital(9_999_900)).toBe('₹1 Cr');
    expect(formatIndianCapital(450_000)).toBe('₹4.5 L');
    expect(formatIndianCapital(125_000)).toBe('₹1.25 L');
    expect(formatIndianCapital(50_000)).toBe('₹50,000');
    expect(formatIndianCapital(-100)).toBe('—');
    expect(formatIndianCapital(Number.NaN)).toBe('—');
  });

  it('formats exact INR tooltips using Indian digit grouping', () => {
    expect(formatExactInr(capitalOf('U77625KA1992PTC100548'))).toBe(
      '₹4,67,00,000'
    );
    expect(formatExactInr(capitalOf('U90804TG1989PTC137264'))).toBe('₹2,00,000');
  });

  it('formats ISO incorporation dates without timezone drift', () => {
    expect(formatIncorporatedDate('1992-08-08')).toBe('08 Aug 1992');
    expect(formatIncorporatedDate('2024-01-05')).toBe('05 Jan 2024');
    expect(formatIncorporatedDate('invalid')).toBe('invalid');
  });
});
