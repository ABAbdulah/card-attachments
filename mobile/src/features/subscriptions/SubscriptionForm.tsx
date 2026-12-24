import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ApiError, errorMessage } from '../../api/client';
import {
  useCards,
  useCreateSubscription,
  useUpdateSubscription,
} from '../../api/queries';
import type { Cadence } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Calendar } from '../../components/Calendar';
import { Chip } from '../../components/Chip';
import { CurrencySheet } from '../../components/CurrencyList';
import { Input } from '../../components/Input';
import { ListRow, Section } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { Toggle } from '../../components/Toggle';
import { formatDay, todayIso, weekdayShort } from '../../lib/format';
import { useInterstitial } from '../../lib/fullScreenAds';
import { reminderPhrase, trialReminderDays } from '../../lib/reminders';
import { monthOf } from '../../lib/schedule';
import { useReminderSettings } from '../../lib/useReminderSettings';
import { toast, toastDone } from '../../store/ui';
import { useTheme } from '../../theme';

export type Draft = {
  merchantSlug?: string;
  category?: string;
  brandColor?: string | null;
  name: string;
  price: string;
  currency: string;
  cadence: Cadence;
  /** For a free trial, the day it becomes paid. That is also the first charge. */
  nextRenewal: string;
  trial: boolean;
  cardId: string | null;
  notes: string;
};

type Props = {
  draft: Draft;
  setDraft: (draft: Draft) => void;
  editingId?: string;
  onBack?: () => void;
  onDone: () => void;
  onPlanLimit: (reason: string) => void;
};

