import {
  CircleCheck,
  EllipsisVertical,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { errorMessage } from '../../api/client';
import {
  useDeleteSubscription,
  useMe,
  useSubscription,
} from '../../api/queries';
import type { Subscription, SubscriptionDetail } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { LinkText, List, ListRow, Notice, Section } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { HeaderButton, Screen } from '../../components/Screen';
import { Sheet } from '../../components/Sheet';
import { ErrorState, Skeleton } from '../../components/States';
import {
  CADENCE_EACH,
  CADENCE_LABEL,
  formatDay,
  formatMoney,
  relativeDay,
} from '../../lib/format';
import type { AppScreenProps } from '../../navigation/types';
import { toast } from '../../store/ui';
import { useTheme } from '../../theme';
import { useCancelSubscription } from './useCancelSubscription';

const FIRST_CHARGES = 6;

export function SubscriptionDetailScreen({
  route,
  navigation,
}: AppScreenProps<'SubscriptionDetail'>) {
  const { id, cancel: openCancel } = route.params;
  const { colors, spacing } = useTheme();
  const { data, error, isLoading, refetch } = useSubscription(id);
  const me = useMe();
  const currency = me.data?.user.homeCurrency ?? 'PKR';
  const { openSheet, sheetFor, reactivate, isPending } =
    useCancelSubscription(currency);
  const remove = useDeleteSubscription();
  const [menu, setMenu] = useState(false);

  // An alert can lead straight to the cancel steps. Open them once, when the data is here.
  const opened = useRef(false);
  useEffect(() => {
    if (!openCancel || !data || opened.current) return;
    opened.current = true;
    openSheet();
  }, [openCancel, data, openSheet]);

  if (isLoading) {
    return (
      <Screen leading="back">
        <Skeleton height={120} />
        <Skeleton height={200} />
      </Screen>
    );
  }
  if (error || !data) {
    return (
      <Screen leading="back">
        <ErrorState error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const s = data.subscription;
  const active = s.status === 'ACTIVE';

  const confirmDelete = () =>
    Alert.alert(
      'Remove from CardSweep?',
      `This deletes ${s.name} from your list. It does not cancel it with ${s.name}.`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            remove.mutate(s.id, {
              onSuccess: () => navigation.goBack(),
              onError: e => toast(errorMessage(e), 'error'),
            }),
        },
      ],
    );

  return (
    <Screen
      leading="back"
      actions={
        <>
          <HeaderButton
            icon={Pencil}
            label="Edit"
            onPress={() =>
              navigation.navigate('AddSubscription', { subscriptionId: s.id })
            }
          />
          <HeaderButton
            icon={EllipsisVertical}
            label="More options"
            onPress={() => setMenu(true)}
          />
        </>
      }
      footer={
        active ? (
          <Button
            label={`Cancel ${s.name}`}
            onPress={openSheet}
            loading={isPending}
          />
        ) : (
          <Button
            label="I’m paying for this again"
            variant="secondary"
            icon={RotateCcw}
            onPress={() => reactivate(s)}
            loading={isPending}
          />
        )
      }
    >
      <View style={{ gap: spacing.md }}>
        <View style={[styles.row, { gap: spacing.md + 4 }]}>
          <MerchantAvatar
            name={s.name}
            slug={s.merchantSlug}
            category={s.category}
            color={s.brandColor}
            size={52}
            muted={!active}
          />
          <View style={styles.flex}>
            <AppText
              variant="title"
              accessibilityRole="header"
              numberOfLines={2}
            >
              {s.name}
            </AppText>
            {s.category ? (
              <AppText variant="caption" color="textMuted">
                {s.category}
              </AppText>
            ) : null}
          </View>
        </View>
        <View style={[styles.price, { gap: spacing.sm }]}>
          <AppText
            variant="money"
            tabular
            color={active ? 'text' : 'textMuted'}
          >
            {formatMoney(s.cost.perCharge, currency)}
          </AppText>
          <AppText variant="body" color="textMuted" style={styles.each}>
            {CADENCE_EACH[s.cadence]}
          </AppText>
        </View>
        <Status subscription={s} />
      </View>

      <PriceNote subscription={s} currency={currency} />

      <History data={data} />

      <Section title="Details">
        <List>
          <Fact label="Billing" value={CADENCE_LABEL[s.cadence]} />
          {s.cadence !== 'YEARLY' ? (
            <Fact label="A year" value={formatMoney(s.cost.yearly, currency)} />
          ) : (
            <Fact
              label="A month"
              value={formatMoney(s.cost.monthly, currency)}
            />
          )}
          <Fact label="Card" value={s.card?.nickname ?? 'Not set'} />
          <Fact
            label="Added"
            value={
              s.source === 'DETECTED'
                ? 'Found in your statement'
                : 'Added by you'
            }
          />
          {s.notes ? <Fact label="Notes" value={s.notes} /> : null}
        </List>
      </Section>

      <Sheet visible={menu} onClose={() => setMenu(false)} title={s.name}>
        <List>
          <ListRow
            leading={<Pencil color={colors.textMuted} size={20} />}
            title="Edit price, date or card"
            onPress={() => {
              setMenu(false);
              navigation.navigate('AddSubscription', { subscriptionId: s.id });
            }}
          />
          <ListRow
            leading={<Trash2 color={colors.danger} size={20} />}
            title="Remove from CardSweep"
            meta="Does not stop the charge"
            tone="danger"
            onPress={() => {
              setMenu(false);
              confirmDelete();
            }}
          />
        </List>
      </Sheet>
      {sheetFor(data)}
    </Screen>
  );
}

function Status({ subscription: s }: { subscription: Subscription }) {
  const { colors, spacing } = useTheme();
  if (s.status === 'CANCELLED')
    return (
      <View style={[styles.row, { gap: spacing.sm }]}>
        <CircleCheck
          color={s.verifiedAt ? colors.success : colors.textMuted}
          size={18}
        />
        <AppText
          variant="body"
          color={s.verifiedAt ? 'success' : 'textMuted'}
          style={styles.flex}
        >
          {s.cancelledAt
            ? `Cancelled ${formatDay(s.cancelledAt)}`
            : 'Cancelled'}
          {s.verifiedAt
            ? ', confirmed by your statement'
            : '. Your next scan confirms it.'}
        </AppText>
      </View>
    );
  if (!s.nextRenewal)
    return (
      <AppText variant="body" color="textMuted">
        No charge date set. Edit it to get reminders.
      </AppText>
    );
  const relative = relativeDay(s.nextRenewal);
  const day = formatDay(s.nextRenewal);
  return (
    <AppText variant="body" color={s.trialEndsAt ? 'reward' : 'textMuted'}>
      {s.trialEndsAt ? 'Free trial ends ' : 'Next charge '}
      <AppText
        variant="bodyStrong"
        color={s.trialEndsAt ? 'reward' : 'text'}
      >
        {relative === day ? day : `${relative.toLowerCase()}, ${day}`}
      </AppText>
      {s.card && !s.trialEndsAt ? `, on ${s.card.nickname}` : ''}
      {s.trialEndsAt ? '. Cancel before then to pay nothing.' : ''}
    </AppText>
  );
}

/** Why the bank's number differs from the listed one. The most useful fact on this screen. */
function PriceNote({
  subscription: s,
  currency,
}: {
  subscription: Subscription;
  currency: string;
}) {
  if (s.currency === currency) return null;
  const listed = formatMoney(s.priceOriginal, s.currency, { exact: true });
  const paid = formatMoney(s.cost.perCharge, currency);
  return (
    <Notice>
      <AppText variant="body">
        {s.name} lists {listed}.{' '}
        {s.cost.basis === 'actual' ? (
          <>
            Your bank charged <AppText variant="bodyStrong">{paid}</AppText>{' '}
            after exchange rate and fees.
          </>
        ) : (
          <>
            That is about <AppText variant="bodyStrong">{paid}</AppText> at
            today’s rate. Bank fees are extra.
          </>
        )}
      </AppText>
    </Notice>
  );
}

function History({ data }: { data: SubscriptionDetail }) {
  const { spacing } = useTheme();
  const [all, setAll] = useState(false);
  const { charges, totalPaid, subscription } = data;

  if (!charges.length)
    return (
      <Section title="What you paid">
        <AppText variant="body" color="textMuted">
          No charges from a statement yet. Scan one to see what you really paid.
        </AppText>
      </Section>
    );

  return (
    <Section
      title="What you paid"
      right={`${formatMoney(totalPaid, charges[0]!.currency)} in total`}
    >
      <List>
        {(all ? charges : charges.slice(0, FIRST_CHARGES)).map((c, i) => {
          // Newest first, so the next item is the charge before this one.
          const before = charges[i + 1];
          const difference =
            before &&
            before.currency === c.currency &&
            subscription.billing !== 'USAGE'
              ? Math.round((c.amountLocal - before.amountLocal) * 100) / 100
              : 0;
          // Under 1% is the exchange rate moving, not a new price.
          const change =
            Math.abs(difference) >= c.amountLocal * 0.01 ? difference : 0;
          return (
            <View
              key={c.id}
              style={[styles.row, styles.charge, { gap: spacing.md }]}
            >
              <View style={styles.flex}>
                <AppText variant="body">{formatDay(c.date)}</AppText>
                {c.amountOriginal && c.originalCurrency ? (
                  <AppText variant="caption" color="textMuted" tabular>
                    {formatMoney(c.amountOriginal, c.originalCurrency, {
                      exact: true,
                    })}
                  </AppText>
                ) : null}
              </View>
              {change ? (
                <AppText
                  variant="caption"
                  color={change > 0 ? 'reward' : 'success'}
                  tabular
                  accessibilityLabel={`${formatMoney(
                    Math.abs(change),
                    c.currency,
                  )} ${change > 0 ? 'more' : 'less'} than before`}
                >
                  {change > 0 ? '+' : '−'}
                  {formatMoney(Math.abs(change), c.currency)}
                </AppText>
              ) : null}
              <AppText variant="bodyStrong" tabular style={styles.paid}>
                {formatMoney(c.amountLocal, c.currency)}
              </AppText>
            </View>
          );
        })}
      </List>
      {!all && charges.length > FIRST_CHARGES ? (
        <LinkText
          label={`Show all ${charges.length} charges`}
          onPress={() => setAll(true)}
        />
      ) : null}
    </Section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, styles.fact, { gap: spacing.lg }]}>
      <AppText variant="body" color="textMuted">
        {label}
      </AppText>
      <AppText variant="bodyStrong" style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  price: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  each: { paddingBottom: 6 },
  charge: { minHeight: 52, paddingVertical: 6 },
  paid: { minWidth: 84, textAlign: 'right' },
  fact: { minHeight: 48, justifyContent: 'space-between', paddingVertical: 6 },
  value: { flexShrink: 1, textAlign: 'right' },
});
