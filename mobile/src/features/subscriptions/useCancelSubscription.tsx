import { Check, ExternalLink, ScanSearch } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { useSetStatus } from '../../api/queries';
import type { Subscription, SubscriptionDetail } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Steps } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import { Sheet } from '../../components/Sheet';
import { formatDay, formatMoney } from '../../lib/format';
import { toast, useUi } from '../../store/ui';
import { useTheme } from '../../theme';

/**
 * The app cannot cancel anything with the service, so the sheet follows the real
 * order: open the billing page, cancel there, come back and confirm. Only the last
 * step changes the list.
 */
export function useCancelSubscription(currency: string) {
  const setStatus = useSetStatus();
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState(false);
  const { colors, spacing } = useTheme();

  const markCancelled = (sub: Subscription) =>
    setStatus.mutate(
      { id: sub.id, status: 'CANCELLED' },
      {
        onSuccess: ({ rewards }) =>
          // Every cancellation gets confetti, even when it earns no new XP.
          useUi.getState().celebrate({
            title: `${sub.name} cancelled`,
            subtitle: `You’ll save ${formatMoney(
              sub.cost.monthly,
              currency,
            )} a month. We’ll check your next statement to confirm.`,
            rewards,
          }),
        onError: err => toast(errorMessage(err), 'error'),
      },
    );

  const reactivate = (sub: Subscription) =>
    setStatus.mutate(
      { id: sub.id, status: 'ACTIVE' },
      {
        onSuccess: () => toast(`${sub.name} is active again`),
        onError: err => toast(errorMessage(err), 'error'),
      },
    );

  const sheetFor = ({ subscription: sub, cancelGuide }: SubscriptionDetail) => {
    const active = sub.status === 'ACTIVE';
    const { manageUrl, steps } = cancelGuide;
    // Before the billing page was opened, opening it is the main step. After, confirming is.
    const confirmFirst = visited || !manageUrl;

    const openBilling = manageUrl ? (
      <Button
        key="open"
        label={`Open ${sub.name} billing`}
        variant={confirmFirst && active ? 'secondary' : 'primary'}
        icon={ExternalLink}
        onPress={() =>
          Linking.openURL(manageUrl)
            .then(() => setVisited(true))
            .catch(() => toast('Could not open the link.', 'error'))
        }
      />
    ) : null;
    const confirm = active ? (
      <Button
        key="confirm"
        label="I’ve cancelled it"
        variant={confirmFirst ? 'primary' : 'secondary'}
        icon={Check}
        onPress={() => {
          setOpen(false);
          markCancelled(sub);
        }}
      />
    ) : null;

    return (
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <View style={[styles.row, { gap: spacing.md + 4 }]}>
          <MerchantAvatar
            name={sub.name}
            slug={sub.merchantSlug}
            category={sub.category}
            color={sub.brandColor}
            size={52}
          />
          <View style={styles.flex}>
            <AppText variant="screen" accessibilityRole="header">
              {active ? `Cancel ${sub.name}` : `Stop ${sub.name} for good`}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {active && sub.nextRenewal
                ? `Do it before ${formatDay(
                    sub.nextRenewal,
                  )} to skip the next ${formatMoney(
                    sub.cost.perCharge,
                    currency,
                  )}.`
                : `${sub.name} has to stop the charge. We can’t do it for you.`}
            </AppText>
          </View>
        </View>
        <Steps
          steps={steps.map(step => step.replace(' with the button below', ''))}
        />
        <View style={{ gap: spacing.md }}>
          {confirmFirst ? [confirm, openBilling] : [openBilling, confirm]}
        </View>
        <View style={[styles.row, styles.top, { gap: spacing.md }]}>
          <ScanSearch color={colors.textMuted} size={18} />
          <AppText variant="caption" color="textMuted" style={styles.flex}>
            If your next statement still shows a charge from {sub.name}, we’ll
            tell you.
          </AppText>
        </View>
      </Sheet>
    );
  };

  return {
    openSheet: () => {
      setVisited(false);
      setOpen(true);
    },
    sheetFor,
    reactivate,
    isPending: setStatus.isPending,
  };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
});
