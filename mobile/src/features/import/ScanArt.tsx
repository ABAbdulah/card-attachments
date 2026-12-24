import { Repeat } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { useTheme } from '../../theme';

const WIDTH = 264;
const HEAD = 40;
const ROW = 38;
/** Lines of a sample statement. The ones with a logo are charges that repeat. */
const LINES: { service?: string; text: number; amount: number }[] = [
  { text: 96, amount: 34 },
  { service: 'Netflix', text: 74, amount: 42 },
  { text: 118, amount: 28 },
  { service: 'Spotify', text: 62, amount: 36 },
  { service: 'Claude', text: 82, amount: 44 },
];
const HEIGHT = HEAD + ROW * LINES.length + 14;
const BEAM = 56;

/**
 * A statement with a light passing over it. The light picks out the charges that
 * repeat, which is what the scan really does. It stands still when the phone asks
 * for less motion.
 */
export function ScanArt({ fast }: { fast?: boolean }) {
  const { colors, radius } = useTheme();
  const reduced = useReducedMotion();
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      sweep.value = 1;
      return;
    }
    sweep.value = 0;
    sweep.value = withRepeat(
      withTiming(1, {
        duration: fast ? 1300 : 2600,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true,
    );
    return () => cancelAnimation(sweep);
  }, [fast, reduced, sweep]);

  const beam = useAnimatedStyle(() => ({
    opacity: reduced ? 0 : 1,
    transform: [{ translateY: sweep.value * HEIGHT - BEAM / 2 }],
  }));

  return (
    <View
      style={styles.stage}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="scanGlow" cx="50%" cy="48%" r="52%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.42" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#scanGlow)" />
      </Svg>
      <View
        style={[
          styles.paper,
          styles.behind,
          {
            borderRadius: radius.lg,
            backgroundColor: colors.surfaceRaised,
            borderColor: colors.border,
          },
        ]}
      />
      <View
        style={[
          styles.paper,
          {
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.head}>
          <Bar width={70} strong />
          <Bar width={46} />
        </View>
        {LINES.map((line, i) => (
          <Line key={i} line={line} index={i} sweep={sweep} />
        ))}
        <Animated.View style={[styles.beam, beam]}>
          <Svg width="100%" height={BEAM}>
            <Defs>
              <LinearGradient id="scanBeam" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.secondary} stopOpacity="0" />
                <Stop
                  offset="0.5"
                  stopColor={colors.secondary}
                  stopOpacity="0.38"
                />
                <Stop offset="1" stopColor={colors.secondary} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height={BEAM} fill="url(#scanBeam)" />
            <Rect
              y={BEAM / 2 - 1}
              width="100%"
              height={2}
              fill={colors.link}
            />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

function Line({
  line,
  index,
  sweep,
}: {
  line: (typeof LINES)[number];
  index: number;
  sweep: SharedValue<number>;
}) {
  const { colors, radius } = useTheme();
  const reduced = useReducedMotion();
  const centre = HEAD + ROW * (index + 0.5);

  // 1 while the light is on this line, fading to 0 on both sides.
  const lit = useAnimatedStyle(() => {
    const near = interpolate(
      Math.abs(sweep.value * HEIGHT - centre),
      [0, ROW * 1.5],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return { opacity: reduced ? 1 : 0.4 + near * 0.6 };
  });
  const badge = useAnimatedStyle(() => {
    const near = interpolate(
      Math.abs(sweep.value * HEIGHT - centre),
      [0, ROW * 1.5],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return { transform: [{ scale: reduced ? 1 : 0.86 + near * 0.26 }] };
  });

  if (!line.service)
    return (
      <View style={styles.line}>
        <View style={[styles.shop, { backgroundColor: colors.track }]} />
        <Bar width={line.text} />
        <View style={styles.flex} />
        <Bar width={line.amount} />
      </View>
    );
  return (
    <View style={styles.line}>
      <Animated.View
        style={[
          styles.found,
          { borderRadius: radius.md, backgroundColor: colors.surfaceTint },
          lit,
        ]}
      />
      <MerchantAvatar name={line.service} size={24} />
      <Bar width={line.text} strong />
      <View style={styles.flex} />
      <Bar width={line.amount} strong />
      <Animated.View
        style={[styles.badge, { backgroundColor: colors.primary }, badge]}
      >
        <Repeat color={colors.onPrimary} size={11} strokeWidth={3} />
      </Animated.View>
    </View>
  );
}

function Bar({ width, strong }: { width: number; strong?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.bar,
        {
          width,
          backgroundColor: strong ? colors.textMuted : colors.track,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stage: {
    height: HEIGHT + 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -20,
  },
  paper: {
    width: WIDTH,
    height: HEIGHT,
    borderWidth: 1,
    overflow: 'hidden',
  },
  behind: { position: 'absolute', transform: [{ rotate: '-5deg' }] },
  head: {
    height: HEAD,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  line: {
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  found: { position: 'absolute', top: 2, bottom: 2, left: 8, right: 8 },
  shop: { width: 24, height: 24, borderRadius: 8 },
  bar: { height: 7, borderRadius: 4 },
  badge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  beam: { position: 'absolute', top: 0, left: 0, right: 0, height: BEAM },
});
