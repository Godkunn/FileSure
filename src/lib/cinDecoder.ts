import {
  STATUS_PRIORITY,
  type IndexedCompany,
} from '../types/company';
import {
  formatExactInr,
  formatIncorporatedDate,
  formatIndianCapital,
} from './format';
import { CIN_FULL_REGEX, normalizeCin } from './normalize';
import type { CompanySearchIndex } from './search';

export type CinListingCode = 'U' | 'L';

export type CinSegmentKey =
  | 'listing_nic'
  | 'state'
  | 'year'
  | 'entity'
  | 'registration';

export interface CinSegment {
  key: CinSegmentKey;
  label: string;
  value: string;
  description: string;
}

export interface DecodedCin {
  cin: string;
  listingCode: CinListingCode;
  listingLabel: 'Unlisted' | 'Listed';
  nicCode: string;
  stateCode: string;
  stateName: string;
  incorporationYear: number;
  entityCode: string;
  entityLabel: string;
  registrationNumber: string;
  segments: CinSegment[];
  ageYears: number | null;
}

export interface DecodeCinOptions {
  incorporated?: string;
  asOfYear?: number;
  asOfDate?: Date | string;
}

export interface RelatedCompanies {
  sameNameEntities: IndexedCompany[];
  sameStateNearTwins: IndexedCompany[];
  formerNameCollisions: IndexedCompany[];
  totalRelated: number;
}

const MCA_STATE_NAMES: Record<string, string> = {
  // All 10 states present in companies.csv
  DL: 'Delhi',
  GJ: 'Gujarat',
  KA: 'Karnataka',
  KL: 'Kerala',
  MH: 'Maharashtra',
  RJ: 'Rajasthan',
  TG: 'Telangana',
  TN: 'Tamil Nadu',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal',
  // Additional standard Indian MCA RoC / state & UT codes
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CG: 'Chhattisgarh',
  CH: 'Chandigarh',
  DD: 'Daman and Diu',
  DN: 'Dadra and Nagar Haveli',
  GA: 'Goa',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  LA: 'Ladakh',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OR: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  SK: 'Sikkim',
  TR: 'Tripura',
  TS: 'Telangana',
  UK: 'Uttarakhand',
};

const ENTITY_CLASS_LABELS: Record<string, string> = {
  PTC: 'Private Limited (PTC)',
  PLC: 'Public Limited (PLC)',
  GOI: 'Government Company (GOI)',
  SGC: 'State Govt. Company (SGC)',
  NPL: 'Not-for-Profit (NPL)',
  FTC: 'Foreign Subsidiary (FTC)',
};

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

