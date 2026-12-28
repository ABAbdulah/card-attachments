import * as Keychain from 'react-native-keychain';

const PREFS = 'subtrack.prefs';

export type Prefs = {
  reminders: boolean;
  /** How many days before a charge to notify. 0 is the day itself. */
  reminderDays: number[];
  checklistDismissed: boolean;
  /** How Home shows the next charges. */
  homeView: 'list' | 'calendar';
  /** True while the currency is our guess, so the first statement may correct it. */
  currencyGuessed: boolean;
  /** Light or dark, or 'auto' to follow the phone. */
  appearance: 'auto' | 'light' | 'dark';
  /** On how many different days the app was used, and the last one. */
  daysUsed: number;
  lastDay: string;
  /** App version (version code) and time of the last request for a rating. */
  ratedVersion: number;
  ratedAt: number;
};

const DEFAULT_PREFS: Prefs = {
  reminders: true,
  reminderDays: [7, 1],
  checklistDismissed: false,
  homeView: 'list',
  currencyGuessed: false,
  appearance: 'auto',
  daysUsed: 0,
  lastDay: '',
  ratedVersion: 0,
  ratedAt: 0,
};

export async function getPrefs(): Promise<Prefs> {
  try {
    const stored = await Keychain.getGenericPassword({ service: PREFS });
    if (stored)
      return {
        ...DEFAULT_PREFS,
        ...(JSON.parse(stored.password) as Partial<Prefs>),
      };
  } catch {
    // fall through to defaults
  }
  return DEFAULT_PREFS;
}

let lastWrite: Promise<unknown> = Promise.resolve();

/** One write at a time: each reads what is stored first, so two together would lose one. */
export function setPrefs(patch: Partial<Prefs>): Promise<Prefs> {
  const write = lastWrite.then(async () => {
    const next = { ...(await getPrefs()), ...patch };
    await Keychain.setGenericPassword('prefs', JSON.stringify(next), {
      service: PREFS,
    });
    return next;
  });
  lastWrite = write.catch(() => undefined);
  return write;
}
