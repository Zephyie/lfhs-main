#!/usr/bin/env node
/* Deploy-readiness check. Run from the project root:  node scripts/verify.mjs
 *   --library-only   only check the AI library files (used by the GitHub workflow)
 * Prints PASS / WARN / FAIL lines and exits 1 if anything FAILED. Needs no network and no PDFs. */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const LIB_ONLY = process.argv.includes('--library-only');
let fails = 0, warns = 0;
const ok = (m) => console.log('PASS  ' + m);
const warn = (m) => { warns++; console.log('WARN  ' + m); };
const bad = (m) => { fails++; console.log('FAIL  ' + m); };
const read = (p) => readFileSync(p, 'utf8');

/* ---- catalog ---- */
let catalog = [];
try { const sb = { window: {} }; vm.runInNewContext(read('data/pdfs.js'), sb); catalog = sb.window.LFHS_PDFS || []; ok('catalog data/pdfs.js: ' + catalog.length + ' resources'); } catch (e) { bad('data/pdfs.js cannot be read: ' + e.message); }
const byId = new Map();
const CANON_TYPES = new Set(['textbook', 'notes', 'worksheets', 'questionbank', 'papers', 'model', 'previous', 'answers']);
const CANON_SRCS = new Set(['scert', 'curated', 'samagra', 'diet', 'teacher', 'aplus']);
const CANON_CLS = new Set(['8', '9', '10', '8-9', '8-10']);
const CANON_SUBJ = new Set(['maths', 'physics', 'chemistry', 'biology', 'english', 'ss', 'ict', 'science', 'art', 'career', 'malayalam', 'hindi', 'general']);
const MED_PREFIX = ['english', 'malayalam', 'hindi', 'bilingual'];
const catIssues = { dup: [], unknownType: [], unknownSrc: [], badMeta: [], badPair: [] };
for (const p of catalog) {
  if (!p || !p.id || !p.title || !p.url || !CANON_CLS.has(String(p.cls)) || !CANON_SUBJ.has(String(p.subj))) {
    catIssues.badMeta.push((p && p.id) || '?');
    continue;
  }
  if (byId.has(p.id)) catIssues.dup.push(p.id);
  byId.set(p.id, p);
  if (!Array.isArray(p.types) || !p.types.length) catIssues.unknownType.push(p.id + ':empty');
  else for (const t of p.types) if (!CANON_TYPES.has(t)) catIssues.unknownType.push(p.id + ':' + t);
  if (p.src && !CANON_SRCS.has(p.src)) catIssues.unknownSrc.push(p.id + ':' + p.src);
  if (p.medium != null && !MED_PREFIX.some((pre) => String(p.medium).toLowerCase().trim().startsWith(pre))) catIssues.badMeta.push(p.id + ':medium');
  if (p.cat === 'Worksheets' && (!Array.isArray(p.types) || !p.types.includes('worksheets'))) catIssues.badMeta.push(p.id + ':worksheet-type');
}
for (const p of catalog) {
  if (p && p.pairId) {
    const target = byId.get(p.pairId);
    if (!target || !Array.isArray(target.types) || !target.types.includes('answers')) catIssues.badPair.push(p.id + '->' + p.pairId);
  }
}
if (catIssues.dup.length) bad('catalog duplicate IDs: ' + catIssues.dup.slice(0, 5).join(', '));
if (catIssues.unknownType.length) bad('catalog unknown types: ' + catIssues.unknownType.slice(0, 5).join(', '));
if (catIssues.unknownSrc.length) bad('catalog unknown sources: ' + catIssues.unknownSrc.slice(0, 5).join(', '));
if (catIssues.badMeta.length) bad('catalog invalid metadata: ' + catIssues.badMeta.slice(0, 5).join(', '));
if (catIssues.badPair.length) bad('catalog invalid pairId: ' + catIssues.badPair.slice(0, 5).join(', '));
if (!catIssues.dup.length && !catIssues.unknownType.length && !catIssues.unknownSrc.length && !catIssues.badMeta.length && !catIssues.badPair.length && catalog.length) {
  ok('catalog taxonomy valid (' + catalog.filter((p) => p.pairId).length + ' QP-key pairs)');
}

