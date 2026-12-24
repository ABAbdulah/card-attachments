import { useNavigation } from '@react-navigation/native';
import { CalendarDays, List as ListIcon } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Subscription } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Calendar } from '../../components/Calendar';
import { LinkText, List, ListRow, Section } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import {
  addDays,
  daysUntil,
  formatLongDay,
  formatMoney,
  relativeDay,
  todayIso,
  weekdayShort,
} from '../../lib/format';
import { haptics } from '../../lib/haptics';
import { getPrefs, setPrefs, type Prefs } from '../../lib/prefs';
import {
  chargesBetween,
  monthOf,
  monthRange,
  sumOf,
  type Charge,
} from '../../lib/schedule';
import { useTheme } from '../../theme';

type ChargesView = Prefs['homeView'];

type Props = {
  subscriptions: Subscription[];
  currency: string;
  activeCount: number;
};

/** The next charges, as a list or on a calendar. The choice is remembered on this phone. */
export function HomeCharges({ subscriptions, currency, activeCount }: Props) {
  const navigation = useNavigation();
  const { spacing } = useTheme();
  const [view, setView] = useState<ChargesView | null>(null);

  useEffect(() => {
    getPrefs().then(p => setView(p.homeView));
  }, []);

  const change = (next: ChargesView) => {
    haptics.tap();
    setView(next);
    setPrefs({ homeView: next }).catch(() => undefined);
  };

  if (activeCount === 0) return null;
  return (
    <Section
      title="Next charges"
      right={<ViewSwitch value={view} onChange={change} />}
    >
      <View style={{ gap: spacing.md }}>
        {view === 'calendar' ? (
          <CalendarView subscriptions={subscriptions} currency={currency} />
        ) : (
          <ListView subscriptions={subscriptions} currency={currency} />
        )}
        <LinkText
          label={`See all ${activeCount} subscriptions`}
          onPress={() =>
            navigation.navigate('Tabs', { screen: 'Subscriptions' })
          }
        />
      </View>
    </Section>
  );
}

function ListView({ subscriptions, currency }: Omit<Props, 'activeCount'>) {
  const today = todayIso();
  const next = useMemo(
    () => chargesBetween(subscriptions, today, addDays(today, 30)).slice(0, 5),
    [subscriptions, today],
  );
  if (!next.length)
    return (
      <AppText variant="body" color="textMuted">
        Nothing is charged in the next 30 days.
      </AppText>
    );
  return (
    <List>
      {next.map(c => (
        <ChargeRow
          key={c.subscription.id + c.date}
          charge={c}
          currency={currency}
          leading={<DateColumn date={c.date} />}
          meta={c.trialEnd ? 'Free trial ends' : dayCount(c.date)}
        />
      ))}
    </List>
  );
}

/** The date is already on the left, so say how far away it is. */
function dayCount(date: string): string {
  const days = daysUntil(date);
  return days > 1 ? `In ${days} days` : relativeDay(date);
}

function CalendarView({ subscriptions, currency }: Omit<Props, 'activeCount'>) {
  const today = todayIso();
  const [month, setMonth] = useState(monthOf(today));
  const [picked, setPicked] = useState<string | null>(null);

  const charges = useMemo(() => {
    const { from, to } = monthRange(month);
    return chargesBetween(subscriptions, from, to);
  }, [subscriptions, month]);

  // Start on the next charge of the month, so there is always something to read.
  const selected =
    picked && monthOf(picked) === month
      ? picked
      : charges.find(c => c.date >= today)?.date ?? charges[0]?.date ?? null;

  const marks = useMemo(() => {
    const byDay = new Map<string, Charge[]>();
    for (const c of charges)
      byDay.set(c.date, [...(byDay.get(c.date) ?? []), c]);
    return Object.fromEntries(
      [...byDay].map(([day, list]) => [
        day,
        {
          label: list.map(c => c.subscription.name).join(', '),
          node: <DayMark charges={list} />,
        },
      ]),
    );
  }, [charges]);

  const onDay = charges.filter(c => c.date === selected);
  const after = charges.filter(
    c => selected && c.date > selected && c.date >= today,
  );

  return (
    <View style={styles.calendar}>
      <Calendar
        month={month}
        onMonthChange={m => {
          setPicked(null);
          setMonth(m);
        }}
        selected={selected}
        onSelect={setPicked}
        marks={marks}
        note={`${formatMoney(sumOf(charges), currency)} in total`}
      />
      {selected ? (
        <View>
          <AppText variant="bodyStrong">{formatLongDay(selected)}</AppText>
          {onDay.length ? (
            <List>
              {onDay.map(c => (
                <ChargeRow
                  key={c.subscription.id}
                  charge={c}
                  currency={currency}
                  meta={
                    c.trialEnd ? 'Free trial ends' : relativeDay(c.date)
                  }
                />
              ))}
            </List>
          ) : (
            <AppText variant="body" color="textMuted">
              Nothing is charged on this day.
            </AppText>
          )}
        </View>
      ) : (
        <AppText variant="body" color="textMuted">
          Nothing is charged this month.
        </AppText>
      )}
      {after.length ? (
        <View>
          <AppText variant="bodyStrong">After that</AppText>
          <List>
            {after.slice(0, 2).map(c => (
              <ChargeRow
                key={c.subscription.id + c.date}
                charge={c}
                currency={currency}
                meta={`${c.trialEnd ? 'Free trial ends ' : ''}${formatLongDay(
                  c.date,
                )}`}
              />
            ))}
          </List>
        </View>
      ) : null}
    </View>
  );
}

