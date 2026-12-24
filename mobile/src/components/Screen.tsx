import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { AppText } from './AppText';

type Props = {
  /** Shown in the one-line header, next to the buttons. */
  title?: string;
  /** Small picture before the title, for example the app icon. */
  mark?: ReactNode;
  children: ReactNode;
  /** "back" shows an arrow, "close" an X (for modal flows). */
  leading?: 'back' | 'close';
  /** What the leading button does, when it is not "leave this screen". */
  onLeading?: () => void;
  actions?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function Screen({
  title,
  mark,
  children,
  leading,
  onLeading,
  actions,
  footer,
  scroll = true,
  refreshing,
  onRefresh,
}: Props) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const keyboardOpen = useAndroidKeyboardOpen();
  const LeadingIcon = leading === 'close' ? X : ArrowLeft;

  const header =
    title || mark || leading || actions ? (
      <View
        style={[
          styles.header,
          {
            minHeight: insets.top + spacing.xs + HEADER_HEIGHT,
            paddingTop: insets.top + spacing.xs,
            paddingLeft: leading ? spacing.sm : spacing.xl - 4,
            paddingRight: spacing.sm + 2,
          },
        ]}
      >
        {leading ? (
          <Pressable
            onPress={onLeading ?? (() => navigation.goBack())}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={leading === 'close' ? 'Close' : 'Back'}
            style={styles.iconButton}
          >
            <LeadingIcon color={colors.text} size={24} />
          </Pressable>
        ) : null}
        {mark}
        <View style={styles.flex}>
          {title ? (
            <AppText
              variant={leading ? 'screen' : 'title'}
              accessibilityRole="header"
              numberOfLines={1}
              maxFontSizeMultiplier={1.4}
            >
              {title}
            </AppText>
          ) : null}
        </View>
        {actions}
      </View>
    ) : (
      <View style={{ height: insets.top }} />
    );

  const contentStyle = {
    paddingHorizontal: spacing.xl - 4,
    paddingTop: spacing.md,
    paddingBottom: (footer
      ? spacing.xl
      : insets.bottom + spacing.xxxl) as number,
    gap: spacing.xl,
    flexGrow: 1,
  };

  return (
    // Android too: the app draws behind the system bars, so its window does not shrink
    // for the keyboard, and the lowest fields and the footer would end up under it.
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior="padding"
    >
      <View pointerEvents="none" style={styles.atmosphere}>
        <Svg width="100%" height={320}>
          <Defs>
            <RadialGradient id="screenVioletGlow" cx="50%" cy="0%" r="85%">
              <Stop offset="0" stopColor={colors.secondary} stopOpacity="0.1" />
              <Stop offset="1" stopColor={colors.background} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="screenPeachGlow" cx="85%" cy="20%" r="65%">
              <Stop offset="0" stopColor={colors.glow} stopOpacity="0.045" />
              <Stop offset="1" stopColor={colors.background} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#screenVioletGlow)" />
          <Rect width="100%" height="100%" fill="url(#screenPeachGlow)" />
        </Svg>
      </View>
      {header}
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={contentStyle}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={!!refreshing}
                onRefresh={onRefresh}
                tintColor={colors.link}
                colors={[colors.primary]}
                progressBackgroundColor={colors.surface}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              paddingHorizontal: spacing.xl - 4,
              paddingTop: spacing.md + 4,
              // The keyboard already covers the navigation bar.
              paddingBottom: (keyboardOpen ? 0 : insets.bottom) + spacing.lg,
              borderTopColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

function useAndroidKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const shown = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () =>
      setOpen(false),
    );
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return open;
}

/** Large title at the top of the content, for screens that open with a statement or a question. */
export function PageTitle({
  title,
  body,
}: {
  title: string;
  body?: ReactNode;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      {body ? (
        <AppText variant="body" color="textMuted">
          {body}
        </AppText>
      ) : null}
    </View>
  );
}

/** Icon button for screen headers (settings, alerts, add). */
export function HeaderButton({
  icon: Icon,
  label,
  onPress,
  badge,
}: {
  icon: typeof X;
  label: string;
  onPress: () => void;
  badge?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.iconButton}
    >
      <Icon color={colors.text} size={23} />
      {badge ? (
        <View
          style={[
            styles.badge,
            { backgroundColor: colors.danger, borderColor: colors.background },
          ]}
        />
      ) : null}
    </Pressable>
  );
}

/** The height of a header button, so titles line up on screens without one. */
const HEADER_HEIGHT = 48;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  atmosphere: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconButton: {
    width: 48,
    height: HEADER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 11,
    right: 11,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
});
