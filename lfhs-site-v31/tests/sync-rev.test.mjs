import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'https://db.test';
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
const rows = new Map();
global.fetch = async (url, opt = {}) => {
  const u = new URL(url); const key = (u.searchParams.get('key') || '').replace(/^eq\./, '');
  const reply = (b, status = 200) => ({ ok: status < 300, status, text: async () => (b == null ? '' : JSON.stringify(b)) });
  if (opt.method === 'GET') return reply(rows.has(key) ? [rows.get(key)] : []);
  if (opt.method === 'DELETE') {
    const lt = u.searchParams.get('expires_at');
    if (lt) { for (const [k, r] of rows) if (r.expires_at && r.expires_at < lt.slice(3)) rows.delete(k); } else rows.delete(key);
    return reply(null);
  }
  const body = JSON.parse(opt.body);
  if (!u.search && rows.has(body.key)) return reply({ code: '23505' }, 409);
  rows.set(body.key, body); return reply(null, 201);
};
const { default: handler } = await import('../api/account.js');
async function call(body, token) {
  const out = {};
  await handler({ method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: { ...body, ...(token ? { token } : {}) } },
    { setHeader() {}, status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; } });
  return out;
}

test('a stale device cannot overwrite a newer save, and login clears expired rows', async () => {
  const reg = await call({ action: 'register', username: 'synctest', password: 'secret123' });
  const t = reg.body.token;
  assert.equal((await call({ action: 'load' }, t)).body.rev, 0);
  assert.equal((await call({ action: 'save', data: { saved: ['a'] }, baseRev: 0 }, t)).body.rev, 1);
  const stale = await call({ action: 'save', data: { saved: ['b'] }, baseRev: 0 }, t);
  assert.equal(stale.code, 409);
  assert.deepEqual((await call({ action: 'load' }, t)).body.data.saved, ['a']);
  assert.equal((await call({ action: 'save', data: { saved: ['c'] } }, t)).code, 200); // older clients still work
  rows.set('rl:old', { key: 'rl:old', value: '1', expires_at: '2000-01-01T00:00:00.000Z' });
  assert.equal((await call({ action: 'login', username: 'synctest', password: 'secret123' })).code, 200);
  assert.equal(rows.has('rl:old'), false);
  assert.equal(rows.has('user:synctest'), true);
});

test('study data survives a save and load, and bad values are dropped', async () => {
  const reg = await call({ action: 'register', username: 'studytest', password: 'secret123' });
  const t = reg.body.token;
  const data = { chapters: { '10:physics:Lens': 'sure', bad: 'nope' }, pdfPages: { 'LFHS-001': 12, x: -1 },
    mistakes: [{ id: 'm1', q: 'Q?', options: ['a', 'b'], answer: 1, cls: '10', box: 1, due: 5 }, { id: 'm2' }] };
  assert.equal((await call({ action: 'save', data }, t)).code, 200);
  const back = (await call({ action: 'load' }, t)).body.data;
  assert.deepEqual(back.chapters, { '10:physics:Lens': 'sure' });
  assert.deepEqual(back.pdfPages, { 'LFHS-001': 12 });
  assert.equal(back.mistakes.length, 1);
  assert.equal((await call({ action: 'clientError', message: 'boom', at: 'app.js:1', page: '#home' })).code, 200);
  assert.ok([...rows.keys()].some((k) => k.startsWith('err:')));
});
