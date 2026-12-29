import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import { api, createUser, resetDb } from './helpers.js';

const mail = vi.hoisted(() => ({ canSend: true, sent: [] as { email: string; code: string; purpose: string }[] }));
vi.mock('../src/modules/auth/email.js', () => ({
  get canSendEmail() {
    return mail.canSend;
  },
  sendCode: async (email: string, code: string, purpose: string) => {
    mail.sent.push({ email, code, purpose });
  },
}));

const PASSWORD = 'correct horse battery';
type SessionBody = { accessToken: string; refreshToken: string; user: { email: string; onboarded: boolean; hasPassword: boolean } };

beforeEach(async () => {
  mail.canSend = true;
  mail.sent.length = 0;
  await resetDb();
});

const bearer = (session: { accessToken: string }) => ({ Authorization: `Bearer ${session.accessToken}` });

const askCode = (email: string) => api().post('/auth/signup/code').send({ email });
const createAccount = (body: object) => api().post('/auth/signup').send({ password: PASSWORD, ...body });
const wrongCode = (code: string) => (code === '000000' ? '111111' : '000000');

/** Both steps. Takes its own email back out, so each test sees only the mail it asked for. */
async function signUp(email: string, password = PASSWORD) {
  await askCode(email).expect(200);
  const { code } = mail.sent.pop()!;
  const res = await createAccount({ email, password, code }).expect(201);
  return res.body as SessionBody;
}

const signIn = (email: string, password: string) => api().post('/auth/signin').send({ email, password });

describe('sign up and sign in', () => {
  it('creates an account and signs in to it later', async () => {
    const session = await signUp('New.User@Example.com');
    expect(session.user).toMatchObject({ email: 'new.user@example.com', onboarded: false, hasPassword: true });

    const again = await signIn('new.user@example.com', PASSWORD).expect(200);
    const me = await api().get('/me').set(bearer(again.body)).expect(200);
    expect(me.body.user.email).toBe('new.user@example.com');
    expect(me.body.limits).toEqual({ statements: 1, manualSubscriptions: 5 });
  });

  it('refuses a second account for the same email and keeps the first password', async () => {
    await signUp('a@example.com');
    const ask = await askCode('A@example.com').expect(409);
    expect(ask.body.code).toBe('EMAIL_TAKEN');
    expect(mail.sent).toHaveLength(0);
    const res = await createAccount({ email: 'A@example.com', password: 'another password', code: '123456' }).expect(409);
    expect(res.body.code).toBe('EMAIL_TAKEN');
    await signIn('a@example.com', 'another password').expect(401);
    await signIn('a@example.com', PASSWORD).expect(200);
  });

  it('refuses a short password', async () => {
    const res = await createAccount({ email: 'a@example.com', password: 'short', code: '123456' }).expect(400);
    expect(res.body.code).toBe('VALIDATION');
  });

  it('gives the same answer for a wrong password, an unknown email and an account without a password', async () => {
    await signUp('a@example.com');
    await createUser('code-only@example.com');
    const answers = await Promise.all([
      signIn('a@example.com', 'wrong password').expect(401),
      signIn('nobody@example.com', PASSWORD).expect(401),
      signIn('code-only@example.com', PASSWORD).expect(401),
    ]);
    expect(new Set(answers.map((r) => JSON.stringify(r.body))).size).toBe(1);
  });

  it('never stores or returns the password', async () => {
    const session = await signUp('a@example.com');
    const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { email: 'a@example.com' } });
    expect(passwordHash).toMatch(/^scrypt\$/);
    expect(passwordHash).not.toContain(PASSWORD);

    const me = await api().get('/me').set(bearer(session)).expect(200);
    const exported = await api().get('/me/export').set(bearer(session)).expect(200);
    expect(JSON.stringify([session, me.body, exported.body])).not.toMatch(/scrypt|passwordHash/);
  });
});