/* ---- library ---- */
const KB = 'api/_kb';
if (!existsSync(KB)) { (LIB_ONLY ? bad : warn)('api/_kb does not exist yet: run the "Build AI library" workflow (or node scripts/ingest.mjs)'); }
else {
  const files = readdirSync(KB).filter((f) => /^\d+-[a-z]+\.json$/.test(f));
  if (!files.length) warn('api/_kb has no library files yet: the assistant will answer without textbook search until you build it');
  let chunks = 0, bytes = 0; const seen = new Set(); const classes = new Set();
  for (const f of files) {
    const size = statSync(join(KB, f)).size; bytes += size; if (size > 40 * 1048576) bad(f + ' is ' + (size / 1048576).toFixed(0) + ' MB (too big for one shard)');
    let s; try { s = JSON.parse(read(join(KB, f))); } catch (e) { bad(f + ' is not valid JSON: ' + e.message); continue; }
    if (s.v !== 1 || !Array.isArray(s.c) || !s.res || !Array.isArray(s.titles)) { bad(f + ' has an unexpected format'); continue; }
    classes.add(s.cls); let badRows = 0, badRefs = 0, badPage = 0;
    for (const r of s.c) {
      if (!Array.isArray(r) || r.length !== 8 || typeof r[7] !== 'string' || !r[7].trim() || !Number.isInteger(r[1]) || r[1] < 1) { badRows++; continue; }
      if (r[3] >= s.titles.length) badRows++;
      seen.add(r[0]); const c = byId.get(r[0]);
      if (catalog.length && !c && !String(r[0]).startsWith('SYN-')) badRefs++;
      if (c && c.pages && r[1] > c.pages) badPage++;
    }
    chunks += s.c.length;
    // Unicode quality: NFC, no replacement characters / private-use (legacy font) symbols, and Malayalam/Hindi books really in their script
    let notNfc = 0, junk = 0, langJunk = 0; const own = {}, tot = {};
    for (const r of s.c) {
      const x = r[7]; if (x !== x.normalize('NFC')) notNfc++;
      const med = s.res[r[0]] && s.res[r[0]].medium;
      if (/[\ufffd\ue000-\uf8ff]/.test(x)) {
        junk++;
        if (/^mal|^hin/i.test(med || '')) langJunk++;
      }
      const re = /^mal/i.test(med || '') ? /[\u0d00-\u0d7f]/g : /^hin/i.test(med || '') ? /[\u0900-\u097f]/g : null;
      if (re) { own[r[0]] = (own[r[0]] || 0) + (x.match(re) || []).length; tot[r[0]] = (tot[r[0]] || 0) + x.length; }
    }
    if (notNfc) (Object.keys(tot).length ? bad : warn)(f + ': ' + notNfc + ' chunks are not NFC-normalised' + (Object.keys(tot).length ? '' : ' (English: harmless, a re-ingest normalises them)'));
    if (junk) { (langJunk ? bad : warn)(f + ': ' + junk + ' chunks contain replacement or private-use characters' + (langJunk ? ' (legacy-font garbage in a Malayalam/Hindi book)' : ' (usually Word bullet symbols: harmless, a re-ingest cleans them)')); }
    for (const id of Object.keys(tot)) { const ratio = own[id] / Math.max(1, tot[id]); if (ratio < 0.3) bad(f + ': ' + id + ' is marked ' + s.res[id].medium + ' but only ' + Math.round(100 * ratio) + '% of its text is in that script'); }
    for (const [id, m] of Object.entries(s.res)) {
      if ((m.status || 'ok') !== 'ok' && !String(id).startsWith('SYN-')) (/^eng/i.test(m.medium || 'english') ? warn : bad)(f + ': ' + id + ' has status "' + m.status + '"');
      else if ((m.status || 'ok') === 'ok' && Number(m.chunks) === 0 && !String(id).startsWith('SYN-')) warn(f + ': ' + id + ' has status "ok" but 0 chunks');
    }
    if (badRows) bad(f + ': ' + badRows + ' malformed chunk rows'); if (badRefs) bad(f + ': ' + badRefs + ' chunks point at resource IDs that are not in data/pdfs.js'); if (badPage) bad(f + ': ' + badPage + ' chunks cite a page beyond the PDF length');
    if (!badRows && !badRefs && !badPage) ok(f + ': ' + s.c.length + ' chunks, ' + Object.keys(s.res).length + ' resources, ' + (size / 1024).toFixed(0) + ' KB');
  }
  if (files.length) {
    ok('library total: ' + files.length + ' files, ' + chunks + ' chunks, ' + (bytes / 1048576).toFixed(1) + ' MB (Vercel function limit is 250 MB)');
    if (bytes > 120 * 1048576) warn('library is over 120 MB; consider splitting further');
    if (catalog.length) {
      const wanted = catalog.filter((p) => String(p.cls).split('-').some((c) => ['8', '9', '10'].includes(c)));
      const missing = wanted.filter((p) => !seen.has(p.id));
      if (missing.length) warn(missing.length + ' of ' + wanted.length + ' catalog resources have no text in the library yet (not ingested, scanned, or unreadable). First few: ' + missing.slice(0, 5).map((p) => p.id).join(', '));
      else ok('every catalog resource has text in the library');
    }
    for (const c of ['8', '9', '10']) if (!classes.has(c)) warn('no library files for Class ' + c + ' yet');
  }
}
try { const rep = JSON.parse(read(join(KB, 'ingest-report.json'))); if (rep.failed && rep.failed.length) warn('last ingest left ' + rep.failed.length + ' book(s) out of the library (see api/_kb/ingest-report.json): ' + rep.failed.slice(0, 3).join(' | ')); } catch (e) { /* no report yet */ }
if (LIB_ONLY) { console.log('\n' + fails + ' failed, ' + warns + ' warnings'); process.exit(fails ? 1 : 0); }

