import { z } from 'zod';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/error.js';

/** The entitlement identifier set up in RevenueCat. */
const ENTITLEMENT = 'pro';

const subscriberSchema = z.object({
  subscriber: z.object({
    entitlements: z.record(
      z.string(),
      z.object({ expires_date: z.string().nullable(), grace_period_expires_date: z.string().nullish() }),
    ),
  }),
});

/** True while Pro is active: in a trial, paid, in the store's grace period, or bought for life (no expiry). */
export function hasPro(body: unknown, now = new Date()): boolean {
  const pro = subscriberSchema.parse(body).subscriber.entitlements[ENTITLEMENT];
  if (!pro) return false;
  if (pro.expires_date === null) return true;
  return [pro.expires_date, pro.grace_period_expires_date].some((date) => date && new Date(date) > now);
}

/**
 * Sets the user's plan from what RevenueCat says they own now. Asking for the current
 * state, rather than reading it from single events, keeps refunds, transfers and a
 * yearly plan that expires after a lifetime purchase correct.
 */
export async function syncPlan(userId: string) {
  if (!env.REVENUECAT_API_KEY) throw new HttpError(503, 'Purchases are not available yet.', 'BILLING_UNAVAILABLE');

  let pro: boolean;
  try {
    const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${env.REVENUECAT_API_KEY}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`RevenueCat answered ${res.status}`);
    pro = hasPro(await res.json());
  } catch (err) {
    logger.error({ err }, 'RevenueCat lookup failed');
    throw new HttpError(502, 'Could not check your purchase. Try again in a minute.', 'BILLING_CHECK_FAILED');
  }
  return prisma.user.update({ where: { id: userId }, data: { plan: pro ? 'PRO' : 'FREE' } });
}
