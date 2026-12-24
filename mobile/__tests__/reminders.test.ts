import { guessCurrency } from '../src/lib/region';
import {
  planReminders,
  reminderPhrase,
  trialReminderDays,
} from '../src/lib/reminders';
import { subscription } from '../test-support/subscription';

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {},
  AuthorizationStatus: { AUTHORIZED: 1 },
  EventType: { PRESS: 1 },
  TriggerType: { TIMESTAMP: 0 },
}));
jest.mock('react-native-keychain', () => ({}));

/** Noon on 24 December 2026, on the phone's own clock. */
const now = new Date(2026, 11, 24, 12);
const plan = (
  patch: Parameters<typeof subscription>[0],
  days: number[],
  at = now,
) =>
  planReminders([subscription(patch)], 'PKR', days, at).map(r => {
    const when = new Date(r.timestamp);
    return `${when.getMonth() + 1}/${when.getDate()} ${when.getHours()}h ${
      r.title
    }`;
  });

describe('planReminders', () => {
  it('reminds a week and a day before every charge ahead', () => {
    expect(plan({ nextRenewal: '2027-01-10' }, [7, 1]).slice(0, 4)).toEqual([
      '1/3 10h Netflix renews in a week',
      '1/9 10h Netflix renews tomorrow',
      '2/3 10h Netflix renews in a week',
      '2/9 10h Netflix renews tomorrow',
    ]);
  });

  it('skips a reminder whose time has already passed', () => {
    expect(plan({ nextRenewal: '2026-12-25' }, [1])[0]).toBe(
      '1/24 10h Netflix renews tomorrow',
    );
    const morning = new Date(2026, 11, 24, 9);
    expect(plan({ nextRenewal: '2026-12-25' }, [1], morning)[0]).toBe(
      '12/24 10h Netflix renews tomorrow',
    );
  });

  it('gives a free trial at least a day to cancel, even on "same day"', () => {
    expect(
      plan({ nextRenewal: '2027-01-02', trialEndsAt: '2027-01-02' }, [0])[0],
    ).toBe('1/1 10h Netflix free trial ends tomorrow');
  });

  it('does not send a week’s notice for a weekly charge', () => {
    expect(
      plan({ cadence: 'WEEKLY', nextRenewal: '2027-01-01' }, [7]),
    ).toEqual([]);
  });

  it('plans a yearly charge that is still months away', () => {
    expect(
      plan({ cadence: 'YEARLY', nextRenewal: '2027-10-05' }, [7]),
    ).toEqual(['9/28 10h Netflix renews in a week']);
  });

  it('ignores cancelled subscriptions and ones without a date', () => {
    expect(plan({ status: 'CANCELLED' }, [1])).toEqual([]);
    expect(plan({ nextRenewal: null }, [1])).toEqual([]);
  });

  it('stays under the 64 that iOS keeps, with a different id for each', () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      subscription({ id: `s${i}` }),
    );
    const planned = planReminders(many, 'PKR', [7, 3, 1, 0], now);
    expect(planned).toHaveLength(60);
    expect(new Set(planned.map(r => r.id)).size).toBe(60);
  });
});

it('says the chosen days in words', () => {
  expect(reminderPhrase([1, 7])).toBe('a week and a day before');
  expect(reminderPhrase([3])).toBe('3 days before');
  expect(reminderPhrase([0, 3])).toBe('3 days before and on the day');
  expect(reminderPhrase([0])).toBe('on the day');
  expect(trialReminderDays([0])).toEqual([1]);
  expect(trialReminderDays([7, 0])).toEqual([7]);
});

it('guesses the currency from the time zone', () => {
  expect(guessCurrency('Asia/Karachi')).toBe('PKR');
  expect(guessCurrency('Asia/Dubai')).toBe('AED');
  expect(guessCurrency('Europe/Berlin')).toBe('EUR');
  expect(guessCurrency('America/New_York')).toBe('USD');
  expect(guessCurrency('Asia/Tokyo')).toBe('USD');
});
