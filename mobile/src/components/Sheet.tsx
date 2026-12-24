import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../theme';
import { AppText } from './AppText';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
};

/**
 * Callers often clear the sheet's data in the same update that closes it, so
 * while frozen this keeps the last open content on screen until it has slid away.
 */
const Body = memo(
  function SheetBody({
    title,
    children,
  }: {
    title?: string;
    children: ReactNode;
    frozen: boolean;
  }) {
    return (
      <>
        {title ? (
          <AppText variant="heading" accessibilityRole="header">
            {title}
          </AppText>
        ) : null}
        {children}
      </>
    );
  },
  (_prev, next) => next.frozen,
);

/**
 * Bottom sheet. Slides up once, with no bounce, and slides back down before the
 * modal unmounts. The independent scrim cannot move when the keyboard resizes the panel.
 */
export function Sheet({ visible, onClose, title, children }: Props) {
  const { colors, radius, spacing, motion } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();

  // Stays true through the closing slide; the modal unmounts when it ends.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const progress = useSharedValue(0);
  const panelHeight = useSharedValue(window.height);
  const measured = useRef(false);
  const wanted = useRef(visible);

  const slideUp = useCallback(() => {
    progress.value = withTiming(1, {
      duration: motion.slow,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, motion.slow]);

  const unmount = useCallback(() => {
    // Reopened while the last frame was on its way: keep it.
    if (wanted.current) return;
    measured.current = false;
    setMounted(false);
  }, []);

  useEffect(() => {
    wanted.current = visible;
    if (visible) {
      // First open waits for onLayout, so the slide starts from the real height.
      if (measured.current) slideUp();
      return;
    }
    if (!measured.current) {
      unmount();
      return;
    }
    Keyboard.dismiss();
    progress.value = withTiming(
      0,
      { duration: motion.base, easing: Easing.in(Easing.cubic) },
      finished => {
        if (finished) scheduleOnRN(unmount);
      },
    );
  }, [visible, slideUp, unmount, progress, motion.base]);

  // The app draws behind the system bars, so on Android the window does not shrink for
  // the keyboard. Without this lift the keyboard covers the field being typed in.
  const lift = useSharedValue(0);
  useEffect(() => {
    if (Platform.OS !== 'android' || !mounted) return;
    const move = (to: number) => {
      lift.value = withTiming(to, {
        duration: motion.base,
        easing: Easing.out(Easing.cubic),
      });
    };
    const shown = Keyboard.addListener('keyboardDidShow', e =>
      move(e.endCoordinates.height),
    );
    const hidden = Keyboard.addListener('keyboardDidHide', () => move(0));
    return () => {
      shown.remove();
      hidden.remove();
      lift.value = 0;
    };
  }, [mounted, lift, motion.base]);

  // A tall sheet rises only as far as the status bar, so its title stays readable.
  const top = window.height - insets.top;
  const panelStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          (1 - progress.value) * panelHeight.value -
          Math.min(lift.value, Math.max(0, top - panelHeight.value)),
      },
    ],
  }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const content = (
    <View style={styles.root} pointerEvents={visible ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, scrimStyle]}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
      </Animated.View>
      <Animated.View
        onLayout={e => {
          panelHeight.value = e.nativeEvent.layout.height;
          if (measured.current) return;
          measured.current = true;
          if (wanted.current) slideUp();
        }}
        style={[
          styles.panel,
          {
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            borderColor: colors.border,
            padding: spacing.xl,
            paddingBottom: insets.bottom + spacing.xl,
            gap: spacing.lg,
          },
          panelStyle,
        ]}
      >
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
        <Body title={title} frozen={!visible}>
          {children}
        </Body>
      </Animated.View>
    </View>
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {Platform.OS === 'ios' ? (
        <KeyboardAvoidingView style={styles.root} behavior="padding">
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '88%',
    elevation: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: -8,
  },
});
