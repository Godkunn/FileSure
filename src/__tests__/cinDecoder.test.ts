import { describe, expect, it } from 'vitest';
import { getCompanySearchIndex } from '../data/loadCompanies';
import {
  decodeCin,
  findRelatedCompanies,
  formatEntitySummary,
} from '../lib/cinDecoder';

const index = getCompanySearchIndex();

function requireCompany(cin: string) {
  const found = index.companies.find((c) => c.cin === cin);
  if (!found) {
    throw new Error(`Expected company ${cin} to exist in companies.csv`);
  }
  return found;
}

describe('cinDecoder', () => {
  it('decodes all 600 real CSV CINs cleanly with matching state and incorporation year', () => {
    expect(index.companies).toHaveLength(600);

    for (const company of index.companies) {
      const decoded = decodeCin(company.cin, {
        incorporated: company.incorporated,
        asOfYear: 2026,
      });

      expect(decoded, `Failed to decode ${company.cin}`).not.toBeNull();
      expect(decoded!.cin).toBe(company.cin);
      expect(decoded!.stateName).toBe(company.state);
      expect(decoded!.incorporationYear).toBe(
        Number(company.incorporated.slice(0, 4))
      );
      expect(decoded!.segments).toHaveLength(5);
      expect(decoded!.segments.map((s) => s.value).join('')).toBe(company.cin);
    }
  });

  it('decodes U77625KA1992PTC100548 (PTC) accurately with normalization', () => {
    const decoded = decodeCin('u77625-ka-1992 ptc-100548', {
      incorporated: '1992-08-08',
      asOfYear: 2026,
    });

    expect(decoded).toEqual({
      cin: 'U77625KA1992PTC100548',
      listingCode: 'U',
      listingLabel: 'Unlisted',
      nicCode: '77625',
      stateCode: 'KA',
      stateName: 'Karnataka',
      incorporationYear: 1992,
      entityCode: 'PTC',
      entityLabel: 'Private Limited (PTC)',
      registrationNumber: '100548',
      ageYears: 34,
      segments: [
        {
          key: 'listing_nic',
          label: 'Listing & Industry',
          value: 'U77625',
          description: 'Unlisted · NIC code 77625',
        },
        {
          key: 'state',
          label: 'State / RoC',
          value: 'KA',
          description: 'Registrar of Companies, Karnataka',
        },
        {
          key: 'year',
          label: 'Inc. Year',
          value: '1992',
          description: 'Incorporated in 1992',
        },
        {
          key: 'entity',
          label: 'Entity Class',
          value: 'PTC',
          description: 'Private Limited (PTC)',
        },
        {
          key: 'registration',
          label: 'Reg. No.',
          value: '100548',
          description: '6-digit RoC registration number',
        },
      ],
    });
  });

  it('decodes U32382KA2017PLC106987 (PLC) and handles listed/other MCA codes with fallbacks', () => {
    const plc = decodeCin('U32382KA2017PLC106987', { asOfYear: 2026 });
    expect(plc).not.toBeNull();
    expect(plc!.listingCode).toBe('U');
    expect(plc!.listingLabel).toBe('Unlisted');
    expect(plc!.nicCode).toBe('32382');
    expect(plc!.stateCode).toBe('KA');
    expect(plc!.stateName).toBe('Karnataka');
    expect(plc!.incorporationYear).toBe(2017);
    expect(plc!.entityCode).toBe('PLC');
    expect(plc!.entityLabel).toBe('Public Limited (PLC)');
    expect(plc!.registrationNumber).toBe('106987');
    expect(plc!.ageYears).toBe(9);

    const listedNpl = decodeCin('L12345HR2020NPL000123', { asOfYear: 2026 });
    expect(listedNpl?.listingLabel).toBe('Listed');
    expect(listedNpl?.stateName).toBe('Haryana');
    expect(listedNpl?.entityLabel).toBe('Not-for-Profit (NPL)');

    const unknownCodes = decodeCin('L99999ZZ2020XYZ123456', { asOfYear: 2026 });
    expect(unknownCodes?.stateName).toBe('ZZ');
    expect(unknownCodes?.entityLabel).toBe('XYZ');
  });

  it('returns null for invalid, short, or malformed CINs', () => {
    expect(decodeCin('')).toBeNull();
    expect(decodeCin('U77625KA1992PTC')).toBeNull();
    expect(decodeCin('X77625KA1992PTC100548')).toBeNull();
    expect(decodeCin('U77625KA1992PTC1005489')).toBeNull();
    expect(decodeCin('U7762AKA1992PTC100548')).toBeNull();
    expect(decodeCin('Parvatiya Trading Private Limited')).toBeNull();
  });

  it('computes ageYears deterministically and clamps future dates to 0', () => {
    expect(
      decodeCin('U77625KA1992PTC100548', { asOfYear: 2026 })?.ageYears
    ).toBe(34);
    expect(
      decodeCin('U77625KA1992PTC100548', { asOfYear: 1990 })?.ageYears
    ).toBe(0);
    expect(
      decodeCin('U77625KA1992PTC100548', {
        incorporated: '1992-08-08',
        asOfDate: '2026-08-07',
      })?.ageYears
    ).toBe(33);
    expect(
      decodeCin('U77625KA1992PTC100548', {
        incorporated: '1992-08-08',
        asOfDate: new Date('2026-08-08T00:00:00Z'),
      })?.ageYears
    ).toBe(34);
  });

  it('finds same-name siblings for Parvatiya Trading Private Limited (U77625KA1992PTC100548)', () => {
    const company = requireCompany('U77625KA1992PTC100548');
    const related = findRelatedCompanies(index, company);

    expect(related.sameNameEntities.map((c) => c.cin)).toEqual([
      'U42326GJ1987PTC107946', // GJ, Active, ₹4.26 Cr
      'U77445KL2011PTC134935', // KL, Amalgamated, ₹2.43 Cr
      'U32060KA1993PTC130414', // KA, Strike Off, ₹40 L
    ]);
    expect(related.sameStateNearTwins).toEqual([]);
    expect(related.formerNameCollisions).toEqual([]);
    expect(related.totalRelated).toBe(3);

    const limited = findRelatedCompanies(index, company, 2);
    expect(limited.sameNameEntities).toHaveLength(2);
    expect(limited.totalRelated).toBe(3);
  });

  it('finds same-name sibling, KA near-twin, and former-name collision for Vasundhra Agro Private Limited', () => {
    const company = requireCompany('U74772KA2005PTC106850');
    const related = findRelatedCompanies(index, company);

    expect(related.sameNameEntities.map((c) => c.cin)).toEqual([
      'U40733RJ1986PTC180830',
    ]);
    expect(related.sameStateNearTwins.map((c) => c.cin)).toEqual([
      'U32382KA2017PLC106987',
    ]);
    expect(related.formerNameCollisions.map((c) => c.cin)).toEqual([
      'U22249TG2009PTC150005',
    ]);
    expect(related.totalRelated).toBe(3);
  });

  it('finds former-name collisions for Harbourly Electricals Private Limited (U78609RJ2019PTC145210)', () => {
    const company = requireCompany('U78609RJ2019PTC145210');
    const related = findRelatedCompanies(index, company);
    const collisionCins = related.formerNameCollisions.map((c) => c.cin);

    expect(collisionCins).toContain('U16488TG1997PTC100685');
    expect(collisionCins).toContain('U80635KL2019PTC169733');
    expect(collisionCins).not.toContain(company.cin);
    expect(related.totalRelated).toBeGreaterThanOrEqual(2);
  });

  it('formats reverse former-name collision when inspecting a renamed entity', () => {
    const renamed = requireCompany('U22249TG2009PTC150005'); // oldName: Vasundhra Agro Pvt Ltd
    const related = findRelatedCompanies(index, renamed);
    const collisionCins = related.formerNameCollisions.map((c) => c.cin);

    expect(collisionCins).toContain('U74772KA2005PTC106850');
    expect(collisionCins).toContain('U40733RJ1986PTC180830');
  });

  it('formats crisp plain-text summaries with and without former name or decoded CIN', () => {
    const parvatiya = requireCompany('U77625KA1992PTC100548');
    const decoded = decodeCin(parvatiya.cin, {
      incorporated: parvatiya.incorporated,
      asOfYear: 2026,
    });
    const summary = formatEntitySummary(parvatiya, decoded);

    expect(summary).toBe(
      [
        'Company: Parvatiya Trading Private Limited',
        'CIN: U77625KA1992PTC100548',
        'Status: Active',
        'State: Karnataka',
        'Incorporated: 08 Aug 1992',
        'Paid-up Capital: ₹4.67 Cr (₹4,67,00,000)',
        'Entity Class: Private Limited (PTC) · Unlisted',
      ].join('\n')
    );

    const quillon = requireCompany('U91543WB1991PTC100411');
    const quillonSummary = formatEntitySummary(quillon, null);
    expect(quillonSummary).toContain('Former Name: Everline Foods Pvt Ltd');
    expect(quillonSummary).toContain('Paid-up Capital: ₹4.74 Cr (₹4,74,00,000)');
    expect(quillonSummary).not.toContain('Entity Class:');
  });
});