/* ---- acquisition manifest ---- */
if (existsSync('data/acquisition.json')) {
  try {
    const m = JSON.parse(read('data/acquisition.json')); const keys = new Set(), files = new Map(); let dup = 0;
    for (const b of m.books) { if (keys.has(b.key)) dup++; keys.add(b.key); if (!b.superseded) { if (files.has(b.file)) dup++; files.set(b.file, 1); } if (!['English', 'Malayalam', 'Hindi'].includes(b.medium)) bad('acquisition.json: ' + b.key + ' has an invalid medium'); }
    if (dup) bad('acquisition.json has duplicate keys or file names'); else ok('data/acquisition.json: ' + m.books.length + ' books, ' + m.books.filter((b) => b.url).length + ' with a url, ' + m.books.filter((b) => !b.url).length + ' still need a url');
  } catch (e) { bad('data/acquisition.json: ' + e.message); }
}
/* ---- code ---- */
const jsFiles = [...readdirSync('api').filter((f) => f.endsWith('.js')).map((f) => 'api/' + f), ...(existsSync('scripts') ? readdirSync('scripts').filter((f) => f.endsWith('.mjs')).map((f) => 'scripts/' + f) : []), 'sw.js'];
for (const f of jsFiles) { try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); ok('syntax ' + f); } catch (e) { bad('syntax error in ' + f + ': ' + String(e.stderr).split('\n')[0]); } }
try {
  const html = read('index.html'); const appJs = existsSync('js/app.js') ? read('js/app.js') : '';
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((x) => x.trim());
  let n = 0; for (const code of scripts) { try { new vm.Script(code); n++; } catch (e) { bad('index.html inline script: ' + e.message); } }
  ok('index.html: ' + n + '/' + scripts.length + ' inline scripts parse');
  if (!html.includes('aiToolsBtn')) bad('index.html is missing "aiToolsBtn"');
  for (const need of ['/api/chat', 'openPdfViewer(id,page)', 'srcMedium']) if (!appJs.includes(need)) bad('js/app.js is missing "' + need + '"');
  for (const gone of ['data-aimode', 'id="aiSubj"']) if (html.includes(gone) || appJs.includes(gone)) bad('app still contains removed control ' + gone);
} catch (e) { bad('index.html: ' + e.message); }

