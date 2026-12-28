import { ChevronRight, ExternalLink, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Linking, Share, StyleSheet, View } from 'react-native';
import { api, errorMessage } from '../../api/client';
import { useMe, useUpdateMe } from '../../api/queries';
import type { MeResponse } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Chip } from '../../components/Chip';
import { CurrencySheet } from '../../components/CurrencyList';
import { IconTile, List, ListRow, Section } from '../../components/List';
import { Button } from '../../components/Button';
import { Segmented } from '../../components/Segmented';
import { Screen } from '../../components/Screen';
import { Surface } from '../../components/Surface';
import { Toggle } from '../../components/Toggle';
import { API_URL } from '../../config';
import { adPrivacyOptionsRequired, showAdPrivacyOptions } from '../../lib/ads';
import { haptics } from '../../lib/haptics';
import { appVersion, openListing } from '../../lib/playStore';
import { getPrefs, setPrefs } from '../../lib/prefs';
import { MANAGE_PURCHASES_URL } from '../../lib/purchases';
import { REMINDER_CHOICES } from '../../lib/reminders';
import { useReminderSettings } from '../../lib/useReminderSettings';
import type { AppScreenProps } from '../../navigation/types';
import { useSession } from '../../store/session';
import { toast } from '../../store/ui';
import { useTheme } from '../../theme';
import {
  APPEARANCES,
  chooseAppearance,
  type Appearance,
} from '../../theme/appearance';
import { PasswordSheet } from './PasswordSheet';

const openLink = (url: string) =>
  Linking.openURL(url).catch(() => toast('Could not open the link.', 'error'));

export function SettingsScreen({ navigation }: AppScreenProps<'Settings'>) {
  const { colors } = useTheme();
  const me = useMe();
  const update = useUpdateMe();
  const session = useSession();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null);
  const [adChoices, setAdChoices] = useState(false);
  const user = me.data?.user;

  useEffect(() => {
    adPrivacyOptionsRequired()
      .then(setAdChoices)
      .catch(() => undefined);
  }, []);

  const changeCurrency = (code: string) =>
    update.mutate(
      { homeCurrency: code },
      {
        onSuccess: () => {
          setCurrencyOpen(false);
          // The user chose, so a statement must not change it any more.
          setPrefs({ currencyGuessed: false }).catch(() => undefined);
        },
        onError: e => toast(errorMessage(e), 'error'),
      },
    );

  const signOut = async () => {
    const refreshToken = session.session?.refreshToken;
    if (refreshToken)
      await api('/auth/logout', {
        method: 'POST',
        body: { refreshToken },
        auth: false,
      }).catch(() => undefined);
    await session.signOut();
  };

  const exportData = async () => {
    setBusy('export');
    try {
      const data = await api<unknown>('/me/export');
      await Share.share({
        title: 'CardSweep data export',
        message: JSON.stringify(data, null, 2),
      });
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusy(null);
    }
  };

  const deleteAccount = () =>
    Alert.alert(
      'Delete your account?',
      `This permanently deletes your account, subscriptions, statements data, XP and badges. It cannot be undone.${
        user?.plan === 'PRO'
          ? ' It does not cancel a yearly Pro plan: do that in Google Play first.'
          : ''
      }`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: async () => {
            setBusy('delete');
            try {
              await api('/me', { method: 'DELETE' });
              await session.signOut();
            } catch (err) {
              toast(errorMessage(err), 'error');
              setBusy(null);
            }
          },
        },
      ],
    );

  const more = <ChevronRight color={colors.textMuted} size={20} />;
  const external = <ExternalLink color={colors.textMuted} size={18} />;

  return (
    <Screen leading="back" title="Settings">
      <Plan
        me={me.data}
        onUpgrade={() => navigation.navigate('Paywall')}
        onManage={() => openLink(MANAGE_PURCHASES_URL)}
      />

      <Reminders />

      <Look />

      <Section title="Money">
        <ListRow
          title="Currency"
          meta="All totals are shown in it"
          amount={user?.homeCurrency}
          trailing={more}
          onPress={() => setCurrencyOpen(true)}
        />
      </Section>

      <Section
        title="Your data"
        note="Statement files are never stored. Card payments, subscriptions and progress are kept, so they follow you to a new phone."
      >
        <List>
          <ListRow
            title={busy === 'export' ? 'Preparing export…' : 'Export my data'}
            trailing={more}
            onPress={busy ? undefined : exportData}
          />
          <ListRow
            title="Privacy policy"
            trailing={external}
            onPress={() => openLink(`${API_URL}/privacy`)}
          />
          <ListRow
            title="Terms of use"
            trailing={external}
            onPress={() => openLink(`${API_URL}/terms`)}
          />
          {adChoices ? (
            <ListRow
              title="Ad privacy choices"
              trailing={more}
              onPress={() =>
                showAdPrivacyOptions().catch(() =>
                  toast('Could not open ad choices.', 'error'),
                )
              }
            />
          ) : null}
        </List>
      </Section>

      <Section title="About">
        <ListRow
          title="Rate CardSweep"
          meta="Opens Google Play"
          trailing={external}
          onPress={() =>
            openListing().catch(() =>
              toast('Could not open Google Play.', 'error'),
            )
          }
        />
      </Section>

      <Section title="Account">
        <List>
          {user ? (
            <ListRow
              title={user.hasPassword ? 'Change password' : 'Set a password'}
              meta={
                user.hasPassword
                  ? undefined
                  : 'You need one to sign in on another phone'
              }
              trailing={more}
              onPress={() => setPasswordOpen(true)}
            />
          ) : null}
          <ListRow title="Sign out" onPress={signOut} />
          <ListRow
            leading={<IconTile icon={TriangleAlert} tone="danger" />}
            title={busy === 'delete' ? 'Deleting…' : 'Delete my account'}
            meta="Removes everything, for good"
            tone="danger"
            onPress={busy ? undefined : deleteAccount}
          />
        </List>
      </Section>

      <AppText variant="caption" color="textMuted">
        CardSweep {appVersion}. Service names and logos belong to their owners
        and only show which service you pay for. CardSweep is not affiliated with
        them.
      </AppText>

      <CurrencySheet
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        value={user?.homeCurrency ?? 'PKR'}
        onChange={changeCurrency}
      />
      <PasswordSheet
        visible={passwordOpen}
        hasPassword={user?.hasPassword ?? false}
        onClose={() => setPasswordOpen(false)}
      />
    </Screen>
  );
}

