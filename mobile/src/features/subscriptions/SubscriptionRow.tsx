import type { Subscription } from '../../api/types';
import { ListRow } from '../../components/List';
import { MerchantAvatar } from '../../components/MerchantAvatar';
import {
  CADENCE_EACH,
  formatDay,
  formatMoney,
  relativeDay,
} from '../../lib/format';

type Props = {
  subscription: Subscription;
  currency: string;
  onPress: () => void;
};

/** Shows the price that is really charged, not a monthly average, because that is what the bank app shows. */
export function SubscriptionRow({ subscription: s, currency, onPress }: Props) {
  const active = s.status === 'ACTIVE';
  const meta = active
    ? s.trialEndsAt
      ? `Free trial ends ${formatDay(s.trialEndsAt)}`
      : s.nextRenewal
      ? relativeDay(s.nextRenewal)
      : 'No date set'
    : s.verifiedAt
    ? 'Confirmed by your statement'
    : s.cancelledAt
    ? `Cancelled ${formatDay(s.cancelledAt)}`
    : 'Cancelled';

  return (
    <ListRow
      leading={
        <MerchantAvatar
          name={s.name}
          slug={s.merchantSlug}
          category={s.category}
          color={s.brandColor}
          muted={!active}
        />
      }
      title={s.name}
      meta={meta}
      metaColor={
        active && s.trialEndsAt
          ? 'reward'
          : !active && s.verifiedAt
          ? 'success'
          : 'textMuted'
      }
      amount={formatMoney(s.cost.perCharge, currency)}
      amountNote={`${s.cost.basis === 'estimated' ? 'est. ' : ''}${
        CADENCE_EACH[s.cadence]
      }`}
      dim={!active}
      onPress={onPress}
      accessibilityHint="Opens details"
    />
  );
}
