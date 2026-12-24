import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';

/** False in production without an email provider: a code nobody receives must not be made, or logged. */
export const canSendEmail = !!env.RESEND_API_KEY || env.NODE_ENV !== 'production';

/** Sends the password reset code. Without an email provider (development) the code is logged instead. */
export async function sendResetCode(email: string, code: string): Promise<void> {
  if (!env.RESEND_API_KEY) {
    logger.info(`Password reset code for ${email}: ${code} (no RESEND_API_KEY, so it was not emailed)`);
    return;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: email,
      subject: `${code} is your CardSweep code`,
      text: `Your CardSweep code is ${code}. Type it in the app to choose a new password.\n\nIt expires in 10 minutes. If you did not ask for it, ignore this email: your password stays the same.`,
    }),
  });

  if (!res.ok) {
    logger.error({ status: res.status }, 'Password reset email failed');
    throw new Error(`Email provider returned ${res.status}`);
  }
}
