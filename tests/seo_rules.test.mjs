// Guards SEO output (sitemap, llms.txt, library shards) and exam-rule duration parsing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('sitemap.xml and llms.txt exist and use canonical lfhs-site.vercel.app', () => {
  const sm = read('sitemap.xml');
  const llms = read('llms.txt');
  assert.match(sm, /https:\/\/lfhs-site\.vercel\.app\//);
  assert.doesNotMatch(sm, /lfhs-hub\.vercel\.app/);
  assert.match(sm, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  assert.match(llms, /https:\/\/lfhs-site\.vercel\.app\//);
  assert.doesNotMatch(llms, /lfhs-hub\.vercel\.app/);
});

test('library shards cover science, art, career, general, and 8-9 bridge courses with light/dark styling', () => {
  const mustExist = [
    'library/class-8-science.html',
    'library/class-10-art.html',
    'library/class-10-career.html',
    'library/class-10-general.html',
    'library/class-8-9-english.html',
  ];
  for (const p of mustExist) {
    const html = read(p);
    assert.match(html, /rel="canonical" href="https:\/\/lfhs-site\.vercel\.app\/library\//, p);
    assert.match(html, /prefers-color-scheme: dark/, p);
    assert.match(html, /CollectionPage/, p);
    assert.match(html, /BreadcrumbList/, p);
  }
});

test('extract-exam-rules handles mixed hours+minutes and excludes answers anywhere in types', async () => {
  const { parseMinutes } = await import('../scripts/extract-exam-rules.mjs');
  assert.equal(parseMinutes('Time : 2 Hours 30 minutes'), 150);
  assert.equal(parseMinutes('Time: 1 hour 15 mins'), 75);
  assert.equal(parseMinutes('Time : 1½ hours'), 90);
  const src = read('scripts/extract-exam-rules.mjs');
  assert.match(src, /!ts\.includes\('answers'\)/);
});
