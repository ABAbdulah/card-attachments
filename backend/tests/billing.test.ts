import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { hasPro } from '../src/modules/billing/billing.service.js';
import { api, createUser, resetDb } from './helpers.js';

const subscriber = (pro?: { expires_date: string | null; grace_period_expires_date?: string | null }) => ({
  subscriber: { entitlements: pro ? { pro } : {} },
});
const PAST = '2020-01-01T00:00:00Z';
const FUTURE = '2999-01-01T00:00:00Z';

/** Makes RevenueCat answer with this body. */
const revenueCat = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(body), { status }));
const hook = (event: object, secret = 'hook-secret') =>
  api().post('/billing/revenuecat').set('Authorization', secret).send({ event });
const planOf = async (id: string) => (await prisma.user.findUniqueOrThrow({ where: { id } })).plan;

beforeEach(resetDb);
afterEach(() => vi.restoreAllMocks());
afterAll(() => prisma.$disconnect());

describe('hasPro', () => {
  it.each([
    ['nothing bought', subscriber(), false],
    ['trial or paid period running', subscriber({ expires_date: FUTURE }), true],
    ['expired', subscriber({ expires_date: PAST }), false],
    ['expired but in the grace period', subscriber({ expires_date: PAST, grace_period_expires_date: FUTURE }), true],
    ['lifetime', subscriber({ expires_date: null }), true],
  ])('%s', (_name, body, expected) => expect(hasPro(body)).toBe(expected));
});

describe('billing', () => {
  it('turns Pro on right after a purchase', async () => {
    const { user, auth } = await createUser();
    const fetchMock = revenueCat(subscriber({ expires_date: FUTURE }));
    const res = await api().post('/billing/sync').set(auth).expect(200);
    expect(res.body.user.plan).toBe('PRO');
    expect(fetchMock.mock.calls[0]![0]).toBe(`https://api.revenuecat.com/v1/subscribers/${user.id}`);
  });

  it('keeps the plan when RevenueCat cannot be reached', async () => {
    const { user } = await createUser('pro@example.com', 'PRO');
    revenueCat({}, 500);
    await hook({ type: 'RENEWAL', app_user_id: user.id }).expect(502);
    expect(await planOf(user.id)).toBe('PRO');
  });

  it('keeps Pro when a yearly plan expires after a lifetime purchase', async () => {
    const { user } = await createUser('pro@example.com', 'PRO');
    revenueCat(subscriber({ expires_date: null }));
    await hook({ type: 'EXPIRATION', app_user_id: user.id }).expect(200);
    expect(await planOf(user.id)).toBe('PRO');
  });

  it('removes Pro after a refund', async () => {
    const { user } = await createUser('pro@example.com', 'PRO');
    revenueCat(subscriber());
    await hook({ type: 'CANCELLATION', app_user_id: user.id }).expect(200);
    expect(await planOf(user.id)).toBe('FREE');
  });

  it('checks both accounts when a purchase is transferred', async () => {
    const from = await createUser('from@example.com', 'PRO');
    const to = await createUser('to@example.com');
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (url) => new Response(JSON.stringify(subscriber(String(url).includes(to.user.id) ? { expires_date: FUTURE } : undefined))),
    );
    await hook({ type: 'TRANSFER', transferred_from: [from.user.id], transferred_to: [to.user.id] }).expect(200);
    expect([await planOf(from.user.id), await planOf(to.user.id)]).toEqual(['FREE', 'PRO']);
  });

  it('ignores unknown users and rejects a wrong secret', async () => {
    await hook({ type: 'TEST', app_user_id: '$RCAnonymousID:abc' }).expect(200);
    await hook({ type: 'TEST' }, 'wrong').expect(401);
  });
});

describe('alerts by plan', () => {
  it('hides the details of Pro alerts on the free plan only', async () => {
    const { user, auth } = await createUser();
    await prisma.alert.createMany({
      data: [
        { userId: user.id, type: 'PRICE_INCREASE', title: 'Netflix costs more', body: 'Netflix went up.' },
        { userId: user.id, type: 'VERIFIED_CANCEL', title: 'Spotify cancellation confirmed', body: 'Clear.' },
      ],
    });
    const free = JSON.stringify((await api().get('/alerts').set(auth).expect(200)).body);
    expect(free).not.toContain('Netflix');
    expect(free).toContain('Spotify cancellation confirmed');

    await prisma.user.update({ where: { id: user.id }, data: { plan: 'PRO' } });
    const pro = JSON.stringify((await api().get('/alerts').set(auth).expect(200)).body);
    expect(pro).toContain('Netflix costs more');
  });
});
