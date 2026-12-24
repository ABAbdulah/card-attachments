import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import {
  AdEventType,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import { adUnits } from '../../app.json';
import { useMe } from '../api/queries';
import { startAds } from './ads';

const INTERSTITIAL_ID = __DEV__
  ? TestIds.INTERSTITIAL
  : adUnits.androidInterstitial;
const REWARDED_ID = __DEV__ ? TestIds.REWARDED : adUnits.androidRewarded;

/** Full-screen ads are at least this far apart, so free users are not driven away. */
const MIN_GAP_MS = 3 * 60_000;
/** Google stops paying for an ad shown more than an hour after it loaded. */
const MAX_AGE_MS = 55 * 60_000;
const REWARDED_LOAD_TIMEOUT_MS = 15_000;

let ready: { ad: InterstitialAd; loadedAt: number } | null = null;
let loading = false;
let lastClosedAt = 0;

async function preloadInterstitial() {
  if (ready && Date.now() - ready.loadedAt > MAX_AGE_MS) {
    ready.ad.destroy();
    ready = null;
  }
  if (ready || loading) return;
  loading = true;
  if (!(await startAds())) {
    loading = false;
    return;
  }
  const ad = InterstitialAd.createForAdRequest(INTERSTITIAL_ID);
  ad.addAdEventListener(AdEventType.LOADED, () => {
    loading = false;
    ready = { ad, loadedAt: Date.now() };
  });
  ad.addAdEventListener(AdEventType.ERROR, () => {
    loading = false;
    if (ready?.ad !== ad) ad.destroy();
  });
  ad.load();
}

/** Resolves when the ad is closed, or at once when there is none: it never blocks the user. */
async function showInterstitial(): Promise<void> {
  const current = ready;
  if (
    !current ||
    Date.now() - lastClosedAt < MIN_GAP_MS ||
    Date.now() - current.loadedAt > MAX_AGE_MS
  )
    return;
  ready = null;
  await new Promise<void>(resolve => {
    current.ad.addAdEventListener(AdEventType.CLOSED, () => {
      lastClosedAt = Date.now();
      resolve();
    });
    current.ad.addAdEventListener(AdEventType.ERROR, () => resolve());
    current.ad.show().catch(() => resolve());
  });
  current.ad.destroy();
}

/**
 * Full-screen ad for free accounts. Call the returned function only when the user has
 * just finished something (a scan, a form). Google bans ads that interrupt: on a
 * timer, on every few taps, or when switching tabs.
 */
export function useInterstitial(): () => Promise<void> {
  const free = useMe().data?.user.plan === 'FREE';
  const enabled = free && Platform.OS === 'android' && INTERSTITIAL_ID !== '';

  useEffect(() => {
    if (enabled) preloadInterstitial();
  }, [enabled]);

  return useCallback(
    () => (enabled ? showInterstitial() : Promise.resolve()),
    [enabled],
  );
}

export const rewardedAdsSupported =
  Platform.OS === 'android' && REWARDED_ID !== '';

/**
 * Plays a reward video. Call it only from a button that says what the user gets:
 * Google requires the user to choose to watch.
 */
export async function watchRewardedAd(): Promise<
  'earned' | 'skipped' | 'unavailable'
> {
  if (!rewardedAdsSupported || !(await startAds())) return 'unavailable';
  const ad = RewardedAd.createForAdRequest(REWARDED_ID);
  const result = await new Promise<'earned' | 'skipped' | 'unavailable'>(
    resolve => {
      let earned = false;
      const timeout = setTimeout(
        () => resolve('unavailable'),
        REWARDED_LOAD_TIMEOUT_MS,
      );
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
        clearTimeout(timeout);
        ad.show().catch(() => resolve('unavailable'));
      });
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      });
      ad.addAdEventListener(AdEventType.CLOSED, () => {
        lastClosedAt = Date.now();
        resolve(earned ? 'earned' : 'skipped');
      });
      ad.addAdEventListener(AdEventType.ERROR, () => {
        clearTimeout(timeout);
        resolve('unavailable');
      });
      ad.load();
    },
  );
  ad.destroy();
  return result;
}
