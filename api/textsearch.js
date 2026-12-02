// GET /api/textsearch?q=photosynthesis&cls=10[&subj=biology]
// "Search inside textbooks": returns the textbook / answer-key passages that best match the words typed, with the page to open.
// No AI is involved, so it uses no AI-provider quota and answers in milliseconds. It reuses the library index built for the AI assistant
// (api/_kb/*.json), so Malayalam and Hindi text is searchable too.
import { retrieve, KINDS } from './_kb.js';

const MAX_Q = 120;            // characters of the query that are used
const LIMIT = 12;             // passages returned
const CANDIDATES = 40;        // passages fetched before the relevance filter
const SNIP = 240;             // characters per snippet
const PER_MINUTE = 40;        // requests per IP per minute
const hits = new Map();       // ip -> [count, windowStart]   (per server instance, like the chat limiter)

function limited(ip) {
  const now = Date.now(); const e = hits.get(ip);
  if (!e || now - e[1] > 60000) { hits.set(ip, [1, now]); if (hits.size > 5000) for (const [k, v] of hits) if (now - v[1] > 60000) hits.delete(k); return false; }
  e[0]++; return e[0] > PER_MINUTE;
}

const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// Words of the query (letters, combining marks and digits, so Malayalam and Hindi words stay whole) and a light stem of each,
// so "photosynthesis" also finds "photosynthetic".
export function termsOf(q) {
  const all = (String(q || '').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []);
  const long = all.filter((w) => [...w].length >= 3);
  return (long.length ? long : all).map((w) => { const c = [...w]; return c.length <= 4 ? w : c.slice(0, Math.max(4, c.length - 3)).join(''); });
}

// The index returns passages that match ANY query word. Keep only the ones that contain enough of the typed words, so a page is never
// shown that does not contain what the student asked for.
function enough(text, stems) {
  if (!stems.length) return true;
  const t = String(text || '').toLowerCase();
  const need = stems.length <= 1 ? 1 : Math.ceil(stems.length * 0.6);
  let found = 0; for (const st of stems) if (t.includes(st)) found++;
  return found >= need;
}

// A window of text around the first typed word that appears in the passage.
export function snippetOf(text, q) {
  const t = squash(text); if (t.length <= SNIP) return t;
  const lower = t.toLowerCase(); let at = -1;
  for (const w of termsOf(q)) { const i = lower.indexOf(w); if (i !== -1 && (at === -1 || i < at)) at = i; }
  if (at === -1) return t.slice(0, SNIP).replace(/\s\S*$/, '') + '…';
  let from = Math.max(0, at - 70); let to = Math.min(t.length, from + SNIP);
  if (from > 0) { const sp = t.indexOf(' ', from); if (sp !== -1 && sp < at) from = sp + 1; }
  if (to < t.length) { const sp = t.lastIndexOf(' ', to); if (sp > at) to = sp; }
  return (from > 0 ? '…' : '') + t.slice(from, to) + (to < t.length ? '…' : '');
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'private, max-age=60');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed' }); }
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown').split(',')[0].trim() || 'unknown';
  if (limited(ip)) { res.setHeader('Cache-Control', 'no-store'); return res.status(429).json({ error: 'Too many searches. Please wait a minute.', retryable: true }); }

  const q = squash(req.query && req.query.q).slice(0, MAX_Q);
  const cls = String((req.query && req.query.cls) || '10');
  const subj = req.query && req.query.subj ? String(req.query.subj) : '';
  if (q.length < 2) return res.status(400).json({ error: 'Type at least 2 characters.' });
  if (!['8', '9', '10'].includes(cls)) return res.status(400).json({ error: 'Unknown class.' });
  if (subj && !/^[a-z][a-z-]{1,24}$/.test(subj)) return res.status(400).json({ error: 'Unknown subject.' });

  let out;
  try { out = retrieve({ cls, subj: subj || undefined, kinds: KINDS.explain, text: q, limit: CANDIDATES, maxPerResource: 4 }); }
  catch (e) { return res.status(503).json({ error: 'Textbook search is not available right now.', retryable: true }); }
  const seen = new Set(); const results = []; const stems = termsOf(q);
  for (const r of out.rows) {
    if (results.length >= LIMIT) break;
    const key = r.resource_id + ':' + r.page; if (seen.has(key) || !enough(r.text, stems)) continue; seen.add(key);
    results.push({ id: r.resource_id, page: r.page, chapter: r.chapter_title || '', subj: r.subj, kind: r.kind, snippet: snippetOf(r.text, q), rank: r.rank });
  }
  return res.status(200).json({ q, cls, results });
}
