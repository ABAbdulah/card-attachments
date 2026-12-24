import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { useSubscriptions } from '../api/queries';
import { toast } from '../store/ui';
import { getPrefs, setPrefs } from './prefs';
import { enableReminders, remindersActive, syncReminders } from './reminders';

type State = { on: boolean; days: number[] };

/**
 * The phone reminder switch and its days. `on` is false when the phone blocks
 * notifications, so the switch never claims reminders that cannot arrive.
 */
export function useReminderSettings() {
  const { data } = useSubscriptions();
  const [state, setState] = useState<State | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getPrefs(), remindersActive()]).then(([prefs, on]) =>
        setState({ on, days: prefs.reminderDays }),
      );
    }, []),
  );

  const save = async (next: State) => {
    setState(next);
    await setPrefs({ reminders: next.on, reminderDays: next.days });
    if (data) await syncReminders(data.subscriptions, data.currency);
  };

  return {
    /** Null until the saved choice is read from the phone. */
    settings: state,
    setOn: async (on: boolean) => {
      if (!state) return;
      if (on && !(await enableReminders())) {
        toast(
          'Allow notifications for CardSweep in your phone settings first.',
          'error',
        );
        return;
      }
      await save({ ...state, on });
    },
    /** Adds or removes one choice. The last one stays, or reminders would be on with nothing to send. */
    toggleDay: async (day: number) => {
      if (!state) return;
      const days = state.days.includes(day)
        ? state.days.filter(d => d !== day)
        : [...state.days, day];
      if (days.length) await save({ ...state, days });
    },
  };
}
