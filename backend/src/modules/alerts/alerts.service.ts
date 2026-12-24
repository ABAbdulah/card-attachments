import type { Plan } from '../../generated/prisma/client.js';

/** What the free plan sees instead of a Pro alert: that it happened, not which service or how much. */
const LOCKED: Record<string, { title: string; body: string }> = {
  PRICE_INCREASE: { title: 'A subscription costs more', body: 'Unlock with Pro to see which one and by how much.' },
  STILL_CHARGING: { title: 'A cancelled subscription charged you', body: 'Unlock with Pro to see which one is still charging.' },
};

export function alertForPlan<T extends { type: string; title: string; body: string }>(alert: T, plan: Plan) {
  const locked = plan === 'FREE' ? LOCKED[alert.type] : undefined;
  return locked ? { ...alert, ...locked, locked: true } : { ...alert, locked: false };
}
