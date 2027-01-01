// LFHS Academic Hub - live content API (notices, exam countdown, featured resources, contacts, update log).
// Uses SUPABASE_SECRET_KEY (sb_secret_*) via api/_supabase.js and atomic Postgres RPCs on lfhs-mumbai.
import { randomUUID } from 'node:crypto';
import {
  clientIp, extractSessionToken, isDisallowedFormContentType, isJsonContentType, isSameOriginPost,
  kvGet, kvRateHit, safeJsonParse, sbConfig, sbRpc, sha,
} from './_supabase.js';

const KEY_CONTENT = 'content';
const KEY_META = 'content:meta';
const KEY_FEEDBACK = 'feedback:queue';
const TYPES = ['exam', 'circular', 'result', 'event', 'general'];
const UPD_TYPES = ['new', 'improved', 'fix', 'content'];
const FB_KINDS = ['pdf', 'quiz', 'ai', 'other'];
const SECTIONS = ['notices', 'countdown', 'featured', 'contacts', 'updates'];
const EMPTY = { notices: [], countdown: [], featured: [], contacts: [], updates: [] };

const ownerName = () => String(process.env.OWNER_USERNAME || '').trim().toLowerCase();

function parseBaseRev(raw) {
  if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 0 ? raw : null;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) return Number(raw.trim());
  return null;
}

