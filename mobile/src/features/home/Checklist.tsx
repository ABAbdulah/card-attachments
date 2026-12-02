import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { CircleCheck, Circle, ChevronRight } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Dashboard } from '../../api/types';
import { AppText } from '../../components/AppText';
import { ProgressBar } from '../../components/Progress';
import { Sheet } from '../../components/Sheet';
import { haptics } from '../../lib/haptics';
import {
  enableReminders,
  remindersActive,
  setPrefs,
} from '../../lib/reminders';
import { toast } from '../../store/ui';
import { useTheme } from '../../theme';

type Step = {
  id: string;
  title: string;
  reward?: string;
  done: boolean;
  locked?: boolean;
  onPress: () => void;
};

/**
 * First-run checklist: the five things that make the app useful, each one
 * and opens in a sheet from a compact progress line.
 */
export function Checklist({ data }: { data: Dashboard }) {
  const navigation = useNavigation();
  const { colors, spacing } = useTheme();
  const [reminders, setReminders] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      remindersActive().then(setReminders);
    }, []),
  );

  const scanned = data.statements > 0;
  const steps: Step[] = [
    {
      id: 'scan',
      title: 'Scan a bank statement',
      reward: '+30 XP',
      done: scanned,
      onPress: () => navigation.navigate('Import'),
    },
    {
      id: 'review',
      title: 'Review what we found',
      reward: '+25 XP',
      done: scanned && data.pendingCandidates === 0,
      locked: !scanned,
      onPress: () => navigation.navigate('Review'),
    },
    {
      id: 'reminders',
      title: 'Turn on renewal reminders',
      done: reminders === true,
      onPress: async () => {
        if (await enableReminders()) {
          await setPrefs({ reminders: true });
          setReminders(true);
          haptics.success();
        } else {
          toast(
            'Allow notifications in your phone settings to get reminders.',
            'error',
          );
        }
      },
    },
    {
      id: 'cancel',
      title: 'Cancel one you don’t use',
      reward: '+50 XP',
      done: data.cancelledCount > 0,
      onPress: () => navigation.navigate('Tabs', { screen: 'Subscriptions' }),
    },
    {
      id: 'goal',
      title: 'Set a savings goal',
      done: data.hasSavingsGoal,
      onPress: () => navigation.navigate('Tabs', { screen: 'Progress' }),
    },
  ];

  const done = steps.filter(s => s.done).length;
  if (
    reminders === null ||
    done === steps.length
  )
    return null;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${done} of ${steps.length} set up. Open setup steps.`}
        style={{ gap: spacing.xs, minHeight: 48, justifyContent: 'center' }}
      >
        <View style={[styles.row, styles.between]}>
          <AppText variant="label" color="textMuted">{done} of {steps.length} set up</AppText>
          <ChevronRight color={colors.textMuted} size={18} />
        </View>
        <ProgressBar progress={done / steps.length} color="primary" height={3} accessibilityLabel="Setup progress" />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Get set up">
        <View>
          {steps.map(step => {
            const Icon = step.done ? CircleCheck : Circle;
            const disabled = step.done || step.locked;
            return (
              <Pressable
                key={step.id}
                onPress={() => { setOpen(false); step.onPress(); }}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{ disabled: !!disabled, checked: step.done }}
                accessibilityLabel={`${step.title}${step.done ? ', done' : ''}`}
                style={({ pressed }) => [
                  styles.row,
                  styles.step,
                  { gap: spacing.md, backgroundColor: pressed ? colors.surfaceRaised : 'transparent', opacity: step.locked ? 0.5 : 1 },
                ]}
              >
                <Icon color={step.done ? colors.success : colors.textMuted} size={22} />
                <AppText variant="body" color={step.done ? 'textMuted' : 'text'} style={[styles.flex, step.done && styles.struck]}>
                  {step.title}
                </AppText>
                {!step.done && step.reward ? <AppText variant="label" color="reward">{step.reward}</AppText> : null}
                {!disabled ? <ChevronRight color={colors.textMuted} size={18} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  step: { minHeight: 48, paddingHorizontal: 4 },
  struck: { textDecorationLine: 'line-through' },
});