function ChargeRow({
  charge: c,
  currency,
  leading,
  meta,
}: {
  charge: Charge;
  currency: string;
  leading?: React.ReactNode;
  meta: string;
}) {
  const navigation = useNavigation();
  const { spacing } = useTheme();
  const s = c.subscription;
  return (
    <ListRow
      leading={
        <View style={[styles.row, { gap: spacing.md + 2 }]}>
          {leading}
          <MerchantAvatar
            name={s.name}
            slug={s.merchantSlug}
            category={s.category}
            color={s.brandColor}
            size={40}
          />
        </View>
      }
      title={s.name}
      meta={meta}
      metaColor={c.trialEnd ? 'reward' : 'textMuted'}
      amount={formatMoney(c.amount, currency)}
      onPress={() => navigation.navigate('SubscriptionDetail', { id: s.id })}
      accessibilityLabel={`${s.name}, ${
        c.trialEnd ? 'free trial ends' : 'charges'
      } ${formatLongDay(c.date)}, ${formatMoney(c.amount, currency)}`}
    />
  );
}

function DateColumn({ date }: { date: string }) {
  const near = date <= addDays(todayIso(), 1);
  return (
    <View style={styles.date}>
      <AppText variant="caption" color={near ? 'link' : 'textMuted'}>
        {weekdayShort(date)}
      </AppText>
      <AppText variant="heading" color={near ? 'link' : 'text'} tabular>
        {Number(date.slice(8, 10))}
      </AppText>
    </View>
  );
}

/** One logo per day; a second charge shows as "+1". */
function DayMark({ charges }: { charges: Charge[] }) {
  const s = charges[0]!.subscription;
  return (
    <View>
      <MerchantAvatar
        name={s.name}
        slug={s.merchantSlug}
        category={s.category}
        color={s.brandColor}
        size={26}
      />
      {charges.length > 1 ? <MoreBadge count={charges.length - 1} /> : null}
    </View>
  );
}

function MoreBadge({ count }: { count: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.more,
        { backgroundColor: colors.primary, borderColor: colors.background },
      ]}
    >
      <AppText
        color="onPrimary"
        style={styles.moreText}
        maxFontSizeMultiplier={1}
      >
        +{count}
      </AppText>
    </View>
  );
}

function ViewSwitch({
  value,
  onChange,
}: {
  value: ChargesView | null;
  onChange: (view: ChargesView) => void;
}) {
  const { colors, radius } = useTheme();
  const options: { view: ChargesView; label: string; icon: typeof ListIcon }[] = [
    { view: 'list', label: 'Show as a list', icon: ListIcon },
    { view: 'calendar', label: 'Show as a calendar', icon: CalendarDays },
  ];
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.switch,
        {
          borderColor: colors.border,
          backgroundColor: colors.surface,
          borderRadius: radius.full,
        },
      ]}
    >
      {options.map(({ view, label, icon: Icon }) => {
        const active = value === view;
        return (
          <Pressable
            key={view}
            onPress={() => onChange(view)}
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            style={[
              styles.option,
              {
                borderRadius: radius.full,
                backgroundColor: active ? colors.primary : 'transparent',
              },
            ]}
          >
            <Icon
              color={active ? colors.onPrimary : colors.textMuted}
              size={18}
              strokeWidth={2.2}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  calendar: { gap: 16 },
  date: { width: 36, alignItems: 'center' },
  switch: { flexDirection: 'row', borderWidth: 1, padding: 3 },
  option: {
    width: 48,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: {
    position: 'absolute',
    right: -9,
    bottom: -4,
    minWidth: 18,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: { fontSize: 9, lineHeight: 12 },
});
