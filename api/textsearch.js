// GET /api/textsearch?q=photosynthesis&cls=10[&subj=biology]
// "Search inside textbooks": returns the textbook / answer-key passages that best match the words typed, with the page to open.
// Reuses _kb.js tokenizing, stop-words, and keysOf() so English, Malayalam, Hindi, and short science terms (pH, AC, DC) all work accurately.
import { retrieve, KINDS, normText, extractTerms, keysOf } from './_kb.js';
import { clientIp } from './_supabase.js';

const MAX_Q = 120;
const LIMIT = 12;
const CANDIDATES = 40;
const SNIP = 240;
const PER_MINUTE = 40;
const MAX_HITS = 5000;
const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const e = hits.get(ip);
  if (!e || now - e[1] > 60000) {
    hits.set(ip, [1, now]);
    if (hits.size > MAX_HITS) {
      for (const [k, v] of hits) if (now - v[1] > 60000) hits.delete(k);
      if (hits.size > MAX_HITS) hits.delete(hits.keys().next().value);
    }
    return false;
  }
  e[0]++;
  return e[0] > PER_MINUTE;
}

const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const SHORT_DOMAIN_RE = /^(ph|ac|dc|si|em|uv|ir|dna|rna|atp|ohm)$/i;
const WORD_RE = /[\p{L}\p{M}\p{N}]+/gu;

export function termsOf(q) {
  const norm = normText(q).toLowerCase();
  const base = extractTerms(norm, 10);
  // Preserve short chemistry/physics terms such as "pH", "AC", "DC" even alongside longer words.
  const extras = (norm.match(WORD_RE) || []).filter((w) => SHORT_DOMAIN_RE.test(w));
  const out = [...base];
  for (const w of extras) if (!out.includes(w)) out.push(w);
  return out.slice(0, 12);
}

function tokenKeysOf(text) {
  const tokens = normText(text).toLowerCase().match(WORD_RE) || [];
  const set = new Set();
  for (const tok of tokens) {
    set.add(tok);
    for (const [k] of keysOf(tok)) set.add(k);
  }
  return set;
}

// Match on normalized token/stem/prefix sets so "ion" never falsely matches "action" and stop words ("what") never drop hits.
function enough(text, terms) {
  if (!terms.length) return true;
  const have = tokenKeysOf(text);
  const need = terms.length <= 1 ? 1 : Math.ceil(terms.length * 0.6);
  let found = 0;
  for (const term of terms) {
    if (have.has(term) || keysOf(term).some(([k]) => have.has(k))) found++;
  }
  return found >= need;
}

// A window of text around the first query term that appears as a whole word (or Indic prefix) in the passage.
export function snippetOf(text, q) {
  const t = squash(normText(text));
  if (t.length <= SNIP) return t;
  const lower = t.toLowerCase();
  let at = -1;
  for (const w of termsOf(q)) {
    const idx = lower.indexOf(w);
    if (idx !== -1 && (at === -1 || idx < at)) at = idx;
  }
  if (at === -1) return t.slice(0, SNIP).replace(/\s\S*$/, '') + '…';
  let from = Math.max(0, at - 70);
  let to = Math.min(t.length, from + SNIP);
  if (from > 0) { const sp = t.indexOf(' ', from); if (sp !== -1 && sp < at) from = sp + 1; }
  if (to < t.length) { const sp = t.lastIndexOf(' ', to); if (sp > at) to = sp; }
  return (from > 0 ? '…' : '') + t.slice(from, to) + (to < t.length ? '…' : '');
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'private, max-age=60');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed' }); }
  const ip = clientIp(req);
  if (limited(ip)) { res.setHeader('Cache-Control', 'no-store'); return res.status(429).json({ error: 'Too many searches. Please wait a minute.', retryable: true }); }

  const q = normText(squash(req.query && req.query.q)).slice(0, MAX_Q);
  const cls = String((req.query && req.query.cls) || '10');
  const subj = req.query && req.query.subj ? String(req.query.subj) : '';
  if (q.length < 2) return res.status(400).json({ error: 'Type at least 2 characters.' });
  if (!['8', '9', '10'].includes(cls)) return res.status(400).json({ error: 'Unknown class.' });
  if (subj && !/^[a-z][a-z-]{1,24}$/.test(subj)) return res.status(400).json({ error: 'Unknown subject.' });

  let out;
  try { out = retrieve({ cls, subj: subj || undefined, kinds: KINDS.explain, text: q, limit: CANDIDATES, maxPerResource: 4 }); }
  catch (e) { return res.status(503).json({ error: 'Textbook search is not available right now.', retryable: true }); }
  const seen = new Set();
  const results = [];
  const terms = termsOf(q);
  for (const r of out.rows) {
    if (results.length >= LIMIT) break;
    const key = r.resource_id + ':' + r.page;
    if (seen.has(key) || !enough(r.text, terms)) continue;
    seen.add(key);
    results.push({ id: r.resource_id, page: r.page, chapter: r.chapter_title || '', subj: r.subj, kind: r.kind, snippet: snippetOf(r.text, q), rank: r.rank });
  }
  return res.status(200).json({ q, cls, results });
}