describe('the sign-up code', () => {
  afterEach(() => {
    env.ALLOW_SIGNUP_WITHOUT_CODE = false;
  });

  it('is emailed first, and no account exists until it is typed', async () => {
    const ask = await askCode('New@Example.com').expect(200);
    expect(ask.body).toEqual({ sent: true });
    expect(mail.sent).toEqual([{ email: 'new@example.com', code: expect.stringMatching(/^\d{6}$/), purpose: 'signup' }]);
    expect(await prisma.user.count()).toBe(0);

    await createAccount({ email: 'new@example.com', code: mail.sent[0]!.code }).expect(201);
    await signIn('new@example.com', PASSWORD).expect(200);
  });

  it('refuses a wrong code, a code for another email, and any code after five tries', async () => {
    await askCode('a@example.com').expect(200);
    await askCode('b@example.com').expect(200);
    const [{ code }, other] = mail.sent as [{ code: string }, { code: string }];
    const bad = await createAccount({ email: 'a@example.com', code: other.code === code ? wrongCode(code) : other.code }).expect(400);
    expect(bad.body.code).toBe('CODE_INVALID');
    for (let i = 0; i < 4; i++) await createAccount({ email: 'a@example.com', code: wrongCode(code) }).expect(400);

    const locked = await createAccount({ email: 'a@example.com', code }).expect(400);
    expect(locked.body.code).toBe('CODE_EXPIRED');
    expect(await prisma.user.count()).toBe(0);

    await askCode('a@example.com').expect(200);
    await createAccount({ email: 'a@example.com', code: mail.sent.at(-1)!.code }).expect(201);
  });

  it('counts guesses sent at the same moment', async () => {
    await askCode('a@example.com').expect(200);
    const code = wrongCode(mail.sent[0]!.code);
    const answers = await Promise.all(Array.from({ length: 12 }, () => createAccount({ email: 'a@example.com', code })));
    expect(answers.filter((r) => r.body.code === 'CODE_INVALID')).toHaveLength(5);
    expect(answers.filter((r) => r.body.code === 'CODE_EXPIRED')).toHaveLength(7);
  });

  it('stops working after ten minutes, and is then cleared away', async () => {
    await askCode('a@example.com').expect(200);
    await prisma.otpCode.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    const late = await createAccount({ email: 'a@example.com', code: mail.sent[0]!.code }).expect(400);
    expect(late.body.code).toBe('CODE_EXPIRED');

    await askCode('b@example.com').expect(200);
    expect(await prisma.otpCode.findMany({ select: { email: true } })).toEqual([{ email: 'b@example.com' }]);
  });

  it('makes one account when the same code arrives twice at once', async () => {
    await askCode('a@example.com').expect(200);
    const body = { email: 'a@example.com', code: mail.sent[0]!.code };
    const statuses = (await Promise.all([createAccount(body), createAccount(body)])).map((r) => r.status).sort();
    expect(statuses[0]).toBe(201);
    expect(statuses[1]).toBeGreaterThanOrEqual(400);
    expect(await prisma.user.count()).toBe(1);
  });

  it('is needed, unless old app versions are still allowed in', async () => {
    const refused = await createAccount({ email: 'a@example.com' }).expect(400);
    expect(refused.body.code).toBe('CODE_REQUIRED');

    env.ALLOW_SIGNUP_WITHOUT_CODE = true;
    await createAccount({ email: 'a@example.com' }).expect(201);
    // A version that has the code screen is still checked.
    await createAccount({ email: 'b@example.com', code: '123456' }).expect(400);
  });

  it('says so when no email service is set up, and makes no code', async () => {
    mail.canSend = false;
    const res = await askCode('a@example.com').expect(503);
    expect(res.body.code).toBe('EMAIL_OFF');
    expect(await prisma.otpCode.count()).toBe(0);
  });
});

