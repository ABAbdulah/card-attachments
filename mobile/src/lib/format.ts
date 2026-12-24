export type Cadence = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY';

/** Keeps "Rs" and its number on the same line. */
const NBSP = '\u00a0';

const SYMBOLS: Record<string, string> = {
  PKR: `Rs${NBSP}`,
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  BDT: '৳',
  TRY: '₺',
  NGN: '₦',
};

/**
 * Money for display. Large amounts drop the paisa/cents ("Rs 6,003"), small
 * ones keep two decimals ("$19.99") so a price is never shown wrong.
 */
export function formatMoney(
  amount: number,
  currency: string,
  options: { exact?: boolean } = {},
): string {
  const abs = Math.abs(amount);
  const whole = !options.exact && (abs >= 1000 || Number.isInteger(abs));
  const digits = whole ? 0 : 2;
  // Not toLocaleString: it takes about 5 ms a call on Android, and a screen shows dozens of prices.
  const number = abs.toFixed(digits).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const symbol = SYMBOLS[currency] ?? `${currency}${NBSP}`;
  return `${amount < 0 ? '-' : ''}${symbol}${number}`;
}

export const CADENCE_LABEL: Record<Cadence, string> = {
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
  QUARTERLY: 'Every 3 months',
  YEARLY: 'Yearly',
};

export const CADENCE_SHORT: Record<Cadence, string> = {
  WEEKLY: '/wk',
  MONTHLY: '/mo',
  QUARTERLY: '/qtr',
  YEARLY: '/yr',
};

/** Follows a price: "Rs 1,100 a month". */
export const CADENCE_EACH: Record<Cadence, string> = {
  WEEKLY: 'a week',
  MONTHLY: 'a month',
  QUARTERLY: 'every 3 months',
  YEARLY: 'a year',
};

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
];

const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** Sunday is 0. */
export function weekdayIndex(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).getDay();
}

/** "Fri" */
export const weekdayShort = (iso: string) =>
  WEEKDAYS[weekdayIndex(iso)]!.slice(0, 3);

/** "Friday 25 December" */
export function formatLongDay(iso: string): string {
  return `${WEEKDAYS[weekdayIndex(iso)]} ${Number(iso.slice(8, 10))} ${
    LONG_MONTHS[Number(iso.slice(5, 7)) - 1]
  }`;
}

/** "December" for "2026-12", or "June 2028" when the month alone could mean another year. */
export function monthName(month: string, now = new Date()): string {
  const name = LONG_MONTHS[Number(month.slice(5, 7)) - 1]!;
  const year = Number(month.slice(0, 4));
  const away =
    (year - now.getFullYear()) * 12 +
    Number(month.slice(5, 7)) -
    (now.getMonth() + 1);
  return Math.abs(away) < 6 || year === now.getFullYear()
    ? name
    : `${name} ${year}`;
}

/** "8 Dec", or "8 Dec 2025" when the month alone could mean another year. */
export function formatDay(iso: string, now = new Date()): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const label = `${d} ${MONTHS[m - 1]}`;
  const near = Math.abs(daysUntil(iso.slice(0, 10), now)) < 180;
  return near || y === now.getFullYear() ? label : `${label} ${y}`;
}

/**
 * Dates and amounts inside a sentence from the server, written like the rest of
 * the app: "PKR 1400 on 2026-12-09" becomes "Rs 1,400 on 9 Dec".
 */
export function readable(text: string, now = new Date()): string {
  return text
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, day => formatDay(day, now))
    .replace(/\b([A-Z]{3}) (\d[\d,]*(?:\.\d+)?)/g, (all, code, amount) =>
      SYMBOLS[code]
        ? formatMoney(Number(amount.replace(/,/g, '')), code)
        : all,
    );
}

export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return todayIso(new Date(y, m - 1, d + days));
}

export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const lastDay = new Date(y, m - 1 + months + 1, 0).getDate();
  return todayIso(new Date(y, m - 1 + months, Math.min(d, lastDay)));
}

export function daysUntil(iso: string, now = new Date()): number {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const target = new Date(y, m - 1, d).getTime();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  return Math.round((target - today) / 86_400_000);
}

/** "Today", "Tomorrow", "In 5 days", or a date. */
export function relativeDay(iso: string, now = new Date()): string {
  const days = daysUntil(iso, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1 && days < 14) return `In ${days} days`;
  if (days < 0 && days > -14) return `${-days} days ago`;
  return formatDay(iso, now);
}

export function isValidIsoDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

export function initials(name: string): string {
  const words = name
    .replace(/^google play:\s*/i, '')
    .split(/[\s.:-]+/)
    .filter(Boolean);
  const letters =
    words.length > 1
      ? words[0]![0]! + words[1]![0]!
      : (words[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}
