import type { Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { userId } from '../lib/http.js';

const KEYS = {
  email: (req: Request) => `email:${String(req.body?.email ?? '').trim().toLowerCase()}`,
  user: (req: Request) => `user:${userId(req)}`,
};

type Options = {
  /** Counts per email typed in, or per signed-in account. Without it, per network address. */
  by?: keyof typeof KEYS;
  /** Count only the requests that fail, such as wrong passwords. */
  failuresOnly?: boolean;
  minutes?: number;
};

/** At most `limit` requests in each period. Tests share one address and few accounts, so they get room. */
export function limiter(limit: number, message: string, { by, failuresOnly = false, minutes = 15 }: Options = {}) {
  return rateLimit({
    windowMs: minutes * 60_000,
    limit: env.NODE_ENV === 'test' ? 10_000 : limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: failuresOnly,
    ...(by ? { keyGenerator: KEYS[by] } : {}),
    message: { error: message, code: 'RATE_LIMITED' },
  });
}
