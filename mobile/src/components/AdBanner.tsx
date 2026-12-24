import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { useMe } from '../api/queries';
import { adsSupported, BANNER_UNIT_ID, startAds } from '../lib/ads';
import { useTheme } from '../theme';

/** Banner for free accounts. Takes no space for Pro, or until an ad has loaded. */
export function AdBanner() {
  const { colors, spacing } = useTheme();
  const me = useMe();
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const show = adsSupported && me.data?.user.plan === 'FREE';

  useEffect(() => {
    if (!show) return;
    let mounted = true;
    startAds().then(ok => {
      if (mounted) setReady(ok);
    });
    return () => {
      mounted = false;
    };
  }, [show]);

  if (!show || !ready) return null;
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          // Space between the ad and the tabs prevents accidental taps.
          paddingVertical: loaded ? spacing.sm : 0,
          borderTopWidth: loaded ? StyleSheet.hairlineWidth : 0,
        },
      ]}
    >
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={BannerAdSize.BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setLoaded(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { alignItems: 'center' },
});
