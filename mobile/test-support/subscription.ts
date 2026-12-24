import type { Subscription } from '../src/api/types';

/** A plain monthly subscription. Tests change only the fields they are about. */
export function subscription(patch: Partial<Subscription> = {}): Subscription {
  const perCharge = patch.cost?.perCharge ?? 1000;
  return {
    id: 'sub',
    name: 'Netflix',
    merchantSlug: 'netflix',
    category: 'Video',
    brandColor: null,
    manageUrl: null,
    billing: 'FIXED',
    cadence: 'MONTHLY',
    priceOriginal: perCharge,
    currency: 'PKR',
    status: 'ACTIVE',
    source: 'MANUAL',
    confidence: null,
    card: null,
    lastChargedLocal: null,
    lastChargedAt: null,
    nextRenewal: '2027-01-10',
    trialEndsAt: null,
    cost: {
      perCharge,
      monthly: perCharge,
      yearly: perCharge * 12,
      basis: 'actual',
    },
    cancelledAt: null,
    verifiedAt: null,
    notes: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...patch,
  };
}
