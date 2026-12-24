import notifee, {
  AuthorizationStatus,
  EventType,
  TriggerType,
  type Event,
} from '@notifee/react-native';
import type { Subscription } from '../api/types';
import { addDays, formatMoney, todayIso } from './format';
import { getPrefs } from './prefs';
import { chargesBetween } from './schedule';

const CHANNEL = 'renewals';
/** Reminders arrive at 10 in the morning. */
const HOUR = 10;
/** Later charges are planned too, so reminders keep coming if the app stays closed for weeks. */
const PLAN_AHEAD_DAYS = 75;
/** iOS keeps at most 64 planned notifications. */
const MAX_PLANNED = 60;

/** The choices in Settings, longest notice first. */
export const REMINDER_CHOICES: { days: number; label: string }[] = [
  { days: 7, label: 'A week' },
  { days: 3, label: '3 days' },
  { days: 1, label: 'A day' },
  { days: 0, label: 'Same day' },
];

const NOTICE: Record<number, string> = { 7: 'a week', 1: 'a day' };

/** "a week and a day before", "3 days before and on the day". */
export function reminderPhrase(days: number[]): string {
  const before = [...days]
    .filter(d => d > 0)
    .sort((a, b) => b - a)
    .map(d => NOTICE[d] ?? `${d} days`);
  const list =
    before.length > 1
      ? `${before.slice(0, -1).join(', ')} and ${before[before.length - 1]}`
      : before[0];
  const sameDay = days.includes(0);
  if (!list) return sameDay ? 'on the day' : 'never';
  return `${list} before${sameDay ? ' and on the day' : ''}`;
}

/** A trial needs notice while it can still be cancelled for free, so "same day" alone is not enough. */
export function trialReminderDays(days: number[]): number[] {
  const early = days.filter(d => d > 0);
  return early.length ? early : [1];
}

export type PlannedReminder = {
  id: string;
  subscriptionId: string;
  title: string;
  body: string;
  timestamp: number;
};

function whenPhrase(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return days === 7 ? 'in a week' : `in ${days} days`;
}

/** Every reminder to schedule, soonest first. Pure, so it can be tested without a phone. */
export function planReminders(
  subscriptions: Subscription[],
  currency: string,
  days: number[],
  now = new Date(),
): PlannedReminder[] {
  const today = todayIso(now);
  const planned: PlannedReminder[] = [];

  for (const s of subscriptions) {
    if (s.status !== 'ACTIVE' || !s.nextRenewal) continue;
    const last = addDays(today, PLAN_AHEAD_DAYS);
    // The next charge always counts, even when a yearly plan renews months from now.
    const charges = chargesBetween(
      [s],
      today,
      s.nextRenewal > last ? s.nextRenewal : last,
    );
    const price = formatMoney(s.cost.perCharge, currency);

    for (const charge of charges) {
      for (const before of charge.trialEnd ? trialReminderDays(days) : days) {
        // A week before a weekly charge is the day of the previous one.
        if (s.cadence === 'WEEKLY' && before >= 7 && !charge.trialEnd) continue;
        const [y, m, d] = charge.date.split('-').map(Number) as [
          number,
          number,
          number,
        ];
        const timestamp = new Date(y, m - 1, d - before, HOUR).getTime();
        if (timestamp <= now.getTime()) continue;
        planned.push({
          id: `renewal-${s.id}-${charge.date}-${before}`,
          subscriptionId: s.id,
          title: charge.trialEnd
            ? `${s.name} free trial ends ${whenPhrase(before)}`
            : before === 0
            ? `${s.name} charges today`
            : `${s.name} renews ${whenPhrase(before)}`,
          body: charge.trialEnd
            ? `It becomes a paid plan of about ${price}. Cancel before then if you don’t want it.`
            : before === 0
            ? `About ${price} will be charged.`
            : `About ${price} will be charged. Cancel now if you no longer use it.`,
          timestamp,
        });
      }
    }
  }
  return planned
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(0, MAX_PLANNED);
}

/** Whether reminders are on in the app and allowed by the phone. */
export async function remindersActive(): Promise<boolean> {
  try {
    const [prefs, settings] = await Promise.all([
      getPrefs(),
      notifee.getNotificationSettings(),
    ]);
    return (
      prefs.reminders &&
      settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED
    );
  } catch {
    return false;
  }
}

/** Asks for notification permission. Returns whether reminders can be shown. */
export async function enableReminders(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}

let queue: Promise<void> = Promise.resolve();

/**
 * Replaces every planned reminder with ones that match the list and the chosen
 * days. Runs on the device, so it needs no push server. Calls run one at a time,
 * so an old list cannot overwrite a newer one.
 */
export function syncReminders(
  subscriptions: Subscription[],
  currency: string,
): Promise<void> {
  queue = queue.then(() => schedule(subscriptions, currency)).catch(() => {
    // Reminders are a convenience: never break the app over them.
  });
  return queue;
}

async function schedule(subscriptions: Subscription[], currency: string) {
  const prefs = await getPrefs();
  await notifee.cancelTriggerNotifications();
  if (!prefs.reminders) return;
  const settings = await notifee.getNotificationSettings();
  if (settings.authorizationStatus < AuthorizationStatus.AUTHORIZED) return;

  await notifee.createChannel({ id: CHANNEL, name: 'Renewal reminders' });
  for (const r of planReminders(subscriptions, currency, prefs.reminderDays)) {
    await notifee.createTriggerNotification(
      {
        id: r.id,
        title: r.title,
        body: r.body,
        data: { subscriptionId: r.subscriptionId },
        android: {
          channelId: CHANNEL,
          pressAction: { id: 'default' },
          smallIcon: 'ic_notification',
        },
      },
      { type: TriggerType.TIMESTAMP, timestamp: r.timestamp },
    );
  }
}

/** The subscription whose reminder was tapped while the app was in the background. */
let tapped: string | null = null;

function subscriptionOf({ type, detail }: Event): string | null {
  const id = detail.notification?.data?.subscriptionId;
  return type === EventType.PRESS && typeof id === 'string' ? id : null;
}

/** Register once, outside React: Android delivers background taps before any screen exists. */
export function listenForBackgroundTaps() {
  notifee.onBackgroundEvent(async event => {
    tapped = subscriptionOf(event) ?? tapped;
  });
}

/** The reminder that opened the app, if any. Returns each tap only once. */
export async function takeTappedReminder(): Promise<string | null> {
  const id = tapped;
  tapped = null;
  if (id) return id;
  const initial = await notifee.getInitialNotification().catch(() => null);
  const fromStart = initial?.notification.data?.subscriptionId;
  return typeof fromStart === 'string' ? fromStart : null;
}

/** Calls back when a reminder is tapped while the app is open. */
export const onReminderTap = (open: (subscriptionId: string) => void) =>
  notifee.onForegroundEvent(event => {
    const id = subscriptionOf(event);
    if (id) open(id);
  });
