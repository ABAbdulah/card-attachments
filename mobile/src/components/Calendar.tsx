import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatLongDay, monthName, todayIso, weekdayIndex } from '../lib/format';
import { monthOf, monthRange, shiftMonth } from '../lib/schedule';
import { useTheme } from '../theme';
import { AppText } from './AppText';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type Props = {
  /** "2026-12" */
  month: string;
  onMonthChange: (month: string) => void;
  selected: string | null;
  onSelect: (day: string) => void;
  /** Days before this cannot be picked, and neither can earlier months. */
  min?: string;
  /** Pictures under the day number. Makes the rows taller. */
  marks?: Record<string, { node: ReactNode; label: string }>;
  /** Extra line next to the month name. */
  note?: string;
};

/** Month grid, Monday first. Used to pick a date and to show when charges fall. */
export function Calendar({
  month,
  onMonthChange,
  selected,
  onSelect,
  min,
  marks,
  note,
}: Props) {
  const { colors, spacing, radius } = useTheme();
  const today = todayIso();
  const { from, to } = monthRange(month);
  const lead = (weekdayIndex(from) + 6) % 7;
  const days = Number(to.slice(8, 10));
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from(
      { length: days },
      (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`,
    ),
  ];
  while (cells.length % 7) cells.push(null);
  const canGoBack = !min || shiftMonth(month, -1) >= monthOf(min);

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.row}>
        <MonthButton
          icon={ChevronLeft}
          label="Previous month"
          disabled={!canGoBack}
          onPress={() => onMonthChange(shiftMonth(month, -1))}
        />
        <View style={styles.title} accessibilityLiveRegion="polite">
          <AppText variant="bodyStrong">{monthName(month)}</AppText>
          {note ? (
            <AppText variant="caption" color="textMuted" tabular>
              {note}
            </AppText>
          ) : null}
        </View>
        <MonthButton
          icon={ChevronRight}
          label="Next month"
          onPress={() => onMonthChange(shiftMonth(month, 1))}
        />
      </View>
      <View style={styles.row} importantForAccessibility="no-hide-descendants">
        {WEEKDAYS.map((d, i) => (
          <AppText
            key={i}
            variant="caption"
            color="textMuted"
            align="center"
            style={styles.cell}
          >
            {d}
          </AppText>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, week) => (
        <View key={week} style={styles.row}>
          {cells.slice(week * 7, week * 7 + 7).map((day, i) => {
            if (!day) return <View key={i} style={styles.cell} />;
            const isSelected = day === selected;
            const isToday = day === today;
            const disabled = !!min && day < min;
            const mark = marks?.[day];
            // The chosen day is never dimmed, so it stays clearly marked.
            const past = !!marks && day < today && !isSelected;
            return (
              <Pressable
                key={i}
                onPress={() => onSelect(day)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled }}
                accessibilityLabel={`${formatLongDay(day)}${
                  isToday ? ', today' : ''
                }${mark ? `, ${mark.label}` : ''}`}
                style={[
                  styles.cell,
                  marks ? styles.tall : styles.short,
                  {
                    borderRadius: radius.md,
                    backgroundColor:
                      isSelected && marks ? colors.surfaceTint : 'transparent',
                    opacity: disabled ? 0.35 : past ? 0.55 : 1,
                  },
                ]}
              >
                <View
                  // A new view each time: Android draws square corners when a
                  // background is added to a view that had none.
                  key={isSelected ? 'selected' : 'plain'}
                  style={[
                    marks ? styles.number : styles.bigNumber,
                    isToday && {
                      borderColor: colors.primary,
                      borderWidth: 1.5,
                    },
                    isSelected && { backgroundColor: colors.primary },
                  ]}
                >
                  <AppText
                    variant={isSelected || isToday ? 'label' : 'caption'}
                    color={isSelected ? 'onPrimary' : 'text'}
                    tabular
                  >
                    {Number(day.slice(8, 10))}
                  </AppText>
                </View>
                {mark?.node}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function MonthButton({
  icon: Icon,
  label,
  disabled,
  onPress,
}: {
  icon: typeof ChevronLeft;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={[styles.monthButton, disabled && styles.off]}
    >
      <Icon color={colors.text} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, alignItems: 'center' },
  monthButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.3 },
  cell: { flex: 1, alignItems: 'center' },
  short: { height: 44, justifyContent: 'center' },
  tall: { height: 60, paddingTop: 4, gap: 3 },
  number: {
    minWidth: 28,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigNumber: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
