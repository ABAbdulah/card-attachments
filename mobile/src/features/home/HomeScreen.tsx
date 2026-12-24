import { useNavigation } from '@react-navigation/native';
import {
  Bell,
  ChevronRight,
  Plus,
  ScanLine,
  ScanSearch,
  Scissors,
  Settings,
  ShieldCheck,
} from 'lucide-react-native';
import { Image, StyleSheet, View } from 'react-native';
import { useDashboard, useSubscriptions } from '../../api/queries';
import type { Dashboard, Subscription } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { ListRow, Notice, Section } from '../../components/List';
import { MoneyCounter } from '../../components/MoneyCounter';
import { ProgressBar } from '../../components/Progress';
import { HeaderButton, Screen } from '../../components/Screen';
import { StackBar, useShade } from '../../components/StackBar';
import { EmptyState, ErrorState, Skeleton } from '../../components/States';
import { formatMoney, monthName, todayIso } from '../../lib/format';
import { monthOf } from '../../lib/schedule';
import { useTheme } from '../../theme';
import { Checklist } from './Checklist';
import { HomeCharges } from './HomeCharges';

export function HomeScreen() {
  const navigation = useNavigation();
  const dashboard = useDashboard();
  const subscriptions = useSubscriptions();
  const { data } = dashboard;
  const error = dashboard.error ?? subscriptions.error;
  const refresh = () => {
    dashboard.refetch();
    subscriptions.refetch();
  };

  return (
    <Screen
      title="CardSweep"
      mark={
        <Image
          source={require('../../../assets/brand/cardsweep-icon.png')}
          style={styles.logo}
          accessibilityIgnoresInvertColors
        />
      }
      actions={
        <>
          <HeaderButton
            icon={Bell}
            label={
              data?.unreadAlerts
                ? `Alerts, ${data.unreadAlerts} unread`
                : 'Alerts'
            }
            badge={!!data?.unreadAlerts}
            onPress={() => navigation.navigate('Alerts')}
          />
          <HeaderButton
            icon={Settings}
            label="Settings"
            onPress={() => navigation.navigate('Settings')}
          />
        </>
      }
      refreshing={dashboard.isRefetching}
      onRefresh={refresh}
    >
      {data && subscriptions.data ? (
        <HomeContent
          data={data}
          subscriptions={subscriptions.data.subscriptions}
        />
      ) : error ? (
        <ErrorState error={error} onRetry={refresh} />
      ) : (
        <HomeSkeleton />
      )}
    </Screen>
  );
}

function HomeContent({
  data,
  subscriptions,
}: {
  data: Dashboard;
  subscriptions: Subscription[];
}) {
  const navigation = useNavigation();
  const { colors, spacing } = useTheme();
  const { currency } = data;
  const empty = data.activeCount === 0 && data.cancelledCount === 0;

  if (empty && data.pendingCandidates === 0) return <FirstTime />;

  const review = data.pendingCandidates;

  return (
    <>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="body" color="textMuted">
          Left to pay in {monthName(monthOf(todayIso()))}
        </AppText>
        <MoneyCounter value={data.remainingThisMonth} currency={currency} />
        <ProgressBar
          progress={
            data.dueThisMonth > 0 ? data.paidThisMonth / data.dueThisMonth : 0
          }
          accessibilityLabel="Paid so far this month"
        />
        <View style={[styles.between, { gap: spacing.md }]}>
          <AppText variant="caption" color="textMuted" tabular>
            {formatMoney(data.paidThisMonth, currency)} paid
          </AppText>
          <AppText variant="caption" color="textMuted" tabular>
            {formatMoney(data.dueThisMonth, currency)} in total
          </AppText>
        </View>
      </View>

      {review > 0 ? (
        <Notice
          icon={ScanSearch}
          right="Review"
          onPress={() => navigation.navigate('Review')}
          accessibilityLabel={`${review} ${
            review === 1 ? 'charge needs' : 'charges need'
          } your answer. Review.`}
        >
          <AppText variant="bodyStrong">
            {review} {review === 1 ? 'charge needs' : 'charges need'} your answer
          </AppText>
        </Notice>
      ) : null}

      <HomeCharges
        subscriptions={subscriptions}
        currency={currency}
        activeCount={data.activeCount}
      />

      {data.categories.length > 1 ? <WhereItGoes data={data} /> : null}

      <View>
        {data.savedMonthly > 0 ? (
          <ListRow
            leading={<Scissors color={colors.success} size={20} />}
            title={`You cut ${formatMoney(data.savedMonthly, currency)} a month`}
            trailing={<ChevronRight color={colors.textMuted} size={20} />}
            onPress={() => navigation.navigate('Tabs', { screen: 'Progress' })}
            accessibilityHint="Opens Savings"
          />
        ) : null}
        <Checklist data={data} />
      </View>
    </>
  );
}

/** The two biggest categories by name, the rest as one line. */
function WhereItGoes({ data }: { data: Dashboard }) {
  const { spacing } = useTheme();
  const shade = useShade();
  const { categories, currency } = data;
  const named = categories.length > 3 ? 2 : categories.length;
  const rest = categories.slice(named);
  const rows = [
    ...categories.slice(0, named),
    ...(rest.length
      ? [
          {
            name: `${rest.length} other categories`,
            monthly: rest.reduce((sum, c) => sum + c.monthly, 0),
          },
        ]
      : []),
  ];
  return (
    <Section
      title="Where it goes"
      right={`${formatMoney(data.monthlyAverage, currency)} a month`}
    >
      <View style={{ gap: spacing.md, marginTop: spacing.sm }}>
        <StackBar parts={rows.map(r => r.monthly)} />
        {rows.map((r, i) => (
          <View key={r.name} style={[styles.row, { gap: spacing.md }]}>
            <View style={[styles.dot, { backgroundColor: shade(i) }]} />
            <AppText variant="body" style={styles.flex} numberOfLines={1}>
              {r.name}
            </AppText>
            <AppText variant="bodyStrong" tabular>
              {formatMoney(r.monthly, currency)}
            </AppText>
          </View>
        ))}
      </View>
    </Section>
  );
}

function FirstTime() {
  const navigation = useNavigation();
  const { colors, spacing } = useTheme();
  return (
    <EmptyState
      mood="happy"
      title="See what your card pays for"
      body="Give CardSweep one bank statement. It lists every charge that repeats, with the date of the next one."
      action={
        <View style={{ gap: spacing.md }}>
          <Button
            label="Scan a statement"
            icon={ScanLine}
            onPress={() => navigation.navigate('Import')}
          />
          <Button
            label="Add one by hand"
            variant="secondary"
            icon={Plus}
            onPress={() => navigation.navigate('AddSubscription')}
          />
          <View style={[styles.row, styles.promise, { gap: spacing.sm }]}>
            <ShieldCheck color={colors.success} size={18} />
            <AppText variant="caption" color="textMuted" style={styles.shrink}>
              No bank login. The file is read once, then deleted.
            </AppText>
          </View>
        </View>
      }
    />
  );
}

function HomeSkeleton() {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xl }} accessibilityLabel="Loading">
      <Skeleton height={110} />
      <Skeleton height={260} />
      <Skeleton height={130} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  logo: { width: 32, height: 32, marginRight: 6 },
  dot: { width: 10, height: 10, borderRadius: 3 },
  promise: { justifyContent: 'center', marginTop: 6 },
});
