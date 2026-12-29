import { useNavigation } from '@react-navigation/native';
import {
  CirclePlay,
  ExternalLink,
  FileText,
  Plus,
  ScanLine,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { errorMessage } from '../../api/client';
import {
  useCards,
  useClaimAdReward,
  useDeleteStatement,
  useExposure,
  useStatements,
  useSubscriptions,
} from '../../api/queries';
import type { ExposureMerchant, StatementSummary } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import {
  LinkText,
  List,
  ListRow,
  MiniButton,
  Section,
} from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { ProLock } from '../../components/ProLock';
import { HeaderButton, Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { Sheet } from '../../components/Sheet';
import { EmptyState, ErrorState, SkeletonList } from '../../components/States';
import { formatDay, formatMoney } from '../../lib/format';
import { rewardedAdsSupported, watchRewardedAd } from '../../lib/fullScreenAds';
import { toast } from '../../store/ui';
import { useTheme } from '../../theme';
import { CardArt } from './CardArt';
import { MonthCharges } from './MonthCharges';

type Tab = 'all' | 'this' | 'next';

/** Services that bill on a cycle, whether or not they are on the user's list. */
const isRecurring = (m: ExposureMerchant) =>
  m.subscriptionId !== null || (m.billing !== null && m.billing !== 'PURCHASE');

/** The forgotten ones first, then the ones on the list, then the cancelled ones. */
const riskOf = (m: ExposureMerchant) =>
  !m.subscriptionId ? 0 : m.subscriptionStatus === 'ACTIVE' ? 1 : 2;

const charges = (n: number) => `${n} ${n === 1 ? 'charge' : 'charges'}`;

export function CardsScreen() {
  const navigation = useNavigation();
  const { spacing } = useTheme();
  const exposure = useExposure();
  const cards = useCards();
  const statements = useStatements();
  const subscriptions = useSubscriptions();
  const [tab, setTab] = useState<Tab>('all');

  const refresh = () => {
    exposure.refetch();
    cards.refetch();
    statements.refetch();
    subscriptions.refetch();
  };

  const merchants = exposure.data?.merchants ?? [];
  const total = merchants.length + (exposure.data?.hiddenCount ?? 0);
  const tracked = subscriptions.data?.subscriptions ?? [];
  const cardList = cards.data?.cards ?? [];

  const noPayments = (
    <EmptyState
      title="No card payments yet"
      body="Scan a statement to see every shop and service that has your card, including the ones you forgot."
      action={
        <Button
          label="Scan a statement"
          icon={ScanLine}
          onPress={() => navigation.navigate('Import')}
        />
      }
    />
  );

  return (
    <Screen
      title="Cards"
      actions={
        <HeaderButton
          icon={ScanLine}
          label="Scan a statement"
          onPress={() => navigation.navigate('Import')}
        />
      }
      refreshing={exposure.isRefetching}
      onRefresh={refresh}
    >
      {exposure.isLoading || subscriptions.isLoading ? (
        <SkeletonList rows={6} />
      ) : exposure.error ? (
        <ErrorState error={exposure.error} onRetry={refresh} />
      ) : total === 0 && tracked.length === 0 ? (
        noPayments
      ) : (
        <>
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'all', label: 'All' },
              { value: 'this', label: 'This month' },
              { value: 'next', label: 'Next month' },
            ]}
          />
          {tab === 'all' ? (
            <>
              {cardList.length === 1 ? (
                <View style={[styles.row, { gap: spacing.lg }]}>
                  <CardArt card={cardList[0]!} />
                  <Count total={total} />
                </View>
              ) : cardList.length ? (
                <View style={{ gap: spacing.lg }}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.bleed}
                    contentContainerStyle={styles.cards}
                  >
                    {cardList.map(c => (
                      <CardArt key={c.id} card={c} />
                    ))}
                  </ScrollView>
                  <Count total={total} />
                </View>
              ) : null}
              {total === 0 ? (
                // Subscriptions were added by hand, but no statement was scanned.
                noPayments
              ) : (
                <Merchants
                  merchants={merchants}
                  hidden={exposure.data?.hiddenCount ?? 0}
                  currency={exposure.data?.currency ?? 'PKR'}
                />
              )}
              <Statements statements={statements.data?.statements ?? []} />
            </>
          ) : (
            <MonthCharges
              key={tab}
              subscriptions={tracked}
              currency={subscriptions.data?.currency ?? 'PKR'}
              next={tab === 'next'}
            />
          )}
        </>
      )}
    </Screen>
  );
}

