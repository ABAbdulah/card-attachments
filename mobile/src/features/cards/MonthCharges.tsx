import { useNavigation } from '@react-navigation/native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Subscription } from '../../api/types';
import { AppText } from '../../components/AppText';
import { List, ListRow, Section } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { ProgressBar } from '../../components/Progress';
import {
  formatDay,
  formatMoney,
  monthName,
  relativeDay,
  todayIso,
} from '../../lib/format';
import {
  chargesBetween,
  monthOf,
  monthRange,
  shiftMonth,
  splitMonth,
  sumOf,
  type Charge,
} from '../../lib/schedule';
import { useTheme } from '../../theme';

type Props = {
  subscriptions: Subscription[];
  currency: string;
  /** Next month instead of this one. */
  next: boolean;
};

/** What the subscriptions cost in one month: paid and still to pay, or all of next month. */
export function MonthCharges({ subscriptions, currency, next }: Props) {
  const { spacing } = useTheme();
  const today = todayIso();
  const month = next ? shiftMonth(monthOf(today), 1) : monthOf(today);

  const { charges, paid, left } = useMemo(() => {
    const { from, to } = monthRange(month);
    const all = chargesBetween(subscriptions, from, to);
    return { charges: all, ...splitMonth(all, today) };
  }, [subscriptions, month, today]);

  if (!charges.length)
    return (
      <AppText variant="body" color="textMuted">
        No subscription on your list charges in {monthName(month)}.
      </AppText>
    );

  const money = (list: Charge[]) => formatMoney(sumOf(list), currency);

  if (next)
    return (
      <>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="body" color="textMuted">
            You will pay in {monthName(month)}
          </AppText>
          <AppText variant="money" tabular>
            {money(charges)}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {compare(sumOf(charges), subscriptions, today, currency)}
          </AppText>
        </View>
        <Section title={`Charges in ${monthName(month)}`}>
          <Rows charges={charges} currency={currency} />
        </Section>
      </>
    );

  return (
    <>
      <View style={{ gap: spacing.md }}>
        <View style={[styles.row, { gap: spacing.lg }]}>
          <View style={styles.flex}>
            <AppText variant="body" color="textMuted">
              Paid in {monthName(month)}
            </AppText>
            <AppText variant="figure" tabular numberOfLines={1} adjustsFontSizeToFit>
              {money(paid)}
            </AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="body" color="textMuted">
              Still to pay
            </AppText>
            <AppText variant="figure" tabular numberOfLines={1} adjustsFontSizeToFit>
              {money(left)}
            </AppText>
          </View>
        </View>
        <ProgressBar
          progress={sumOf(paid) / sumOf(charges)}
          accessibilityLabel="Paid so far this month"
        />
      </View>
      {left.length ? (
        <Section title="Still to pay">
          <Rows charges={left} currency={currency} />
        </Section>
      ) : null}
      {paid.length ? (
        <Section title="Already paid">
          <Rows charges={paid} currency={currency} done />
        </Section>
      ) : null}
    </>
  );
}

/** "Rs 2,100 more than December", so a yearly plan never comes as a surprise. */
function compare(
  total: number,
  subscriptions: Subscription[],
  today: string,
  currency: string,
): string {
  const { from, to } = monthRange(monthOf(today));
  const difference = Math.round(
    total - sumOf(chargesBetween(subscriptions, from, to)),
  );
  const month = monthName(monthOf(today));
  if (!difference) return `The same as ${month}`;
  return `${formatMoney(Math.abs(difference), currency)} ${
    difference > 0 ? 'more' : 'less'
  } than ${month}`;
}

function Rows({
  charges,
  currency,
  done,
}: {
  charges: Charge[];
  currency: string;
  done?: boolean;
}) {
  const navigation = useNavigation();
  return (
    <List>
      {charges.map(({ subscription: s, date, amount, trialEnd }) => (
        <ListRow
          key={s.id + date}
          leading={
            <MerchantAvatar
              name={s.name}
              slug={s.merchantSlug}
              category={s.category}
              color={s.brandColor}
              muted={done}
            />
          }
          title={s.name}
          meta={
            trialEnd
              ? `Free trial ends ${formatDay(date)}`
              : done
              ? formatDay(date)
              : relativeDay(date)
          }
          metaColor={trialEnd ? 'reward' : 'textMuted'}
          amount={formatMoney(amount, currency)}
          dim={done}
          onPress={() => navigation.navigate('SubscriptionDetail', { id: s.id })}
        />
      ))}
    </List>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
});