describe('password reset', () => {
  const forgot = (email: string) => api().post('/auth/password/forgot').send({ email });
  const reset = (email: string, code: string, password = 'a brand new one') =>
    api().post('/auth/password/reset').send({ email, code, password });

  it('sets a new password with the emailed code and ends old sessions', async () => {
    const old = await signUp('a@example.com');
    await forgot('a@example.com').expect(200);
    const res = await reset('a@example.com', mail.sent[0]!.code).expect(200);
    await api().get('/me').set(bearer(res.body)).expect(200);

    await api().post('/auth/refresh').send({ refreshToken: old.refreshToken }).expect(401);
    await signIn('a@example.com', PASSWORD).expect(401);
    await signIn('a@example.com', 'a brand new one').expect(200);
  });

  it('gives a first password to an account made with a code', async () => {
    await createUser('code-only@example.com');
    await forgot('code-only@example.com').expect(200);
    await reset('code-only@example.com', mail.sent[0]!.code).expect(200);
    await signIn('code-only@example.com', 'a brand new one').expect(200);
  });

  it('rejects a wrong code and locks the code after five tries', async () => {
    await signUp('a@example.com');
    await forgot('a@example.com').expect(200);
    const { code } = mail.sent[0]!;
    const wrong = wrongCode(code);

    for (let i = 0; i < 5; i++) {
      const res = await reset('a@example.com', wrong).expect(400);
      expect(res.body.code).toBe('CODE_INVALID');
    }
    const locked = await reset('a@example.com', code).expect(400);
    expect(locked.body.code).toBe('CODE_EXPIRED');
    await signIn('a@example.com', PASSWORD).expect(200);
  });

  it('does not accept the same code twice', async () => {
    await signUp('b@example.com');
    await forgot('b@example.com').expect(200);
    const { code } = mail.sent[0]!;
    await reset('b@example.com', code).expect(200);
    const again = await reset('b@example.com', code, 'yet another one').expect(400);
    expect(again.body.code).toBe('CODE_EXPIRED');
  });

  it('does not tell whether an email has an account, and sends nothing without one', async () => {
    const res = await forgot('nobody@example.com').expect(200);
    expect(res.body).toEqual({ sent: true });
    expect(mail.sent).toHaveLength(0);
  });

  it('says so when no email service is set up, and makes no code', async () => {
    await signUp('a@example.com');
    await prisma.otpCode.deleteMany();
    mail.canSend = false;
    const res = await forgot('a@example.com').expect(503);
    expect(res.body.code).toBe('EMAIL_OFF');
    expect(await prisma.otpCode.count()).toBe(0);
  });
});

describe('changing the password', () => {
  const change = (session: { accessToken: string }, body: object) => api().post('/me/password').set(bearer(session)).send(body);

  it('needs the current password and signs out other phones', async () => {
    const other = await signUp('a@example.com');
    const here = (await signIn('a@example.com', PASSWORD).expect(200)).body as SessionBody;

    const wrong = await change(here, { currentPassword: 'nope', newPassword: 'a brand new one' }).expect(400);
    expect(wrong.body.code).toBe('WRONG_PASSWORD');
    await change(here, { newPassword: 'a brand new one' }).expect(400);

    const next = await change(here, { currentPassword: PASSWORD, newPassword: 'a brand new one' }).expect(200);
    await api().post('/auth/refresh').send({ refreshToken: next.body.refreshToken }).expect(200);
    await signIn('a@example.com', 'a brand new one').expect(200);
    await api().post('/auth/refresh').send({ refreshToken: other.refreshToken }).expect(401);
  });

  it('sets a first password for an account made with a code', async () => {
    const { auth } = await createUser('code-only@example.com');
    await api().post('/me/password').set(auth).send({ newPassword: 'a brand new one' }).expect(200);
    await signIn('code-only@example.com', 'a brand new one').expect(200);
  });
});

describe('sessions', () => {
  it('gives one new session when the same refresh token arrives twice at once', async () => {
    const { refreshToken } = await signUp('twice@example.com');
    const both = await Promise.all([1, 2].map(() => api().post('/auth/refresh').send({ refreshToken })));
    expect(both.map((r) => r.status).sort()).toEqual([200, 401]);
  });

  it('rotates refresh tokens and revokes everything when an old one is reused', async () => {
    const session = await signUp('c@example.com');
    const first = await api().post('/auth/refresh').send({ refreshToken: session.refreshToken }).expect(200);
    expect(first.body.refreshToken).not.toBe(session.refreshToken);

    // Reusing the rotated token looks like theft: every session ends.
    await api().post('/auth/refresh').send({ refreshToken: session.refreshToken }).expect(401);
    await api().post('/auth/refresh').send({ refreshToken: first.body.refreshToken }).expect(401);
  });

  it('requires a token for protected routes', async () => {
    const res = await api().get('/dashboard').expect(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
    await api().get('/dashboard').set('Authorization', 'Bearer not-a-token').expect(401);
  });

  it('deletes the account and everything in it', async () => {
    const session = await signUp('d@example.com');
    await api().post('/auth/password/forgot').send({ email: 'd@example.com' });
    expect(await prisma.otpCode.count({ where: { email: 'd@example.com' } })).toBe(2);
    await api().delete('/me').set(bearer(session)).expect(204);
    expect(await prisma.otpCode.count({ where: { email: 'd@example.com' } })).toBe(0);
    await api().get('/me').set(bearer(session)).expect(401);
    await signIn('d@example.com', PASSWORD).expect(401);
  });
});
