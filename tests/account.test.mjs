// Account API tests with an in-memory stand-in for Supabase's kv table and atomic RPCs.
import assert from 'node:assert/strict';
Object.assign(process.env, { SUPABASE_URL: 'http://sb.test', SUPABASE_SECRET_KEY: 'sb_secret_TEST_ONLY', OWNER_USERNAME: 'owner' });
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SUPABASE_SERVICE_KEY;
const kv = new Map();
const safeParse = (s) => { try { return JSON.parse(s); } catch { return null; } };
global.fetch = async (url, opt = {}) => {
  const u = String(url); const method = opt.method || 'GET'; const j = (status, data) => ({ ok: status < 400, status, text: async () => (data === null ? '' : JSON.stringify(data)) });
  if (u.includes('/rest/v1/rpc/kv_rate_hit')) {
    const b = JSON.parse(opt.body);
    const now = Date.now();
    const cur = kv.get(b.p_key);
    const expired = !cur || (cur.expires_at && new Date(cur.expires_at).getTime() <= now);
    const n = expired ? 1 : (Number(cur.value) || 0) + 1;
    const exp = expired ? new Date(now + b.p_ttl_seconds * 1000).toISOString() : cur.expires_at;
    kv.set(b.p_key, { value: String(n), expires_at: exp });
    return j(200, n);
  }
  if (u.includes('/rest/v1/rpc/account_save_data')) {
    const b = JSON.parse(opt.body);
    const cur = kv.get(b.p_user_key);
    if (!cur) return j(200, { ok: false, reason: 'not_found' });
    const rec = safeParse(cur.value);
    const curRev = Number(rec.dataRev) || 0;
    if (b.p_expected_rev !== null && b.p_expected_rev !== undefined && curRev !== b.p_expected_rev) {
      return j(200, { ok: false, conflict: true, rev: curRev });
    }
    const nextRev = curRev + 1;
    rec.data = b.p_new_data;
    rec.dataRev = nextRev;
    kv.set(b.p_user_key, { value: JSON.stringify(rec), expires_at: cur.expires_at });
    return j(200, { ok: true, rev: nextRev, updatedAt: b.p_new_data.updatedAt });
  }
  if (!u.includes('/rest/v1/kv')) throw new Error('unexpected fetch ' + u);
  if (method === 'GET') {
    const like = u.match(/key=like\.([^&]+)/); if (like) { const pre = decodeURIComponent(like[1]).replace(/%$/, ''); return j(200, [...kv].filter(([k]) => k.startsWith(pre)).map(([k, v]) => ({ key: k, value: v.value }))); }
    const k = decodeURIComponent(u.match(/key=eq\.([^&]+)/)[1]); return j(200, kv.has(k) ? [{ value: kv.get(k).value, expires_at: kv.get(k).expires_at }] : []);
  }
  if (method === 'POST') {
    const b = JSON.parse(opt.body);
    if (opt.headers && opt.headers.Prefer && opt.headers.Prefer.includes('ignore-duplicates') && kv.has(b.key)) return j(409, { message: 'dup' });
    kv.set(b.key, { value: b.value, expires_at: b.expires_at }); return j(201, null);
  }
  if (method === 'DELETE') { kv.delete(decodeURIComponent(u.match(/key=eq\.([^&]+)/)[1])); return j(204, null); }
  throw new Error('unexpected ' + method);
};
const { default: handler } = await import('../api/account.js');
let ipn = 1;
const call = async (body, token, ip, extraHeaders = {}) => {
  const out = { code: 0, body: null, headers: {} };
  const res = {
    setHeader(k, v) { out.headers[k] = v; },
    getHeader(k) { return out.headers[k]; },
    status(c) { out.code = c; return this; },
    json(b) { out.body = b; return this; },
  };
  await handler({ method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip || '10.0.0.' + (ipn++), ...(token ? { authorization: 'Bearer ' + token } : {}), ...extraHeaders }, body }, res); return out;
};
let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n   ', e.message); process.exitCode = 1; } };
const PW = 'correct-horse-9'; let ownerTok, userTok, classTok;

