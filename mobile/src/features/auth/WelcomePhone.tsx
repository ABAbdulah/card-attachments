import { AppState, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  Extrapolation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useEffect, useState } from 'react';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { Mascot } from '../../components/Mascot';
import { AppText } from '../../components/AppText';
import { useTheme } from '../../theme';
import { fonts } from '../../theme/tokens';

const ITEMS = [
  { name: 'Netflix', title: 'Netflix renews tomorrow', detail: 'About Rs 4,148 will be charged' },
  { name: 'Claude', title: 'Claude charges today', detail: '$20.00, Rs 6,003 after bank fees' },
  { name: 'Spotify', title: 'Spotify renews in 3 days', detail: 'Rs 467 will be charged' },
  { name: 'Free trial', title: 'Free trial ends in 2 days', detail: 'Cancel before then to pay nothing' },
];
const AnimatedView = Animated.View;

function getClock() {
  const now = new Date();
  return {
    time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    date: now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }),
  };
}

export function WelcomePhone() {
  const { colors } = useTheme();
  const dimensions = useWindowDimensions();
  const phoneWidth = dimensions.width * 0.72;
  const phoneHeight = phoneWidth * (19.5 / 9);
  const visibleHeight = Math.min(phoneHeight, dimensions.height * 0.46);
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const cycle = useSharedValue(0);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [clock, setClock] = useState(getClock);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => setActive(state === 'active'));
    const timer = setInterval(() => setClock(getClock()), 30000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);

  useEffect(() => {
    cancelAnimation(cycle);
    if (reducedMotion) {
      cycle.value = 3.5;
      return;
    }
    if (!focused || !active) {
      cancelAnimation(cycle);
      return;
    }
    cycle.value = withRepeat(
      withSequence(
        withSpring(1, { damping: 17, stiffness: 180, mass: 1 }),
        withDelay(300, withSpring(2, { damping: 17, stiffness: 180, mass: 1 })),
        withDelay(300, withSpring(3, { damping: 17, stiffness: 180, mass: 1 })),
        withDelay(300, withSpring(3.5, { damping: 17, stiffness: 180, mass: 1 })),
        withDelay(1500, withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) })),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(cycle);
  }, [active, focused, reducedMotion, cycle]);

  return (
    <View style={[styles.viewport, { height: visibleHeight }]}><View style={[styles.frame, { width: phoneWidth, aspectRatio: 9 / 19.5, borderRadius: phoneWidth * 0.12, borderColor: colors.border, backgroundColor: colors.phoneSurface }]}>
      <View style={[styles.screen, { backgroundColor: colors.phoneBackground, borderRadius: phoneWidth * 0.12 - 6 }]}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="phonePeach" cx="50%" cy="88%" r="65%">
              <Stop offset="0" stopColor={colors.glow} stopOpacity="0.7" />
              <Stop offset="1" stopColor={colors.phoneBackground} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="phoneViolet" cx="20%" cy="76%" r="65%">
              <Stop offset="0" stopColor={colors.secondary} stopOpacity="0.58" />
              <Stop offset="1" stopColor={colors.phoneBackground} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={colors.phoneBackground} />
          <Rect width="100%" height="100%" fill="url(#phonePeach)" />
          <Rect width="100%" height="100%" fill="url(#phoneViolet)" />
        </Svg>
        <View style={styles.clockBlock}>
          <AppText variant="caption" style={{ color: colors.phoneText, opacity: 0.92 }}>{clock.date}</AppText>
          <AppText variant="display" style={[styles.clockText, { color: colors.phoneText }]}>{clock.time}</AppText>
        </View>
        <View style={styles.notifications}>
          {ITEMS.map((item, index) => (
            <Notification key={item.name} item={item} index={index} cycle={cycle} />
          ))}
        </View>
        <View style={[styles.homeIndicator, { backgroundColor: colors.phoneText }]} />
      </View>
      <View style={[styles.camera, { backgroundColor: colors.text }]} />
    </View></View>
  );
}

function Notification({ item, index, cycle }: { item: (typeof ITEMS)[number]; index: number; cycle: SharedValue<number> }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => {
    const elapsed = cycle.value - index;
    const enter = interpolate(elapsed, [0, 0.28], [0, 1], Extrapolation.CLAMP);
    const opacity = interpolate(elapsed, [-0.25, 0, 0.12, 2.45, 2.9], [0, 0, 1, 0.92, 0], Extrapolation.CLAMP);
    const scale = interpolate(elapsed, [0, 1.5, 2.8], [0.97, 1, 0.92], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [
        { translateY: elapsed * 48 - (1 - enter) * 34 },
        { scale },
      ],
    };
  });

  return (
    <AnimatedView style={[styles.banner, { backgroundColor: colors.phoneSurface, borderColor: 'rgba(255,255,255,0.16)' }, style]}>
      {item.name === 'Free trial' ? <Mascot size={31} expression="sleepy" /> : <MerchantAvatar name={item.name} size={31} />}
      <View style={styles.bannerCopy}>
        <AppText variant="label" numberOfLines={1} style={{ color: colors.phoneText }}>{item.title}</AppText>
        <AppText variant="caption" numberOfLines={1} style={{ color: colors.phoneMuted, fontSize: 11, lineHeight: 15 }}>{item.detail}</AppText>
      </View>
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  viewport: { width: '100%', overflow: 'hidden', alignItems: 'center' },
  frame: { borderWidth: 2, padding: 6, elevation: 8 },
  screen: { flex: 1, overflow: 'hidden' },
  camera: { position: 'absolute', top: 9, alignSelf: 'center', width: 7, height: 7, borderRadius: 4, opacity: 0.9 },
  clockBlock: { alignItems: 'center', marginTop: '11%' },
  clockText: { fontSize: 42, lineHeight: 50, fontFamily: fonts.medium },
  notifications: { position: 'absolute', top: '28%', left: 6, right: 6, height: '50%' },
  banner: { position: 'absolute', left: 0, right: 0, minHeight: 54, borderRadius: 16, borderWidth: 1, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bannerCopy: { flex: 1, minWidth: 0 },
  homeIndicator: { position: 'absolute', bottom: 8, alignSelf: 'center', width: 62, height: 3, borderRadius: 2, opacity: 0.8 },
});
