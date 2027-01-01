// Serves the WebRTC relay (TURN) servers for the VANGUARD easter egg.
// Credentials live only in Vercel environment variables, never in the repository.
// Locked down: requires same-origin fetch/Origin (no bare curl harvesting), drops localhost in production,
// rate-limits per IP, and caps dynamic HMAC TTL to <= 3600s.

import { createHmac, randomBytes } from 'node:crypto';
import { clientIp, isAllowedFetchSite, isAllowedOrigin, isProdEnv, kvRateHit, sbConfig } from './_supabase.js';

const ICE_PER_MIN = 20;
const iceHits = new Map();

function localLimit(ip) {
  const now = Date.now();
  const e = iceHits.get(ip);
  if (!e || now > e.resetAt) {
    iceHits.set(ip, { count: 1, resetAt: now + 60000 });
    if (iceHits.size > 1000) {
      for (const [k, v] of iceHits) if (now > v.resetAt) iceHits.delete(k);
      if (iceHits.size > 1000) iceHits.delete(iceHits.keys().next().value);
    }
    return false;
  }
  e.count++;
  return e.count > ICE_PER_MIN;
}

async function isIceRateLimited(ip) {
  if (localLimit(ip)) return true;
  const { url, key } = sbConfig();
  if (!url || !key) return false;
  try {
    const count = await kvRateHit('rl:ice:' + ip, 60);
    return count > ICE_PER_MIN;
  } catch (e) {
    // Fall back to per-instance limit if DB is briefly unreachable.
    return false;
  }
}

function parseServers() {
  const out = [];
  const raw = (process.env.ICE_SERVERS_JSON || '').trim();
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) out.push(...arr);
    } catch (e) { /* ignore malformed value */ }
  }
  const urls = (process.env.ICE_TURN_URLS || '').split(',').map((u) => u.trim()).filter(Boolean);
  const turnSecret = (process.env.ICE_TURN_SECRET || '').trim();
  if (urls.length && turnSecret) {
    const ttlRaw = Number(process.env.ICE_TURN_TTL);
    const ttlSec = Number.isFinite(ttlRaw) && ttlRaw >= 60 ? Math.min(3600, Math.floor(ttlRaw)) : 1200;
    const expiry = Math.floor(Date.now() / 1000) + ttlSec;
    const username = `${expiry}:${randomBytes(8).toString('hex')}`;
    const credential = createHmac('sha1', turnSecret).update(username).digest('base64');
    out.push({ urls, username, credential });
  } else {
    const username = (process.env.ICE_TURN_USERNAME || '').trim();
    const credential = (process.env.ICE_TURN_CREDENTIAL || '').trim();
    if (urls.length && username && credential) out.push({ urls, username, credential });
  }
  return out
    .filter((s) => s && (typeof s.urls === 'string' || Array.isArray(s.urls)))
    .slice(0, 6)
    .map((s) => ({
      urls: s.urls,
      ...(s.username ? { username: String(s.username) } : {}),
      ...(s.credential ? { credential: String(s.credential) } : {}),
    }));
}

export default async function handler(req, res) {
  const headers = (req && req.headers) || {};
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin, Sec-Fetch-Site');

  if (headers['sec-fetch-mode'] === 'navigate') return res.status(404).end();

  const origin = headers.origin ? String(headers.origin).trim() : '';
  const fetchSite = headers['sec-fetch-site'] ? String(headers['sec-fetch-site']).trim() : '';
  const hasOrigin = !!origin;
  const okOrigin = hasOrigin && isAllowedOrigin(origin, headers.host);
  const okFetchSite = !!fetchSite && isAllowedFetchSite(fetchSite);

  // Require at least one verified same-origin browser signal; block bare curl/script scraping in production.
  if (hasOrigin && !okOrigin) return res.status(403).json({ error: 'forbidden' });
  if (fetchSite && !okFetchSite) return res.status(403).json({ error: 'forbidden' });
  if (isProdEnv() && !okOrigin && !okFetchSite) return res.status(403).json({ error: 'forbidden' });

  // Also reject non-same-origin Referer when present.
  const referer = headers.referer ? String(headers.referer).trim() : '';
  if (referer && !okOrigin) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!isAllowedOrigin(refOrigin, headers.host)) return res.status(403).json({ error: 'forbidden' });
    } catch (e) {
      return res.status(403).json({ error: 'forbidden' });
    }
  }

  if (okOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });

  const ip = clientIp(req);
  if (await isIceRateLimited(ip)) return res.status(429).json({ error: 'Too many requests.' });

  return res.status(200).json(parseServers());
}
