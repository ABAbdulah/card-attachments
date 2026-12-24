import { useQuery } from '@tanstack/react-query';
import {
  BellRing,
  Check,
  CreditCard,
  Infinity as InfinityIcon,
  Lock,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { errorMessage } from '../../api/client';
import {
  useBillingConfig,
  useDevPlan,
  useExposure,
  useMe,
  useSyncPlan,
} from '../../api/queries';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { IconTile, List, ListRow } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { PressableScale } from '../../components/Pressable';
import { Screen } from '../../components/Screen';
import { addDays, addMonths, formatDay, todayIso } from '../../lib/format';
import {
  buy,
  loadPlans,
  priceOf,
  restore,
  trialOf,
  type PurchasesPackage,
} from '../../lib/purchases';
import type { AppScreenProps } from '../../navigation/types';
import { toast, toastDone } from '../../store/ui';
import { useTheme } from '../../theme';

type PlanId = 'lifetime' | 'yearly';

/** The first day that costs money, from "7-day" or "1-month". */
function trialEnds(trial: string): string {
  const [length, unit] = trial.split('-');
  return unit === 'month'
    ? addMonths(todayIso(), Number(length))
    : addDays(todayIso(), Number(length));
}

/** "7 days", from "7-day". */
function trialLength(trial: string): string {
  const [length, unit] = trial.split('-');
  return `${length} ${unit}${length === '1' ? '' : 's'}`;
}

export function PaywallScreen({
  route,
  navigation,
}: AppScreenProps<'Paywall'>) {
  const { spacing } = useTheme();
  const config = useBillingConfig();
  const devPlan = useDevPlan();
  const syncPlan = useSyncPlan();
  const userId = useMe().data?.user.id;
  const [choice, setChoice] = useState<PlanId>('yearly');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);

  const purchasesEnabled = config.data?.purchasesEnabled ?? false;
  const devSwitch = config.data?.devPlanSwitch ?? false;
  const plans = useQuery({
    queryKey: ['pro-plans', userId],
    queryFn: () => loadPlans(userId!),
    enabled: purchasesEnabled && !!userId,
  });
  const yearly = plans.data?.yearly ?? null;
  const lifetime = plans.data?.lifetime ?? null;
  // Fall back to the other plan when the chosen one is not on sale.
  const plan: PlanId =
    choice === 'yearly'
      ? yearly
        ? 'yearly'
        : 'lifetime'
      : lifetime
      ? 'lifetime'
      : 'yearly';
  const selected = plan === 'yearly' ? yearly : lifetime;
  const trial = yearly ? trialOf(yearly) : null;

  const done = () => {
    navigation.goBack();
    toastDone('Pro is on');
  };

  const purchase = async (pack: PurchasesPackage) => {
    setBusy('buy');
    try {
      const result = await buy(pack);
      if (result === 'cancelled') return;
      if (result === 'pending') {
        toast('Payment is pending. Pro turns on once it clears.', 'info');
        return;
      }
      // The purchase is done: a failed check here must not look like a failed payment.
      const synced = await syncPlan.mutateAsync().catch(() => null);
      if (synced?.user.plan === 'PRO') {
        done();
        return;
      }
      navigation.goBack();
      toast('Purchase received. Pro turns on in a few minutes.', 'info');
    } catch {
      toast(
        'The purchase did not finish. If Google Play charged you, tap Restore purchase.',
        'error',
      );
    } finally {
      setBusy(null);
    }
  };

  const restorePurchases = async () => {
    setBusy('restore');
    try {
      await restore();
      const { user } = await syncPlan.mutateAsync();
      if (user.plan === 'PRO') done();
      else toast('No Pro purchase found on this Google account.', 'info');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen
      leading="close"
      footer={
        selected ? (
          <View style={{ gap: spacing.xs }}>
            <Button
              label={
                plan === 'yearly'
                  ? trial
                    ? `Start ${trial} free trial`
                    : `Get a year for ${priceOf(selected)}`
                  : `Get lifetime for ${priceOf(selected)}`
              }
              loading={busy === 'buy'}
              disabled={busy !== null}
              onPress={() => purchase(selected)}
            />
            <Button
              label="Restore purchase"
              variant="ghost"
              loading={busy === 'restore'}
              disabled={busy !== null}
              onPress={restorePurchases}
            />
          </View>
        ) : devSwitch ? (
          <Button
            label="Activate Pro (test account)"
            loading={devPlan.isPending}
            onPress={() =>
              devPlan.mutate('PRO', {
                onSuccess: done,
                onError: e => toast(errorMessage(e), 'error'),
              })
            }
          />
        ) : plans.isError ? (
          <Button
            label="Could not load prices. Try again"
            loading={plans.isFetching}
            onPress={() => plans.refetch()}
          />
        ) : (
          <Button
            label="Purchases open soon"
            loading={plans.isLoading}
            disabled
          />
        )
      }
    >
      <Hero reason={route.params?.reason} />

      <List>
        <ListRow
          leading={<IconTile icon={CreditCard} />}
          title="Everyone who has your card"
          meta="The full list. The free plan shows three."
          metaLines={2}
        />
        <ListRow
          leading={<IconTile icon={BellRing} />}
          title="Who still charges you"
          meta="Named, with the amount: charges after you cancel, and prices that went up"
          metaLines={2}
        />
        <ListRow
          leading={<IconTile icon={InfinityIcon} />}
          title="No limits and no ads"
          meta="Every statement, every card, every subscription"
          metaLines={2}
        />
      </List>

      {yearly || lifetime ? (
        <View
          style={[styles.plans, { gap: spacing.md }]}
          accessibilityRole="radiogroup"
        >
          {yearly ? (
            <PlanTile
              selected={plan === 'yearly'}
              onPress={() => setChoice('yearly')}
              name="Yearly"
              price={priceOf(yearly)}
              detail={trial ? `a year, after ${trialLength(trial)} free` : 'a year'}
            />
          ) : null}
          {lifetime ? (
            <PlanTile
              selected={plan === 'lifetime'}
              onPress={() => setChoice('lifetime')}
              name="Lifetime"
              price={priceOf(lifetime)}
              detail="once, it never renews"
            />
          ) : null}
        </View>
      ) : null}

      {selected && plan === 'yearly' ? (
        trial ? (
          <Timeline
            steps={[
              { when: 'Today', what: 'You pay nothing. Everything in Pro is open.' },
              {
                when: formatDay(trialEnds(trial)),
                what: `Google Play charges ${priceOf(
                  selected,
                )} for a year, unless you cancel before this day. It renews every year until you cancel.`,
              },
            ]}
          />
        ) : (
          <AppText variant="caption" color="textMuted">
            Renews every year at {priceOf(selected)} until you cancel in Google
            Play.
          </AppText>
        )
      ) : null}
    </Screen>
  );
}

/** The user's own merchants, and how many more are behind the lock. */
function Hero({ reason }: { reason?: string }) {
  const { colors, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const { data } = useExposure();
  const shown = data?.merchants.slice(0, 4) ?? [];
  const hidden = data?.hiddenCount ?? 0;
  const total = (data?.merchants.length ?? 0) + hidden;

  return (
    <View style={[styles.hero, { gap: spacing.md }]}>
      <Svg width={width} height={200} style={styles.glow}>
        <Defs>
          <RadialGradient id="proGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.4" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={200} fill="url(#proGlow)" />
      </Svg>
      {shown.length ? (
        <View
          style={styles.logos}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {shown.map(m => (
            <View
              key={m.key}
              style={[
                styles.logo,
                {
                  borderColor: colors.background,
                  backgroundColor: colors.background,
                },
              ]}
            >
              <MerchantAvatar
                name={m.name}
                slug={m.key}
                category={m.category}
                color={m.brandColor}
                size={56}
              />
            </View>
          ))}
          {hidden ? (
            <View
              style={[
                styles.logo,
                styles.more,
                {
                  borderColor: colors.background,
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <Lock color={colors.onPrimary} size={15} strokeWidth={2.6} />
              <AppText variant="label" color="onPrimary" tabular>
                +{hidden}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}
      <AppText variant="title" align="center" accessibilityRole="header">
        {hidden
          ? `See all ${total} places with your card`
          : 'Know every charge before it happens'}
      </AppText>
      {reason ? (
        <AppText variant="body" color="textMuted" align="center">
          {reason}
        </AppText>
      ) : null}
    </View>
  );
}

function PlanTile({
  selected,
  onPress,
  name,
  price,
  detail,
}: {
  selected: boolean;
  onPress: () => void;
  name: string;
  price: string;
  detail: string;
}) {
  const { colors, spacing, radius } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${name}, ${price} ${detail}`}
      style={[
        styles.tile,
        {
          gap: spacing.xs,
          padding: spacing.lg,
          borderRadius: radius.lg,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.surfaceTint : colors.surface,
        },
      ]}
    >
      <View style={styles.tileHead}>
        <AppText variant="label" style={styles.flex}>
          {name}
        </AppText>
        <View
          style={[
            styles.radio,
            {
              borderColor: selected ? colors.primary : colors.textMuted,
              backgroundColor: selected ? colors.primary : 'transparent',
            },
          ]}
        >
          {selected ? (
            <Check color={colors.onPrimary} size={14} strokeWidth={3} />
          ) : null}
        </View>
      </View>
      <AppText variant="screen" numberOfLines={1} adjustsFontSizeToFit tabular>
        {price}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {detail}
      </AppText>
    </PressableScale>
  );
}

/** What happens and when, so the first payment is never a surprise. */
function Timeline({ steps }: { steps: { when: string; what: string }[] }) {
  const { colors, spacing } = useTheme();
  return (
    <View>
      {steps.map(({ when, what }, i) => (
        <View key={when} style={[styles.step, { gap: spacing.lg }]}>
          <View style={styles.rail}>
            <View
              style={[
                styles.dot,
                {
                  borderColor: colors.primary,
                  backgroundColor: i ? 'transparent' : colors.primary,
                },
              ]}
            />
            {i < steps.length - 1 ? (
              <View style={[styles.line, { backgroundColor: colors.track }]} />
            ) : null}
          </View>
          <View style={[styles.flex, { paddingBottom: spacing.lg }]}>
            <AppText variant="bodyStrong">{when}</AppText>
            <AppText variant="caption" color="textMuted">
              {what}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center' },
  glow: { position: 'absolute', top: 0, left: -20 },
  logos: { flexDirection: 'row', marginBottom: 6, paddingLeft: 12 },
  logo: { borderWidth: 3, borderRadius: 22, marginLeft: -12 },
  more: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plans: { flexDirection: 'row' },
  tile: { flex: 1, borderWidth: 2 },
  tileHead: { flexDirection: 'row', alignItems: 'center' },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: { flexDirection: 'row' },
  rail: { width: 16, alignItems: 'center', paddingTop: 4 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  line: { flex: 1, width: 2, marginTop: 4 },
});
