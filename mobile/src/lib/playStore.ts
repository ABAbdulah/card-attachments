import { Linking, NativeModules } from 'react-native';
import { todayIso } from './format';
import { getPrefs, setPrefs, type Prefs } from './prefs';

type PlayStoreModule = {
  versionName: string;
  versionCode: number;
  hasUpdate(): Promise<boolean>;
  startUpdate(): Promise<boolean>;
  askForRating(): void;
};

/** Android only (PlayStoreModule.kt). */
const playStore = NativeModules.PlayStore as PlayStoreModule | undefined;

export const appVersion = playStore
  ? `${playStore.versionName} (${playStore.versionCode})`
  : '1.0';

/** True when Google Play has a newer version for this phone. False when it cannot tell. */
export const hasUpdate = async () =>
  playStore ? playStore.hasUpdate().catch(() => false) : false;

const LISTING = 'details?id=com.appletto.cardsweep';

export const openListing = () =>
  Linking.openURL(`market://${LISTING}`).catch(() =>
    Linking.openURL(`https://play.google.com/store/apps/${LISTING}`),
  );

/** Google Play's full-screen update, or its page for the app when that does not open. */
export async function startUpdate(): Promise<void> {
  if (!(await playStore?.startUpdate().catch(() => false))) await openListing();
}

const DAYS_BEFORE_RATING = 3;
const RATING_GAP_MS = 30 * 24 * 60 * 60_000;

/** Once for each version, a month apart, and only to someone who has used the app enough to judge it. */
export function ratingDue(
  prefs: Pick<Prefs, 'daysUsed' | 'ratedVersion' | 'ratedAt'>,
  version: number,
  now: number,
) {
  return (
    prefs.daysUsed >= DAYS_BEFORE_RATING &&
    prefs.ratedVersion < version &&
    now - prefs.ratedAt >= RATING_GAP_MS
  );
}

/** Notes that the app was used today. */
export async function countDay(today = todayIso()) {
  const { daysUsed, lastDay } = await getPrefs();
  if (lastDay !== today)
    await setPrefs({ daysUsed: daysUsed + 1, lastDay: today });
}

/**
 * Google does not allow a question such as "Do you like the app?" first, and shows its
 * window only a few times a year. So call this at a good moment, never from a button.
 */
export async function askForRating() {
  if (!playStore) return;
  const now = Date.now();
  if (!ratingDue(await getPrefs(), playStore.versionCode, now)) return;
  await setPrefs({ ratedVersion: playStore.versionCode, ratedAt: now });
  playStore.askForRating();
}
