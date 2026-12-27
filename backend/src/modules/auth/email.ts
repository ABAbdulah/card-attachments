import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { HttpError } from '../../middleware/error.js';

export type CodePurpose = 'signup' | 'reset';

/** False in production without an email provider: a code nobody receives must not be made, or logged. */
export const canSendEmail = !!env.RESEND_API_KEY || env.NODE_ENV !== 'production';

const TEXT: Record<CodePurpose, (code: string) => string> = {
  signup: (code) =>
    `Your CardSweep code is ${code}. Type it in the app to finish creating your account.\n\nIt expires in 10 minutes. If you did not ask for it, ignore this email.`,
  reset: (code) =>
    `Your CardSweep code is ${code}. Type it in the app to choose a new password.\n\nIt expires in 10 minutes. If you did not ask for it, ignore this email: your password stays the same.`,
};

/** Emails a code. Without an email provider (development) the code is logged instead. */
export async function sendCode(email: string, code: string, purpose: CodePurpose): Promise<void> {
  if (!env.RESEND_API_KEY) {
    logger.info(`${purpose} code for ${email}: ${code} (no RESEND_API_KEY, so it was not emailed)`);
    return;
  }

  const failed = new HttpError(503, 'We could not send the code. Check the email address and try again.', 'EMAIL_FAILED');
  let res: Response;
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: email, subject: `${code} is your CardSweep code`, text: TEXT[purpose](code) }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    logger.error({ err, purpose }, 'Email provider did not answer');
    throw failed;
  }
  if (!res.ok) {
    // The provider's error name tells a used-up daily quota from a bad address. It holds no personal data.
    const { name } = (await res.json().catch(() => ({}))) as { name?: string };
    logger.error({ status: res.status, name, purpose }, 'Email provider refused the code email');
    throw failed;
  }
}