export function SubscriptionForm({
  draft,
  setDraft,
  editingId,
  onBack,
  onDone,
  onPlanLimit,
}: Props) {
  const { colors, spacing } = useTheme();
  const cards = useCards();
  const create = useCreateSubscription();
  const update = useUpdateSubscription(editingId ?? '');
  const showAd = useInterstitial();
  const today = todayIso();
  const [submitted, setSubmitted] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [month, setMonth] = useState(
    monthOf(draft.nextRenewal > today ? draft.nextRenewal : today),
  );
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });

  const custom = !draft.merchantSlug;
  const name = draft.name.trim();
  const price = Number(draft.price.replace(',', '.'));
  const nameError = name ? null : 'Give it a name.';
  const priceError = price > 0 ? null : 'Enter the price you pay each time.';

  const save = () => {
    setSubmitted(true);
    if (nameError && !custom) setMoreOpen(true);
    if (nameError || priceError) return;
    const input = {
      name,
      priceOriginal: price,
      currency: draft.currency,
      cadence: draft.cadence,
      nextRenewal: draft.nextRenewal,
      trialEndsAt: draft.trial ? draft.nextRenewal : null,
      cardId: draft.cardId,
      notes: draft.notes.trim() || null,
    };
    const onError = (err: unknown) => {
      if (err instanceof ApiError && err.code === 'PLAN_LIMIT')
        onPlanLimit(err.message);
      else toast(errorMessage(err), 'error');
    };
    if (editingId)
      update.mutate(input, {
        onSuccess: () => {
          toast('Saved', 'success');
          onDone();
        },
        onError,
      });
    else
      create.mutate(
        { ...input, merchantSlug: draft.merchantSlug },
        {
          onSuccess: async ({ rewards }) => {
            await showAd();
            onDone();
            toastDone(`${name} added`, rewards);
          },
          onError,
        },
      );
  };

  const nameInput = (
    <Input
      label="Name"
      value={draft.name}
      onChangeText={value => set({ name: value })}
      error={submitted ? nameError : null}
      maxLength={60}
      autoFocus={custom && !draft.name}
      placeholder="Gym, rent, school fees"
    />
  );

  return (
    <Screen
      leading={onBack ? 'back' : 'close'}
      onLeading={onBack}
      title={
        editingId
          ? `Edit ${name || 'subscription'}`
          : custom
          ? 'Add your own'
          : `Add ${draft.name}`
      }
      footer={
        <Button
          label={editingId ? 'Save changes' : `Add ${name || 'subscription'}`}
          onPress={save}
          loading={create.isPending || update.isPending}
        />
      }
    >
      {custom ? nameInput : null}

      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.md + 4 }]}>
          <MerchantAvatar
            name={draft.name || '?'}
            slug={draft.merchantSlug}
            category={draft.category}
            color={draft.brandColor}
            size={52}
          />
          <PriceInput
            value={draft.price}
            onChange={value => set({ price: value })}
            invalid={submitted && !!priceError}
          />
          <Pressable
            onPress={() => setCurrencyOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Currency, ${draft.currency}`}
            style={({ pressed }) => [
              styles.currency,
              {
                borderColor: colors.border,
                backgroundColor: pressed
                  ? colors.surfaceTint
                  : colors.surfaceRaised,
              },
            ]}
          >
            <AppText variant="label">{draft.currency}</AppText>
            <ChevronDown color={colors.textMuted} size={16} />
          </Pressable>
        </View>
        {submitted && priceError ? (
          <AppText variant="caption" color="danger" accessibilityRole="alert">
            {priceError}
          </AppText>
        ) : !editingId && !custom && draft.price ? (
          <AppText variant="caption" color="textMuted">
            This is the usual price. Change it if yours is different.
          </AppText>
        ) : null}
      </View>

      <Segmented
        value={draft.cadence}
        onChange={cadence => set({ cadence })}
        options={[
          { value: 'WEEKLY', label: 'Weekly' },
          { value: 'MONTHLY', label: 'Monthly' },
          { value: 'QUARTERLY', label: '3 months' },
          { value: 'YEARLY', label: 'Yearly' },
        ]}
      />

      <Section
        title={draft.trial ? 'Free trial ends' : 'Next charge'}
        right={
          <AppText variant="bodyStrong" color="link">
            {weekdayShort(draft.nextRenewal)} {formatDay(draft.nextRenewal)}
          </AppText>
        }
      >
        <Calendar
          month={month}
          onMonthChange={setMonth}
          selected={draft.nextRenewal}
          onSelect={nextRenewal => set({ nextRenewal })}
          min={today}
        />
        <ReminderNote trial={draft.trial} cadence={draft.cadence} />
      </Section>

      <View style={[styles.row, styles.toggle, { gap: spacing.md }]}>
        <AppText variant="body" style={styles.flex}>
          This is a free trial
        </AppText>
        <Toggle
          value={draft.trial}
          onChange={trial => set({ trial })}
          accessibilityLabel="This is a free trial"
        />
      </View>

      <View style={{ gap: spacing.lg }}>
        <ListRow
          title="More details"
          meta={custom ? 'Card and notes' : 'Name, card and notes'}
          trailing={
            moreOpen ? (
              <ChevronUp color={colors.textMuted} size={20} />
            ) : (
              <ChevronDown color={colors.textMuted} size={20} />
            )
          }
          onPress={() => setMoreOpen(!moreOpen)}
          accessibilityHint={moreOpen ? 'Hides them' : 'Shows them'}
        />
        {moreOpen ? (
          <>
            {custom ? null : nameInput}
            {cards.data?.cards.length ? (
              <View style={{ gap: spacing.sm }}>
                <AppText variant="label" color="textMuted">
                  Paid with
                </AppText>
                <View style={[styles.wrap, { gap: spacing.sm }]}>
                  <Chip
                    label="Not set"
                    selected={draft.cardId === null}
                    onPress={() => set({ cardId: null })}
                  />
                  {cards.data.cards.map(c => (
                    <Chip
                      key={c.id}
                      label={c.last4 ? `${c.nickname} ${c.last4}` : c.nickname}
                      selected={draft.cardId === c.id}
                      onPress={() => set({ cardId: c.id })}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            <Input
              label="Notes"
              value={draft.notes}
              onChangeText={notes => set({ notes })}
              multiline
              maxLength={500}
              placeholder="Shared with family, for example"
            />
          </>
        ) : null}
      </View>

      <CurrencySheet
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        title="Which currency is the price in?"
        value={draft.currency}
        onChange={currency => {
          set({ currency });
          setCurrencyOpen(false);
        }}
      />
    </Screen>
  );
}

/** The price is the one thing this form needs, so it is the biggest thing on it. */
function PriceInput({
  value,
  onChange,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
}) {
  const { colors, typography } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={text => onChange(text.replace(/[^\d.,]/g, ''))}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      keyboardType="decimal-pad"
      placeholder="0.00"
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.link}
      maxLength={12}
      maxFontSizeMultiplier={1.4}
      accessibilityLabel="Price for each charge"
      style={[
        styles.price,
        typography.figure,
        {
          color: colors.text,
          borderBottomColor: invalid
            ? colors.danger
            : focused
            ? colors.primary
            : colors.border,
        },
      ]}
    />
  );
}

/** Says exactly when the phone will remind the user, from their own setting. */
function ReminderNote({ trial, cadence }: { trial: boolean; cadence: Cadence }) {
  const { settings } = useReminderSettings();
  if (!settings) return null;
  // Same rule as planReminders: a week before a weekly charge is the previous charge.
  const days = trial
    ? trialReminderDays(settings.days)
    : cadence === 'WEEKLY'
    ? settings.days.filter(d => d < 7)
    : settings.days;
  const reminder = !settings.on
    ? 'Reminders are off. You can turn them on in Settings.'
    : days.length
    ? `We remind you ${reminderPhrase(days)}.`
    : 'A week’s notice is too early for a weekly charge, so there is no reminder.';
  return (
    <AppText variant="caption" color="textMuted">
      {trial ? 'Cancel before this day to pay nothing. ' : ''}
      {reminder}
    </AppText>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  price: { flex: 1, minHeight: 56, paddingVertical: 4, borderBottomWidth: 2 },
  currency: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
  },
  toggle: { minHeight: 48 },
});