function parseIsoCalendarDate(value: string): CalendarDate | null {
  const match = ISO_DATE_REGEX.exec(value.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function parseAsOfDate(input: Date | string | undefined): CalendarDate | null {
  if (input === undefined) {
    return null;
  }

  if (typeof input === 'string') {
    const iso = parseIsoCalendarDate(input);
    if (iso) {
      return iso;
    }
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    return {
      year: parsed.getUTCFullYear(),
      month: parsed.getUTCMonth() + 1,
      day: parsed.getUTCDate(),
    };
  }

  if (Number.isNaN(input.getTime())) {
    return null;
  }

  return {
    year: input.getUTCFullYear(),
    month: input.getUTCMonth() + 1,
    day: input.getUTCDate(),
  };
}

function computeAgeYears(
  incorporationYear: number,
  options?: DecodeCinOptions
): number | null {
  const incDate = options?.incorporated
    ? parseIsoCalendarDate(options.incorporated)
    : null;
  const startYear = incDate ? incDate.year : incorporationYear;

  if (!Number.isFinite(startYear)) {
    return null;
  }

  const asOfDate = parseAsOfDate(options?.asOfDate);
  if (asOfDate) {
    let years = asOfDate.year - startYear;
    if (
      incDate &&
      (asOfDate.month < incDate.month ||
        (asOfDate.month === incDate.month && asOfDate.day < incDate.day))
    ) {
      years -= 1;
    }
    return Math.max(0, years);
  }

  if (options?.asOfYear !== undefined) {
    if (!Number.isFinite(options.asOfYear)) {
      return null;
    }
    return Math.max(0, Math.floor(options.asOfYear) - startYear);
  }

  const now = new Date();
  let years = now.getFullYear() - startYear;
  if (incDate) {
    const month = now.getMonth() + 1;
    const day = now.getDate();
    if (month < incDate.month || (month === incDate.month && day < incDate.day)) {
      years -= 1;
    }
  }
  return Math.max(0, years);
}

export function decodeCin(
  cin: string,
  options?: DecodeCinOptions
): DecodedCin | null {
  if (typeof cin !== 'string') {
    return null;
  }

  const normalized = normalizeCin(cin);
  if (!CIN_FULL_REGEX.test(normalized)) {
    return null;
  }

  const listingCode = normalized.slice(0, 1) as CinListingCode;
  const listingLabel: 'Unlisted' | 'Listed' =
    listingCode === 'L' ? 'Listed' : 'Unlisted';
  const nicCode = normalized.slice(1, 6);
  const stateCode = normalized.slice(6, 8);
  const stateName = MCA_STATE_NAMES[stateCode] ?? stateCode;
  const yearStr = normalized.slice(8, 12);
  const incorporationYear = Number(yearStr);
  const entityCode = normalized.slice(12, 15);
  const entityLabel = ENTITY_CLASS_LABELS[entityCode] ?? entityCode;
  const registrationNumber = normalized.slice(15, 21);

  const segments: CinSegment[] = [
    {
      key: 'listing_nic',
      label: 'Listing & Industry',
      value: `${listingCode}${nicCode}`,
      description: `${listingLabel} · NIC code ${nicCode}`,
    },
    {
      key: 'state',
      label: 'State / RoC',
      value: stateCode,
      description:
        stateName === stateCode
          ? `RoC code ${stateCode}`
          : `Registrar of Companies, ${stateName}`,
    },
    {
      key: 'year',
      label: 'Inc. Year',
      value: yearStr,
      description: `Incorporated in ${yearStr}`,
    },
    {
      key: 'entity',
      label: 'Entity Class',
      value: entityCode,
      description: entityLabel,
    },
    {
      key: 'registration',
      label: 'Reg. No.',
      value: registrationNumber,
      description: `6-digit RoC registration number`,
    },
  ];

  return {
    cin: normalized,
    listingCode,
    listingLabel,
    nicCode,
    stateCode,
    stateName,
    incorporationYear,
    entityCode,
    entityLabel,
    registrationNumber,
    segments,
    ageYears: computeAgeYears(incorporationYear, options),
  };
}

function compareRelated(a: IndexedCompany, b: IndexedCompany): number {
  const statusDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
  if (statusDiff !== 0) {
    return statusDiff;
  }
  if (b.paidUpCapitalInr !== a.paidUpCapitalInr) {
    return b.paidUpCapitalInr - a.paidUpCapitalInr;
  }
  return a.cin.localeCompare(b.cin);
}

export function findRelatedCompanies(
  index: CompanySearchIndex,
  company: IndexedCompany,
  limit?: number
): RelatedCompanies {
  const selfCin = company.cinNormalized;
  const selfNameFull = company.nameIndex.canonicalFull;
  const selfOldNameFull = company.oldNameIndex?.canonicalFull ?? null;
  const selfCore = company.nameIndex.coreTokens;
  const hasTwoCoreTokens = selfCore.length >= 2;
  const firstToken = hasTwoCoreTokens ? selfCore[0].canonical : '';
  const secondToken = hasTwoCoreTokens ? selfCore[1].canonical : '';

  const sameNameEntities: IndexedCompany[] = [];
  const sameStateNearTwins: IndexedCompany[] = [];
  const formerNameCollisions: IndexedCompany[] = [];

  for (const candidate of index.companies) {
    if (candidate.cinNormalized === selfCin) {
      continue;
    }

    const candidateNameFull = candidate.nameIndex.canonicalFull;
    const candidateOldNameFull = candidate.oldNameIndex?.canonicalFull ?? null;
    const isSameName =
      selfNameFull.length > 0 && candidateNameFull === selfNameFull;

    if (isSameName) {
      sameNameEntities.push(candidate);
    } else if (hasTwoCoreTokens && candidate.state === company.state) {
      const candidateCore = candidate.nameIndex.coreTokens;
      if (
        candidateCore.length >= 2 &&
        candidateCore[0].canonical === firstToken &&
        candidateCore[1].canonical === secondToken
      ) {
        sameStateNearTwins.push(candidate);
      }
    }

    const candidateFormerMatchesSelf =
      candidateOldNameFull !== null &&
      selfNameFull.length > 0 &&
      candidateOldNameFull === selfNameFull;
    const candidateCurrentMatchesSelfFormer =
      selfOldNameFull !== null &&
      selfOldNameFull.length > 0 &&
      candidateNameFull === selfOldNameFull;

    if (candidateFormerMatchesSelf || candidateCurrentMatchesSelfFormer) {
      formerNameCollisions.push(candidate);
    }
  }

  sameNameEntities.sort(compareRelated);
  sameStateNearTwins.sort(compareRelated);
  formerNameCollisions.sort(compareRelated);

  const uniqueCins = new Set<string>();
  for (const item of sameNameEntities) uniqueCins.add(item.cinNormalized);
  for (const item of sameStateNearTwins) uniqueCins.add(item.cinNormalized);
  for (const item of formerNameCollisions) uniqueCins.add(item.cinNormalized);

  const cap =
    limit !== undefined && Number.isFinite(limit)
      ? Math.max(0, Math.floor(limit))
      : null;

  return {
    sameNameEntities:
      cap === null ? sameNameEntities : sameNameEntities.slice(0, cap),
    sameStateNearTwins:
      cap === null ? sameStateNearTwins : sameStateNearTwins.slice(0, cap),
    formerNameCollisions:
      cap === null ? formerNameCollisions : formerNameCollisions.slice(0, cap),
    totalRelated: uniqueCins.size,
  };
}

export function formatEntitySummary(
  company: IndexedCompany,
  decoded: DecodedCin | null
): string {
  const capitalShort = formatIndianCapital(company.paidUpCapitalInr);
  const capitalExact = formatExactInr(company.paidUpCapitalInr);
  const capitalLine =
    capitalShort === capitalExact
      ? capitalShort
      : `${capitalShort} (${capitalExact})`;

  const lines: string[] = [`Company: ${company.name}`];
  if (company.oldName) {
    lines.push(`Former Name: ${company.oldName}`);
  }
  lines.push(
    `CIN: ${company.cin}`,
    `Status: ${company.status}`,
    `State: ${company.state}`,
    `Incorporated: ${formatIncorporatedDate(company.incorporated)}`,
    `Paid-up Capital: ${capitalLine}`
  );
  if (decoded) {
    lines.push(`Entity Class: ${decoded.entityLabel} · ${decoded.listingLabel}`);
  }

  return lines.join('\n');
}
