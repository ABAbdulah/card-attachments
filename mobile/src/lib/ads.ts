import { Platform } from 'react-native';
import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  MaxAdContentRating,
  TestIds,
} from 'react-native-google-mobile-ads';
import { adUnits } from '../../app.json';

/**
 * The real ids live in app.json and are written there by scripts/play_release.py.
 * Development builds always use Google's test ads: tapping your own real ads can
 * get the AdMob account suspended.
 */
export const BANNER_UNIT_ID = __DEV__ ? TestIds.BANNER : adUnits.androidBanner;

export const adsSupported = Platform.OS === 'android' && BANNER_UNIT_ID !== '';

let starting: Promise<boolean> | null = null;

/**
 * Asks for ad consent where the law requires it (for example in Europe), then starts
 * the ads SDK. Resolves to false when ads may not be requested.
 */
export function startAds(): Promise<boolean> {
  starting ??= (async () => {
    // A failed consent refresh is fine: the answer saved earlier still applies.
    await AdsConsent.gatherConsent().catch(() => undefined);
    const { canRequestAds } = await AdsConsent.getConsentInfo();
    if (!canRequestAds) {
      starting = null;
      return false;
    }
    // Google Play wants ads that fit the app's own age rating, and CardSweep is for everyone.
    await mobileAds().setRequestConfiguration({
      maxAdContentRating: MaxAdContentRating.G,
    });
    await mobileAds().initialize();
    return true;
  })().catch(() => {
    starting = null;
    return false;
  });
  return starting;
}

/** True where users must be able to change their ad consent later. */
export async function adPrivacyOptionsRequired(): Promise<boolean> {
  if (!adsSupported) return false;
  const info = await AdsConsent.getConsentInfo();
  return (
    info.privacyOptionsRequirementStatus ===
    AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
  );
}

export const showAdPrivacyOptions = () => AdsConsent.showPrivacyOptionsForm();
