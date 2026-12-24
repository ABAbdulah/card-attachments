import type { Subscription } from '../../api/types';
import { todayIso } from '../../lib/format';
import { monthOf } from '../../lib/schedule';

export type Sort = 'next' | 'price' | 'category';
type Group = { title: string; total?: number; items: Subscription[] };

export const monthlyOf = (subs: Subscription[]) =>
  subs.reduce((sum, s) => sum + s.cost.monthly, 0);

const byNext = (a: Subscription, b: Subscription) =>
  (a.nextRenewal ?? '9').localeCompare(b.nextRenewal ?? '9');

/** Splits the active list the way the user chose to read it. */
export function groupSubscriptions(
  subs: Subscription[],
  sort: Sort,
  today = todayIso(),
): Group[] {
  if (sort === 'price')
    return [
      {
        title: 'Most expensive first',
        items: [...subs].sort((a, b) => b.cost.monthly - a.cost.monthly),
      },
    ];
  if (sort === 'next') {
    const sorted = [...subs].sort(byNext);
    const isNow = (s: Subscription) =>
      !!s.nextRenewal && monthOf(s.nextRenewal) === monthOf(today);
    return [
      { title: 'This month', items: sorted.filter(isNow) },
      { title: 'Later', items: sorted.filter(s => !isNow(s)) },
    ].filter(g => g.items.length);
  }
  const groups = new Map<string, Subscription[]>();
  for (const s of subs) {
    const key = s.category ?? 'Other';
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return [...groups]
    .map(([title, items]) => ({
      title,
      items: [...items].sort(byNext),
      total: monthlyOf(items),
    }))
    .sort((a, b) => b.total - a.total);
}
