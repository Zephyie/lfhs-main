// api/textsearch.js: "Search inside textbooks" (no AI). Real sample shard + synthetic shards.
import assert from 'node:assert/strict';
import { makeLibrary } from './helpers.mjs';
process.env.LFHS_KB_DIR = makeLibrary();
const { default: handler, snippetOf, termsOf } = await import('../api/textsearch.js');
let n = 0;
const call = (query, method = 'GET', ip) => {
  const out = { code: 0, body: null, headers: {} };
  const res = { setHeader(k, v) { out.headers[k] = v; }, status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; } };
  handler({ method, headers: { 'x-forwarded-for': ip || '7.7.7.' + (n++ % 250) }, query }, res); return out;
};

// finds the right passage and says which page to open
let r = call({ q: 'gene editing Nobel Prize', cls: '10' });
assert.equal(r.code, 200); assert.ok(r.body.results.length >= 1);
assert.equal(r.body.results[0].id, 'LFHS-218'); assert.equal(r.body.results[0].page, 8);
for (const x of r.body.results) { assert.ok(x.id && Number.isInteger(x.page) && x.page >= 1); assert.ok(x.snippet.length > 0 && x.snippet.length <= 260); }
assert.match(r.body.results[0].snippet, /Gene Editing|Nobel/i);

// another class/subject, restricted by subject
r = call({ q: "Ohm's law conductor", cls: '10', subj: 'physics' });
assert.equal(r.code, 200); assert.equal(r.body.results[0].id, 'SYN-PHY10'); assert.equal(r.body.results[0].page, 12);

// no duplicates of the same page; no more than the limit
r = call({ q: 'nervous system organisms', cls: '10' });
const keys = r.body.results.map((x) => x.id + ':' + x.page); assert.equal(new Set(keys).size, keys.length); assert.ok(keys.length <= 12);

// nothing matches -> empty list, not an error
r = call({ q: 'zzzzqqqq', cls: '10' }); assert.equal(r.code, 200); assert.deepEqual(r.body.results, []);

// relevance: a page is only shown if it contains enough of the typed words
assert.deepEqual(call({ q: 'gene zebra', cls: '10' }).body.results, []);           // one of two words missing -> nothing
assert.ok(call({ q: 'gene editing', cls: '10' }).body.results.length >= 1);
assert.deepEqual(call({ q: 'പ്രകാശസംശ്ലേഷണം', cls: '10' }).body.results.filter((x) => !/പ്രകാശസംശ്ലേഷ/.test(x.snippet)), []);  // no unrelated Malayalam pages
assert.deepEqual(termsOf("Ohm's law, conductor!"), ['ohm', 'law', 'conductor'.slice(0, 6)]);
assert.deepEqual(termsOf('ab'), ['ab']);
assert.deepEqual(termsOf('photosynthesis'), ['photosynthe'.slice(0, 11)]);

// validation
assert.equal(call({ q: 'a', cls: '10' }).code, 400);
assert.equal(call({ q: '   ', cls: '10' }).code, 400);
assert.equal(call({ q: 'physics', cls: '11' }).code, 400);
assert.equal(call({ q: 'physics', cls: '10', subj: '../etc' }).code, 400);
assert.equal(call({ q: 'physics', cls: '10' }, 'POST').code, 405);
assert.equal(call({ q: 'x'.repeat(5000), cls: '10' }).code, 200);       // long input is cut, not rejected

// class defaults to 10; missing class shard is handled, not a crash
assert.equal(call({ q: 'gene editing' }).code, 200);
const c8 = call({ q: 'gene editing', cls: '8' }); assert.ok([200, 503].includes(c8.code));

// snippets are windows around the typed word
const long = 'Intro words. '.repeat(40) + 'The mitochondria is the powerhouse of the cell. ' + 'Outro words. '.repeat(40);
const s = snippetOf(long, 'mitochondria powerhouse'); assert.match(s, /mitochondria/); assert.ok(s.length <= 262); assert.ok(s.startsWith('…') && s.endsWith('…'));
assert.equal(snippetOf('short text', 'text'), 'short text');

// per-IP limit: the 41st request in a minute is refused, other visitors are not affected
let last; for (let i = 0; i < 41; i++) last = call({ q: 'gene editing', cls: '10' }, 'GET', '1.2.3.4');
assert.equal(last.code, 429); assert.equal(last.headers['Cache-Control'], 'no-store');
assert.equal(call({ q: 'gene editing', cls: '10' }, 'GET', '5.6.7.8').code, 200);
console.log('textsearch.test OK');