function Count({ total }: { total: number }) {
  return (
    <View style={styles.flex}>
      <AppText variant="figure" tabular>
        {total}
      </AppText>
      <AppText variant="body" color="textMuted">
        {total === 1 ? 'place has charged you' : 'places have charged you'}
      </AppText>
    </View>
  );
}

function Merchants({
  merchants,
  hidden,
  currency,
}: {
  merchants: ExposureMerchant[];
  hidden: number;
  currency: string;
}) {
  const navigation = useNavigation();
  const { spacing } = useTheme();
  const [open, setOpen] = useState<ExposureMerchant | null>(null);

  const { recurring, shops } = useMemo(() => {
    const sorted = [...merchants].sort(
      (a, b) =>
        riskOf(a) - riskOf(b) || b.lastCharge.localeCompare(a.lastCharge),
    );
    return {
      recurring: sorted.filter(isRecurring),
      shops: sorted.filter(m => !isRecurring(m)),
    };
  }, [merchants]);

  const avatar = (m: ExposureMerchant, muted = false) => (
    <MerchantAvatar
      name={m.name}
      slug={m.key}
      category={m.category}
      color={m.brandColor}
      muted={muted}
    />
  );

  return (
    <>
      {recurring.length ? (
        <Section
          title="Can charge you again"
          right={hidden ? undefined : String(recurring.length)}
          note="Remove your card from the ones you no longer use."
        >
          <List>
            {recurring.map(m => {
              const { subscriptionId: id } = m;
              const last = `Last charge ${formatDay(m.lastCharge)}`;
              if (!id)
                return (
                  <ListRow
                    key={m.key}
                    leading={avatar(m)}
                    title={m.name}
                    meta={`Not on your list. ${last}`}
                    metaColor="reward"
                    metaLines={2}
                    trailing={
                      <MiniButton label="Check" onPress={() => setOpen(m)} />
                    }
                    onPress={() => setOpen(m)}
                  />
                );
              const cancelled = m.subscriptionStatus === 'CANCELLED';
              return (
                <ListRow
                  key={m.key}
                  leading={avatar(m, cancelled)}
                  title={m.name}
                  meta={`${cancelled ? 'Cancelled' : 'On your list'}. ${last}`}
                  metaLines={2}
                  amount={formatMoney(m.total, currency)}
                  amountNote="so far"
                  dim={cancelled}
                  onPress={() =>
                    navigation.navigate('SubscriptionDetail', { id })
                  }
                />
              );
            })}
          </List>
        </Section>
      ) : null}

      {hidden ? <Hidden count={hidden} /> : null}

      {shops.length ? (
        <Section
          title="One-off shops"
          right={hidden ? undefined : String(shops.length)}
        >
          <List>
            {shops.map(m => (
              <ListRow
                key={m.key}
                leading={avatar(m)}
                title={m.name}
                meta={`${charges(m.chargeCount)}, last ${formatDay(
                  m.lastCharge,
                )}`}
                amount={formatMoney(m.total, currency)}
                amountNote="so far"
                onPress={() => setOpen(m)}
              />
            ))}
          </List>
        </Section>
      ) : null}

      <Sheet visible={open !== null} onClose={() => setOpen(null)}>
        {open ? (
          <>
            <View style={[styles.row, { gap: spacing.md + 4 }]}>
              {avatar(open)}
              <View style={styles.flex}>
                <AppText variant="screen" accessibilityRole="header">
                  {open.name}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {charges(open.chargeCount)}, {formatMoney(open.total, currency)}{' '}
                  so far. Last on {formatDay(open.lastCharge)}.
                </AppText>
              </View>
            </View>
            <AppText variant="body" color="textMuted">
              {isRecurring(open)
                ? `${open.name} bills on a cycle, so it can charge this card again. Add it if you still pay for it. If you don’t, cancel it there and remove your card.`
                : `If you no longer shop here, remove your saved card in your ${open.name} account.`}
            </AppText>
            <View style={{ gap: spacing.md }}>
              {isRecurring(open) ? (
                <Button
                  label="Add it to my list"
                  icon={Plus}
                  onPress={() => {
                    setOpen(null);
                    navigation.navigate('AddSubscription', {
                      merchantSlug: open.key,
                    });
                  }}
                />
              ) : null}
              {open.manageUrl ? (
                <Button
                  label={`Open ${open.name}`}
                  variant="secondary"
                  icon={ExternalLink}
                  onPress={() =>
                    Linking.openURL(open.manageUrl!).catch(() =>
                      toast('Could not open the link.', 'error'),
                    )
                  }
                />
              ) : null}
            </View>
          </>
        ) : null}
      </Sheet>
    </>
  );
}