/* ---- vercel.json ---- */
try {
  const v = JSON.parse(read('vercel.json')); ok('vercel.json is valid JSON');
  const KB_GLOB = 'api/_kb/{index.json,[0-9]*.json,postings-*.json}';
  const inc = v.functions && v.functions['api/chat.js'] && v.functions['api/chat.js'].includeFiles;
  if (inc !== KB_GLOB && inc !== 'api/_kb/**') bad('vercel.json: api/chat.js must bundle library files (expected "' + KB_GLOB + '", found ' + JSON.stringify(inc) + ')');
  else if (inc === 'api/_kb/**') warn('vercel.json: api/chat.js bundles all of api/_kb/** (including ingest-report.json)');
  else ok('vercel.json bundles library shards + postings with api/chat.js');
  const tsInc = v.functions && v.functions['api/textsearch.js'] && v.functions['api/textsearch.js'].includeFiles;
  if (tsInc !== KB_GLOB && tsInc !== 'api/_kb/**') bad('vercel.json: api/textsearch.js must bundle library files (found ' + JSON.stringify(tsInc) + ')');
  else ok('vercel.json bundles library shards + postings with api/textsearch.js');
  if (!existsSync('api/ice.js')) bad('api/ice.js is missing');
  else ok('api/ice.js exists');
  const ign = existsSync('.vercelignore') ? read('.vercelignore') : '';
  if (/^\s*(api|api\/_kb|_kb)\s*$/m.test(ign)) bad('.vercelignore excludes the library'); else ok('.vercelignore does not exclude api/_kb');
} catch (e) { bad('vercel.json: ' + e.message); }

/* ---- secrets ---- */
const envFiles = readdirSync('.').filter((f) => /^\.env/.test(f));
if (envFiles.length) warn('env files present in the folder: ' + envFiles.join(', ') + ' (they must not be committed; check .gitignore)'); else ok('no .env files in the folder');
const gi = existsSync('.gitignore') ? read('.gitignore') : ''; if (!/\.env/.test(gi)) warn('.gitignore does not list .env files');
const PAT = [/gsk_[A-Za-z0-9]{20,}/, /AIza[0-9A-Za-z_-]{30,}/, /sk-or-v1-[A-Za-z0-9]{20,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /eyJhbGciOi[A-Za-z0-9_-]{40,}\.[A-Za-z0-9_-]{20,}\./, /sb_secret_[A-Za-z0-9_-]{10,}/];
let leaks = 0;
(function walk(d) { for (const f of readdirSync(d)) { if (['.git', 'node_modules', 'pdfs'].includes(f)) continue; const p = join(d, f); const st = statSync(p); if (st.isDirectory()) { walk(p); continue; } if (st.size > 3 * 1048576 || !['.js', '.mjs', '.html', '.json', '.md', '.yml', '.txt', '.css', '.webmanifest', '.py'].includes(extname(f))) continue; const t = read(p); for (const re of PAT) if (re.test(t)) { leaks++; bad('possible API key in ' + p); break; } } })('.');
if (!leaks) ok('no API keys found in source files');
try { const c = read('api/chat.js'); if (/(GROQ|GEMINI|OPENROUTER)_API_KEY\s*=\s*['"][^'"]+/.test(c)) bad('hard-coded key in api/chat.js'); else ok('api/chat.js reads keys from environment variables only'); } catch (e) { /* ignore */ }

console.log('\n' + fails + ' failed, ' + warns + ' warnings'); process.exit(fails ? 1 : 0);
