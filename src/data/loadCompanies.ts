import rawCsv from '../../companies.csv?raw';
import { parseCompaniesCsv } from '../lib/parseCsv';
import { buildCompanyIndex, type CompanySearchIndex } from '../lib/search';

let cachedIndex: CompanySearchIndex | null = null;

export function getCompanySearchIndex(): CompanySearchIndex {
  if (!cachedIndex) {
    const companies = parseCompaniesCsv(rawCsv);
    cachedIndex = buildCompanyIndex(companies);
  }
  return cachedIndex;
}