/** Free plan: how many are left out, and the two ways to see them. */
function Hidden({ count }: { count: number }) {
  const { spacing } = useTheme();
  const claim = useClaimAdReward();
  const [watching, setWatching] = useState(false);

  const watch = async () => {
    setWatching(true);
    try {
      const result = await watchRewardedAd();
      if (result === 'earned') {
        await claim.mutateAsync();
        toast('Full list unlocked for 24 hours.', 'success');
      } else {
        toast(
          result === 'skipped'
            ? 'Watch to the end to unlock the list.'
            : 'No video available right now. Try again later.',
          'info',
        );
      }
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setWatching(false);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <ProLock
        title={`${count} more ${count === 1 ? 'place has' : 'places have'} your card`}
        body="See the full list with Pro."
      />
      {rewardedAdsSupported ? (
        <Button
          label="Watch a video: full list for 24 hours"
          icon={CirclePlay}
          variant="secondary"
          loading={watching}
          onPress={watch}
        />
      ) : null}
    </View>
  );
}

function Statements({ statements }: { statements: StatementSummary[] }) {
  const { colors } = useTheme();
  const remove = useDeleteStatement();
  const [open, setOpen] = useState(false);

  const confirmRemove = (s: StatementSummary) =>
    Alert.alert(
      'Remove this statement?',
      `Card payments from ${s.bank} are deleted. Subscriptions you confirmed stay on your list.`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            if (statements.length === 1) setOpen(false);
            remove.mutate(s.id, {
              onError: e => toast(errorMessage(e), 'error'),
            });
          },
        },
      ],
    );

  if (!statements.length) return null;
  return (
    <>
      <ListRow
        leading={<FileText color={colors.textMuted} size={20} />}
        title={`${statements.length} ${
          statements.length === 1 ? 'statement' : 'statements'
        } scanned`}
        trailing={
          <LinkText
            label="Manage"
            accessibilityLabel="Manage scanned statements"
            onPress={() => setOpen(true)}
          />
        }
      />
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Statements scanned"
      >
        <ScrollView style={styles.shrink}>
          <List>
            {statements.map(s => (
              <ListRow
                key={s.id}
                title={s.bank}
                meta={`${formatDay(s.periodStart)} to ${formatDay(
                  s.periodEnd,
                )}, ${s.charges} payments`}
                metaLines={2}
                trailing={
                  <Pressable
                    onPress={() => confirmRemove(s)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove the ${s.bank} statement`}
                    style={styles.iconButton}
                  >
                    <Trash2 color={colors.danger} size={20} />
                  </Pressable>
                }
              />
            ))}
          </List>
        </ScrollView>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  bleed: { marginHorizontal: -20 },
  cards: { paddingHorizontal: 20, gap: 12 },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
