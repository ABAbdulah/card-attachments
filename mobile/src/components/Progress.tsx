import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '../theme';
import type { ColorTokens } from '../theme/tokens';

type BarProps = {
  progress: number;
  color?: keyof ColorTokens;
  height?: number;
  accessibilityLabel?: string;
};

export function ProgressBar({
  progress,
  color = 'primary',
  height = 8,
  accessibilityLabel,
}: BarProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const value = useSharedValue(0);

  useEffect(() => {
    const target = Math.max(0, Math.min(progress, 1));
    value.value = reduced
      ? target
      : withTiming(target, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [progress, reduced, value]);

  const fill = useAnimatedStyle(() => ({ width: `${value.value * 100}%` }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(Math.min(progress, 1) * 100),
      }}
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: colors.track,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          { height, borderRadius: height / 2, backgroundColor: colors[color] },
          fill,
        ]}
      />
    </View>
  );
}
