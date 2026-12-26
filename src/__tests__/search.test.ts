import { describe, expect, it } from 'vitest';
import { getCompanySearchIndex } from '../data/loadCompanies';
import { MAX_QUERY_LENGTH } from '../lib/normalize';
import { searchCompanies } from '../lib/search';

const index = getCompanySearchIndex();

function sliceRanges(
  text: string,
  ranges: Array<{ start: number; end: number }>
): string[] {
  return ranges.map((r) => text.slice(r.start, r.end));
}

describe('FileSure real CSV search index', () => {
  it('loads all 600 companies, 10 states, and 4 statuses cleanly', () => {
    expect(index.companies).toHaveLength(600);
    expect(index.states).toHaveLength(10);
    expect(index.statuses).toHaveLength(4);
    expect(
      index.companies.filter((c) => c.oldName !== null)
    ).toHaveLength(90);
  });

  it('1. finds exact 21-char CIN case-insensitively and with pasted separators', () => {
    const res = searchCompanies(index, {
      q: 'u77625-ka-1992-ptc-100548',
      state: null,
      status: null,
    });

    expect(res.results).toHaveLength(1);
    const top = res.results[0];
    expect(top.company.cin).toBe('U77625KA1992PTC100548');
    expect(top.company.name).toBe('Parvatiya Trading Private Limited');
    expect(top.company.state).toBe('Karnataka');
    expect(top.company.status).toBe('Active');
    expect(top.company.paidUpCapitalInr).toBe(46_700_000);
    expect(top.matchedField).toBe('cin');
    expect(top.matchKind).toBe('exact');
    expect(top.score).toBe(1000);
    expect(sliceRanges(top.company.cin, top.highlights.cin)).toEqual([
      'U77625KA1992PTC100548',
    ]);
  });

  it('2. ranks exact duplicate names across states and statuses deterministically above (India) sibling', () => {
    const res = searchCompanies(index, {
      q: 'Parvatiya Trading Private Limited',
      state: null,
      status: null,
    });

    expect(res.hasDuplicateNames).toBe(true);
    expect(res.results.map((r) => r.company.cin)).toEqual([
      'U77625KA1992PTC100548', // Karnataka, Active, ₹4.67 Cr
      'U42326GJ1987PTC107946', // Gujarat, Active, ₹4.26 Cr
      'U77445KL2011PTC134935', // Kerala, Amalgamated, ₹2.43 Cr
      'U32060KA1993PTC130414', // Karnataka, Strike Off, ₹40 L
      'U89253WB2024PTC177131', // Parvatiya Trading (India) Private Limited, WB, Strike Off
    ]);
    expect(res.results.slice(0, 4).every((r) => r.matchKind === 'exact')).toBe(
      true
    );
    expect(res.results[4].matchKind).toBe('core');
  });

  it('3. disambiguates same-state near-twins and ranks current exact name above old_name and sibling', () => {
    const kaTwins = searchCompanies(index, {
      q: 'Vasundhra Agro',
      state: 'Karnataka',
      status: null,
    });

    expect(kaTwins.hasDuplicateNames).toBe(true);
    expect(kaTwins.results.map((r) => r.company.cin)).toEqual([
      'U32382KA2017PLC106987', // Vasundhra Agro India Limited, Active, ₹3.30 Cr
      'U74772KA2005PTC106850', // Vasundhra Agro Private Limited, Active, ₹1.81 Cr
    ]);

    const fullQuery = searchCompanies(index, {
      q: 'Vasundhra Agro Private Limited',
      state: null,
      status: null,
    });

    expect(fullQuery.results.map((r) => r.company.cin)).toEqual([
      'U74772KA2005PTC106850', // Exact current name, KA, Active
      'U40733RJ1986PTC180830', // Exact current name, RJ, Strike Off
      'U22249TG2009PTC150005', // old_name: Vasundhra Agro Pvt Ltd, TG, Under Liquidation
      'U32382KA2017PLC106987', // Near-twin: Vasundhra Agro India Limited, KA, Active
    ]);
    expect(fullQuery.results[2].matchedField).toBe('old_name');
  });

  it('4. matches old_name across Private Limited <-> Pvt Ltd normalization with safe highlight spans', () => {
    const res = searchCompanies(index, {
      q: 'Everline Foods Private Limited',
      state: null,
      status: null,
    });

    expect(res.results).toHaveLength(1);
    const match = res.results[0];
    expect(match.company.cin).toBe('U91543WB1991PTC100411');
    expect(match.company.name).toBe('Quillon Agro India Private Limited');
    expect(match.company.oldName).toBe('Everline Foods Pvt Ltd');
    expect(match.matchedField).toBe('old_name');
    expect(match.matchKind).toBe('exact');

    const highlighted = sliceRanges(
      match.company.oldName!,
      match.highlights.old_name
    ).join(' ');
    expect(highlighted).toContain('Everline');
    expect(highlighted).toContain('Foods');
    expect(highlighted).toContain('Pvt');
    expect(highlighted).toContain('Ltd');
  });

  it('5. ranks current exact match ahead of colliding old_name matches and core variants', () => {
    const res = searchCompanies(index, {
      q: 'Harbourly Electricals Private Limited',
      state: null,
      status: null,
    });

    expect(res.results.map((r) => r.company.cin)).toEqual([
      'U78609RJ2019PTC145210', // Current exact name (RJ, Active)
      'U16488TG1997PTC100685', // Exact old_name: Harbourly Electricals Private Limited
      'U80635KL2019PTC169733', // Exact norm old_name: Harbourly Electricals Pvt Ltd
      'U35672MH2006PTC114659', // Harbourly Electricals India Private Limited
      'U51316GJ2005PLC151786', // Harbourly Electricals Limited (₹2.96 Cr)
      'U53661WB1995PLC121783', // Harbourly Electricals India Limited (₹39 L)
      'U24342WB1990PLC180556', // old_name: Harbourly Electricals Limited
    ]);

    expect(res.results[0].matchedField).toBe('name');
    expect(res.results[1].matchedField).toBe('old_name');
    expect(res.results[2].matchedField).toBe('old_name');
    expect(res.results[6].matchedField).toBe('old_name');
  });

  it('6. normalizes bracketed (India) safely with accurate highlight spans', () => {
    const withoutBrackets = searchCompanies(index, {
      q: 'Indrayani Packaging India Private Limited',
      state: null,
      status: null,
    });
    const withBrackets = searchCompanies(index, {
      q: 'Indrayani Packaging (India)',
      state: null,
      status: null,
    });

    expect(
      withoutBrackets.results.map((r) => r.company.cin).sort()
    ).toEqual(['U80723TN2002PTC165623', 'U89691DL2001PTC106302']);
    expect(withoutBrackets.results[0].company.cin).toBe('U80723TN2002PTC165623');
    expect(withoutBrackets.results.every((r) => r.matchKind === 'exact')).toBe(
      true
    );

    expect(withBrackets.results.map((r) => r.company.cin)).toEqual([
      'U89691DL2001PTC106302', // Indrayani Packaging (India) Private Limited
      'U80723TN2002PTC165623', // Indrayani Packaging India Private Limited
    ]);

    const dlHit = withBrackets.results[0];
    const dlHighlighted = sliceRanges(dlHit.company.name, dlHit.highlights.name);
    expect(dlHighlighted.join(' ')).toBe('Indrayani Packaging India');
  });

  it('7. recovers single-edit typos and transpositions without false positives', () => {
    const vasundhara = searchCompanies(index, {
      q: 'vasundhara agro',
      state: null,
      status: null,
    });
    expect(vasundhara.results.length).toBeGreaterThanOrEqual(4);
    expect(vasundhara.results.every((r) => r.matchKind === 'fuzzy')).toBe(true);
    expect(vasundhara.results.slice(0, 2).map((r) => r.company.cin)).toEqual([
      'U32382KA2017PLC106987',
      'U74772KA2005PTC106850',
    ]);
    expect(
      vasundhara.results.some(
        (r) =>
          r.company.cin === 'U22249TG2009PTC150005' &&
          r.matchedField === 'old_name'
      )
    ).toBe(true);

    const kaveryia = searchCompanies(index, {
      q: 'kaveryia trading',
      state: null,
      status: null,
    });
    expect(kaveryia.results.length).toBeGreaterThanOrEqual(5);
    expect(
      kaveryia.results.some((r) => r.company.cin === 'U36548UP1993PTC155348')
    ).toBe(true);
    expect(
      kaveryia.results.some((r) => r.company.cin === 'U80190KA2024PTC165760')
    ).toBe(true);

    const negative = searchCompanies(index, {
      q: 'reliance industries',
      state: null,
      status: null,
    });
    expect(negative.results).toHaveLength(0);
    expect(negative.unfilteredCount).toBe(0);
    expect(negative.isFilterHiddenZero).toBe(false);
  });

  it('8. distinguishes filter-hidden zero results and reports exact recovery counts', () => {
    const statusBlocked = searchCompanies(index, {
      q: 'Everline Foods',
      state: null,
      status: 'Strike Off',
    });
    expect(statusBlocked.results).toHaveLength(0);
    expect(statusBlocked.unfilteredCount).toBe(1);
    expect(statusBlocked.isFilterHiddenZero).toBe(true);
    expect(statusBlocked.recovery.clearStatusUnlocks).toBe(1);
    expect(statusBlocked.recovery.matchingStatuses).toEqual([
      { status: 'Active', count: 1 },
    ]);

    const stateBlocked = searchCompanies(index, {
      q: 'Girnar Infra',
      state: 'Gujarat',
      status: null,
    });
    expect(stateBlocked.results).toHaveLength(0);
    expect(stateBlocked.unfilteredCount).toBe(3);
    expect(stateBlocked.isFilterHiddenZero).toBe(true);
    expect(stateBlocked.recovery.clearStateUnlocks).toBe(3);
    expect(stateBlocked.recovery.matchingStates).toEqual([
      { state: 'Delhi', count: 1 },
      { state: 'Kerala', count: 1 },
      { state: 'Tamil Nadu', count: 1 },
    ]);
  });

  it('9. handles very long pasted queries safely and detects embedded CINs', () => {
    const embeddedPaste =
      'Legal verification request: please pull master data for U77625KA1992PTC100548 immediately. ' +
      'Additional notes: '.repeat(80);
    expect(embeddedPaste.length).toBeGreaterThan(1400);

    const cinScanRes = searchCompanies(index, {
      q: embeddedPaste,
      state: null,
      status: null,
    });
    expect(cinScanRes.query.wasTruncated).toBe(true);
    expect(cinScanRes.query.cleaned.length).toBeLessThanOrEqual(
      MAX_QUERY_LENGTH
    );
    expect(cinScanRes.query.detectedCin).toBe('U77625KA1992PTC100548');

    const gibberish = 'zxqvbnmlkj '.repeat(200);
    const start = performance.now();
    const gibberishRes = searchCompanies(index, {
      q: gibberish,
      state: null,
      status: null,
    });
    const elapsedMs = performance.now() - start;

    expect(gibberishRes.query.wasTruncated).toBe(true);
    expect(gibberishRes.query.cleaned.length).toBeLessThanOrEqual(
      MAX_QUERY_LENGTH
    );
    expect(gibberishRes.results).toHaveLength(0);
    expect(elapsedMs).toBeLessThan(200);
  });

  it('supports CIN prefix/suffix lookup, whitespace-only queries, and partial suggestions', () => {
    const prefix = searchCompanies(index, {
      q: 'U77625KA',
      state: null,
      status: null,
    });
    expect(prefix.results).toHaveLength(1);
    expect(prefix.results[0].matchedField).toBe('cin');
    expect(prefix.results[0].matchKind).toBe('prefix');

    const browse = searchCompanies(index, {
      q: '   \t\n  ',
      state: null,
      status: null,
    });
    expect(browse.results).toHaveLength(600);
    expect(browse.hasDuplicateNames).toBe(false);

    const missingSecond = searchCompanies(index, {
      q: 'Vasundhra Nonexistent',
      state: null,
      status: null,
    });
    expect(missingSecond.results).toHaveLength(0);
    expect(missingSecond.suggestions[0]).toEqual({
      term: 'Vasundhra',
      count: 37, // 31 current name + 6 old_name-only matches
    });
  });
});