function Plan({
  me,
  onUpgrade,
  onManage,
}: {
  me?: MeResponse;
  onUpgrade: () => void;
  onManage: () => void;
}) {
  const { spacing } = useTheme();
  if (!me) return null;
  const { user, usage, limits } = me;
  const pro = user.plan === 'PRO';
  return (
    <Surface style={[styles.row, { gap: spacing.md }]}>
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {user.email}
        </AppText>
        <AppText variant="caption" color={pro ? 'reward' : 'textMuted'}>
          {limits
            ? `Free plan: ${usage.statements} of ${limits.statements} scans this month, ${usage.manualSubscriptions} of ${limits.manualSubscriptions} added by hand`
            : 'CardSweep Pro'}
        </AppText>
      </View>
      <Button
        label={pro ? 'Manage' : 'Go Pro'}
        variant={pro ? 'secondary' : 'primary'}
        onPress={pro ? onManage : onUpgrade}
        accessibilityHint={pro ? 'Opens Google Play' : undefined}
        style={styles.plan}
      />
    </Surface>
  );
}

/** Light, dark, or the same as the phone. */
function Look() {
  const { spacing } = useTheme();
  const [value, setValue] = useState<Appearance | null>(null);

  useEffect(() => {
    getPrefs().then(p => setValue(p.appearance));
  }, []);

  return (
    <Section title="Appearance">
      <View style={{ gap: spacing.md }}>
        <Segmented
          options={APPEARANCES}
          value={value ?? 'auto'}
          onChange={next => {
            setValue(next);
            chooseAppearance(next).catch(() =>
              toast('Could not save your choice.', 'error'),
            );
          }}
        />
        <AppText variant="caption" color="textMuted">
          Auto uses the same setting as your phone.
        </AppText>
      </View>
    </Section>
  );
}

function Reminders() {
  const { colors, spacing } = useTheme();
  const { settings, setOn, toggleDay } = useReminderSettings();
  const on = settings?.on ?? false;
  return (
    <Section title="Reminders">
      <View style={[styles.row, styles.setting, { gap: spacing.md }]}>
        <View style={styles.flex}>
          <AppText variant="bodyStrong">Tell me before a charge</AppText>
          <AppText variant="caption" color="textMuted">
            A notification on this phone, at 10 in the morning
          </AppText>
        </View>
        <Toggle
          value={on}
          onChange={setOn}
          accessibilityLabel="Tell me before a charge"
          disabled={!settings}
        />
      </View>
      {settings && on ? (
        <View
          style={[
            styles.days,
            { gap: spacing.md, borderTopColor: colors.border },
          ]}
        >
          <AppText variant="body" color="textMuted">
            How long before? Pick as many as you like.
          </AppText>
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {REMINDER_CHOICES.map(({ days, label }) => (
              <Chip
                key={days}
                label={label}
                selected={settings.days.includes(days)}
                onPress={() => {
                  haptics.tap();
                  toggleDay(days);
                }}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  plan: { paddingHorizontal: 18 },
  setting: { minHeight: 64 },
  days: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    paddingBottom: 6,
  },
});
