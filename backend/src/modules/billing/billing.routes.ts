import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { route, userId } from '../../lib/http.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { HttpError } from '../../middleware/error.js';
import { hashesMatch, sha256 } from '../auth/tokens.js';
import { serializeUser } from '../users/users.service.js';
import { syncPlan } from './billing.service.js';

export const billingRouter = Router();

const ids = z.array(z.string()).nullish();
const webhookSchema = z.object({
  event: z
    .object({
      type: z.string(),
      app_user_id: z.string().nullish(),
      original_app_user_id: z.string().nullish(),
      aliases: ids,
      transferred_from: ids,
      transferred_to: ids,
    })
    .passthrough(),
});

/**
 * RevenueCat calls this whenever a purchase changes. The app sets RevenueCat's
 * app_user_id to our user id. A failed check answers with an error so RevenueCat retries.
 */
billingRouter.post(
  '/revenuecat',
  route(async (req, res) => {
    const given = req.headers.authorization ?? '';
    if (!env.REVENUECAT_WEBHOOK_SECRET || !hashesMatch(sha256(given), sha256(env.REVENUECAT_WEBHOOK_SECRET))) {
      throw new HttpError(401, 'Unauthorized', 'UNAUTHENTICATED');
    }
    const { event } = webhookSchema.parse(req.body);
    const mentioned = [
      event.app_user_id,
      event.original_app_user_id,
      ...(event.aliases ?? []),
      ...(event.transferred_from ?? []),
      ...(event.transferred_to ?? []),
    ].filter((id) => z.uuid().safeParse(id).success) as string[];

    const users = await prisma.user.findMany({ where: { id: { in: mentioned } }, select: { id: true } });
    for (const { id } of users) await syncPlan(id);
    logger.info({ type: event.type, matched: users.length }, 'RevenueCat event applied');
    res.json({ ok: true });
  }),
);

/** The app calls this right after a purchase or restore, so Pro turns on without waiting for the webhook. */
billingRouter.post(
  '/sync',
  requireAuth,
  route(async (req, res) => {
    res.json({ user: serializeUser(await syncPlan(userId(req))) });
  }),
);

const UNLOCK_MS = 24 * 60 * 60 * 1000;

/**
 * The app calls this after the user watched a reward video. It trusts the app: the
 * reward costs us nothing to give. Do not reuse it for rewards that do (such as scans
 * read by AI) without AdMob's server-side verification.
 */
billingRouter.post(
  '/ad-reward',
  requireAuth,
  route(async (req, res) => {
    await prisma.user.update({ where: { id: userId(req) }, data: { merchantsUnlockedUntil: new Date(Date.now() + UNLOCK_MS) } });
    res.status(204).end();
  }),
);

/** Test accounts only: switch plan without a purchase. Disabled unless ALLOW_DEV_UPGRADE=true. */
billingRouter.post(
  '/dev-plan',
  requireAuth,
  route(async (req, res) => {
    if (!env.ALLOW_DEV_UPGRADE) throw new HttpError(403, 'Purchases are not available yet.', 'BILLING_UNAVAILABLE');
    const { plan } = z.object({ plan: z.enum(['FREE', 'PRO']) }).parse(req.body);
    const user = await prisma.user.update({ where: { id: userId(req) }, data: { plan } });
    res.json({ user: serializeUser(user) });
  }),
);

billingRouter.get('/config', (_req, res) => {
  res.json({ purchasesEnabled: Boolean(env.REVENUECAT_API_KEY), devPlanSwitch: env.ALLOW_DEV_UPGRADE });
});
