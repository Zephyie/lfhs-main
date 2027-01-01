#!/usr/bin/env node
// Reads the cover page of every past/model question paper in the AI library (api/_kb) and writes data/exam-rules.json:
//   { "LFHS-339": { "min": 90, "score": 40, "cool": 15 }, ... }   (only the values that were found)
// The mock exam uses these to pre-fill time, total score and cool-off time. The values stay editable on screen, so a missed or
// misread value costs the student one tap, never a wrong exam.
//   node scripts/extract-exam-rules.mjs          write data/exam-rules.json
//   node scripts/extract-exam-rules.mjs --check  exit 1 if the file is out of date
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// "Time : 1½ Hours", "Time : 2 Hours 30 minutes", "Time: 2 Hours", "Time : 90 minutes"
export function parseMinutes(text) {
  const s = String(text || '');
  const hm = s.match(/\bTime\s*[:;.\-]*\s*(\d{1,2})\s*(?:hours?|hrs?)\s*(?:and\s*)?(\d{1,2})\s*(?:minutes?|mins?)\b/i);
  if (hm) {
    const min = Number(hm[1]) * 60 + Number(hm[2]);
    return min >= 20 && min <= 240 ? min : null;
  }
  const m = s.match(/\bTime\s*[:;.\-]*\s*(\d{1,3})\s*((?:½|¥\s*2|1\s*\/\s*2|\.\s*5)?)\s*(hours?|hrs?|minutes?|mins?)\b/i);
  if (!m) return null;
  let n = Number(m[1]); if (m[2]) n += 0.5;
  const min = /^h/i.test(m[3]) ? n * 60 : n;
  return min >= 20 && min <= 240 ? Math.round(min) : null;
}
// "Total Score : 40", "Maximum Score : 80", "Max. Marks: 40"
export function parseScore(text) {
  const m = String(text || '').match(/\b(?:Total|Maximum|Max\.?)\s*(?:Score|Marks?)\s*[:;.\-]*\s*(\d{1,3})\b/i);
  if (!m) return null; const n = Number(m[1]); return n >= 10 && n <= 100 ? n : null;
}
// "The first 15 minutes are cool-off time"
export function parseCoolOff(text) {
  const m = String(text || '').match(/(\d{1,2})\s*minutes?\s*(?:are\s*)?cool[\s\-]*off/i);
  if (!m) return null; const n = Number(m[1]); return n >= 1 && n <= 30 ? n : null;
}
export function parseRules(text) {
  const out = {}; const min = parseMinutes(text), score = parseScore(text), cool = parseCoolOff(text);
  if (min) out.min = min; if (score) out.score = score; if (cool) out.cool = cool; return out;
}

export function buildRules() {
  const cat = fs.readFileSync(path.join(root, 'data', 'pdfs.js'), 'utf8');
  const items = JSON.parse(cat.slice(cat.indexOf('['), cat.lastIndexOf(']') + 1));
  const examIds = new Set(items.filter((x) => {
    const ts = x.types || [];
    return x.isPdf !== false && ['papers', 'model', 'previous', 'questionbank'].some((t) => ts.includes(t)) && !ts.includes('answers');
  }).map((x) => x.id));
  const cover = new Map();   // id -> text of pages 1-2
  const dir = path.join(root, 'api', '_kb');
  for (const f of fs.readdirSync(dir).filter((n) => /^\d.*\.json$/.test(n)).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const ch of d.c) { if (!examIds.has(ch[0]) || ch[1] > 2) continue; cover.set(ch[0], (cover.get(ch[0]) || '') + ' ' + ch[ch.length - 1]); }
  }
  const rules = {}; for (const id of [...cover.keys()].sort()) { const r = parseRules(cover.get(id)); if (Object.keys(r).length) rules[id] = r; }
  return { rules, examCount: examIds.size, withText: cover.size };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const { rules, examCount, withText } = buildRules();
  const body = JSON.stringify(rules) + '\n';
  const out = path.join(root, 'data', 'exam-rules.json');
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
    if (cur !== body) { console.error('data/exam-rules.json is out of date. Run: node scripts/extract-exam-rules.mjs'); process.exit(1); }
    console.log('data/exam-rules.json is up to date');
  } else {
    fs.writeFileSync(out, body);
    const n = (k) => Object.values(rules).filter((r) => r[k] !== undefined).length;
    console.log(`exam papers in catalog: ${examCount}, with scanned text: ${withText}, rules found: ${Object.keys(rules).length} (time ${n('min')}, score ${n('score')}, cool-off ${n('cool')})`);
  }
}
