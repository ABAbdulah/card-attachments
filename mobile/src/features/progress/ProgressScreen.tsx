import { useNavigation } from '@react-navigation/native';
import { Award, Lock, Scissors, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { errorMessage } from '../../api/client';
import { useProgress, useSubscriptions, useUpdateMe } from '../../api/queries';
import type { Progress, Subscription } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import {
  IconTile,
  LinkText,
  List,
  ListRow,
  Section,
} from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { MoneyCounter } from '../../components/MoneyCounter';
import { ProgressBar } from '../../components/Progress';
import { HeaderButton, Screen } from '../../components/Screen';
import { Sheet } from '../../components/Sheet';
import { ErrorState, Skeleton } from '../../components/States';
import { formatDay, formatMoney, readable } from '../../lib/format';
import { toast } from '../../store/ui';
import { useTheme } from '../../theme';

/** The Savings tab: money first, the game second. */
export function ProgressScreen() {
  const { data, error, isLoading, refetch, isRefetching } = useProgress();
  const subscriptions = useSubscriptions();

  const share = ({ savings }: Progress) =>
    Share.share({
      message:
        savings.monthly > 0
          ? `I cut ${formatMoney(
              savings.monthly,
              savings.currency,
            )} a month of subscriptions I wasn’t using, with CardSweep.`
          : 'I’m tracking every subscription on my card with CardSweep.',
    }).catch(() => undefined);

  return (
    <Screen
      title="Savings"
      actions={
        data ? (
          <HeaderButton
            icon={Share2}
            label="Share your savings"
            onPress={() => share(data)}
          />
        ) : undefined
      }
      refreshing={isRefetching}
      onRefresh={() => {
        refetch();
        subscriptions.refetch();
      }}
    >
      {isLoading ? (
        <>
          <Skeleton height={130} />
          <Skeleton height={220} />
        </>
      ) : error || !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <Saved data={data} />
          <WhatYouCut
            cancelled={(subscriptions.data?.subscriptions ?? []).filter(
              s => s.status === 'CANCELLED',
            )}
            currency={data.savings.currency}
          />
          <Level data={data} />
        </>
      )}
    </Screen>
  );
}

function Saved({ data }: { data: Progress }) {
  const { spacing } = useTheme();
  const [goalOpen, setGoalOpen] = useState(false);
  const { monthly, lifetime, goalMonthly, activeMonthly, currency } =
    data.savings;
  // The running total starts at zero on the day of the first cancellation.
  const hasTotal = lifetime >= 1;
  const share = goalMonthly ? monthly / goalMonthly : 0;

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="body" color="textMuted">
          {hasTotal ? 'Saved so far' : 'You save each month'}
        </AppText>
        <MoneyCounter
          value={hasTotal ? lifetime : monthly}
          currency={currency}
          color={monthly > 0 ? 'success' : 'text'}
        />
        {hasTotal ? (
          <AppText variant="body" color="textMuted">
            and{' '}
            <AppText variant="bodyStrong" tabular>
              {formatMoney(monthly, currency)}
            </AppText>{' '}
            more every month
          </AppText>
        ) : monthly === 0 ? (
          <AppText variant="body" color="textMuted">
            Cancel one subscription you don’t use, and what you save shows here.
          </AppText>
        ) : null}
      </View>

      {goalMonthly ? (
        <View style={{ gap: spacing.sm }}>
          <View style={[styles.row, { gap: spacing.md }]}>
            <AppText variant="body" style={styles.flex}>
              Goal: {formatMoney(goalMonthly, currency)} a month
            </AppText>
            <LinkText
              label="Change"
              accessibilityLabel="Change your goal"
              onPress={() => setGoalOpen(true)}
            />
          </View>
          <ProgressBar
            progress={share}
            color="success"
            accessibilityLabel="Savings goal"
          />
          <AppText variant="caption" color="textMuted" tabular>
            {share >= 1
              ? 'Goal reached'
              : `${Math.round(share * 100)}%, ${formatMoney(
                  goalMonthly - monthly,
                  currency,
                )} a month to go`}
          </AppText>
        </View>
      ) : (
        <Button
          label="Set a savings goal"
          variant="secondary"
          onPress={() => setGoalOpen(true)}
        />
      )}

      <GoalSheet
        visible={goalOpen}
        onClose={() => setGoalOpen(false)}
        currency={currency}
        current={goalMonthly}
        suggestion={activeMonthly * 0.2}
      />
    </View>
  );
}

function WhatYouCut({
  cancelled,
  currency,
}: {
  cancelled: Subscription[];
  currency: string;
}) {
  const navigation = useNavigation();
  if (!cancelled.length)
    return (
      <Section title="What you cut">
        <ListRow
          leading={<IconTile icon={Scissors} tone="success" />}
          title="Nothing yet"
          meta="Look for one you have not used this month"
          metaLines={2}
          onPress={() =>
            navigation.navigate('Tabs', { screen: 'Subscriptions' })
          }
          accessibilityHint="Opens your subscriptions"
        />
      </Section>
    );
  return (
    <Section title="What you cut" right={String(cancelled.length)}>
      <List>
        {[...cancelled]
          .sort((a, b) => b.cost.monthly - a.cost.monthly)
          .map(s => (
            <ListRow
              key={s.id}
              leading={
                <MerchantAvatar
                  name={s.name}
                  slug={s.merchantSlug}
                  category={s.category}
                  color={s.brandColor}
                />
              }
              title={s.name}
              meta={
                s.verifiedAt
                  ? 'Confirmed by your statement'
                  : s.cancelledAt
                  ? `Cancelled ${formatDay(s.cancelledAt)}`
                  : 'Cancelled'
              }
              metaColor={s.verifiedAt ? 'success' : 'textMuted'}
              amount={formatMoney(s.cost.monthly, currency)}
              amountNote="a month"
              amountColor="success"
              onPress={() =>
                navigation.navigate('SubscriptionDetail', { id: s.id })
              }
            />
          ))}
      </List>
    </Section>
  );
}

