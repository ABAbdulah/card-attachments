import { Bell, BellOff, ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAlerts, useMarkAlertsRead } from '../../api/queries';
import type { AppAlert } from '../../api/types';
import { AppText } from '../../components/AppText';
import {
  IconTile,
  List,
  ListRow,
  MiniButton,
  Section,
} from '../../components/List';
import { ProLock } from '../../components/ProLock';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorState, SkeletonList } from '../../components/States';
import { formatDay, readable } from '../../lib/format';
import { reminderPhrase } from '../../lib/reminders';
import { useReminderSettings } from '../../lib/useReminderSettings';
import type { AppScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme';
import { ALERT_LOOK } from '../import/ScanAlerts';

export function AlertsScreen({ navigation }: AppScreenProps<'Alerts'>) {
  const { colors, spacing } = useTheme();
  const { data, error, isLoading, refetch } = useAlerts();
  const { mutate: markRead } = useMarkAlertsRead();
  const { settings } = useReminderSettings();

  // Opening the screen marks everything as read, so remember what was new.
  const [fresh, setFresh] = useState<string[] | null>(null);
  useEffect(() => {
    if (!data || fresh) return;
    const unread = data.alerts.filter(a => !a.read).map(a => a.id);
    setFresh(unread);
    if (unread.length) markRead();
  }, [data, fresh, markRead]);

  const alerts = data?.alerts ?? [];
  const groups = [
    { title: 'New', items: alerts.filter(a => fresh?.includes(a.id)) },
    { title: 'Earlier', items: alerts.filter(a => !fresh?.includes(a.id)) },
  ].filter(g => g.items.length);

  return (
    <Screen leading="back" title="Alerts">
      {settings ? (
        <ListRow
          leading={
            <IconTile
              icon={settings.on ? Bell : BellOff}
              tone={settings.on ? 'link' : 'textMuted'}
            />
          }
          title={
            settings.on ? 'Phone reminders are on' : 'Phone reminders are off'
          }
          meta={
            settings.on
              ? `They arrive ${reminderPhrase(settings.days)}`
              : 'Turn them on to know before a charge'
          }
          metaLines={2}
          trailing={<ChevronRight color={colors.textMuted} size={20} />}
          onPress={() => navigation.navigate('Settings')}
          accessibilityHint="Opens Settings"
        />
      ) : null}

      {isLoading ? (
        <SkeletonList />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !alerts.length ? (
        <EmptyState
          mood="happy"
          title="No alerts"
          body="Each statement you scan is checked. You hear here if a cancelled service still charges you, a price goes up, or a cancellation is confirmed."
        />
      ) : (
        groups.map(({ title, items }) => (
          <Section key={title} title={title}>
            <List>
              {items.map(a =>
                a.locked ? (
                  <View key={a.id} style={{ paddingVertical: spacing.md }}>
                    <ProLock title={a.title} body={readable(a.body)} />
                  </View>
                ) : (
                  <AlertRow
                    key={a.id}
                    alert={a}
                    onOpen={(id, cancel) =>
                      navigation.navigate('SubscriptionDetail', { id, cancel })
                    }
                  />
                ),
              )}
            </List>
          </Section>
        ))
      )}
    </Screen>
  );
}

/** The button says what to do next. A confirmed cancellation needs nothing, so it has none. */
function AlertRow({
  alert: a,
  onOpen,
}: {
  alert: AppAlert;
  onOpen: (subscriptionId: string, cancel: boolean) => void;
}) {
  const { spacing } = useTheme();
  const { icon, tone } = ALERT_LOOK[a.type];
  const id = a.subscriptionId;
  return (
    <View style={[styles.row, { gap: spacing.md + 2 }]}>
      <IconTile icon={icon} tone={tone} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{a.title}</AppText>
        <AppText variant="body" color="textMuted">
          {readable(a.body)}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {formatDay(a.createdAt)}
        </AppText>
        {id && a.type !== 'VERIFIED_CANCEL' ? (
          <View style={styles.action}>
            <MiniButton
              label={
                a.type === 'STILL_CHARGING'
                  ? 'See how to stop it'
                  : 'See the charges'
              }
              onPress={() => onOpen(id, a.type === 'STILL_CHARGING')}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 14 },
  action: { alignItems: 'flex-start', marginTop: 10 },
});
