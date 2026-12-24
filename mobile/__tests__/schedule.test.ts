import {
  chargesBetween,
  datesBetween,
  monthRange,
  shiftMonth,
  splitMonth,
  sumOf,
} from '../src/lib/schedule';
import { groupSubscriptions } from '../src/features/subscriptions/groupSubscriptions';
import { subscription } from '../test-support/subscription';

describe('datesBetween', () => {
  it('keeps the billing day after a short month', () => {
    expect(
      datesBetween('2027-01-31', 'MONTHLY', '2027-01-01', '2027-04-30'),
    ).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  });

  it('looks back from the anchor as well as forward', () => {
    expect(
      datesBetween('2027-01-20', 'WEEKLY', '2027-01-01', '2027-01-31'),
    ).toEqual(['2027-01-06', '2027-01-13', '2027-01-20', '2027-01-27']);
  });

  it('finds a yearly plan only in its own month', () => {
    expect(
      datesBetween('2027-03-05', 'YEARLY', '2027-02-01', '2027-02-28'),
    ).toEqual([]);
    expect(
      datesBetween('2027-03-05', 'YEARLY', '2028-03-01', '2028-03-31'),
    ).toEqual(['2028-03-05']);
  });
});

describe('chargesBetween', () => {
  const december = monthRange('2026-12');

  it('puts this month into paid and still to pay', () => {
    const charges = chargesBetween(
      [
        subscription({ id: 'early', nextRenewal: '2027-01-05' }),
        subscription({ id: 'today', nextRenewal: '2026-12-24' }),
        subscription({ id: 'late', nextRenewal: '2026-12-28' }),
      ],
      december.from,
      december.to,
    );
    const { paid, left } = splitMonth(charges, '2026-12-24');
    expect(paid.map(c => c.subscription.id)).toEqual(['early']);
    expect(left.map(c => c.subscription.id)).toEqual(['today', 'late']);
    expect(sumOf(paid) + sumOf(left)).toBe(3000);
  });

  it('charges nothing before a free trial ends, and nothing once cancelled', () => {
    const subs = [
      subscription({
        id: 'trial',
        nextRenewal: '2027-01-02',
        trialEndsAt: '2027-01-02',
      }),
      subscription({ id: 'gone', status: 'CANCELLED' }),
      subscription({ id: 'no-date', nextRenewal: null }),
    ];
    expect(chargesBetween(subs, december.from, december.to)).toEqual([]);
    const january = monthRange('2027-01');
    expect(chargesBetween(subs, january.from, january.to)).toMatchObject([
      { subscription: { id: 'trial' }, date: '2027-01-02', trialEnd: true },
    ]);
  });

  it('keeps what a cancelled one charged before that day', () => {
    const gone = subscription({
      status: 'CANCELLED',
      nextRenewal: null,
      lastChargedAt: '2026-11-02T00:00:00.000Z',
      cancelledAt: '2026-12-24T08:00:00.000Z',
    });
    const dates = (from: string, to: string) =>
      chargesBetween([gone], from, to).map(c => c.date);
    expect(dates(december.from, december.to)).toEqual(['2026-12-02']);
    expect(dates('2027-01-01', '2027-01-31')).toEqual([]);
  });

  it('uses the last real charge for the billing day', () => {
    const sub = subscription({
      lastChargedAt: '2027-01-31T00:00:00.000Z',
      nextRenewal: '2027-02-28',
    });
    expect(
      chargesBetween([sub], '2027-03-01', '2027-03-31').map(c => c.date),
    ).toEqual(['2027-03-31']);
  });
});

it('moves between months across a new year', () => {
  expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  expect(shiftMonth('2027-01', -1)).toBe('2026-12');
  expect(monthRange('2028-02')).toEqual({
    from: '2028-02-01',
    to: '2028-02-29',
  });
});

describe('groupSubscriptions', () => {
  const cost = (monthly: number) => ({
    perCharge: monthly,
    monthly,
    yearly: monthly * 12,
    basis: 'actual' as const,
  });
  const subs = [
    subscription({
      id: 'a',
      category: 'Video',
      cost: cost(100),
      nextRenewal: '2027-01-04',
    }),
    subscription({
      id: 'b',
      category: 'AI tools',
      cost: cost(500),
      nextRenewal: '2026-12-26',
    }),
    subscription({
      id: 'c',
      category: 'Video',
      cost: cost(300),
      nextRenewal: '2026-12-30',
    }),
    subscription({
      id: 'd',
      category: null,
      cost: cost(50),
      nextRenewal: null,
    }),
  ];
  const shape = (sort: 'next' | 'price' | 'category') =>
    groupSubscriptions(subs, sort, '2026-12-24').map(g => [
      g.title,
      g.items.map(s => s.id).join(''),
      g.total,
    ]);

  it('by category: the most expensive group first, next charge first inside', () => {
    expect(shape('category')).toEqual([
      ['AI tools', 'b', 500],
      ['Video', 'ca', 400],
      ['Other', 'd', 50],
    ]);
  });

  it('by next charge: this month, then later, and no date at the end', () => {
    expect(shape('next')).toEqual([
      ['This month', 'bc', undefined],
      ['Later', 'ad', undefined],
    ]);
  });

  it('by price: one list', () => {
    expect(shape('price')).toEqual([['Most expensive first', 'bcad', undefined]]);
  });
});
