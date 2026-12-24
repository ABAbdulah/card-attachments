import { Check, type LucideIcon } from 'lucide-react-native';
import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import type { ColorTokens } from '../theme/tokens';
import { AppText } from './AppText';

/** Rows with a hairline between them. The app uses this in place of a border around every row. */
export function List({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View>
      {Children.toArray(children).map((child, i) => (
        <View
          key={i}
          style={
            i
              ? [styles.divider, { borderTopColor: colors.border }]
              : undefined
          }
        >
          {child}
        </View>
      ))}
    </View>
  );
}

type SectionProps = {
  title: string;
  /** Colour that links this section to its part of a StackBar. */
  dot?: string;
  /** Short text or a control on the right. */
  right?: ReactNode;
  note?: string;
  children?: ReactNode;
};

export function Section({ title, dot, right, note, children }: SectionProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={[styles.row, styles.between, { gap: spacing.md }]}>
        {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
        <AppText
          variant="heading"
          accessibilityRole="header"
          style={styles.flex}
        >
          {title}
        </AppText>
        {typeof right === 'string' ? (
          <AppText variant="label" color="textMuted" tabular>
            {right}
          </AppText>
        ) : (
          right
        )}
      </View>
      {note ? (
        <AppText variant="caption" color="textMuted">
          {note}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

type RowProps = {
  leading?: ReactNode;
  title: string;
  meta?: string;
  metaColor?: keyof ColorTokens;
  metaLines?: number;
  amount?: string;
  amountNote?: string;
  amountColor?: keyof ColorTokens;
  trailing?: ReactNode;
  /** For things that are over: cancelled, already charged, dismissed. */
  dim?: boolean;
  tone?: keyof ColorTokens;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  checked?: boolean;
};

/** The one list row: picture, name, one line of detail, price. */
export function ListRow({
  leading,
  title,
  meta,
  metaColor = 'textMuted',
  metaLines = 1,
  amount,
  amountNote,
  amountColor,
  trailing,
  dim,
  tone,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  checked,
}: RowProps) {
  const { colors, spacing, radius } = useTheme();
  const content = (
    <>
      {leading}
      <View style={styles.flex}>
        <AppText
          variant="bodyStrong"
          numberOfLines={1}
          color={tone ?? (dim ? 'textMuted' : 'text')}
        >
          {title}
        </AppText>
        {meta ? (
          <AppText variant="caption" color={metaColor} numberOfLines={metaLines}>
            {meta}
          </AppText>
        ) : null}
      </View>
      {amount ? (
        <View style={styles.right}>
          <AppText
            variant="bodyStrong"
            tabular
            color={amountColor ?? (dim ? 'textMuted' : 'text')}
          >
            {amount}
          </AppText>
          {amountNote ? (
            <AppText variant="caption" color="textMuted">
              {amountNote}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {trailing}
    </>
  );
  const style = [
    styles.row,
    styles.item,
    { gap: spacing.md + 2, borderRadius: radius.md },
  ];
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={checked === undefined ? 'button' : 'checkbox'}
      accessibilityState={checked === undefined ? undefined : { checked }}
      accessibilityLabel={
        accessibilityLabel ??
        [title, meta, amount && [amount, amountNote].filter(Boolean).join(' ')]
          .filter(Boolean)
          .join(', ')
      }
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        style,
        pressed && { backgroundColor: colors.surfaceRaised },
      ]}
    >
      {content}
    </Pressable>
  );
}

/** Icon on a soft tinted tile, for rows that have no logo. */
export function IconTile({
  icon: Icon,
  tone = 'link',
  size = 40,
}: {
  icon: LucideIcon;
  tone?: keyof ColorTokens;
  size?: number;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size / 3,
          backgroundColor: `${colors[tone]}26`,
        },
      ]}
    >
      <Icon color={colors[tone]} size={size * 0.5} strokeWidth={2.2} />
    </View>
  );
}

/** Tick box for a row that has `checked`. The row is the button, so this is only the picture. */
export function CheckBox({ checked }: { checked: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.checkbox,
        {
          backgroundColor: checked ? colors.primary : 'transparent',
          borderColor: checked ? colors.primary : colors.textMuted,
        },
      ]}
    >
      {checked ? (
        <Check color={colors.onPrimary} size={17} strokeWidth={3} />
      ) : null}
    </View>
  );
}

/** Text button for the end of a row or a section title. */
export function LinkText({
  label,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={14}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <AppText variant="label" color="link">
        {label}
      </AppText>
    </Pressable>
  );
}

/** Small pill button inside a row. */
export function MiniButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { colors, spacing, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.mini,
        {
          paddingHorizontal: spacing.lg,
          borderRadius: radius.full,
          borderColor: colors.border,
          backgroundColor: pressed ? colors.surfaceTint : colors.surfaceRaised,
        },
      ]}
    >
      <AppText variant="label">{label}</AppText>
    </Pressable>
  );
}

/** One highlighted line that asks for something, or states a fact worth noticing. */
export function Notice({
  icon: Icon,
  iconTone = 'link',
  children,
  right,
  onPress,
  accessibilityLabel,
}: {
  icon?: LucideIcon;
  iconTone?: keyof ColorTokens;
  children: ReactNode;
  right?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { colors, spacing, radius } = useTheme();
  const style = [
    styles.row,
    styles.notice,
    {
      gap: spacing.md + 2,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.lg,
      backgroundColor: onPress ? colors.surfaceTint : colors.surface,
      borderColor: onPress ? 'transparent' : colors.border,
    },
  ];
  const content = (
    <>
      {Icon ? <Icon color={colors[iconTone]} size={22} /> : null}
      <View style={styles.flex}>{children}</View>
      {right ? (
        <AppText variant="label" color="link">
          {right}
        </AppText>
      ) : null}
    </>
  );
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [style, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

/** Numbered steps: a white disc with a purple number, clear in both themes. */
export function Steps({ steps }: { steps: string[] }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md + 2 }}>
      {steps.map((step, i) => (
        <View key={step} style={[styles.row, styles.top, { gap: spacing.md + 2 }]}>
          <View style={[styles.disc, { borderColor: colors.primary }]}>
            <AppText variant="label" style={styles.discText} tabular>
              {i + 1}
            </AppText>
          </View>
          <AppText variant="body" style={[styles.flex, styles.stepText]}>
            {step}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  between: { justifyContent: 'space-between' },
  right: { alignItems: 'flex-end' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  dot: { width: 10, height: 10, borderRadius: 3 },
  item: { minHeight: 64, paddingVertical: 10 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mini: { minHeight: 40, justifyContent: 'center', borderWidth: 1 },
  notice: { minHeight: 56, paddingVertical: 14, borderWidth: 1 },
  pressed: { opacity: 0.8 },
  // The disc stays white in both themes, so its purple number always has the same contrast.
  disc: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  discText: { color: '#6F50D1', lineHeight: 18 },
  stepText: { paddingTop: 4 },
});
