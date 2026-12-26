// Checks that every PDF in the library still opens. Run: node scripts/check-links.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../data/pdfs.js', import.meta.url), 'utf8'), ctx);
const items = ctx.window.LFHS_PDFS.filter((x) => /^https?:/.test(x.url || ''));
if (!items.length) { console.error('No links found in data/pdfs.js'); process.exit(1); }

const bad = [];
for (let i = 0; i < items.length; i += 8) {
  await Promise.all(items.slice(i, i + 8).map(async (x) => {
    try {
      const r = await fetch(x.url, { method: 'HEAD', signal: AbortSignal.timeout(30000) });
      if (!r.ok) bad.push(`${r.status} ${x.id} ${x.url}`);
    } catch (e) { bad.push(`unreachable ${x.id} ${x.url}`); }
  }));
}
console.log(`Checked ${items.length} links, ${bad.length} broken.`);
bad.forEach((b) => console.log(b));
process.exit(bad.length ? 1 : 0);
