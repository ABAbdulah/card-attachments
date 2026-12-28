import { Linking, NativeModules } from 'react-native';
import {
  appVersion,
  askForRating,
  countDay,
  hasUpdate,
  ratingDue,
  startUpdate,
} from '../src/lib/playStore';
import { setPrefs, type Prefs } from '../src/lib/prefs';

const DAY = 24 * 60 * 60_000;
const NOW = Date.UTC(2026, 11, 28);

jest.mock('react-native', () => ({
  Linking: { openURL: jest.fn() },
  NativeModules: {
    PlayStore: {
      versionName: '1.0',
      versionCode: 4,
      hasUpdate: jest.fn(),
      startUpdate: jest.fn(),
      askForRating: jest.fn(),
    },
  },
}));

let mockStored: Partial<Prefs> = {};
jest.mock('react-native-keychain', () => ({
  getGenericPassword: async () => ({ password: JSON.stringify(mockStored) }),
  setGenericPassword: async (_: string, json: string) => {
    await new Promise(resolve => setTimeout(() => resolve(null), 5));
    mockStored = JSON.parse(json);
  },
}));

const play = NativeModules.PlayStore as Record<string, jest.Mock>;
const openURL = Linking.openURL as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockStored = {};
  openURL.mockResolvedValue(undefined);
});

describe('updates', () => {
  it('lets the app open when Google Play cannot be asked', async () => {
    play.hasUpdate.mockRejectedValueOnce(new Error('offline'));
    expect(await hasUpdate()).toBe(false);
    play.hasUpdate.mockResolvedValueOnce(true);
    expect(await hasUpdate()).toBe(true);
  });

  it('opens the Play page only when the full-screen update does not open', async () => {
    play.startUpdate.mockResolvedValueOnce(true);
    await startUpdate();
    expect(openURL).not.toHaveBeenCalled();

    play.startUpdate.mockResolvedValueOnce(false);
    await startUpdate();
    expect(openURL.mock.calls).toEqual([
      ['market://details?id=com.appletto.cardsweep'],
    ]);
  });

  it('falls back to the web page on a phone without Google Play', async () => {
    play.startUpdate.mockRejectedValueOnce(new Error('no Play'));
    openURL.mockRejectedValueOnce(new Error('no market app'));
    await startUpdate();
    expect(openURL).toHaveBeenLastCalledWith(
      'https://play.google.com/store/apps/details?id=com.appletto.cardsweep',
    );
  });

  it('shows the installed version', () => {
    expect(appVersion).toBe('1.0 (4)');
  });
});

describe('ratings', () => {
  const used = { daysUsed: 3, ratedVersion: 0, ratedAt: 0 };

  it('waits for the third day of use', () => {
    expect(ratingDue({ ...used, daysUsed: 2 }, 4, NOW)).toBe(false);
    expect(ratingDue(used, 4, NOW)).toBe(true);
  });

  it('asks once for each version, and not twice in a month', () => {
    const asked = { ...used, ratedVersion: 4, ratedAt: NOW };
    expect(ratingDue(asked, 4, NOW + 90 * DAY)).toBe(false);
    expect(ratingDue(asked, 5, NOW + 29 * DAY)).toBe(false);
    expect(ratingDue(asked, 5, NOW + 30 * DAY)).toBe(true);
  });

  it('counts a day once, then asks only once', async () => {
    for (const day of ['2026-12-01', '2026-12-01', '2026-12-05'])
      await countDay(day);
    await askForRating();
    expect(play.askForRating).not.toHaveBeenCalled();

    await countDay('2026-12-09');
    await askForRating();
    await askForRating();
    expect(play.askForRating).toHaveBeenCalledTimes(1);
  });

  it('keeps both changes when two are saved at the same moment', async () => {
    await Promise.all([
      setPrefs({ appearance: 'dark' }),
      setPrefs({ daysUsed: 7 }),
    ]);
    expect(mockStored).toMatchObject({ appearance: 'dark', daysUsed: 7 });
  });
});
