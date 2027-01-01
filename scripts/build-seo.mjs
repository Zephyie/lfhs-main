// Writes styled, SEO-ready pages under library/ (every class and subject in data/pdfs.js) plus sitemap.xml.
// Run after changing data/pdfs.js: node scripts/build-seo.mjs
// Check freshness in CI:            node scripts/build-seo.mjs --check
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://lfhs-site.vercel.app';
const NAMES = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  science: 'Basic Science',
  maths: 'Mathematics',
  ss: 'Social Science',
  english: 'English',
  malayalam: 'Malayalam',
  hindi: 'Hindi',
  ict: 'ICT',
  art: 'Art, Health & Work Education',
  career: 'Career Guidance',
  general: 'Exam Blueprint & General',
};
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clsLabel = (c) => (c.includes('-') ? `Classes ${c.replace('-', '–')}` : `Class ${c}`);
const slugify = (cls, subj) => `class-${cls}-${subj}`;

function buildAll() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'data', 'pdfs.js'), 'utf8'), ctx);
  const items = Array.isArray(ctx.window.LFHS_PDFS) ? ctx.window.LFHS_PDFS : [];
  const groups = {};
  for (const x of items) {
    if (!x || !NAMES[x.subj] || !x.cls) continue;
    const slug = slugify(String(x.cls), x.subj);
    (groups[slug] ||= { cls: String(x.cls), subj: x.subj, items: [] }).items.push(x);
  }
  const files = {};
  const urls = [
    { loc: `${SITE}/`, prio: '1.0' },
    { loc: `${SITE}/about`, prio: '0.7' },
    { loc: `${SITE}/antigravity`, prio: '0.6' },
  ];
  const lastmod = (() => {
    try {
      const idx = JSON.parse(fs.readFileSync(path.join(root, 'api', '_kb', 'index.json'), 'utf8'));
      return idx && idx.built ? String(idx.built).slice(0, 10) : '2027-01-01';
    } catch (e) {
      return '2027-01-01';
    }
  })();

  const navSlugs = Object.keys(groups).sort();
  for (const slug of navSlugs) {
    const g = groups[slug];
    const cLabel = clsLabel(g.cls);
    const sLabel = NAMES[g.subj];
    const title = `${cLabel} ${sLabel} notes, textbooks and question papers (Kerala syllabus)`;
    const desc = `${g.items.length} free Kerala SCERT ${cLabel} ${sLabel} PDFs — textbooks, chapter notes, question papers, and answer keys on LFHS Academic Hub.`;
    const canonical = `${SITE}/library/${slug}`;
    const jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description: desc,
      url: canonical,
      isPartOf: { '@type': 'WebSite', name: 'LFHS Hub', url: `${SITE}/` },
      about: { '@type': 'Thing', name: `Kerala SCERT ${cLabel} ${sLabel}` },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: g.items.length,
        itemListElement: g.items.slice(0, 50).map((x, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: x.title,
          url: `${SITE}/#pdf/${x.id}`,
        })),
      },
    }).replace(/</g, '\\u003c');
    const breadcrumbLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'LFHS Hub', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: `${cLabel} ${sLabel}`, item: canonical },
      ],
    }).replace(/</g, '\\u003c');

    const rowsHtml = g.items.map((x) => {
      const meta = [x.medium, x.year, x.size || (x.bytes ? `${Math.round(x.bytes / 1024)} KB` : ''), x.pages ? `${x.pages} pp` : ''].filter(Boolean).join(' · ');
      return `      <li>
        <a class="lib-item" href="/#pdf/${esc(x.id)}">
          <span class="lib-title">${esc(x.title)}</span>
          ${meta ? `<span class="lib-meta">${esc(meta)}</span>` : ''}
        </a>
      </li>`;
    }).join('\n');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)} - LFHS Academic Hub</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="theme-color" content="#4338ca" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0f1117" media="(prefers-color-scheme: dark)">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="LFHS Hub">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${SITE}/pictures/og-image-2.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${SITE}/pictures/og-image-2.jpg">
  <link rel="icon" type="image/svg+xml" href="/pictures/favicon.svg">
  <link rel="icon" type="image/png" sizes="192x192" href="/pictures/favicon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/pictures/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <script type="application/ld+json">${jsonLd}</script>
  <script type="application/ld+json">${breadcrumbLd}</script>
  <style>
    :root{--bg:#f8fafc;--card:#fff;--text:#0f172a;--muted:#475569;--line:#e2e8f0;--accent:#4338ca;--accent-soft:#eef2ff;color-scheme:light dark}
    @media (prefers-color-scheme:dark){:root{--bg:#0f1117;--card:#181b25;--text:#f1f5f9;--muted:#94a3b8;--line:#262b3b;--accent:#a5a0ff;--accent-soft:#1f2340}}
    *{box-sizing:border-box}
    body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans Malayalam','Noto Sans Devanagari',sans-serif}
    header{border-bottom:1px solid var(--line);background:var(--card);position:sticky;top:0;z-index:10}
    .wrap{max-width:52rem;margin:0 auto;padding:0 1.2rem}
    .bar{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:60px}
    .brand{display:inline-flex;align-items:center;gap:.6rem;font-weight:700;color:var(--text);text-decoration:none}
    .brand img{width:28px;height:28px;border-radius:7px}
    .cta{display:inline-flex;align-items:center;padding:.45rem .9rem;border-radius:999px;background:var(--accent);color:#fff;text-decoration:none;font-weight:600;font-size:.9rem}
    @media (prefers-color-scheme:dark){.cta{color:#0f1117}}
    main{padding:1.75rem 0 3rem}
    .crumb{font-size:.875rem;color:var(--muted);margin:0 0 .5rem}
    .crumb a{color:var(--accent);text-decoration:none}
    h1{font-size:clamp(1.45rem,3vw,2rem);line-height:1.25;margin:.2rem 0 .6rem;letter-spacing:-.02em}
    .sub{color:var(--muted);margin:0 0 1.4rem}
    ul{list-style:none;margin:0;padding:0;display:grid;gap:.65rem}
    .lib-item{display:flex;flex-direction:column;gap:.2rem;padding:.9rem 1rem;border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;text-decoration:none;transition:border-color .15s ease,transform .15s ease}
    .lib-item:hover,.lib-item:focus-visible{border-color:var(--accent);transform:translateY(-1px);outline:none}
    .lib-title{font-weight:600}
    .lib-meta{font-size:.85rem;color:var(--muted)}
    footer{border-top:1px solid var(--line);padding:1.4rem 0;color:var(--muted);font-size:.875rem}
    footer a{color:var(--accent);text-decoration:none}
    @media (prefers-reduced-motion:reduce){.lib-item{transition:none}.lib-item:hover{transform:none}}
  </style>
</head>
<body>
  <header>
    <div class="wrap bar">
      <a class="brand" href="/">
        <img src="/pictures/favicon.svg" alt="LFHS Hub" width="28" height="28">
        <span>LFHS Academic Hub</span>
      </a>
      <a class="cta" href="/#notes">Open Study Hub</a>
    </div>
  </header>
  <main class="wrap">
    <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / ${esc(cLabel)} ${esc(sLabel)}</nav>
    <h1>${esc(title)}</h1>
    <p class="sub">${esc(g.items.length)} free resources from the Kerala SCERT syllabus. Select any file to open it in the built-in reader.</p>
    <ul>
${rowsHtml}
    </ul>
  </main>
  <footer class="wrap">
    <p>Little Flower High School, Panaikulam · <a href="/">Dashboard</a> · <a href="/about">About</a> · <a href="/#ai">AI Study Assistant</a></p>
  </footer>
</body>
</html>
`;
    files[`library/${slug}.html`] = html;
    urls.push({ loc: canonical, prio: g.cls === '10' ? '0.8' : '0.7' });
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${u.prio}</priority>\n  </url>`).join('\n')}\n</urlset>\n`;
  return { files, sitemap, count: navSlugs.length, totalResources: items.length };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const { files, sitemap, count, totalResources } = buildAll();
  const check = process.argv.includes('--check');
  const libDir = path.join(root, 'library');
  if (check) {
    let stale = 0;
    for (const [rel, expected] of Object.entries(files)) {
      const p = path.join(root, rel);
      if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== expected) {
        console.error('Stale or missing:', rel);
        stale++;
      }
    }
    const curSm = fs.existsSync(path.join(root, 'sitemap.xml')) ? fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8') : '';
    if (curSm !== sitemap) { console.error('Stale: sitemap.xml'); stale++; }
    if (fs.existsSync(libDir)) {
      for (const f of fs.readdirSync(libDir)) {
        if (f.endsWith('.html') && !files[`library/${f}`]) { console.error('Orphan shard:', `library/${f}`); stale++; }
      }
    }
    if (stale) process.exit(1);
    console.log(`SEO shards up to date (${count} pages covering ${totalResources} resources).`);
  } else {
    fs.mkdirSync(libDir, { recursive: true });
    for (const f of fs.readdirSync(libDir)) {
      if (f.endsWith('.html') && !files[`library/${f}`]) fs.unlinkSync(path.join(libDir, f));
    }
    for (const [rel, content] of Object.entries(files)) fs.writeFileSync(path.join(root, rel), content);
    fs.writeFileSync(path.join(root, 'sitemap.xml'), sitemap);
    console.log(`Wrote ${count} pages and sitemap.xml (${totalResources} catalog resources covered).`);
  }
}

export { buildAll };
