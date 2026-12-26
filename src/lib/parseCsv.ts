import {
  COMPANY_STATUSES,
  type Company,
  type CompanyStatus,
} from '../types/company';

const REQUIRED_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

const VALID_STATUS_SET = new Set<string>(COMPANY_STATUSES);

function parseCsvRows(input: string): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      if (text[i + 1] === '\n') {
        i++;
      }
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new Error('Malformed CSV: unterminated quoted field.');
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

export function parseCompaniesCsv(csvText: string): Company[] {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    throw new Error('CSV is empty.');
  }

  const headerRow = rows[0].map((h) => h.trim());
  const headerIndex = new Map<string, number>();
  headerRow.forEach((name, idx) => {
    headerIndex.set(name, idx);
  });

  for (const required of REQUIRED_HEADERS) {
    if (!headerIndex.has(required)) {
      throw new Error(`CSV is missing required column "${required}".`);
    }
  }

  const get = (row: string[], col: (typeof REQUIRED_HEADERS)[number]): string =>
    (row[headerIndex.get(col)!] ?? '').trim();

  const companies: Company[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const lineNum = i + 1;

    if (row.length !== headerRow.length) {
      throw new Error(
        `Malformed CSV row ${lineNum}: expected ${headerRow.length} columns, got ${row.length}.`
      );
    }

    const cin = get(row, 'company_number');
    const name = get(row, 'name');
    const oldNameRaw = get(row, 'old_name');
    const state = get(row, 'state');
    const incorporated = get(row, 'incorporated');
    const statusRaw = get(row, 'status');
    const capitalRaw = get(row, 'paid_up_capital_inr');

    if (!cin || !name || !state || !incorporated) {
      throw new Error(
        `Malformed CSV row ${lineNum}: required identifier or metadata field is empty.`
      );
    }

    if (!VALID_STATUS_SET.has(statusRaw)) {
      throw new Error(
        `Malformed CSV row ${lineNum}: unexpected status "${statusRaw}".`
      );
    }

    if (!/^\d+$/.test(capitalRaw)) {
      throw new Error(
        `Malformed CSV row ${lineNum}: invalid paid_up_capital_inr "${capitalRaw}".`
      );
    }

    const paidUpCapitalInr = Number(capitalRaw);
    if (!Number.isSafeInteger(paidUpCapitalInr) || paidUpCapitalInr < 0) {
      throw new Error(
        `Malformed CSV row ${lineNum}: paid_up_capital_inr out of safe integer range "${capitalRaw}".`
      );
    }

    companies.push({
      cin,
      name,
      oldName: oldNameRaw.length > 0 ? oldNameRaw : null,
      state,
      incorporated,
      status: statusRaw as CompanyStatus,
      paidUpCapitalInr,
    });
  }

  return companies;
}