/* ---------- cleaning: nothing from the browser is trusted ---------- */
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const day = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? v : '';
};
const link = (v) => { v = str(v, 300); return /^(https?:\/\/|#|\/(?!\/))/i.test(v) ? v : ''; };
const ident = (v) => str(v, 40).replace(/[^a-zA-Z0-9_-]/g, '') || 'x' + Math.random().toString(36).slice(2, 9);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function sanitize(c) {
  c = c && typeof c === 'object' ? c : {};
  return {
    notices: list(c.notices, 50).map((n) => ({
      id: ident(n && n.id),
      type: TYPES.indexOf(n && n.type) !== -1 ? n.type : 'general',
      aud: ['all', 'students', 'parents', 'teachers'].includes(n && n.aud) ? n.aud : '',
      title: str(n && n.title, 140),
      date: day(n && n.date),
      until: day(n && n.until),
      url: link(n && n.url),
      pin: !!(n && n.pin),
    })).filter((n) => n.title),
    countdown: list(c.countdown, 10).map((e) => ({
      id: ident(e && e.id),
      title: str(e && e.title, 80),
      date: day(e && e.date),
    })).filter((e) => e.title && e.date),
    featured: list(c.featured, 12).map((f) => str(f, 60)).filter((f) => /^[a-zA-Z0-9_-]+$/.test(f))
      .filter((f, i, a) => a.indexOf(f) === i),
    contacts: list(c.contacts, 12).map((p) => ({
      id: ident(p && p.id),
      name: str(p && p.name, 80),
      role: str(p && p.role, 80),
      phone: str(p && p.phone, 30).replace(/[^0-9+()\- ]/g, ''),
      email: /^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,}$/.test(str(p && p.email, 160)) ? str(p && p.email, 160) : '',
    })).filter((p) => p.name),
    updates: list(c.updates, 60).map((u) => ({
      id: ident(u && u.id),
      version: str(u && u.version, 20),
      type: UPD_TYPES.includes(u && u.type) ? u.type : 'new',
      date: day(u && u.date),
      title: str(u && u.title, 100),
      notes: str(u && u.notes, 900),
    })).filter((u) => u.title || u.notes),
  };
}

async function readState() {
  const [raw, metaRaw] = await Promise.all([kvGet(KEY_CONTENT), kvGet(KEY_META)]);
  const parsed = safeJsonParse(raw, null);
  const meta = safeJsonParse(metaRaw, null);
  const content = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? sanitize(parsed) : sanitize({});
  const metaRev = meta && typeof meta === 'object' ? Number(meta.rev) : NaN;
  const parsedRev = parsed && typeof parsed === 'object' ? Number(parsed._rev) : NaN;
  const rev = Number.isInteger(metaRev) && metaRev >= 0
    ? metaRev
    : (Number.isInteger(parsedRev) && parsedRev >= 0 ? parsedRev : (raw ? 1 : 0));
  const rawSrev = meta && meta.srev && typeof meta.srev === 'object' && !Array.isArray(meta.srev) ? meta.srev : {};
  const srev = {};
  for (const k of SECTIONS) {
    if (Object.prototype.hasOwnProperty.call(rawSrev, k)) {
      const v = Number(rawSrev[k]);
      if (Number.isInteger(v) && v >= 0) srev[k] = v;
    }
  }
  return { content, rev, srev };
}

async function creatorSession(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  const raw = await kvGet('sess:' + sha(token));
  const s = safeJsonParse(raw, null);
  if (!s || typeof s !== 'object' || Array.isArray(s) || s.r !== 'creator') return null;
  const userRaw = await kvGet('user:' + s.u);
  const user = safeJsonParse(userRaw, null);
  if (!user || typeof user !== 'object' || Array.isArray(user)) return null;
  if ((s.ver || 1) !== (user.ver || 1)) return null;
  if (user.role !== 'creator') return null;
  const owner = ownerName();
  const isOwner = !!owner && s.u === owner;
  if (!isOwner && (!owner || user.creatorGrantedBy !== owner)) return null;
  return s;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const { url, key } = sbConfig();
  const configured = !!(url && key);

  if (req.method === 'GET') {
    if (!configured) return res.status(200).json({ content: EMPTY, rev: 0, storage: false });
    try {
      const { content, rev } = await readState();
      return res.status(200).json({ content, rev, storage: true });
    } catch (e) {
      console.error('content read failed:', e && e.message);
      return res.status(503).json({ error: 'Could not read content.' });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (isDisallowedFormContentType(req) || !isJsonContentType(req)) return res.status(415).json({ error: 'Unsupported content type.' });
  if (!isSameOriginPost(req)) return res.status(403).json({ error: 'Forbidden origin.' });
  if (!configured) return res.status(503).json({ code: 'no_storage', error: 'Storage is not connected yet.' });

  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > 160000) return res.status(413).json({ error: 'Too much content.' });
    try { body = JSON.parse(body); } catch (e) { return res.status(400).json({ error: 'Bad request.' }); }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'Bad request.' });
  if (JSON.stringify(body).length > 160000) return res.status(413).json({ error: 'Too much content.' });

  try {
    if (body.action === 'submitFeedback') {
      const kind = FB_KINDS.includes(body.kind) ? body.kind : null;
      if (!kind) return res.status(400).json({ error: 'Invalid feedback category.' });
      const refId = str(body.refId, 60);
      const topic = str(body.topic, 140);
      const note = str(body.note, 500);
      if (!note) return res.status(400).json({ error: 'Please write a short note.' });
      const fbCount = await kvRateHit('fb:ip:' + sha(clientIp(req)), 3600);
      if (fbCount > 5) return res.status(429).json({ error: 'Too many feedback submissions. Please try again later.' });
      const id = randomUUID();
      await sbRpc('feedback_enqueue', {
        p_item: { id, kind, refId, topic, note, created: new Date().toISOString() },
        p_cap: 100,
      });
      return res.status(200).json({ ok: true, id });
    }

    const { token } = extractSessionToken(req, body);
    const session = await creatorSession(token);
    if (!session) return res.status(403).json({ code: 'not_creator', error: 'Owner-issued creator access is required.' });
    const owner = ownerName();
    const isOwner = !!owner && session.u === owner;

    if (body.action === 'listFeedback') {
      const parsed = safeJsonParse(await kvGet(KEY_FEEDBACK), []);
      const items = Array.isArray(parsed) ? parsed : [];
      return res.status(200).json({ ok: true, items: items.slice(0, 100) });
    }
    if (body.action === 'resolveFeedback') {
      const id = str(body.id, 80);
      if (!id) return res.status(400).json({ error: 'Feedback ID is required.' });
      const out = await sbRpc('feedback_resolve', { p_id: id });
      if (!out || out.ok !== true) return res.status(404).json({ error: 'Feedback item not found.' });
      return res.status(200).json({ ok: true });
    }
    if (body.action === 'save') {
      const { content: oldContent, rev: curRev } = await readState();
      const baseRev = parseBaseRev(body.base);
      if (curRev > 0 && baseRev === null) {
        return res.status(400).json({ code: 'invalid_base', error: 'Valid base revision is required.' });
      }
      if (body.base !== undefined && body.base !== null && body.base !== '' && baseRev === null) {
        return res.status(400).json({ code: 'invalid_base', error: 'Invalid base revision.' });
      }

      const hasSections = !!(body.sections && typeof body.sections === 'object' && !Array.isArray(body.sections));
      const touched = hasSections
        ? SECTIONS.filter((k) => Object.prototype.hasOwnProperty.call(body.sections, k) && !(k === 'contacts' && !isOwner))
        : SECTIONS.filter((k) => !(k === 'contacts' && !isOwner));

      let nextContent;
      if (hasSections) {
        const mergedRaw = Object.assign({}, oldContent);
        for (const k of touched) mergedRaw[k] = body.sections[k];
        nextContent = sanitize(mergedRaw);
      } else {
        nextContent = sanitize(body.content);
      }
      if (!isOwner) nextContent.contacts = oldContent.contacts;

      const out = await sbRpc('content_save_atomic', {
        p_base_rev: baseRev === null ? 0 : baseRev,
        p_has_sections: hasSections,
        p_touched: touched,
        p_next_content: nextContent,
        p_is_owner: isOwner,
      });
      if (!out || out.ok !== true) {
        if (out && out.conflict) {
          return res.status(409).json({
            code: 'conflict',
            error: 'Another creator saved changes while you were editing.',
            content: sanitize(out.content || oldContent),
            rev: Number(out.rev) || curRev,
            conflicts: Array.isArray(out.conflicts) ? out.conflicts : touched,
          });
        }
        throw new Error('atomic save failed');
      }
      return res.status(200).json({ ok: true, content: sanitize(out.content || nextContent), rev: Number(out.rev), owner: isOwner });
    }
    return res.status(400).json({ error: 'Unknown action.' });
  } catch (e) {
    console.error('content write failed:', e && e.message);
    return res.status(503).json({ error: 'Storage error. Please try again.' });
  }
}
