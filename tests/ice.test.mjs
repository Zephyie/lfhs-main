// Unit tests for api/ice.js: origin/fetch-site enforcement, prod localhost ban, TTL clamping, and rate limiting.
import test from 'node:test';
import assert from 'node:assert/strict';

Object.assign(process.env, {
  ICE_TURN_SECRET: 'turn-test-secret-value',
  ICE_TURN_URLS: 'turn:turn.example.com:3478?transport=udp',
  ICE_TURN_TTL: '99999',
  VERCEL_ENV: 'production',
});
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SECRET_KEY;

const { default: handler } = await import('../api/ice.js');
const call = async (headers = {}) => {
  const out = { code: 0, body: null, headers: {} };
  const res = {
    setHeader(k, v) { out.headers[k] = v; },
    status(c) { out.code = c; return this; },
    json(b) { out.body = b; return this; },
    end() { return this; },
  };
  await handler({ method: 'GET', headers: { 'x-forwarded-for': '198.51.100.1', ...headers } }, res);
  return out;
};

test('prod rejects bare requests without allowed Origin or same-origin Fetch-Site', async () => {
  assert.equal((await call({})).code, 403);
  assert.equal((await call({ origin: 'https://evil.example' })).code, 403);
  assert.equal((await call({ origin: 'http://localhost:3000' })).code, 403);
});

test('prod allows canonical origin and returns valid HMAC TURN credentials with bounded TTL', async () => {
  const before = Math.floor(Date.now() / 1000);
  const r = await call({ origin: 'https://lfhs-site.vercel.app', 'sec-fetch-site': 'same-origin' });
  assert.equal(r.code, 200);
  assert.equal(r.headers['Access-Control-Allow-Origin'], 'https://lfhs-site.vercel.app');
  assert.ok(Array.isArray(r.body) && r.body.length === 1);
  const turn = r.body[0];
  assert.ok(Array.isArray(turn.urls) && turn.urls[0].startsWith('turn:'));
  assert.ok(/^\d+:/.test(turn.username) && turn.credential);
  const expiry = Number(turn.username.split(':')[0]);
  assert.ok(expiry - before >= 3590 && expiry - before <= 3605, 'TTL must be capped at 3600s');
});

test('per-IP rate limit blocks the 21st request in a minute', async () => {
  let last;
  for (let i = 0; i < 21; i++) {
    last = await call({ origin: 'https://lfhs-site.vercel.app', 'x-forwarded-for': '198.51.100.77' });
  }
  assert.equal(last.code, 429);
});
