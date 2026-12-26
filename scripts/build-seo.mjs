// Writes plain pages under library/ (one per class and subject) so search engines can find the files, plus sitemap.xml.
// Run after changing data/pdfs.js: node scripts/build-seo.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('data/pdfs.js', root), 'utf8'), ctx);
const SITE = 'https://lfhs-site.vercel.app';
const NAMES = { physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology', maths: 'Mathematics', ss: 'Social Science', english: 'English', malayalam: 'Malayalam', hindi: 'Hindi', ict: 'ICT' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const groups = {};
for (const x of ctx.window.LFHS_PDFS) {
  if (!NAMES[x.subj] || !['8', '9', '10'].includes(x.cls)) continue;
  (groups[`class-${x.cls}-${x.subj}`] ||= []).push(x);
}
fs.mkdirSync(new URL('library/', root), { recursive: true });
const urls = [`${SITE}/`, `${SITE}/about`, `${SITE}/antigravity`];
for (const [slug, list] of Object.entries(groups).sort()) {
  const [, cls, subj] = slug.split('-');
  const title = `Class ${cls} ${NAMES[subj]} notes, textbooks and question papers (Kerala syllabus)`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} - LFHS Academic Hub</title>
<meta name="description" content="${esc(`${list.length} free files for Class ${cls} ${NAMES[subj]}, Kerala SCERT syllabus.`)}">
<link rel="canonical" href="${SITE}/library/${slug}">
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:44rem;margin:0 auto;padding:1.2rem}li{margin:.5rem 0}:root{color-scheme:light dark}</style></head>
<body><p><a href="/">LFHS Academic Hub</a></p><h1>${esc(title)}</h1>
<ul>
${list.map((x) => `<li><a href="/#pdf/${esc(x.id)}">${esc(x.title)}</a></li>`).join('\n')}
</ul></body></html>
`;
  fs.writeFileSync(new URL(`library/${slug}.html`, root), html);
  urls.push(`${SITE}/library/${slug}`);
}
fs.writeFileSync(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${u}</loc>\n  </url>`).join('\n')}\n</urlset>\n`);
console.log(`Wrote ${Object.keys(groups).length} pages.`);
