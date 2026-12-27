import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';
import { sendCode } from '../src/modules/auth/email.js';

afterEach(() => {
  env.RESEND_API_KEY = undefined;
  vi.unstubAllGlobals();
});

const answer = (make: () => Promise<Response>) => {
  env.RESEND_API_KEY = 're_test';
  const fetch = vi.fn((_url: string, _init: RequestInit) => make());
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

describe('code emails', () => {
  it('say what the code is for', async () => {
    const fetch = answer(async () => new Response('{}'));
    await sendCode('a@example.com', '012345', 'signup');
    await sendCode('a@example.com', '012345', 'reset');
    const [signup, reset] = fetch.mock.calls.map(([, init]) => JSON.parse(String(init.body)));
    expect(signup).toMatchObject({ to: 'a@example.com', subject: '012345 is your CardSweep code' });
    expect(signup.text).toContain('finish creating your account');
    expect(reset.text).toContain('choose a new password');
  });

  it('tell the person when the email could not be sent', async () => {
    const failed = { status: 503, code: 'EMAIL_FAILED' };
    answer(async () => new Response('{"name":"daily_quota_exceeded"}', { status: 429 }));
    await expect(sendCode('a@example.com', '012345', 'signup')).rejects.toMatchObject(failed);
    answer(async () => {
      throw new TypeError('fetch failed');
    });
    await expect(sendCode('a@example.com', '012345', 'signup')).rejects.toMatchObject(failed);
  });
});
