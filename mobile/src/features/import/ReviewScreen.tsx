import { X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { useCandidates, useReviewCandidates } from '../../api/queries';
import type { Candidate, Confidence } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import {
  CheckBox,
  LinkText,
  List,
  ListRow,
  Section,
} from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { PageTitle, Screen } from '../../components/Screen';
import { EmptyState, ErrorState, SkeletonList } from '../../components/States';
import { CADENCE_LABEL, formatDay, formatMoney } from '../../lib/format';
import { useInterstitial } from '../../lib/fullScreenAds';
import { haptics } from '../../lib/haptics';
import { PER_MONTH } from '../../lib/schedule';
import type { AppScreenProps } from '../../navigation/types';
import { toast, toastDone } from '../../store/ui';
import { useTheme } from '../../theme';
import { ScanAlerts } from './ScanAlerts';

const GROUPS: { confidence: Confidence; title: string; note?: string }[] = [
  { confidence: 'CONFIRMED', title: 'Charged on a steady cycle' },
  { confidence: 'LIKELY', title: 'Probably subscriptions' },
  {
    confidence: 'CHECK',
    title: 'Not sure, you decide',
    note: 'They charged once, stopped, or came at odd times.',
  },
];

/** True adds it, false drops it, undefined leaves it for later. */
type Decision = boolean | undefined;

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export function ReviewScreen({ route, navigation }: AppScreenProps<'Review'>) {
  const scan = route.params?.scan;
  const { spacing } = useTheme();
  const { data, error, isLoading, refetch } = useCandidates();
  const review = useReviewCandidates();
  const showAd = useInterstitial();
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});

  // Strong matches start ticked. The unsure ones wait for the user.
  useEffect(() => {
    if (!data) return;
    setDecisions(prev => {
      const next = { ...prev };
      for (const c of data.candidates)
        if (!(c.id in next))
          next[c.id] = c.confidence === 'CHECK' ? undefined : true;
      return next;
    });
  }, [data]);

  const candidates = useMemo(() => data?.candidates ?? [], [data]);
  const decide = (id: string, value: Decision) => {
    haptics.tap();
    setDecisions(prev => ({ ...prev, [id]: value }));
  };

  const kept = candidates.filter(c => decisions[c.id] === true);
  const decided = candidates.filter(c => decisions[c.id] !== undefined);
  const undecided = candidates.length - decided.length;
  const sure = candidates.filter(c => c.confidence !== 'CHECK').length;

  const save = () =>
    review.mutate(
      decided.map(c => ({ id: c.id, accept: decisions[c.id] === true })),
      {
        onSuccess: async ({ rewards, subscriptions }) => {
          await showAd();
          navigation.goBack();
          toastDone(
            subscriptions.length
              ? `${subscriptions.length} added to your list`
              : 'Saved',
            rewards,
          );
        },
        onError: err => toast(errorMessage(err), 'error'),
      },
    );

  return (
    <Screen
      leading="close"
      footer={
        candidates.length ? (
          <View style={{ gap: spacing.md }}>
            <Button
              label={
                kept.length
                  ? `Add ${count(kept.length, 'subscription', 'subscriptions')}`
                  : 'Save'
              }
              onPress={save}
              loading={review.isPending}
              disabled={decided.length === 0}
            />
            {undecided ? (
              <AppText variant="caption" color="textMuted" align="center">
                {undecided === 1
                  ? 'The one you leave stays on Home until you decide.'
                  : `The ${undecided} you leave stay on Home until you decide.`}
              </AppText>
            ) : null}
          </View>
        ) : undefined
      }
    >
      {isLoading ? (
        <SkeletonList />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : candidates.length === 0 ? (
        <EmptyState
          mood="happy"
          title="All reviewed"
          body="Nothing is waiting for you. Scan another statement any time."
          action={<Button label="Done" onPress={() => navigation.goBack()} />}
        />
      ) : (
        <>
          <PageTitle
            title={
              sure
                ? `We found ${count(sure, 'subscription', 'subscriptions')}`
                : `${count(
                    candidates.length,
                    'charge needs',
                    'charges need',
                  )} your answer`
            }
            body={
              <>
                <MonthlyTotal kept={kept} charges={scan?.charges} />
                {sure ? 'Untick any that are wrong.' : 'Tick the ones you pay for.'}
              </>
            }
          />
          {scan ? <ScanAlerts alerts={scan.alerts} /> : null}
          {GROUPS.map(({ confidence, title, note }) => {
            const items = candidates.filter(c => c.confidence === confidence);
            if (!items.length) return null;
            return (
              <Section key={confidence} title={title} note={note}>
                <List>
                  {items.map(c => (
                    <CandidateRow
                      key={c.id}
                      candidate={c}
                      decision={decisions[c.id]}
                      onDecide={value => decide(c.id, value)}
                    />
                  ))}
                </List>
              </Section>
            );
          })}
        </>
      )}
    </Screen>
  );
}

/** Follows the ticks. Left out when cards in different currencies cannot be added up. */
function MonthlyTotal({
  kept,
  charges,
}: {
  kept: Candidate[];
  charges?: number;
}) {
  const currency = kept[0]?.currency;
  if (!currency || kept.some(c => c.currency !== currency)) return null;
  const monthly = kept.reduce(
    (sum, c) => sum + c.lastAmountLocal * PER_MONTH[c.cadence ?? 'MONTHLY'],
    0,
  );
  return (
    <>
      About{' '}
      <AppText variant="bodyStrong" tabular>
        {formatMoney(Math.round(monthly), currency)} a month
      </AppText>
      {charges ? `, from ${count(charges, 'card payment', 'card payments')}` : ''}
      {'. '}
    </>
  );
}

function CandidateRow({
  candidate: c,
  decision,
  onDecide,
}: {
  candidate: Candidate;
  decision: Decision;
  onDecide: (value: Decision) => void;
}) {
  const { colors, spacing } = useTheme();
  const unsure = c.confidence === 'CHECK';
  const dropped = unsure && decision === false;
  const last = `last ${formatDay(c.lastCharge)}`;
  const charges =
    c.chargeCount === 1
      ? `1 charge, on ${formatDay(c.lastCharge)}`
      : `${c.chargeCount} charges, ${last}`;

  return (
    <ListRow
      leading={
        <View style={[styles.row, { gap: spacing.md + 2 }]}>
          <CheckBox checked={decision === true} />
          <MerchantAvatar
            name={c.name}
            slug={c.merchantKey}
            category={c.category}
            color={c.brandColor}
            size={40}
            muted={decision === false}
          />
        </View>
      }
      title={c.name}
      meta={
        dropped
          ? 'Won’t be added'
          : c.cadence
          ? `${CADENCE_LABEL[c.cadence]}, ${last}`
          : charges
      }
      amount={formatMoney(c.lastAmountLocal, c.currency)}
      amountNote={
        c.priceOriginal && c.originalCurrency
          ? formatMoney(c.priceOriginal, c.originalCurrency, { exact: true })
          : undefined
      }
      dim={decision === false}
      checked={decision === true}
      onPress={() =>
        // Unticking an unsure one goes back to "not decided", so nothing is lost by a slip.
        onDecide(decision === true ? (unsure ? undefined : false) : true)
      }
      trailing={
        dropped ? (
          <LinkText
            label="Undo"
            accessibilityLabel={`Undo, ${c.name}`}
            onPress={() => onDecide(undefined)}
          />
        ) : unsure ? (
          <Pressable
            onPress={() => onDecide(false)}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`${c.name} is not a subscription`}
            style={styles.drop}
          >
            <X color={colors.textMuted} size={20} />
          </Pressable>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  drop: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
