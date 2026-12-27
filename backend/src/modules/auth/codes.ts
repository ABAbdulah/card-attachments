import { env, isDev } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../middleware/error.js';
import { type CodePurpose, sendCode } from './email.js';
import { generateOtp, hashesMatch, sha256 } from './tokens.js';

const OTP_TTL_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;

const expired = () => new HttpError(400, 'This code has expired. Request a new one.', 'CODE_EXPIRED');

/** Makes a code, emails it and returns what the app may see. Only a hash of the code is stored. */
export async function issueCode(email: string, purpose: CodePurpose) {
  // Old codes go now, so the email of someone who never finished signing up is not kept.
  await prisma.otpCode.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const code = generateOtp();
  await prisma.otpCode.create({ data: { email, codeHash: sha256(code), expiresAt: new Date(Date.now() + OTP_TTL_MS) } });
  await sendCode(email, code, purpose);
  // Development only: return the code so the app can be tested without an inbox.
  return { sent: true, ...(isDev && !env.RESEND_API_KEY ? { devCode: code } : {}) };
}

/** Checks the newest code sent to this email. Throws unless it is right. Returns its id for spendCode(). */
export async function checkCode(email: string, code: string): Promise<string> {
  const otp = await prisma.otpCode.findFirst({
    where: { email, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!otp) throw expired();

  // The database counts the try before the code is compared, so guesses sent at the same moment cannot pass the limit.
  const { count } = await prisma.otpCode.updateMany({
    where: { id: otp.id, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (!count) throw expired();
  if (!hashesMatch(otp.codeHash, sha256(code))) {
    throw new HttpError(400, 'That code is not right. Check the email and try again.', 'CODE_INVALID');
  }
  return otp.id;
}

/** Marks a checked code as used. Only one of two requests at the same moment succeeds. */
export async function spendCode(id: string): Promise<void> {
  const { count } = await prisma.otpCode.updateMany({ where: { id, consumedAt: null }, data: { consumedAt: new Date() } });
  if (!count) throw expired();
}