/** Level, badges and streak in one small block. Everything else is behind it. */
function Level({ data }: { data: Progress }) {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const { level, title, xp, levelStartXp, nextLevelXp, streak, badges } = data;
  const earned = badges.filter(b => b.earned);
  const next = badges.find(b => !b.earned);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Level ${level}, ${title}. ${earned.length} of ${badges.length} badges.`}
        accessibilityHint="Shows your badges"
        style={{ gap: spacing.md }}
      >
        <View style={[styles.row, { gap: spacing.md }]}>
          <AppText variant="heading" style={styles.flex}>
            Level {level}, {title}
          </AppText>
          <AppText variant="label" color="textMuted" tabular>
            {nextLevelXp ? `${nextLevelXp - xp} XP to go` : `${xp} XP`}
          </AppText>
        </View>
        <ProgressBar
          progress={
            nextLevelXp ? (xp - levelStartXp) / (nextLevelXp - levelStartXp) : 1
          }
          color="reward"
          height={6}
        />
        {earned.length ? (
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {earned.map(b => (
              <Medal key={b.id} earned />
            ))}
          </View>
        ) : null}
        <AppText variant="caption" color="textMuted">
          {next ? `Next badge: ${next.name}. ${readable(next.description)}` : 'Every badge earned.'}{' '}
          <AppText variant="caption" color="link">
            See all
          </AppText>
        </AppText>
      </Pressable>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={`${earned.length} of ${badges.length} badges`}
      >
        <ScrollView
          style={styles.shrink}
          contentContainerStyle={{ gap: spacing.xl }}
        >
          {streak.months > 0 ? (
            <AppText variant="body" color="textMuted">
              Streak: {streak.months} {streak.months === 1 ? 'month' : 'months'}
              .{streak.activeThisMonth
                ? ''
                : ' Scan a statement this month to keep it.'}
            </AppText>
          ) : null}
          <List>
            {[...badges]
              .sort((a, b) => Number(b.earned) - Number(a.earned))
              .map(b => (
                <ListRow
                  key={b.id}
                  leading={<Medal earned={b.earned} />}
                  title={b.name}
                  meta={
                    b.earned && b.earnedAt
                      ? `Earned ${formatDay(b.earnedAt)}`
                      : readable(b.description)
                  }
                  metaLines={2}
                  dim={!b.earned}
                />
              ))}
          </List>
          {data.recent.length ? (
            <Section title="Recent XP">
              <List>
                {data.recent.map(r => (
                  <ListRow
                    key={r.id}
                    title={r.label}
                    meta={formatDay(r.at)}
                    amount={`+${r.xp}`}
                    amountColor="reward"
                  />
                ))}
              </List>
            </Section>
          ) : null}
        </ScrollView>
      </Sheet>
    </>
  );
}

function Medal({ earned }: { earned: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.medal,
        {
          backgroundColor: earned ? `${colors.reward}26` : colors.surfaceRaised,
        },
      ]}
    >
      {earned ? (
        <Award color={colors.reward} size={22} />
      ) : (
        <Lock color={colors.textMuted} size={18} />
      )}
    </View>
  );
}

function GoalSheet({
  visible,
  onClose,
  currency,
  current,
  suggestion,
}: {
  visible: boolean;
  onClose: () => void;
  currency: string;
  current: number | null;
  suggestion: number;
}) {
  const [value, setValue] = useState(
    current
      ? String(current)
      : suggestion > 0
      ? String(Math.round(suggestion))
      : '',
  );
  const update = useUpdateMe();
  const amount = Number(value);

  const save = (goal: number | null) =>
    update.mutate(
      { savingsGoalMonthly: goal },
      {
        onSuccess: onClose,
        onError: e => toast(errorMessage(e), 'error'),
      },
    );

  return (
    <Sheet visible={visible} onClose={onClose} title="Monthly savings goal">
      <AppText variant="body" color="textMuted">
        How much do you want to cut from subscriptions each month?
        {suggestion > 0
          ? ` A fifth of what you pay now is ${formatMoney(
              Math.round(suggestion),
              currency,
            )}.`
          : ''}
      </AppText>
      <Input
        label={`Goal in ${currency}`}
        value={value}
        onChangeText={t => setValue(t.replace(/[^\d.]/g, ''))}
        keyboardType="decimal-pad"
      />
      <Button
        label="Save goal"
        disabled={!(amount > 0)}
        loading={update.isPending}
        onPress={() => save(amount)}
      />
      {current ? (
        <Button
          label="Remove goal"
          variant="ghost"
          onPress={() => save(null)}
        />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  medal: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
