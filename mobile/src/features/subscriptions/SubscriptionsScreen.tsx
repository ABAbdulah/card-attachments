import { useNavigation } from '@react-navigation/native';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  ScanLine,
  Scissors,
  Search,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSubscriptions } from '../../api/queries';
import type { Subscription } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { List, ListRow, Section } from '../../components/List';
import { MoneyCounter } from '../../components/MoneyCounter';
import { HeaderButton, Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { StackBar, useShade } from '../../components/StackBar';
import { EmptyState, ErrorState, SkeletonList } from '../../components/States';
import { formatMoney } from '../../lib/format';
import { useTheme } from '../../theme';
import {
  groupSubscriptions,
  monthlyOf,
  type Sort,
} from './groupSubscriptions';
import { SubscriptionRow } from './SubscriptionRow';

export function SubscriptionsScreen() {
  const navigation = useNavigation();
  const { colors, spacing } = useTheme();
  const [sort, setSort] = useState<Sort>('category');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [showCancelled, setShowCancelled] = useState(false);
  const { data, error, isLoading, refetch, isRefetching } = useSubscriptions();
  const shade = useShade();
  const currency = data?.currency ?? 'PKR';

  const { active, cancelled } = useMemo(() => {
    const subs = data?.subscriptions ?? [];
    return {
      active: subs.filter(s => s.status === 'ACTIVE'),
      cancelled: subs.filter(s => s.status === 'CANCELLED'),
    };
  }, [data]);

  const needle = searching ? query.trim().toLowerCase() : '';
  const matches = (s: Subscription) =>
    s.name.toLowerCase().includes(needle) ||
    (s.category ?? '').toLowerCase().includes(needle);
  const groups = groupSubscriptions(active.filter(matches), sort);
  const cancelledShown = cancelled.filter(matches);
  const monthly = monthlyOf(active);
  const showBar = sort === 'category' && !needle && groups.length > 1;
  const estimated = active.some(s => s.cost.basis === 'estimated');

  const row = (s: Subscription) => (
    <SubscriptionRow
      key={s.id}
      subscription={s}
      currency={currency}
      onPress={() => navigation.navigate('SubscriptionDetail', { id: s.id })}
    />
  );

  return (
    <Screen
      title="Subscriptions"
      actions={
        <>
          {active.length + cancelled.length > 0 ? (
            <HeaderButton
              icon={searching ? X : Search}
              label={searching ? 'Close search' : 'Search'}
              onPress={() => {
                setQuery('');
                setSearching(!searching);
              }}
            />
          ) : null}
          <HeaderButton
            icon={Plus}
            label="Add a subscription"
            onPress={() => navigation.navigate('AddSubscription')}
          />
        </>
      }
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {isLoading ? (
        <SkeletonList />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          {searching ? (
            <Input
              icon={Search}
              value={query}
              onChangeText={setQuery}
              placeholder="Name or category"
              autoFocus
              returnKeyType="search"
              accessibilityLabel="Search your subscriptions"
            />
          ) : active.length ? (
            <View style={[styles.totals, { gap: spacing.md }]}>
              <View style={styles.flex}>
                <MoneyCounter
                  value={monthly}
                  currency={currency}
                  variant="figure"
                />
                <AppText variant="caption" color="textMuted">
                  {active.length} active, a month on average
                </AppText>
              </View>
              <View style={styles.right}>
                <AppText variant="bodyStrong" tabular>
                  {formatMoney(monthly * 12, currency)}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  a year
                </AppText>
              </View>
            </View>
          ) : null}

          {active.length === 0 ? (
            <EmptyState
              title="No active subscriptions"
              body="Scan a statement to find them, or add one by hand."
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
                </View>
              }
            />
          ) : (
            <>
              {active.length > 1 ? (
                <View style={{ gap: spacing.lg }}>
                  <Segmented
                    value={sort}
                    onChange={setSort}
                    options={[
                      { value: 'next', label: 'Next charge' },
                      { value: 'price', label: 'Price' },
                      { value: 'category', label: 'Category' },
                    ]}
                  />
                  {showBar ? (
                    <StackBar parts={groups.map(g => g.total ?? 0)} />
                  ) : null}
                </View>
              ) : null}
              {groups.map((g, i) => (
                <Section
                  key={g.title}
                  title={g.title}
                  dot={showBar ? shade(i) : undefined}
                  right={
                    g.total === undefined
                      ? undefined
                      : `${formatMoney(g.total, currency)} a month`
                  }
                >
                  <List>{g.items.map(row)}</List>
                </Section>
              ))}
              {needle && !groups.length && !cancelledShown.length ? (
                <AppText variant="body" color="textMuted">
                  Nothing on your list matches “{query.trim()}”.
                </AppText>
              ) : null}
            </>
          )}

          {cancelledShown.length ? (
            <View>
              <ListRow
                leading={<Scissors color={colors.success} size={20} />}
                title={`${cancelledShown.length} cancelled`}
                meta={`Saving ${formatMoney(
                  monthlyOf(cancelledShown),
                  currency,
                )} a month`}
                metaColor="success"
                trailing={
                  showCancelled || needle ? (
                    <ChevronUp color={colors.textMuted} size={20} />
                  ) : (
                    <ChevronDown color={colors.textMuted} size={20} />
                  )
                }
                onPress={() => setShowCancelled(!showCancelled)}
                accessibilityHint="Shows or hides cancelled subscriptions"
              />
              {showCancelled || needle ? (
                <List>{cancelledShown.map(row)}</List>
              ) : null}
            </View>
          ) : null}

          {estimated ? (
            <AppText variant="caption" color="textMuted">
              “est.” means converted at today’s market rate. Prices from your
              statement already include bank fees.
            </AppText>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  right: { alignItems: 'flex-end' },
  totals: { flexDirection: 'row', alignItems: 'flex-end' },
});
