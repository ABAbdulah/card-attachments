import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { limiter } from '../src/middleware/limits.js';

// The other tests run without limits. Here they must count for real.
vi.mock('../src/config/env.js', () => ({ env: { NODE_ENV: 'production' } }));

const app = express();
app.use(express.json());
app.post('/try', limiter(2, 'Enough.', { by: 'email', failuresOnly: true }), (req, res) => {
  res.status(req.body.right ? 200 : 400).end();
});

const attempt = (email: string, right = false) => request(app).post('/try').send({ email, right });

describe('limits per email', () => {
  it('counts wrong tries only, however the email is written, and leaves other emails alone', async () => {
    await attempt('a@example.com', true).expect(200);
    await attempt('a@example.com', true).expect(200);
    await attempt('a@example.com').expect(400);
    await attempt(' A@Example.com ').expect(400);
    const blocked = await attempt('a@example.com', true).expect(429);
    expect(blocked.body).toEqual({ error: 'Enough.', code: 'RATE_LIMITED' });
    await attempt('b@example.com', true).expect(200);
  });
});
