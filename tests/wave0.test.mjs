import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('shared Supabase helper uses SUPABASE_SECRET_KEY exclusively and sends sb_ keys on apikey only', () => {
  const helper = read('api/_supabase.js');
  assert.match(helper, /SUPABASE_SECRET_KEY/);
  assert.match(helper, /startsWith\('sb_'\) \? \{\} : \{ Authorization/);
  assert.doesNotMatch(helper, /SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SERVICE_KEY/);
  for (const f of ['api/account.js', 'api/content.js', 'api/chat.js', 'api/ice.js']) {
    const s = read(f);
    assert.match(s, /\.\/_supabase\.js/, f);
    assert.doesNotMatch(s, /SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SERVICE_KEY/, f);
  }
});

test('index.html keeps every tab inside <main>', () => {
  const s = read('index.html');
  assert.equal(s.split('</main>').length, 2);
  const main = s.slice(s.indexOf('<main'), s.indexOf('</main>'));
  assert.ok(main.includes('id="tab-creators"'));
  const count = (re) => (main.match(re) || []).length;
  assert.equal(count(/<section\b/g), count(/<\/section>/g));
  assert.equal(count(/<div\b/g), count(/<\/div>/g));
});

test('PDF reader disables eval', () => {
  assert.match(read('js/src/09-pwa-reader.js'), /isEvalSupported:false/);
});

test('sync merge keeps additions and deletions from both sides', () => {
  const src = read('js/src/03-content-accounts.js');
  const code = src.slice(src.indexOf('function syncSame'), src.indexOf('function setSession'));
  const ctx = {}; vm.createContext(ctx); vm.runInContext(code, ctx);
  const merge = (b, l, r) => JSON.parse(JSON.stringify(ctx.syncMerge(b, l, r)));
  const base = { saved: ['a', 'b'], tasks: [{ id: 1, done: false }], progress: { x: 'todo' } };
  const local = { saved: ['a', 'b', 'offline'], tasks: [{ id: 1, done: true }], progress: { x: 'done' } };
  const remote = { saved: ['b', 'other'], tasks: [{ id: 1, done: false }, { id: 2 }], progress: { x: 'todo', y: 'progress' } };
  const out = merge(base, local, remote);
  assert.deepEqual(out.saved.sort(), ['b', 'offline', 'other']);
  assert.deepEqual(out.tasks, [{ id: 1, done: true }, { id: 2 }]);
  assert.deepEqual(out.progress, { x: 'done', y: 'progress' });
});
