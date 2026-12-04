// Serves the WebRTC relay (TURN) servers for the VANGUARD easter egg.
// Credentials live only in Vercel environment variables, never in the repository.
//
// Set EITHER:
//   ICE_TURN_URLS        comma-separated, e.g. turn:relay1.expressturn.com:3478?transport=udp,turn:relay1.expressturn.com:3478?transport=tcp,turns:relay1.expressturn.com:443?transport=tcp
//   ICE_TURN_SECRET      optional HMAC-SHA1 shared secret for time-limited TURN REST credentials (preferred)
//   (or static ICE_TURN_USERNAME + ICE_TURN_CREDENTIAL)
// OR a single ICE_SERVERS_JSON holding a full iceServers array (several providers are fine).
// Redeploy after changing environment variables.

import { createHmac, randomBytes } from 'node:crypto';

function isAllowedOrigin(origin, reqHost) {
  if (!origin || origin === 'null') return false;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch (e) {
    return false;
  }
  if (parsed.origin.toLowerCase() === 'https://lfhs-site.vercel.app') return true;
  if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) return true;
  if (reqHost && parsed.host.toLowerCase() === String(reqHost).trim().toLowerCase()) {
    return parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  }
  return false;
}

function isAllowedFetchSite(fetchSite) {
  const s = String(fetchSite || '').trim().toLowerCase();
  return !s || s === 'same-origin' || s === 'none';
}

function parseServers() {
  const out = [];
  const raw = (process.env.ICE_SERVERS_JSON || '').trim();
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) out.push(...arr);
    } catch (e) { /* ignore a malformed value */ }
  }
  const urls = (process.env.ICE_TURN_URLS || '').split(',').map((u) => u.trim()).filter(Boolean);
  const turnSecret = (process.env.ICE_TURN_SECRET || '').trim();
  if (urls.length && turnSecret) {
    const ttlRaw = Number(process.env.ICE_TURN_TTL);
    const ttlSec = Number.isFinite(ttlRaw) && ttlRaw >= 60 ? Math.min(86400, Math.floor(ttlRaw)) : 3600;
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
    .map((s) => ({ urls: s.urls, ...(s.username ? { username: String(s.username) } : {}), ...(s.credential ? { credential: String(s.credential) } : {}) }));
}

export default async function handler(req, res) {
  const headers = (req && req.headers) || {};
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin');

  if (headers['sec-fetch-mode'] === 'navigate') return res.status(404).end(); // not meant to be opened in the address bar

  if (!isAllowedFetchSite(headers['sec-fetch-site'])) {
    return res.status(403).json({ error: 'forbidden' });
  }

  const origin = headers.origin ? String(headers.origin).trim() : '';
  if (origin) {
    if (!isAllowedOrigin(origin, headers.host)) {
      return res.status(403).json({ error: 'forbidden' });
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  return res.status(200).json(parseServers());
}