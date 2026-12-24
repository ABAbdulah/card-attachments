import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { useMe, useMerchants, useSubscription } from '../../api/queries';
import type { Merchant } from '../../api/types';
import { Screen } from '../../components/Screen';
import { ErrorState, SkeletonList } from '../../components/States';
import { addMonths, todayIso } from '../../lib/format';
import type { AppScreenProps } from '../../navigation/types';
import { ServicePicker } from './ServicePicker';
import { SubscriptionForm, type Draft } from './SubscriptionForm';

function newDraft(home: string, name: string, m?: Merchant): Draft {
  return {
    merchantSlug: m?.slug,
    category: m?.category,
    brandColor: m?.brandColor,
    name,
    price: m?.typicalPrice ? String(m.typicalPrice) : '',
    currency: m?.typicalCurrency ?? home,
    cadence: m?.typicalCadence ?? 'MONTHLY',
    nextRenewal: addMonths(todayIso(), 1),
    trial: false,
    cardId: null,
    notes: '',
  };
}

/** Two steps, pick a service and fill in the price. Editing opens on the second one. */
export function AddSubscriptionScreen({
  route,
  navigation,
}: AppScreenProps<'AddSubscription'>) {
  const { subscriptionId: editingId, merchantSlug } = route.params ?? {};
  const me = useMe();
  const home = me.data?.user.homeCurrency ?? 'PKR';
  const [draft, setDraft] = useState<Draft | null>(null);
  const existing = useSubscription(editingId ?? '');
  const catalog = useMerchants('');

  useEffect(() => {
    const s = existing.data?.subscription;
    if (!editingId || !s || draft) return;
    setDraft({
      merchantSlug: s.merchantSlug ?? undefined,
      category: s.category ?? undefined,
      brandColor: s.brandColor,
      name: s.name,
      price: String(s.priceOriginal),
      currency: s.currency,
      cadence: s.cadence,
      nextRenewal: s.trialEndsAt ?? s.nextRenewal ?? todayIso(),
      trial: s.trialEndsAt !== null,
      cardId: s.card?.id ?? null,
      notes: s.notes ?? '',
    });
  }, [editingId, existing.data, draft]);

  // Coming from the Cards tab, the service is already known.
  const known = merchantSlug
    ? catalog.data?.merchants.find(m => m.slug === merchantSlug)
    : undefined;
  useEffect(() => {
    if (known && !draft) setDraft(newDraft(home, known.name, known));
  }, [known, draft, home]);

  // A wrong tap on a logo should cost one step back, not the whole form.
  const canGoBack = !!draft && !editingId && !known;
  useEffect(() => {
    if (!canGoBack) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setDraft(null);
      return true;
    });
    return () => back.remove();
  }, [canGoBack]);

  if (draft)
    return (
      <SubscriptionForm
        draft={draft}
        setDraft={setDraft}
        editingId={editingId}
        onBack={canGoBack ? () => setDraft(null) : undefined}
        onDone={() => navigation.goBack()}
        onPlanLimit={reason => navigation.replace('Paywall', { reason })}
      />
    );

  const waiting = editingId || (merchantSlug && catalog.isLoading);
  if (waiting)
    return (
      <Screen
        leading="close"
        title={editingId ? 'Edit subscription' : 'Add a subscription'}
      >
        {existing.error ? (
          <ErrorState error={existing.error} onRetry={existing.refetch} />
        ) : (
          <SkeletonList rows={3} />
        )}
      </Screen>
    );

  return (
    <ServicePicker
      onPick={m => setDraft(newDraft(home, m.name, m))}
      onCustom={name => setDraft(newDraft(home, name))}
    />
  );
}
