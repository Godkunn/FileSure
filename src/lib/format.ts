const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const INR_EXACT_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const CRORE = 10_000_000;
const LAKH = 100_000;
// Prevents ₹99,99,500–₹99,99,999 from rounding up to "₹100 L" instead of "₹1 Cr".
const CRORE_ROUNDING_THRESHOLD = 9_999_500;

export function formatExactInr(amountInr: number): string {
  if (!Number.isFinite(amountInr) || amountInr < 0) {
    return '—';
  }
  return INR_EXACT_FORMATTER.format(Math.round(amountInr));
}

export function formatIndianCapital(amountInr: number): string {
  if (!Number.isFinite(amountInr) || amountInr < 0) {
    return '—';
  }

  if (amountInr >= CRORE_ROUNDING_THRESHOLD) {
    const cr = (amountInr / CRORE).toFixed(2);
    const trimmed = cr.endsWith('.00') ? cr.slice(0, -3) : cr;
    return `₹${trimmed} Cr`;
  }

  if (amountInr >= LAKH) {
    const lakhs = (amountInr / LAKH).toFixed(2).replace(/\.?0+$/, '');
    return `₹${lakhs} L`;
  }

  return formatExactInr(amountInr);
}

export function formatIncorporatedDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return isoDate;
  }

  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = match[3];
  const month = MONTHS[monthIdx];

  if (!month) {
    return isoDate;
  }

  return `${day} ${month} ${year}`;
}
