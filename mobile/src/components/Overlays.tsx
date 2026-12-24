import { Award, Check, CircleAlert, Info } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { Dimensions, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptics } from '../lib/haptics';
import { useUi } from '../store/ui';
import { useTheme } from '../theme';
import { confettiColors, motion } from '../theme/tokens';
import { Mascot } from './Mascot';
import { AppText } from './AppText';

/** Global toast, shown above everything for 3.5 seconds. */
export function ToastHost() {
  const toast = useUi(s => s.toast);
  const hide = useUi(s => s.hideToast);
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, 3500);
    return () => clearTimeout(timer);
  }, [toast, hide]);

  if (!toast) return null;
  const Icon =
    toast.tone === 'error'
      ? CircleAlert
      : toast.tone === 'success'
      ? Check
      : Info;
  const tint =
    toast.tone === 'error'
      ? colors.danger
      : toast.tone === 'success'
      ? colors.success
      : colors.link;

  return (
    <Animated.View
      key={toast.id}
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(160)}
      pointerEvents="box-none"
      style={[
        styles.toastWrap,
        { top: insets.top + spacing.sm, paddingHorizontal: spacing.lg },
      ]}
    >
      <Pressable
        onPress={hide}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[
          styles.toast,
          {
            backgroundColor: colors.surfaceRaised,
            borderColor: colors.border,
            borderRadius: radius.lg,
            padding: spacing.md,
            gap: spacing.md,
          },
        ]}
      >
        <Icon color={tint} size={20} />
        <AppText variant="label" style={styles.flex}>
          {toast.message}
        </AppText>
      </Pressable>
    </Animated.View>
  );
}

const CONFETTI_COUNT = 40;

/** One piece of a burst: thrown up and out from behind the card, then falls and fades. */
function ConfettiPiece({ index }: { index: number }) {
  const { width, height } = Dimensions.get('window');
  const seed = useMemo(
    () => ({
      x: (Math.random() - 0.5) * width * 1.5,
      lift: height * (0.45 + Math.random() * 0.55),
      fall: height * (1.2 + Math.random() * 0.4),
      delay: Math.random() * 120,
      rotate: Math.random() * 1080 - 540,
      size: 6 + Math.random() * 6,
      color: confettiColors[index % confettiColors.length],
    }),
    [index, width, height],
  );
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      seed.delay,
      withTiming(1, { duration: 2000, easing: Easing.linear }),
    );
  }, [seed.delay, t]);

  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : Math.min(1, (1 - t.value) * 4),
    transform: [
      // Sideways speed fades like air drag; lift and fall make the arc.
      { translateX: seed.x * (1 - (1 - t.value) ** 2) },
      {
        translateY: -seed.lift * 1.6 * t.value + seed.fall * t.value * t.value,
      },
      { rotate: `${seed.rotate * t.value}deg` },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.confetti,
        {
          left: width / 2,
          top: height / 2,
          width: seed.size,
          height: seed.size * 1.6,
          backgroundColor: seed.color,
        },
        style,
      ]}
    />
  );
}

/**
 * Short celebration after a reward: confetti, "+XP" and any new badge.
 * Never covers financial information for long: it closes itself after 2.6 s.
 */
export function CelebrationHost() {
  const celebration = useUi(s => s.celebration);
  const end = useUi(s => s.endCelebration);
  const reduced = useReducedMotion();
  const { colors, radius, spacing } = useTheme();

  useEffect(() => {
    if (!celebration) return;
    haptics.success();
    const timer = setTimeout(end, 2600);
    return () => clearTimeout(timer);
  }, [celebration, end]);

  if (!celebration) return null;
  const { rewards } = celebration;

  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(200)}
      style={[
        StyleSheet.absoluteFill,
        styles.center,
        { backgroundColor: colors.scrim },
      ]}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={end}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
      />
      {!reduced
        ? Array.from({ length: CONFETTI_COUNT }, (_, i) => (
            <ConfettiPiece key={i} index={i} />
          ))
        : null}
      <Animated.View
        entering={ZoomIn.springify()
          .damping(motion.spring.damping)
          .stiffness(motion.spring.stiffness)
          .mass(motion.spring.mass)}
        accessibilityLiveRegion="assertive"
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.xl,
            padding: spacing.xl,
            gap: spacing.md,
          },
        ]}
      >
        <View style={[styles.icon, { backgroundColor: `${colors.reward}26` }]}>
          <Mascot size={60} expression="celebrating" />
        </View>
        <AppText variant="heading" align="center">
          {celebration.title}
        </AppText>
        {celebration.subtitle ? (
          <AppText variant="body" color="textMuted" align="center">
            {celebration.subtitle}
          </AppText>
        ) : null}
        {rewards && rewards.xpGained > 0 ? (
          <AppText variant="title" color="reward" align="center" tabular>
            +{rewards.xpGained} XP
          </AppText>
        ) : null}
        {rewards?.leveledUp ? (
          <AppText variant="label" color="reward" align="center">
            Level up! You reached level {rewards.level}.
          </AppText>
        ) : null}
        {rewards?.newBadges.map(badge => (
          <View
            key={badge.id}
            style={[
              styles.badgeRow,
              {
                backgroundColor: colors.surfaceRaised,
                borderRadius: radius.md,
                padding: spacing.md,
                gap: spacing.md,
              },
            ]}
          >
            <Award color={colors.reward} size={22} />
            <View style={styles.flex}>
              <AppText variant="overline" color="textMuted">
                BADGE UNLOCKED
              </AppText>
              <AppText variant="bodyStrong">{badge.name}</AppText>
            </View>
          </View>
        ))}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  toastWrap: { position: 'absolute', left: 0, right: 0, zIndex: 200 },
  toast: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  confetti: { position: 'absolute', borderRadius: 2 },
  card: { width: '82%', maxWidth: 360, alignItems: 'stretch', borderWidth: 1 },
  icon: {
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center' },
});
