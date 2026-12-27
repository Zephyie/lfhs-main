// LFHS Academic Hub - accounts: register, log in, log out, and save/load each user's study data.
// Stored in the Supabase table kv (same table as the site content). Passwords are hashed (scrypt).
// Location in your project: api/account.js

import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SESSION_DAYS = 30;
const MAX_FAILS = 8;
const MAX_USERNAME_FAILS = 16;
const MAX_REG_PER_IP = 10;
const LOCK_SECONDS = 900;
const MAX_DATA_CHARS = 200000;

const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ownerName = () => String(process.env.OWNER_USERNAME || '').trim().toLowerCase();

function safeJsonParse(str, fallback = null) {
  if (typeof str !== 'string' || !str) return fallback;
  try {
    const parsed = JSON.parse(str);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
}

function isDisallowedFormContentType(req) {
  const ct = String((req && req.headers && req.headers['content-type']) || '').trim().toLowerCase();
  return ct.startsWith('text/plain') || ct.startsWith('application/x-www-form-urlencoded') || ct.startsWith('multipart/form-data');
}

function sbConfig() {
  const ok = (v) => v && !String(v).startsWith('PASTE_');
  const url = ok(SUPABASE_URL) ? SUPABASE_URL : (process.env.SUPABASE_URL || '');
  const key = ok(SUPABASE_SERVICE_KEY) ? SUPABASE_SERVICE_KEY : (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  return {
    url: ok(url) ? url : '',
    key: ok(key) ? key : '',
  };
}
async function sb(method, path, body, extra) {
  const { url, key } = sbConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url.replace(/\/$/, '') + '/rest/v1/' + path, {
      method,
      // New sb_secret_ keys are not JWTs and go on the apikey header only; legacy keys also need Authorization.
      headers: Object.assign({ apikey: key, 'Content-Type': 'application/json' }, key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + key }, extra || {}),
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!res.ok) {
      const err = new Error((data && data.message) || 'supabase ' + res.status);
      err.status = res.status;
      err.code = data && data.code;
      throw err;
    }
    return data;
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('supabase timeout');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
async function kvGet(key) {
  const rows = await sb('GET', 'kv?key=eq.' + encodeURIComponent(key) + '&select=value,expires_at');
  const r = rows && rows[0];
  if (!r) return null;
  if (r.expires_at && new Date(r.expires_at) < new Date()) return null;
  return r.value;
}
async function kvCreate(key, value, ttlSec) {
  const expires = ttlSec ? new Date(Date.now() + ttlSec * 1000).toISOString() : null;
  try {
    await sb('POST', 'kv', { key: key, value: String(value), expires_at: expires },
      { Prefer: 'return=minimal' });
    return true;
  } catch (e) {
    if (e && (e.status === 409 || e.code === '23505')) return false;
    throw e;
  }
}
async function kvSet(key, value, ttlSec) {
  const expires = ttlSec ? new Date(Date.now() + ttlSec * 1000).toISOString() : null;
  await sb('POST', 'kv?on_conflict=key', { key: key, value: String(value), expires_at: expires },
    { Prefer: 'resolution=merge-duplicates,return=minimal' });
}
async function kvDel(key) {
  await sb('DELETE', 'kv?key=eq.' + encodeURIComponent(key), null, { Prefer: 'return=minimal' });
}
async function paginateKvPrefix(prefix, { batchSize = 100, maxRows = 2000, startAfterKey = '', onBatch } = {}) {
  let curKey = startAfterKey || '';
  let scanned = 0;
  while (scanned < maxRows) {
    const limit = Math.min(batchSize, maxRows - scanned);
    let path = 'kv?key=like.' + encodeURIComponent(prefix + '%') + '&order=key.asc&select=key,value&limit=' + limit;
    if (curKey) path += '&key=gt.' + encodeURIComponent(curKey);
    const rows = await sb('GET', path);
    if (!Array.isArray(rows) || !rows.length) break;
    const fresh = [];
    let nextKey = curKey;
    for (const row of rows) {
      if (!row || typeof row.key !== 'string') continue;
      if (curKey && row.key <= curKey) continue;
      fresh.push(row);
      if (!nextKey || row.key > nextKey) nextKey = row.key;
    }
    if (!fresh.length) break;
    curKey = nextKey;
    scanned += fresh.length;
    if (onBatch && (await onBatch(fresh)) === true) break;
    if (rows.length < limit) break;
  }
}

/* ---------- passwords ---------- */
function hashPassword(pw) {
  const salt = randomBytes(16).toString('hex');
  return 'scrypt$' + salt + '$' + scryptSync(pw, salt, 64).toString('hex');
}
function checkPassword(pw, stored) {
  if (typeof pw !== 'string' || pw.length === 0 || pw.length > 100) return false;
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const want = Buffer.from(parts[2], 'hex');
  const got = scryptSync(pw, parts[1], want.length);
  return got.length === want.length && timingSafeEqual(got, want);
}

/* ---------- lockout helpers ---------- */
function clientIp(req) {
  const h = (req && req.headers) || {};
  const raw = String(h['x-forwarded-for'] || h['x-real-ip'] || 'unknown').split(',')[0].trim();
  return raw.replace(/[^0-9a-fA-F.:]/g, '') || 'unknown';
}

// per-user-per-IP and IP-independent per-username lockout
async function lockedUser(ip, username) {
  const checks = [kvGet('afail:u:' + sha(ip + ':' + username))];
  if (username) checks.push(kvGet('afail:un:' + sha(username)));
  const [ipUserRaw, userRaw] = await Promise.all(checks);
  return Number(ipUserRaw || 0) >= MAX_FAILS || (!!username && Number(userRaw || 0) >= MAX_USERNAME_FAILS);
}
async function failedUser(ip, username) {
  const ipUserKey = 'afail:u:' + sha(ip + ':' + username);
  const gets = [kvGet(ipUserKey)];
  if (username) gets.push(kvGet('afail:un:' + sha(username)));
  const [ipUserRaw, userRaw] = await Promise.all(gets);
  const sets = [kvSet(ipUserKey, Number(ipUserRaw || 0) + 1, LOCK_SECONDS)];
  if (username) sets.push(kvSet('afail:un:' + sha(username), Number(userRaw || 0) + 1, LOCK_SECONDS));
  await Promise.all(sets);
  await sleep(500);
}
async function clearUserFailures(ip, username) {
  const dels = [kvDel('afail:u:' + sha(ip + ':' + username))];
  if (username) dels.push(kvDel('afail:un:' + sha(username)));
  await Promise.all(dels);
}
// global IP ceiling (35 attempts)
const MAX_GLOBAL_FAILS = 35;
async function lockedGlobal(ip) { return Number((await kvGet('afail:ip:' + sha(ip))) || 0) >= MAX_GLOBAL_FAILS; }
async function failedGlobal(ip) {
  const n = Number((await kvGet('afail:ip:' + sha(ip))) || 0);
  await kvSet('afail:ip:' + sha(ip), n + 1, LOCK_SECONDS);
}

/* ---------- sessions ---------- */
async function sessionOf(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  const raw = await kvGet('sess:' + sha(token));
  const s = safeJsonParse(raw, null);
  return s && typeof s === 'object' && !Array.isArray(s) ? s : null;
}
async function newSession(username, role, ver) {
  const token = randomBytes(32).toString('hex');
  await kvSet('sess:' + sha(token), JSON.stringify({ u: username, r: role, ver: ver || 1 }), SESSION_DAYS * 86400);
  return token;
}

function isOwnerUser(username, user) {
  const owner = ownerName();
  return !!owner && username === owner && !!user && user.role === 'creator';
}
function effectiveRole(username, user) {
  const owner = ownerName();
  if (!owner || !user || user.role !== 'creator') return 'user';
  return (username === owner || user.creatorGrantedBy === owner) ? 'creator' : 'user';
}

async function removeUnissuedCreatorRole(username, user) {
  const owner = ownerName();
  if (!owner) return false;
  if (!user || typeof user !== 'object' || Array.isArray(user)) return false;
  const isOwner = username === owner;
  const ownerGranted = user.creatorGrantedBy === owner;
  if (user.role !== 'creator' || isOwner || ownerGranted) return false;
  user.role = 'user';
  user.ver = (user.ver || 1) + 1;
  delete user.creatorGrantedBy;
  delete user.creatorGrantedAt;
  await kvSet('user:' + username, JSON.stringify(user));
  return true;
}

/* ---------- session auth helper ---------- */
async function authSession(tokenOrBearer) {
  const s = await sessionOf(tokenOrBearer);
  if (!s) return null;
  const userRaw = await kvGet('user:' + s.u);
  if (!userRaw) {
    // User deleted — clean up stale session
    await kvDel('sess:' + sha(tokenOrBearer));
    return null;
  }
  const user = safeJsonParse(userRaw, null);
  if (!user || typeof user !== 'object' || Array.isArray(user)) return null;
  if (await removeUnissuedCreatorRole(s.u, user)) {
    await kvDel('sess:' + sha(tokenOrBearer));
    return { expired: true };
  }
  if ((s.ver || 1) !== (user.ver || 1) || s.r !== user.role) {
    // Session version mismatch — password or access level changed
    await kvDel('sess:' + sha(tokenOrBearer));
    return { expired: true };
  }
  return { s, user, isOwner: isOwnerUser(s.u, user), role: effectiveRole(s.u, user) };
}

/* ---------- input rules ---------- */
const cleanName = (v) => String(v || '').trim().toLowerCase();
const validName = (n) => /^[a-z0-9_.]{3,20}$/.test(n);
const validPass = (p) => typeof p === 'string' && p.length >= 6 && p.length <= 100;
const cleanData = (d, opts = {}) => {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return {};
  const out = {};
  const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
  const validDate = (v) => {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
    const [y, m, dd] = v.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, dd));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === dd ? v : '';
  };
  // tasks
  if (Array.isArray(d.tasks)) {
    out.tasks = d.tasks.slice(0, 300).map((t) => {
      if (!t || typeof t !== 'object') return null;
      const title = str(t.title, 160);
      if (!title) return null;
      return {
        id: str(t.id, 40) || ('t' + Math.random().toString(36).slice(2)),
        title,
        subj: str(t.subj, 30),
        due: validDate(t.due),
        done: !!t.done,
        priority: ['low', 'med', 'high', ''].includes(t.priority) ? (t.priority || '') : '',
        createdAt: (typeof t.createdAt === 'number' && t.createdAt > 0) ? t.createdAt : Date.now(),
      };
    }).filter(Boolean);
  }
  // progress
  if (d.progress && typeof d.progress === 'object' && !Array.isArray(d.progress)) {
    out.progress = {};
    let count = 0;
    for (const [k, v] of Object.entries(d.progress)) {
      if (count >= 500) break;
      const key = str(k, 60);
      if (key && ['todo', 'progress', 'done'].includes(v)) { out.progress[key] = v; count++; }
    }
  }
  // saved
  if (Array.isArray(d.saved)) {
    out.saved = d.saved.slice(0, 300).map((s) => str(s, 60)).filter(Boolean);
  }
  // recent
  if (Array.isArray(d.recent)) {
    out.recent = d.recent.slice(0, 20).map((s) => str(s, 60)).filter(Boolean);
  }
  // recentSearch
  if (Array.isArray(d.recentSearch)) {
    out.recentSearch = d.recentSearch.slice(0, 10).map((s) => str(s, 100)).filter(Boolean);
  }
  // class
  if (['8', '9', '10'].includes(d.class)) out.class = d.class;
  // theme
  if (['light', 'dark'].includes(d.theme)) out.theme = d.theme;
  if (['ink', 'volt'].includes(d.palette)) out.palette = d.palette;
  // focusStats (new optional field)
  if (d.focusStats && typeof d.focusStats === 'object') {
    out.focusStats = {
      sessions: Math.max(0, Math.floor(Number(d.focusStats.sessions) || 0)),
      minutes: Math.max(0, Math.floor(Number(d.focusStats.minutes) || 0)),
      lastDate: validDate(str(d.focusStats.lastDate, 10)),
    };
  }
  // chapter confidence, last-read pages and the mistake notebook
  const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (plain(d.chapters)) out.chapters = Object.fromEntries(Object.entries(d.chapters).slice(0, 300).filter(([k, v]) => k.length <= 100 && ['learning', 'sure'].includes(v)));
  if (plain(d.pdfPages)) out.pdfPages = Object.fromEntries(Object.entries(d.pdfPages).slice(-60).filter(([k, v]) => k.length <= 60 && Number.isInteger(v) && v > 1 && v < 5000));
  if (Array.isArray(d.mistakes)) {
    out.mistakes = d.mistakes.slice(-100).map((m) => {
      if (!m || typeof m !== 'object' || !Array.isArray(m.options)) return null;
      const id = str(m.id, 40), q = str(m.q, 400), answer = Math.floor(Number(m.answer));
      if (!id || !q || !(answer >= 0 && answer < 6)) return null;
      return { id, q, answer, cls: str(String(m.cls), 3), subj: str(m.subj, 40), topic: str(m.topic, 120), options: m.options.slice(0, 6).map((o) => str(o, 200)),
        explain: str(m.explain, 600), box: Math.max(0, Math.min(2, Math.floor(Number(m.box) || 0))), due: Number(m.due) > 0 ? Number(m.due) : 0 };
    }).filter(Boolean);
  }
  // Spaced-repetition flashcard library (bounded to keep account payloads small).
  if (Array.isArray(d.flashcards)) {
    out.flashcards = d.flashcards.slice(-30).map((c) => {
      if (!c || typeof c !== 'object') return null;
      const cls = ['8', '9', '10'].includes(String(c.cls)) ? String(c.cls) : '';
      const q = str(c.q, 320), a = str(c.a, 800), id = str(c.id, 80);
      if (!cls || !q || !a || !id) return null;
      const dueAt = Number(c.dueAt), lastReviewed = Number(c.lastReviewed);
      const updatedAt = Number(c.updatedAt);
      return {
        id, cls, subj: str(c.subj, 40), topic: str(c.topic, 120), q, a, ...(c.gen === true ? { gen: true } : {}),
        dueAt: Number.isFinite(dueAt) && dueAt > 0 ? Math.min(dueAt, Date.now() + 3 * 365 * 86400000) : Date.now(),
        intervalDays: Math.max(0, Math.min(60, Math.floor(Number(c.intervalDays) || 0))),
        reps: Math.max(0, Math.min(100, Math.floor(Number(c.reps) || 0))),
        lastReviewed: Number.isFinite(lastReviewed) && lastReviewed > 0 ? lastReviewed : 0,
        updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : Date.now(),
      };
    }).filter(Boolean);
  }
  // Recent quiz summaries retain only missed questions, so students can retry them.
  if (Array.isArray(d.quizHistory)) {
    out.quizHistory = d.quizHistory.slice(-5).map((h) => {
      if (!h || typeof h !== 'object') return null;
      const cls = ['8', '9', '10'].includes(String(h.cls)) ? String(h.cls) : '';
      const total = Math.max(1, Math.min(10, Math.floor(Number(h.total) || 0)));
      const id = str(h.id, 60), topic = str(h.topic, 120);
      if (!cls || !id || !topic) return null;
      const missed = Array.isArray(h.missed) ? h.missed.slice(0, 10).map((q) => {
        if (!q || typeof q !== 'object' || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length !== 4) return null;
        const options = q.options.map((o) => str(o, 160));
        const answer = Number(q.answer);
        if (!q.q.trim() || options.some((o) => !o) || !Number.isInteger(answer) || answer < 0 || answer > 3) return null;
        return { q: str(q.q, 320), options, answer, explain: str(q.explain, 300) };
      }).filter(Boolean) : [];
      const date = Number(h.date);
      return {
        id, cls, subj: str(h.subj, 40), topic,
        score: Math.max(0, Math.min(total, Math.floor(Number(h.score) || 0))), total,
        date: Number.isFinite(date) && date > 0 ? date : Date.now(), missed,
      };
    }).filter(Boolean);
  }
  if (Array.isArray(d.aiSaved)) {
    out.aiSaved = d.aiSaved.slice(-25).map((x) => {
      if (!x || typeof x !== 'object') return null;
      const q = str(x.q, 320), a = str(x.a, 800);
      const t = Number(x.t);
      if (!q || !a || !Number.isFinite(t)) return null;
      const s = Array.isArray(x.s) ? x.s.slice(0, 6).map((p) => {
        if (!p || typeof p !== 'object') return null;
        const id = str(p.id, 40), page = Math.max(1, Math.min(2000, Math.floor(Number(p.page) || 0)));
        return id && page ? { id, page } : null;
      }).filter(Boolean) : undefined;
      return s && s.length ? { q, a, s, t } : { q, a, t };
    }).filter(Boolean);
  }
  if (Array.isArray(d.updSeen)) {
    out.updSeen = d.updSeen.slice(0, 80).map((id) => str(id, 40)).filter(Boolean);
  } else if (typeof d.updSeen === 'string') {
    out.updSeen = str(d.updSeen, 40);
  }
  if (d['ict.done'] && typeof d['ict.done'] === 'object' && !Array.isArray(d['ict.done'])) {
    out['ict.done'] = {};
    let c = 0;
    for (const [k, v] of Object.entries(d['ict.done'])) {
      if (c >= 100) break;
      const key = str(k, 40);
      if (key && v === true) { out['ict.done'][key] = true; c++; }
    }
  }
  if (d['ict.steps'] && typeof d['ict.steps'] === 'object' && !Array.isArray(d['ict.steps'])) {
    out['ict.steps'] = {};
    let c = 0;
    for (const [k, v] of Object.entries(d['ict.steps'])) {
      if (c >= 100) break;
      const key = str(k, 40);
      if (key && Array.isArray(v)) { out['ict.steps'][key] = v.slice(0, 20).map(Boolean); c++; }
    }
  }
  if (d['cr.ask'] && typeof d['cr.ask'] === 'object' && !Array.isArray(d['cr.ask'])) {
    out['cr.ask'] = {};
    let c = 0;
    for (const [k, v] of Object.entries(d['cr.ask'])) {
      if (c >= 50) break;
      const key = str(k, 20);
      if (key && v === true) { out['cr.ask'][key] = true; c++; }
    }
  }
  if (opts && opts.refreshTimestamp) {
    out.updatedAt = new Date().toISOString();
  } else if (typeof d.updatedAt === 'string' && !Number.isNaN(Date.parse(d.updatedAt))) {
    out.updatedAt = d.updatedAt.trim().slice(0, 40);
  }
  return out;
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const { url, key } = sbConfig();
  if (!url || !key) return res.status(503).json({ code: 'no_storage', error: 'Accounts are not set up yet.' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (isDisallowedFormContentType(req)) return res.status(415).json({ error: 'Unsupported content type.' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { return res.status(400).json({ error: 'Bad request.' }); }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'Bad request.' });
  const ip = clientIp(req);

  try {
    if (body.action === 'clientError') {
      const hour = Math.floor(Date.now() / 3600000);
      const bucket = 'rl:err:' + sha(ip) + ':' + hour;
      const used = Number((await kvGet(bucket)) || 0);
      if (used < 10) {
        await kvSet(bucket, used + 1, 3600);
        const clip = (v, n) => String(v || '').slice(0, n);
        await kvSet('err:' + Date.now() + ':' + sha(ip).slice(0, 6), JSON.stringify({ message: clip(body.message, 200), at: clip(body.at, 80), page: clip(body.page, 40) }), 14 * 86400);
      }
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'register') {
      const username = cleanName(body.username);
      if (!validName(username)) return res.status(400).json({ error: 'Username: 3 to 20 letters, numbers, dots or underscores.' });
      if (!validPass(body.password)) return res.status(400).json({ error: 'Password: at least 6 characters.' });
      const regKey = 'reg:ip:' + sha(ip);
      const regCount = Number((await kvGet(regKey)) || 0);
      if (regCount >= MAX_REG_PER_IP) return res.status(429).json({ error: 'Too many accounts created from this network. Please try again later.' });
      await kvSet(regKey, regCount + 1, LOCK_SECONDS);
      if (await kvGet('user:' + username)) return res.status(409).json({ error: 'That username is taken.' });
      const role = 'user';
      const classAccount = body.classAccount === true; // shared class login: Settings (password change, log out) is password-locked in the app
      const record = { hash: hashPassword(body.password), role, ver: 1, data: {}, created: new Date().toISOString() };
      if (classAccount) record.classAccount = true;
      const created = await kvCreate('user:' + username, JSON.stringify(record));
      if (!created) return res.status(409).json({ error: 'That username is taken.' });
      const token = await newSession(username, role, 1);
      return res.status(200).json({ ok: true, token: token, username: username, role: role, isOwner: false, classAccount: classAccount });
    }

    if (body.action === 'login') {
      // Housekeeping: expired sessions and rate-limit rows are otherwise never removed.
      try { await sb('DELETE', 'kv?expires_at=lt.' + encodeURIComponent(new Date().toISOString()), null, { Prefer: 'return=minimal' }); } catch (e) { /* never block a login */ }
      if (await lockedGlobal(ip)) return res.status(429).json({ error: 'Too many wrong attempts. Try again in 15 minutes.' });
      const username = cleanName(body.username);
      if (await lockedUser(ip, username)) return res.status(429).json({ error: 'Too many wrong attempts. Try again in 15 minutes.' });
      if (typeof body.password === 'string' && body.password.length > 100) return res.status(400).json({ error: 'Password must be at most 100 characters.' });
      const raw = validName(username) ? await kvGet('user:' + username) : null;
      const parsedUser = raw ? safeJsonParse(raw, null) : null;
      const user = parsedUser && typeof parsedUser === 'object' && !Array.isArray(parsedUser) ? parsedUser : null;
      if (!user || !checkPassword(body.password, user.hash)) {
        await failedUser(ip, username);
        await failedGlobal(ip);
        return res.status(401).json({ error: 'Wrong username or password.' });
      }
      await clearUserFailures(ip, username);
      await removeUnissuedCreatorRole(username, user);
      const role = effectiveRole(username, user);
      const isOwner = isOwnerUser(username, user);
      const token = await newSession(username, role, user.ver || 1);
      return res.status(200).json({ ok: true, token: token, username: username, role: role, isOwner: isOwner, classAccount: user.classAccount === true });
    }

    if (body.action === 'logout') {
      const t = body.token || String(req.headers.authorization || '').replace(/^Bearer /, '');
      if (typeof t === 'string' && t) await kvDel('sess:' + sha(t));
      return res.status(200).json({ ok: true });
    }

    // Public username-based password-help request. Never return whether a username exists.
    if (body.action === 'requestPasswordReset') {
      const username = cleanName(body.username);
      if (!validName(username)) return res.status(400).json({ error: 'Enter a valid username.' });
      const throttleKey = 'pwreq:ip:' + sha(ip);
      if (await kvGet(throttleKey)) return res.status(429).json({ error: 'A request was already sent recently. Please wait before trying again.' });
      await kvSet(throttleKey, '1', 300);
      const raw = await kvGet('user:' + username);
      if (raw) {
        const existing = safeJsonParse(await kvGet('pwreset:user:' + username), null);
        if (!existing || existing.reviewed) {
          await kvSet('pwreset:user:' + username, JSON.stringify({
            id: randomUUID(),
            username,
            created: new Date().toISOString(),
            reviewed: false,
          }));
        }
      }
      return res.status(200).json({ ok: true });
    }

    const bearer = String(req.headers.authorization || '').replace(/^Bearer /, '');
    const tokenOrBearer = body.token || bearer;
    const auth = await authSession(tokenOrBearer);
    if (!auth) return res.status(401).json({ code: 'session', error: 'Please log in again.' });
    if (auth.expired) return res.status(401).json({ code: 'session', error: 'Session expired or password changed. Please log in again.' });

    const { s, user: sessionUser, isOwner, role: sessionRole } = auth;

    if (body.action === 'me') return res.status(200).json({ ok: true, username: s.u, role: sessionRole, isOwner, classAccount: sessionUser.classAccount === true });

    // Checks the signed-in account's password without changing anything (opens the locked Settings of a class account).
    if (body.action === 'verifyPassword') {
      if (await lockedUser(ip, s.u)) return res.status(429).json({ error: 'Too many wrong attempts. Try again in 15 minutes.' });
      if (typeof body.password === 'string' && body.password.length > 100) return res.status(400).json({ error: 'Password must be at most 100 characters.' });
      if (typeof body.password !== 'string' || !body.password || !sessionUser.hash || !checkPassword(body.password, sessionUser.hash)) {
        await failedUser(ip, s.u);
        return res.status(403).json({ error: 'Wrong password.' });
      }
      await clearUserFailures(ip, s.u);
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'listPasswordResetRequests') {
      if (!isOwner) return res.status(403).json({ error: 'Owner account required.' });
      const byUser = new Map();
      const [, legacyRaw] = await Promise.all([
        paginateKvPrefix('pwreset:user:', {
          batchSize: 100,
          maxRows: 2000,
          onBatch: async (rows) => {
            for (const row of rows) {
              const item = safeJsonParse(row.value, null);
              if (item && typeof item === 'object' && item.username) byUser.set(item.username, item);
            }
          },
        }),
        kvGet('pwreset:queue'),
      ]);
      const legacyParsed = safeJsonParse(legacyRaw, []);
      const legacy = Array.isArray(legacyParsed) ? legacyParsed : [];
      const requests = [];
      const seenIds = new Set();
      for (const item of byUser.values()) {
        if (item && !item.reviewed) {
          requests.push(item);
          if (item.id) seenIds.add(item.id);
        }
      }
      for (const q of legacy) {
        if (q && !q.reviewed && !byUser.has(q.username) && (!q.id || !seenIds.has(q.id))) {
          requests.push(q);
          if (q.id) seenIds.add(q.id);
        }
      }
      requests.sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
      return res.status(200).json({ ok: true, requests: requests.slice(0, 100) });
    }
    if (body.action === 'resolvePasswordReset') {
      if (!isOwner) return res.status(403).json({ error: 'Owner account required.' });
      const id = String(body.id || '').slice(0, 80);
      let resolved = false;
      await paginateKvPrefix('pwreset:user:', {
        batchSize: 100,
        maxRows: 2000,
        onBatch: async (rows) => {
          for (const row of rows) {
            const item = safeJsonParse(row.value, null);
            if (item && typeof item === 'object' && item.id === id) {
              item.reviewed = true;
              item.reviewedAt = new Date().toISOString();
              await kvSet(row.key, JSON.stringify(item));
              resolved = true;
              return true;
            }
          }
          return false;
        },
      });
      if (resolved) return res.status(200).json({ ok: true });
      const legacyParsed = safeJsonParse(await kvGet('pwreset:queue'), []);
      const requests = Array.isArray(legacyParsed) ? legacyParsed : [];
      const found = requests.find((q) => q && q.id === id);
      if (!found) return res.status(404).json({ error: 'Request not found.' });
      found.reviewed = true;
      found.reviewedAt = new Date().toISOString();
      await kvSet('pwreset:queue', JSON.stringify(requests.slice(0, 100)));
      return res.status(200).json({ ok: true });
    }
    if (body.action === 'listMembers') {
      if (!isOwner) return res.status(403).json({ error: 'Owner account required.' });
      const owner = ownerName();
      const q = typeof body.q === 'string' ? body.q.trim().toLowerCase().slice(0, 40) : '';
      const cursor = typeof body.cursor === 'string' ? body.cursor.trim().toLowerCase().slice(0, 40) : '';
      const limitRaw = Number(body.limit);
      const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.max(1, Math.min(200, Math.floor(limitRaw))) : 100;
      const members = [];
      await paginateKvPrefix('user:', {
        batchSize: q ? 100 : Math.min(100, limit + 1),
        maxRows: 1000,
        startAfterKey: cursor ? ('user:' + cursor) : '',
        onBatch: async (rows) => {
          for (const row of rows) {
            const username = String(row.key || '').slice(5);
            if (!validName(username)) continue;
            if (q && !username.includes(q)) continue;
            const parsed = safeJsonParse(row.value, {});
            const u = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
            await removeUnissuedCreatorRole(username, u);
            const isTargetOwner = !!owner && username === owner;
            members.push({ username, role: isTargetOwner ? 'owner' : effectiveRole(username, u), isOwner: isTargetOwner, created: u.created || null, classAccount: u.classAccount === true });
          }
          return !q && members.length > limit;
        },
      });
      members.sort((a, b) => (a.username < b.username ? -1 : a.username > b.username ? 1 : 0));
      const afterCursor = cursor ? members.filter((m) => m.username > cursor) : members;
      const page = afterCursor.slice(0, limit);
      const hasMore = afterCursor.length > limit;
      return res.status(200).json({ ok: true, members: page, ...(hasMore ? { nextCursor: page[page.length - 1].username } : {}) });
    }
    if (body.action === 'memberProfile') {
      if (!isOwner) return res.status(403).json({ error: 'Owner account required.' });
      const owner = ownerName();
      const username = cleanName(body.username);
      if (!validName(username)) return res.status(400).json({ error: 'Choose a valid username.' });
      const raw = await kvGet('user:' + username);
      if (!raw) return res.status(404).json({ error: 'Member not found.' });
      const targetUser = safeJsonParse(raw, null);
      if (!targetUser || typeof targetUser !== 'object' || Array.isArray(targetUser)) return res.status(404).json({ error: 'Member profile is unavailable.' });
      await removeUnissuedCreatorRole(username, targetUser);
      const data = targetUser.data && typeof targetUser.data === 'object' ? targetUser.data : {};
      const tasks = Array.isArray(data.tasks) ? data.tasks : [];
      const progress = data.progress && typeof data.progress === 'object' && !Array.isArray(data.progress) ? Object.values(data.progress) : [];
      const quizzes = Array.isArray(data.quizHistory) ? data.quizHistory : [];
      const quizAverage = quizzes.length ? Math.round(quizzes.reduce((sum, q) => sum + (Number(q.score) / Math.max(1, Number(q.total) || 1)) * 100, 0) / quizzes.length) : null;
      const isTargetOwner = !!owner && username === owner;
      return res.status(200).json({ ok: true, profile: {
        username,
        role: isTargetOwner ? 'owner' : effectiveRole(username, targetUser),
        created: targetUser.created || null,
        classAccount: targetUser.classAccount === true,
        class: ['8', '9', '10'].includes(String(data.class)) ? String(data.class) : null,
        tasks: tasks.length,
        completedTasks: tasks.filter((t) => t && t.done).length,
        savedResources: Array.isArray(data.saved) ? data.saved.length : 0,
        trackedTopics: progress.length,
        completedTopics: progress.filter((status) => status === 'done').length,
        flashcards: Array.isArray(data.flashcards) ? data.flashcards.length : 0,
        quizAttempts: quizzes.length,
        quizAverage,
        focusMinutes: Math.max(0, Math.floor(Number(data.focusStats && data.focusStats.minutes) || 0)),
        lastStudyUpdate: typeof data.updatedAt === 'string' ? data.updatedAt : null,
      } });
    }
    if (body.action === 'setMemberCreator') {
      if (!isOwner) return res.status(403).json({ error: 'Owner account required.' });
      const owner = ownerName();
      const username = cleanName(body.username);
      if (!validName(username) || typeof body.creator !== 'boolean') return res.status(400).json({ error: 'Choose a valid member and creator status.' });
      if (username === s.u || (owner && username === owner)) return res.status(400).json({ error: 'The owner account is protected from role changes.' });
      const raw = await kvGet('user:' + username);
      if (!raw) return res.status(404).json({ error: 'Member not found.' });
      const targetUser = safeJsonParse(raw, null);
      if (!targetUser || typeof targetUser !== 'object' || Array.isArray(targetUser)) return res.status(404).json({ error: 'Member account is unavailable.' });
      await removeUnissuedCreatorRole(username, targetUser);
      const currentCreator = targetUser.role === 'creator' && !!owner && targetUser.creatorGrantedBy === owner;
      if (currentCreator === body.creator) return res.status(200).json({ ok: true, changed: false, role: targetUser.role || 'user' });
      targetUser.role = body.creator ? 'creator' : 'user';
      targetUser.ver = (targetUser.ver || 1) + 1;
      if (body.creator) {
        targetUser.creatorGrantedBy = s.u;
        targetUser.creatorGrantedAt = new Date().toISOString();
      } else {
        delete targetUser.creatorGrantedBy;
        delete targetUser.creatorGrantedAt;
      }
      await kvSet('user:' + username, JSON.stringify(targetUser));
      return res.status(200).json({ ok: true, changed: true, role: targetUser.role, sessionsRevoked: true });
    }
    if (body.action === 'deleteMember') {
      if (!isOwner) return res.status(403).json({ error: 'Owner account required.' });
      const owner = ownerName();
      const username = cleanName(body.username);
      if (!validName(username)) return res.status(400).json({ error: 'Choose a valid username.' });
      if (username === s.u || (owner && username === owner)) return res.status(400).json({ error: 'The owner account is protected from deletion.' });
      if (!(await kvGet('user:' + username))) return res.status(404).json({ error: 'Member not found.' });
      await kvDel('user:' + username);
      try {
        await kvDel('pwreset:user:' + username);
        const queueParsed = safeJsonParse(await kvGet('pwreset:queue'), []);
        const queue = Array.isArray(queueParsed) ? queueParsed : [];
        const remaining = queue.filter((q) => !q || q.username !== username);
        if (remaining.length !== queue.length) await kvSet('pwreset:queue', JSON.stringify(remaining.slice(0, 100)));
      } catch (e) {
        // Account deletion is complete even if an old password-help request cannot be cleaned up.
        console.error('password-help cleanup failed:', e && e.message);
      }
      return res.status(200).json({ ok: true, deleted: true, username });
    }
    if (body.action === 'resetPassword') {
      if (!isOwner) return res.status(403).json({ error: 'Owner account required.' });
      const owner = ownerName();
      const username = cleanName(body.username);
      const newPassword = body.newPassword;
      if (!validName(username) || !validPass(newPassword)) return res.status(400).json({ error: 'Choose a valid username and a password of 6 to 100 characters.' });
      if (owner && username === owner) return res.status(400).json({ error: 'The owner account is protected from member password resets.' });
      const raw = await kvGet('user:' + username);
      if (!raw) return res.status(404).json({ error: 'Member not found.' });
      const targetUser = safeJsonParse(raw, null);
      if (!targetUser || typeof targetUser !== 'object' || Array.isArray(targetUser)) return res.status(404).json({ error: 'Member account is unavailable.' });
      targetUser.hash = hashPassword(newPassword);
      targetUser.ver = (targetUser.ver || 1) + 1;
      await kvSet('user:' + username, JSON.stringify(targetUser));
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'load') {
      const cleaned = cleanData(sessionUser.data, { refreshTimestamp: false });
      return res.status(200).json({ ok: true, data: cleaned, rev: sessionUser.dataRev || 0, updatedAt: cleaned.updatedAt || (sessionUser.data && sessionUser.data.updatedAt) || null });
    }

    if (body.action === 'save') {
      const data = cleanData(body.data, { refreshTimestamp: true });
      if (JSON.stringify(data).length > MAX_DATA_CHARS) return res.status(413).json({ error: 'Too much data to save.' });
      if (!sessionUser || !sessionUser.hash) return res.status(404).json({ error: 'Account not found.' });
      // Another device saved since this one last read: send it back to merge instead of overwriting.
      const rev = sessionUser.dataRev || 0;
      if (typeof body.baseRev === 'number' && body.baseRev !== rev) return res.status(409).json({ error: 'Your data changed on another device.', rev });
      const nextUser = Object.assign({}, sessionUser, {
        ver: sessionUser.ver || 1,
        data,
        dataRev: rev + 1,
      });
      await kvSet('user:' + s.u, JSON.stringify(nextUser));
      return res.status(200).json({ ok: true, updatedAt: data.updatedAt, rev: rev + 1 });
    }

    if (body.action === 'changePassword') {
      if (await lockedUser(ip, s.u)) return res.status(429).json({ error: 'Too many wrong attempts. Try again in 15 minutes.' });
      if (typeof body.oldPassword === 'string' && body.oldPassword.length > 100) return res.status(400).json({ error: 'Password must be at most 100 characters.' });
      if (typeof body.oldPassword !== 'string' || !body.oldPassword || !sessionUser.hash || !checkPassword(body.oldPassword, sessionUser.hash)) {
        await failedUser(ip, s.u);
        return res.status(401).json({ error: 'The current password is wrong.' });
      }
      if (!validPass(body.newPassword)) return res.status(400).json({ error: 'New password: at least 6 characters.' });
      await clearUserFailures(ip, s.u);
      sessionUser.hash = hashPassword(body.newPassword);
      sessionUser.ver = (sessionUser.ver || 1) + 1;
      await kvSet('user:' + s.u, JSON.stringify(sessionUser));
      // Invalidate old session
      await kvDel('sess:' + sha(tokenOrBearer));
      // Issue new session with new ver
      const newToken = await newSession(s.u, effectiveRole(s.u, sessionUser), sessionUser.ver);
      return res.status(200).json({ ok: true, token: newToken });
    }

    return res.status(400).json({ error: 'Unknown action.' });
  } catch (e) {
    console.error('account error:', e && e.message);
    return res.status(503).json({ error: 'Storage error. Please try again.' });
  }
}
