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
};

const DEFAULT_PREFS: Prefs = {
  reminders: true,
  reminderDays: [7, 1],
  checklistDismissed: false,
  homeView: 'list',
  currencyGuessed: false,
  appearance: 'auto',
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

export async function setPrefs(patch: Partial<Prefs>) {
  const next = { ...(await getPrefs()), ...patch };
  await Keychain.setGenericPassword('prefs', JSON.stringify(next), {
    service: PREFS,
  });
  return next;
}
