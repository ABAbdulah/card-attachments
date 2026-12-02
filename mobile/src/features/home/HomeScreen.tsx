import { useNavigation } from '@react-navigation/native';
import {
  Bell,
  ChevronRight,
  Flame,
  ScanLine,
  Settings,
  ScanSearch,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useDashboard } from '../../api/queries';
import type { Dashboard } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { MoneyCounter } from '../../components/MoneyCounter';
import { ProgressBar } from '../../components/Progress';
import { HeaderButton, Screen } from '../../components/Screen';
import { EmptyState, ErrorState, Skeleton } from '../../components/States';
import { Surface } from '../../components/Surface';
import { formatMoney, relativeDay } from '../../lib/format';
import { useTheme } from '../../theme';
import { Checklist } from './Checklist';



export function HomeScreen() {
  const navigation = useNavigation();
  const { data, error, isLoading, refetch, isRefetching } = useDashboard();

  return (
    <Screen
      title="Your subscriptions"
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
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {isLoading ? (
        <HomeSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : data ? (
        <HomeContent data={data} />
      ) : null}
    </Screen>
  );
}

function HomeContent({ data }: { data: Dashboard }) {
  const navigation = useNavigation();
  const { colors, spacing, radius } = useTheme();
  const empty = data.activeCount === 0 && data.cancelledCount === 0;

  if (empty && data.pendingCandidates === 0) {
    return (
      <EmptyState
        icon={ScanLine}
        title="Let?s find your subscriptions"
        body="Upload a bank statement to see recurring charges, or add them yourself."
        action={
          <Button
            label="Scan a statement"
            icon={ScanLine}
            onPress={() => navigation.navigate('Import')}
          />
        }
      />
    );
  }

  const { progress } = data;
  const levelSpan = progress.nextLevelXp
    ? progress.nextLevelXp - progress.levelStartXp
    : 1;
  const levelProgress = progress.nextLevelXp
    ? (progress.xp - progress.levelStartXp) / levelSpan
    : 1;

  return (
    <>
      <View style={{ gap: spacing.md }}>
        <Surface style={{ gap: spacing.sm, backgroundColor: colors.surfaceTint, borderBottomRightRadius: 8 }}>
          <AppText variant="label" color="textMuted">Due this month</AppText>
          <MoneyCounter value={data.dueThisMonth} currency={data.currency} />
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {formatMoney(data.paidThisMonth, data.currency)} paid / {formatMoney(data.remainingThisMonth, data.currency)} still to come
          </AppText>
          <View style={[styles.split, { borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs }]}>
            <Stat label="Monthly average" value={formatMoney(data.monthlyAverage, data.currency)} />
            <Stat label="Per year" value={formatMoney(data.yearlyTotal, data.currency)} />
          </View>
        </Surface>
        <Checklist data={data} />
      </View>

      <View style={{ gap: spacing.xs }}>
        {data.upcoming.slice(0, 3).map(item => (
          <Pressable
            key={item.id + item.date}
            onPress={() => navigation.navigate('SubscriptionDetail', { id: item.id })}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.trial ? 'trial ends ' : 'renews '}${relativeDay(item.date)}, ${formatMoney(item.amount, data.currency)}`}
            style={({ pressed }) => [styles.row, styles.renewal, { gap: spacing.md, borderBottomColor: colors.border, backgroundColor: pressed ? colors.surfaceRaised : 'transparent' }]}
          >
            <MerchantAvatar name={item.name} color={item.brandColor} size={38} />
            <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>{item.name}</AppText>
            <AppText variant="caption" color={item.trial ? 'reward' : 'textMuted'} numberOfLines={1}>
              {item.trial ? `Trial ends ${relativeDay(item.date)}` : relativeDay(item.date)}
            </AppText>
            <AppText variant="bodyStrong" tabular>{formatMoney(item.amount, data.currency)}</AppText>
          </Pressable>
        ))}
      </View>

      {data.pendingCandidates > 0 ? (
        <Surface
          onPress={() => navigation.navigate('Review')}
          raised
          accessibilityLabel={`${data.pendingCandidates} suggestions to review`}
          style={[styles.row, { gap: spacing.md, backgroundColor: colors.surfaceRaised }]}
        >
          <ScanSearch color={colors.primary} size={22} />
          <AppText variant="bodyStrong" style={styles.flex}>
            {data.pendingCandidates} {data.pendingCandidates === 1 ? 'suggestion' : 'suggestions'} to review
          </AppText>
          <ChevronRight color={colors.textMuted} size={20} />
        </Surface>
      ) : null}

      <Pressable
        onPress={() => navigation.navigate('Tabs', { screen: 'Progress' })}
        accessibilityRole="button"
        accessibilityLabel={`Saving ${formatMoney(data.savedMonthly, data.currency)} a month. Level ${progress.level}, ${progress.title}. ${progress.streak.months} month streak.`}
        style={[styles.rewardStrip, { borderTopColor: colors.border, borderBottomColor: colors.border }]}
      >
        <AppText variant="label" color="success" numberOfLines={1}>{formatMoney(data.savedMonthly, data.currency)} saved/mo</AppText>
        <View style={[styles.levelBadge, { backgroundColor: `${colors.reward}26`, borderRadius: radius.sm }]}>
          <AppText variant="label" color="reward" tabular>Lv {progress.level}</AppText>
        </View>
        <View style={styles.progressFlex}>
          <ProgressBar progress={levelProgress} color="reward" height={3} accessibilityLabel="Progress to next level" />
        </View>
        <View style={[styles.row, { gap: spacing.xs }]}>
          <Flame color={progress.streak.months > 0 ? colors.reward : colors.textMuted} size={16} />
          <AppText variant="label" color={progress.streak.months > 0 ? 'reward' : 'textMuted'} tabular>{progress.streak.months}</AppText>
        </View>
      </Pressable>

    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.flex}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText variant="bodyStrong" tabular>
        {value}
      </AppText>
    </View>
  );
}

function HomeSkeleton() {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.lg }} accessibilityLabel="Loading">
      <Skeleton height={170} />
      <Skeleton height={84} />
      <Skeleton height={220} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  split: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, gap: 16 },
  renewal: { minHeight: 56, paddingHorizontal: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  rewardStrip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10 },
  progressFlex: { flex: 1 },
  levelBadge: {
    minWidth: 32,
    height: 32,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