await t('owner account can be created, sets HttpOnly cookie, and is the owner', async () => {
  const r = await call({ action: 'register', username: 'owner', password: PW });
  assert.equal(r.code, 200); ownerTok = r.body.token; assert.equal(r.body.classAccount, false);
  const sc = String(r.headers['Set-Cookie'] || '');
  assert.match(sc, /HttpOnly/i); assert.match(sc, /SameSite=Lax/i);
});
await t('non-JSON Content-Type rejected with 415 and cross-origin rejected with 403', async () => {
  assert.equal((await call({ action: 'login', username: 'owner', password: PW }, null, null, { 'content-type': 'text/plain' })).code, 415);
  assert.equal((await call({ action: 'login', username: 'owner', password: PW }, null, null, { origin: 'https://evil.example' })).code, 403);
});
await t('promote owner to creator (set up as in production: via stored record)', async () => {
  const rec = JSON.parse(kv.get('user:owner').value); rec.role = 'creator'; kv.set('user:owner', { value: JSON.stringify(rec) });
  const l = await call({ action: 'login', username: 'owner', password: PW }); ownerTok = l.body.token; assert.ok(l.body.isOwner);
});
await t('normal account: classAccount is false everywhere', async () => {
  const r = await call({ action: 'register', username: 'ayesha.k', password: PW }); assert.equal(r.code, 200); userTok = r.body.token; assert.equal(r.body.classAccount, false);
  assert.equal((await call({ action: 'me' }, userTok)).body.classAccount, false); assert.equal((await call({ action: 'login', username: 'ayesha.k', password: PW })).body.classAccount, false);
});
await t('class account: flag is stored and returned by register, login and me', async () => {
  const r = await call({ action: 'register', username: 'class10a', password: PW, classAccount: true }); assert.equal(r.code, 200); assert.equal(r.body.classAccount, true); classTok = r.body.token;
  assert.equal((await call({ action: 'login', username: 'class10a', password: PW })).body.classAccount, true); assert.equal((await call({ action: 'me' }, classTok)).body.classAccount, true);
});
await t('only a real boolean true makes a class account ("true" text or 1 do not)', async () => {
  for (const [name, v] of [['strtrue', 'true'], ['numone', 1]]) { const r = await call({ action: 'register', username: name, password: PW, classAccount: v }); assert.equal(r.body.classAccount, false); }
});
await t('password check: right password ok, wrong password 403, no session 401', async () => {
  assert.equal((await call({ action: 'verifyPassword', password: PW }, classTok)).code, 200);
  const bad = await call({ action: 'verifyPassword', password: 'nope-nope-1' }, classTok); assert.equal(bad.code, 403); assert.match(bad.body.error, /Wrong password/);
  assert.equal((await call({ action: 'verifyPassword', password: PW })).code, 401);
  assert.equal((await call({ action: 'verifyPassword' }, classTok)).code, 403, 'missing password is rejected');
});
await t('password check cannot be used to guess: locks after repeated wrong tries, even for the right password', async () => {
  const reg = await call({ action: 'register', username: 'lockme', password: PW, classAccount: true }); const tok = reg.body.token; const ip = '172.16.0.9'; let last;
  for (let i = 0; i < 9; i++) last = await call({ action: 'verifyPassword', password: 'wrong-' + i + '-pw' }, tok, ip);
  assert.equal(last.code, 429); assert.equal((await call({ action: 'verifyPassword', password: PW }, tok, ip)).code, 429);
});
await t('owner member list and profile show which accounts are class accounts', async () => {
  const m = await call({ action: 'listMembers' }, ownerTok); assert.equal(m.code, 200); const by = Object.fromEntries(m.body.members.map((x) => [x.username, x]));
  assert.equal(by['class10a'].classAccount, true); assert.equal(by['ayesha.k'].classAccount, false);
  const p = await call({ action: 'memberProfile', username: 'class10a' }, ownerTok); assert.equal(p.code, 200); assert.equal(p.body.profile.classAccount, true);
});
await t('non-owners cannot read member lists', async () => { assert.notEqual((await call({ action: 'listMembers' }, userTok)).code, 200); });
await t('class flag survives saving study data and sanitizes task IDs, mockExams, and aiSaved', async () => {
  const s = await call({
    action: 'save',
    data: {
      class: '10',
      tasks: [{ id: '"><img onerror=alert(1)>', title: 'Revise Optics', subj: 'physics', due: '2027-02-01', done: false }],
      mockExams: [{ id: 'm1', paperId: 'LFHS-101', date: 1700000000000, mode: 'hall', total: 40, score: 34, usedMin: 80, allowedMin: 90, q: 20, answered: 19, flagged: 1, note: 'Good' }],
      aiSaved: [{ id: 'ai1', q: 'Ohm law', a: 'V = IR '.repeat(260), w: [{ t: 'SCERT', u: 'https://scert.kerala.gov.in' }, { t: 'Evil', u: 'javascript:alert(1)' }], t: 1700000000000 }],
    },
  }, classTok);
  assert.equal(s.code, 200);
  assert.equal((await call({ action: 'me' }, classTok)).body.classAccount, true);
  assert.equal(JSON.parse(kv.get('user:class10a').value).classAccount, true);
  const loaded = (await call({ action: 'load' }, classTok)).body.data;
  assert.match(loaded.tasks[0].id, /^[a-zA-Z0-9_-]{1,40}$/);
  assert.equal(loaded.mockExams.length, 1);
  assert.equal(loaded.mockExams[0].score, 34);
  assert.equal(loaded.aiSaved[0].id, 'ai1');
  assert.ok(loaded.aiSaved[0].a.length > 1000 && loaded.aiSaved[0].a.length <= 2000);
  assert.equal(loaded.aiSaved[0].w.length, 1);
  assert.equal(loaded.aiSaved[0].w[0].u, 'https://scert.kerala.gov.in');
});
await t('flashcards keep the "general answer" marker when saved and loaded; normal cards stay unmarked', async () => {
  const card = (id, gen) => ({ id, cls: '10', subj: 'Biology', topic: 'Genetics', q: 'Q ' + id + '?', a: 'A', dueAt: 1, intervalDays: 0, reps: 0, lastReviewed: 0, updatedAt: 1, ...(gen ? { gen: true } : {}) });
  await call({ action: 'save', data: { flashcards: [card('fcaaa', true), card('fcbbb', false)] } }, classTok);
  const l = await call({ action: 'load' }, classTok); const cards = l.body.data.flashcards; assert.equal(cards.length, 2);
  assert.equal(cards.find((c) => c.id === 'fcaaa').gen, true); assert.ok(!('gen' in cards.find((c) => c.id === 'fcbbb')));
});
await t('atomic save rejects stale baseRev with 409', async () => {
  const res = await call({ action: 'save', baseRev: 0, data: { class: '9' } }, classTok);
  assert.equal(res.code, 409);
});
await t('change password still works and needs the old password', async () => {
  const bad = await call({ action: 'changePassword', oldPassword: 'wrong-old-pw', newPassword: 'brand-new-pw-1' }, userTok); assert.ok(bad.code >= 400);
  const ok = await call({ action: 'changePassword', oldPassword: PW, newPassword: 'brand-new-pw-1' }, userTok); assert.equal(ok.code, 200);
  assert.equal((await call({ action: 'login', username: 'ayesha.k', password: 'brand-new-pw-1' })).code, 200);
});
await t('change password locks out after repeated wrong oldPassword attempts', async () => {
  const reg = await call({ action: 'register', username: 'cpwlock', password: PW });
  assert.equal(reg.code, 200);
  const tok = reg.body.token;
  const ip = '172.16.0.20';
  let last;
  for (let i = 0; i < 9; i++) {
    last = await call({ action: 'changePassword', oldPassword: 'wrong-' + i + '-pw', newPassword: 'brand-new-pw-2' }, tok, ip);
  }
  assert.equal(last.code, 429);
  assert.equal((await call({ action: 'changePassword', oldPassword: PW, newPassword: 'brand-new-pw-2' }, tok, ip)).code, 429);
});
await t('missing OWNER_USERNAME fails closed in memory without downgrading stored creator role', async () => {
  const prevOwner = process.env.OWNER_USERNAME;
  try {
    process.env.OWNER_USERNAME = '';
    const meRes = await call({ action: 'me' }, ownerTok);
    assert.equal(meRes.code, 200);
    assert.equal(meRes.body.isOwner, false);
    assert.equal(meRes.body.role, 'user');
    assert.equal((await call({ action: 'listMembers' }, ownerTok)).code, 403);
    const loginRes = await call({ action: 'login', username: 'owner', password: PW });
    assert.equal(loginRes.code, 200);
    assert.equal(loginRes.body.isOwner, false);
    assert.equal(loginRes.body.role, 'user');
    assert.equal(JSON.parse(kv.get('user:owner').value).role, 'creator');
  } finally {
    process.env.OWNER_USERNAME = prevOwner;
  }
  assert.equal((await call({ action: 'me' }, ownerTok)).body.isOwner, true);
});
await t('oversized password (>200 chars) on login and verifyPassword is rejected quickly without crashing', async () => {
  const huge = 'a'.repeat(250);
  const t0 = Date.now();
  const l = await call({ action: 'login', username: 'ayesha.k', password: huge });
  const v = await call({ action: 'verifyPassword', password: huge }, ownerTok);
  assert.ok(l.code === 400 || l.code === 401 || l.code === 403);
  assert.ok(v.code === 400 || v.code === 403);
  assert.ok(Date.now() - t0 < 500);
});
await t('register rate limit triggers after repeated registrations from the same IP', async () => {
  const ip = '192.168.77.10';
  for (let i = 0; i < 20; i++) {
    const r = await call({ action: 'register', username: 'reglim_' + i, password: PW }, null, ip);
    assert.equal(r.code, 200);
  }
  const blocked = await call({ action: 'register', username: 'reglim_20', password: PW }, null, ip);
  assert.equal(blocked.code, 429);
});
await t('logout still works', async () => { assert.equal((await call({ action: 'logout', token: classTok })).code, 200); assert.equal((await call({ action: 'me' }, classTok)).code, 401); });
console.log('\n' + pass + ' passed');
