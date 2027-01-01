// Unit tests for api/content.js: atomic save, conflict detection, feedback queue, Content-Type/origin guards, and sanitize.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

Object.assign(process.env, { SUPABASE_URL: 'http://sb.test', SUPABASE_SECRET_KEY: 'sb_secret_TEST_ONLY', OWNER_USERNAME: 'owner' });
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SUPABASE_SERVICE_KEY;

const kv = new Map();
const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const creatorTok = 'tok-creator-1234567890-abcdef';
kv.set('user:owner', { value: JSON.stringify({ role: 'creator', ver: 1, hash: 'x', created: '2026-01-01T00:00:00Z' }), expires_at: null });
kv.set('sess:' + sha(creatorTok), { value: JSON.stringify({ u: 'owner', r: 'creator', ver: 1 }), expires_at: null });

global.fetch = async (url, opt = {}) => {
  const u = String(url);
  const method = opt.method || 'GET';
  const j = (status, data) => ({ ok: status < 400, status, text: async () => (data === null ? '' : JSON.stringify(data)) });
  if (u.includes('/rest/v1/rpc/kv_rate_hit')) {
    const b = JSON.parse(opt.body);
    const cur = kv.get(b.p_key);
    const n = cur ? Number(cur.value) + 1 : 1;
    kv.set(b.p_key, { value: String(n), expires_at: new Date(Date.now() + b.p_ttl_seconds * 1000).toISOString() });
    return j(200, n);
  }
  if (u.includes('/rest/v1/rpc/feedback_enqueue')) {
    const b = JSON.parse(opt.body);
    const cur = kv.get('feedback:queue');
    const arr = cur ? JSON.parse(cur.value) : [];
    arr.unshift(b.p_item);
    kv.set('feedback:queue', { value: JSON.stringify(arr.slice(0, b.p_cap || 100)), expires_at: null });
    return j(200, { ok: true, count: arr.length });
  }
  if (u.includes('/rest/v1/rpc/feedback_resolve')) {
    const b = JSON.parse(opt.body);
    const cur = kv.get('feedback:queue');
    const arr = cur ? JSON.parse(cur.value) : [];
    const next = arr.filter((x) => x.id !== b.p_id);
    kv.set('feedback:queue', { value: JSON.stringify(next), expires_at: null });
    return j(200, { ok: next.length < arr.length });
  }
  if (u.includes('/rest/v1/rpc/content_save_atomic')) {
    const b = JSON.parse(opt.body);
    const meta = kv.has('content:meta') ? JSON.parse(kv.get('content:meta').value) : { rev: 0, srev: {} };
    const curContent = kv.has('content') ? JSON.parse(kv.get('content').value) : { notices: [], countdown: [], featured: [], contacts: [], updates: [] };
    if (b.p_base_rev !== meta.rev) {
      return j(200, { ok: false, conflict: true, rev: meta.rev, content: curContent, conflicts: b.p_touched });
    }
    const nextRev = meta.rev + 1;
    kv.set('content', { value: JSON.stringify(b.p_next_content), expires_at: null });
    kv.set('content:meta', { value: JSON.stringify({ rev: nextRev, srev: meta.srev || {} }), expires_at: null });
    return j(200, { ok: true, rev: nextRev, content: b.p_next_content });
  }
  if (u.includes('/rest/v1/kv')) {
    if (method === 'GET') {
      const k = decodeURIComponent(u.match(/key=eq\.([^&]+)/)[1]);
      return j(200, kv.has(k) ? [{ value: kv.get(k).value, expires_at: kv.get(k).expires_at }] : []);
    }
    if (method === 'POST') {
      const b = JSON.parse(opt.body);
      kv.set(b.key, { value: b.value, expires_at: b.expires_at });
      return j(201, null);
    }
    if (method === 'DELETE') {
      kv.delete(decodeURIComponent(u.match(/key=eq\.([^&]+)/)[1]));
      return j(204, null);
    }
  }
  throw new Error('unexpected fetch ' + u);
};

const { default: handler, sanitize } = await import('../api/content.js');
const call = async (method, body, headers = {}) => {
  const out = { code: 0, body: null };
  const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; } };
  await handler({ method, headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.5', ...headers }, body }, res);
  return out;
};

test('sanitize drops dangerous URLs and enforces caps', () => {
  const s = sanitize({
    notices: [{ id: 'n1', title: 'Exam notice', url: 'javascript:alert(1)' }, { id: 'n2', title: 'Valid', url: 'https://scert.kerala.gov.in' }],
    contacts: [{ id: 'c1', name: 'Office', email: 'bad-email', phone: '9876543210' }],
  });
  assert.equal(s.notices[0].url, '');
  assert.equal(s.notices[1].url, 'https://scert.kerala.gov.in');
  assert.equal(s.contacts[0].email, '');
});

test('POST guards reject non-JSON (415) and cross-origin (403)', async () => {
  assert.equal((await call('POST', { action: 'submitFeedback', kind: 'pdf', note: 'x' }, { 'content-type': 'text/plain' })).code, 415);
  assert.equal((await call('POST', { action: 'submitFeedback', kind: 'pdf', note: 'x' }, { origin: 'https://evil.example' })).code, 403);
});

test('GET returns content and rev publicly', async () => {
  const r = await call('GET');
  assert.equal(r.code, 200);
  assert.equal(r.body.storage, true);
  assert.ok(r.body.content && Array.isArray(r.body.content.notices));
});

test('atomic save updates content, rejects stale base with 409 conflict', async () => {
  const r1 = await call('POST', { action: 'save', base: 0, sections: { notices: [{ id: 'n1', title: 'SSLC 2027', type: 'exam', date: '2027-01-01' }] } }, { authorization: 'Bearer ' + creatorTok });
  assert.equal(r1.code, 200);
  assert.equal(r1.body.rev, 1);
  assert.equal(r1.body.content.notices[0].title, 'SSLC 2027');

  const r2 = await call('POST', { action: 'save', base: 0, sections: { notices: [{ id: 'n2', title: 'Stale write', type: 'exam', date: '2027-01-01' }] } }, { authorization: 'Bearer ' + creatorTok });
  assert.equal(r2.code, 409);
  assert.equal(r2.body.code, 'conflict');
});

test('feedback queue rate-limits at 5/hr per IP and creator can list and resolve', async () => {
  for (let i = 0; i < 5; i++) {
    const r = await call('POST', { action: 'submitFeedback', kind: 'pdf', refId: 'LFHS-101', note: 'Issue ' + i }, { 'x-forwarded-for': '203.0.113.9' });
    assert.equal(r.code, 200);
  }
  const lim = await call('POST', { action: 'submitFeedback', kind: 'pdf', refId: 'LFHS-101', note: 'Too many' }, { 'x-forwarded-for': '203.0.113.9' });
  assert.equal(lim.code, 429);

  const list = await call('POST', { action: 'listFeedback' }, { authorization: 'Bearer ' + creatorTok });
  assert.equal(list.code, 200);
  assert.equal(list.body.items.length, 5);

  const res = await call('POST', { action: 'resolveFeedback', id: list.body.items[0].id }, { authorization: 'Bearer ' + creatorTok });
  assert.equal(res.code, 200);
  const after = await call('POST', { action: 'listFeedback' }, { authorization: 'Bearer ' + creatorTok });
  assert.equal(after.body.items.length, 4);
});
