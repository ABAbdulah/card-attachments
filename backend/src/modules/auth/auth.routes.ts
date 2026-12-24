import { Router, type Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env, isDev } from '../../config/env.js';
import { Prisma, type User } from '../../generated/prisma/client.js';
import { route } from '../../lib/http.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/error.js';
import { serializeUser } from '../users/users.service.js';
import { canSendEmail, sendResetCode } from './email.js';
import { hashPassword, newPassword, passwordMatches } from './password.js';
import { generateOtp, hashesMatch, issueSession, revokeAllSessions, revokeRefreshToken, rotateRefreshToken, sha256 } from './tokens.js';

const OTP_TTL_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;

export const authRouter = Router();

/** Limits per 15 minutes. Tests share one address, so they get room. */
function limiter(limit: number, message: string, options: { byEmail?: boolean; failuresOnly?: boolean } = {}) {
  return rateLimit({
    windowMs: 15 * 60_000,
    limit: env.NODE_ENV === 'test' ? 1000 : limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: options.failuresOnly ?? false,
    ...(options.byEmail ? { keyGenerator: (req: Request) => `email:${String(req.body?.email ?? '').trim().toLowerCase()}` } : {}),
    message: { error: message, code: 'RATE_LIMITED' },
  });
}

const TOO_MANY_TRIES = 'Too many tries. Wait 15 minutes and try again.';
// Many phones on one mobile network share an address, so the limit per address is the loose one.
const signUpLimits = [limiter(30, TOO_MANY_TRIES)];
const signInLimits = [limiter(100, TOO_MANY_TRIES, { failuresOnly: true }), limiter(10, TOO_MANY_TRIES, { byEmail: true, failuresOnly: true })];
const codeLimits = [
  limiter(30, 'Too many codes requested. Try again in 15 minutes.'),
  limiter(5, 'Too many codes requested. Try again in 15 minutes.', { byEmail: true }),
];

const emailSchema = z.object({ email: z.email('Enter a valid email address.').transform((e) => e.trim().toLowerCase()) });

const sessionFor = async (user: User) => ({ ...(await issueSession(user.id)), user: serializeUser(user) });

authRouter.post(
  '/signup',
  ...signUpLimits,
  route(async (req, res) => {
    const { email, password } = emailSchema.extend({ password: newPassword }).parse(req.body);
    const passwordHash = await hashPassword(password);
    try {
      const user = await prisma.user.create({ data: { email, passwordHash, authProvider: 'EMAIL' } });
      res.status(201).json(await sessionFor(user));
    } catch (err) {
      // The unique email decides, so two requests at the same moment cannot both win.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new HttpError(409, 'This email already has an account. Sign in instead.', 'EMAIL_TAKEN');
      }
      throw err;
    }
  }),
);

authRouter.post(
  '/signin',
  ...signInLimits,
  route(async (req, res) => {
    const { email, password } = emailSchema.extend({ password: z.string().min(1, 'Enter your password.').max(128) }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!(await passwordMatches(password, user?.passwordHash)) || !user) {
      throw new HttpError(401, 'That email and password do not match.', 'BAD_LOGIN');
    }
    res.json(await sessionFor(user));
  }),
);

authRouter.post(
  '/password/forgot',
  ...codeLimits,
  route(async (req, res) => {
    const { email } = emailSchema.parse(req.body);
    if (!canSendEmail) {
      throw new HttpError(503, 'Password reset by email is not switched on yet.', 'EMAIL_OFF');
    }

    // The answer is the same without an account, so this cannot be used to look people up.
    if (!(await prisma.user.count({ where: { email } }))) {
      res.json({ sent: true });
      return;
    }

    const code = generateOtp();
    await prisma.otpCode.create({
      data: { email, codeHash: sha256(code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
    });
    await sendResetCode(email, code);

    // Development only: return the code so the app can be tested without an inbox.
    res.json({ sent: true, ...(isDev && !env.RESEND_API_KEY ? { devCode: code } : {}) });
  }),
);

/** The code proves the email is theirs: set the new password, end old sessions and sign in. */
authRouter.post(
  '/password/reset',
  route(async (req, res) => {
    const { email, code, password } = emailSchema
      .extend({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'), password: newPassword })
      .parse(req.body);

    const otp = await prisma.otpCode.findFirst({
      where: { email, consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp || otp.attempts >= MAX_ATTEMPTS) {
      throw new HttpError(400, 'This code has expired. Request a new one.', 'CODE_EXPIRED');
    }
    if (!hashesMatch(otp.codeHash, sha256(code))) {
      await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new HttpError(400, 'That code is not right. Check the email and try again.', 'CODE_INVALID');
    }

    const passwordHash = await hashPassword(password);
    const { count } = await prisma.otpCode.updateMany({ where: { id: otp.id, consumedAt: null }, data: { consumedAt: new Date() } });
    const [user] = count ? await prisma.user.updateManyAndReturn({ where: { email }, data: { passwordHash } }) : [];
    if (!user) throw new HttpError(400, 'This code has expired. Request a new one.', 'CODE_EXPIRED');

    await revokeAllSessions(user.id);
    res.json(await sessionFor(user));
  }),
);

const refreshSchema = z.object({ refreshToken: z.string().min(20) });

authRouter.post(
  '/refresh',
  route(async (req, res) => {
    const { refreshToken } = refreshSchema.parse(req.body);
    const session = await rotateRefreshToken(refreshToken);
    if (!session) throw new HttpError(401, 'Your session has ended. Sign in again.', 'SESSION_EXPIRED');
    res.json({ accessToken: session.accessToken, refreshToken: session.refreshToken });
  }),
);

authRouter.post(
  '/logout',
  route(async (req, res) => {
    const { refreshToken } = refreshSchema.parse(req.body);
    await revokeRefreshToken(refreshToken);
    res.status(204).end();
  }),
);
