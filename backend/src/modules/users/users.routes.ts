import { Router } from 'express';
import { z } from 'zod';
import { route, userId } from '../../lib/http.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/error.js';
import { limiter } from '../../middleware/limits.js';
import { hashPassword, newPassword, passwordMatches } from '../auth/password.js';
import { issueSession, revokeAllSessions } from '../auth/tokens.js';
import { SUPPORTED_CURRENCIES } from '../fx/fx.service.js';
import { exportUserData, FREE_LIMITS, getUserOrThrow, serializeUser, usage } from './users.service.js';

export const usersRouter = Router();

usersRouter.get(
  '/',
  route(async (req, res) => {
    const user = await getUserOrThrow(userId(req));
    res.json({ user: serializeUser(user), usage: await usage(user.id), limits: user.plan === 'PRO' ? null : FREE_LIMITS });
  }),
);

const updateSchema = z.object({
  displayName: z.string().trim().max(60).nullable().optional(),
  homeCurrency: z.enum(SUPPORTED_CURRENCIES as [string, ...string[]]).optional(),
  savingsGoalMonthly: z.number().positive().max(1e9).nullable().optional(),
  onboarded: z.boolean().optional(),
});

usersRouter.patch(
  '/',
  route(async (req, res) => {
    const data = updateSchema.parse(req.body);
    await getUserOrThrow(userId(req));
    const user = await prisma.user.update({ where: { id: userId(req) }, data });
    res.json({ user: serializeUser(user) });
  }),
);

usersRouter.get(
  '/export',
  route(async (req, res) => {
    const data = await exportUserData(userId(req));
    res.setHeader('Content-Disposition', 'attachment; filename="cardsweep-export.json"');
    res.json(data);
  }),
);

/**
 * Permanently deletes the account and everything linked to it (cascading foreign keys).
 * Emailed codes are linked by email address only, so they are deleted here.
 */
usersRouter.delete(
  '/',
  route(async (req, res) => {
    const { id, email } = await getUserOrThrow(userId(req));
    await prisma.$transaction([prisma.otpCode.deleteMany({ where: { email } }), prisma.user.deleteMany({ where: { id } })]);
    res.status(204).end();
  }),
);

const passwordSchema = z.object({ currentPassword: z.string().max(128).optional(), newPassword });

const passwordLimit = limiter(10, 'Too many tries. Wait 15 minutes and try again.', { by: 'user', failuresOnly: true });

/** Changes the password, or sets the first one. Other phones are signed out; this one gets a new session. */
usersRouter.post(
  '/password',
  passwordLimit,
  route(async (req, res) => {
    const { currentPassword, newPassword: next } = passwordSchema.parse(req.body);
    const user = await getUserOrThrow(userId(req));
    if (user.passwordHash && !(await passwordMatches(currentPassword ?? '', user.passwordHash))) {
      throw new HttpError(400, 'Your current password is not right.', 'WRONG_PASSWORD');
    }
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
    await revokeAllSessions(user.id);
    res.json(await issueSession(user.id));
  }),
);
