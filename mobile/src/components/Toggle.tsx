import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { haptics } from '../lib/haptics';
import { useTheme } from '../theme';

type Props = {
  value: boolean;
  onChange: (next: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
};

const WIDTH = 52;
const HEIGHT = 32;
const THUMB = 24;

/**
 * On/off switch with a spring thumb. On is a filled purple track, off is an outline
 * with a small grey thumb, so the two never differ by colour alone.
 */
export function Toggle({
  value,
  onChange,
  accessibilityLabel,
  disabled,
}: Props) {
  const { colors, motion } = useTheme();
  const reduced = useReducedMotion();
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = reduced
      ? withTiming(value ? 1 : 0, { duration: 0 })
      : withSpring(value ? 1 : 0, motion.spring);
  }, [value, reduced, progress, motion.spring]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.background, colors.primary],
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.textMuted, colors.primary],
    ),
  }));
  const thumb = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.textMuted, colors.onPrimary],
    ),
    transform: [
      { translateX: progress.value * (WIDTH - THUMB - 8) },
      { scale: 0.7 + progress.value * 0.3 },
    ],
  }));

  return (
    <Pressable
      onPress={() => {
        haptics.toggle();
        onChange(!value);
      }}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View
        style={[
          {
            width: WIDTH,
            height: HEIGHT,
            borderRadius: HEIGHT / 2,
            borderWidth: 2,
            padding: 2,
            justifyContent: 'center',
          },
          track,
        ]}
      >
        <Animated.View
          style={[
            {
              width: THUMB,
              height: THUMB,
              borderRadius: THUMB / 2,
            },
            thumb,
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}
