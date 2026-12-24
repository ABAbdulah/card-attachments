import type { Subscription } from '../api/types';
import { addDays, addMonths, todayIso, type Cadence } from './format';

const STEP_MONTHS: Partial<Record<Cadence, number>> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  YEARLY: 12,
};

/** How many charges per month each cadence produces. */
export const PER_MONTH: Record<Cadence, number> = {
  WEEKLY: 52 / 12,
  MONTHLY: 1,
  QUARTERLY: 1 / 3,
  YEARLY: 1 / 12,
};

/** The k-th charge from the anchor. Steps from the anchor, so a plan billed on the 31st never drifts. */
function chargeAt(anchor: string, cadence: Cadence, k: number): string {
  const months = STEP_MONTHS[cadence];
  return months === undefined
    ? addDays(anchor, 7 * k)
    : addMonths(anchor, months * k);
}

/** Every charge date within [from, to]. Same rule as the API's schedule.ts. */
export function datesBetween(
  anchor: string,
  cadence: Cadence,
  from: string,
  to: string,
): string[] {
  let k = 0;
  while (chargeAt(anchor, cadence, k - 1) >= from) k--;
  while (chargeAt(anchor, cadence, k) < from) k++;
  const dates: string[] = [];
  for (; chargeAt(anchor, cadence, k) <= to; k++)
    dates.push(chargeAt(anchor, cadence, k));
  return dates;
}

/**
 * nextRenewal is already clamped to short months. The last real charge keeps the
 * true billing day, so prefer it when both lie on the same cycle.
 */
function anchorOf(s: Subscription): string | null {
  if (!s.nextRenewal) return null;
  if (s.lastChargedAt) {
    const last = s.lastChargedAt.slice(0, 10);
    if (datesBetween(last, s.cadence, s.nextRenewal, s.nextRenewal).length)
      return last;
  }
  return s.nextRenewal;
}

export type Charge = {
  subscription: Subscription;
  date: string;
  amount: number;
  /** The day a free trial turns into a paid plan. */
  trialEnd: boolean;
};

/**
 * Charges expected within [from, to], earliest first. Nothing is charged before
 * a trial ends. A cancelled subscription keeps the charges before that day, so
 * "paid this month" does not drop when one is cancelled.
 */
export function chargesBetween(
  subscriptions: Subscription[],
  from: string,
  to: string,
): Charge[] {
  const charges: Charge[] = [];
  for (const s of subscriptions) {
    const cancelled = s.status === 'CANCELLED';
    const anchor = cancelled ? s.lastChargedAt?.slice(0, 10) : anchorOf(s);
    if (!anchor) continue;
    for (const date of datesBetween(anchor, s.cadence, from, to)) {
      if (s.trialEndsAt && date < s.trialEndsAt) continue;
      if (cancelled && date >= (s.cancelledAt ?? '').slice(0, 10)) continue;
      charges.push({
        subscription: s,
        date,
        amount: s.cost.perCharge,
        trialEnd: date === s.trialEndsAt,
      });
    }
  }
  return charges.sort(
    (a, b) => a.date.localeCompare(b.date) || b.amount - a.amount,
  );
}

export const sumOf = (charges: Charge[]) =>
  charges.reduce((sum, c) => sum + c.amount, 0);

/** "2026-12" for a date. */
export const monthOf = (iso: string) => iso.slice(0, 7);

export function shiftMonth(month: string, by: number): string {
  return monthOf(addMonths(`${month}-01`, by));
}

export function monthRange(month: string): { from: string; to: string } {
  const from = `${month}-01`;
  return { from, to: addDays(addMonths(from, 1), -1) };
}

/** This month's charges, split into already due and still to come. */
export function splitMonth(charges: Charge[], today = todayIso()) {
  return {
    paid: charges.filter(c => c.date < today),
    left: charges.filter(c => c.date >= today),
  };
}
