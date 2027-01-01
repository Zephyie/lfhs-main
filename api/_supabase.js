// Shared Supabase PostgREST + request helpers for Vercel Functions.
// Uses SUPABASE_SECRET_KEY (sb_secret_*) exclusively — no legacy service_role keys.
import { createHash } from 'node:crypto';

export const SESSION_COOKIE = 'lfhs_sess';
export const ALLOWED_ORIGINS = new Set(['https://lfhs-site.vercel.app']);

export const sha = (s) => createHash('sha256').update(String(s)).digest('hex');

export function safeJsonParse(str, fallback = null) {
  if (typeof str !== 'string' || !str) return fallback;
  try {
    const parsed = JSON.parse(str);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
}

export function sbConfig() {
  const ok = (v) => typeof v === 'string' && v.trim() !== '' && !v.trim().startsWith('PASTE_');
  const url = ok(process.env.SUPABASE_URL) ? process.env.SUPABASE_URL.trim().replace(/\/$/, '') : '';
  const key = ok(process.env.SUPABASE_SECRET_KEY) ? process.env.SUPABASE_SECRET_KEY.trim() : '';
  return { url, key };
}

export async function sb(method, path, body, extra, timeoutMs = 10000) {
  const { url, key } = sbConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url + '/rest/v1/' + path, {
      method,
      // New sb_secret_ keys are not JWTs and go on the apikey header only.
      headers: Object.assign(
        { apikey: key, 'Content-Type': 'application/json' },
        key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + key },
        extra || {}
      ),
      body: body !== undefined && body !== null ? JSON.stringify(body) : undefined,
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

export async function sbRpc(fnName, params, timeoutMs = 10000) {
  return sb('POST', 'rpc/' + encodeURIComponent(fnName), params || {}, {}, timeoutMs);
}

export async function kvGet(key, timeoutMs = 10000) {
  const rows = await sb('GET', 'kv?key=eq.' + encodeURIComponent(key) + '&select=value,expires_at', null, null, timeoutMs);
  const r = rows && rows[0];
  if (!r) return null;
  if (r.expires_at && new Date(r.expires_at) < new Date()) return null;
  return r.value;
}

export async function kvCreate(key, value, ttlSec) {
  const expires = ttlSec ? new Date(Date.now() + ttlSec * 1000).toISOString() : null;
  try {
    await sb('POST', 'kv', { key, value: String(value), expires_at: expires }, { Prefer: 'return=minimal' });
    return true;
  } catch (e) {
    if (e && (e.status === 409 || e.code === '23505')) return false;
    throw e;
  }
}

export async function kvSet(key, value, ttlSec, timeoutMs = 10000) {
  const expires = ttlSec ? new Date(Date.now() + ttlSec * 1000).toISOString() : null;
  await sb(
    'POST',
    'kv?on_conflict=key',
    { key, value: String(value), expires_at: expires },
    { Prefer: 'resolution=merge-duplicates,return=minimal' },
    timeoutMs
  );
}

export async function kvDel(key) {
  await sb('DELETE', 'kv?key=eq.' + encodeURIComponent(key), null, { Prefer: 'return=minimal' });
}

export async function kvRateHit(key, ttlSec) {
  const out = await sbRpc('kv_rate_hit', { p_key: String(key), p_ttl_seconds: Math.max(1, Math.floor(ttlSec || 60)) });
  return Number(out) || 0;
}

export function clientIp(req) {
  const h = (req && req.headers) || {};
  const raw = String(h['x-vercel-forwarded-for'] || h['x-real-ip'] || h['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  return raw.replace(/[^0-9a-fA-F.:]/g, '') || 'unknown';
}

export function isProdEnv() {
  return process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
}

export function isAllowedOrigin(origin, reqHost) {
  if (!origin || origin === 'null') return false;
  let parsed;
  try { parsed = new URL(origin); } catch (e) { return false; }
  const orig = parsed.origin.toLowerCase();
  if (ALLOWED_ORIGINS.has(orig)) return true;
  if (!isProdEnv() && parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) return true;
  if (reqHost && parsed.host.toLowerCase() === String(reqHost).trim().toLowerCase()) {
    return parsed.protocol === 'https:' || (!isProdEnv() && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'));
  }
  return false;
}

export function isAllowedFetchSite(fetchSite) {
  const s = String(fetchSite || '').trim().toLowerCase();
  return s === 'same-origin' || s === 'none';
}

export function isJsonContentType(req) {
  const ct = String((req && req.headers && req.headers['content-type']) || '').trim().toLowerCase();
  return ct === '' ? false : (ct.startsWith('application/json') || ct.startsWith('text/json'));
}

export function isDisallowedFormContentType(req) {
  const ct = String((req && req.headers && req.headers['content-type']) || '').trim().toLowerCase();
  return ct.startsWith('text/plain') || ct.startsWith('application/x-www-form-urlencoded') || ct.startsWith('multipart/form-data');
}

export function parseBearer(req) {
  const raw = String((req && req.headers && req.headers.authorization) || '').trim();
  if (!raw) return '';
  const m = raw.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

export function parseCookies(req) {
  const raw = String((req && req.headers && req.headers.cookie) || '');
  const out = Object.create(null);
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k && !out[k]) {
      try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
    }
  }
  return out;
}

export function setSessionCookie(res, token, maxAgeSec) {
  if (!res || typeof res.setHeader !== 'function') return;
  const secure = isProdEnv() ? '; Secure' : '';
  const cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.max(0, Math.floor(maxAgeSec))}${secure}`;
  const prev = typeof res.getHeader === 'function' ? res.getHeader('Set-Cookie') : undefined;
  const list = Array.isArray(prev) ? prev.slice() : (prev ? [String(prev)] : []);
  list.push(cookie);
  res.setHeader('Set-Cookie', list);
}

export function clearSessionCookie(res) {
  setSessionCookie(res, '', 0);
}

export function extractSessionToken(req, body) {
  if (body && typeof body.token === 'string' && body.token.trim()) return { token: body.token.trim(), fromCookie: false };
  const bearer = parseBearer(req);
  if (bearer) return { token: bearer, fromCookie: false };
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE]) return { token: cookies[SESSION_COOKIE], fromCookie: true };
  return { token: '', fromCookie: false };
}

export function isSameOriginPost(req) {
  const h = (req && req.headers) || {};
  const origin = h.origin ? String(h.origin).trim() : '';
  if (origin) return isAllowedOrigin(origin, h.host);
  const fs = String(h['sec-fetch-site'] || '').trim().toLowerCase();
  if (fs && fs !== 'same-origin' && fs !== 'none') return false;
  return true;
}
