// Guards the js/src -> js/app.js build and the script tags in index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBundle } from '../scripts/build-js.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('js/app.js is exactly the build of js/src/*.js', () => {
  assert.equal(read('js/app.js'), buildBundle(), 'js/app.js is stale: run `node scripts/build-js.mjs`');
});

test('index.html loads the hero and app scripts, in that order, and both exist', () => {
  const html = read('index.html');
  const tags = [...html.matchAll(/<script[^>]*\ssrc="(\/js\/[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(tags, ['/js/hero.js', '/js/app.js']);
  for (const t of tags) assert.ok(fs.existsSync(path.join(root, t)), `${t} is missing`);
  assert.ok(html.indexOf('/js/hero.js') < html.indexOf('/js/app.js'));
});

test('service worker precaches the scripts index.html loads', () => {
  const sw = read('sw.js');
  for (const f of ['/js/hero.js', '/js/app.js']) assert.ok(sw.includes(`'${f}'`), `${f} missing from APP_SHELL`);
});

test('PDF reader waits for native iframe unload before loading the next engine', () => {
  const reader = read('js/src/09-pwa-reader.js');
  assert.match(reader, /function pdfUnloadFrame\(frame\)/);
  assert.match(reader, /graceTimer=setTimeout\(finish,180\)/);
  assert.match(reader, /timeoutTimer=setTimeout\(finish,4000\)/);
  assert.match(reader, /pdfCleanupDoc\(\)\.then\(function\(\)/);
  assert.match(reader, /canvas\.width=0;\s*canvas\.height=0;/);
  assert.match(reader, /Promise\.resolve\(oldDoc\.destroy\(\)\)/);
  assert.match(reader, /task\.promise\)pending\.push\(Promise\.resolve\(task\.promise\)/);
  assert.match(reader, /box\.classList\.remove\('has-split'\)/);
});

test('every source file parses (syntax check of the bundle)', () => {
  assert.doesNotThrow(() => new Function(read('js/app.js')), 'js/app.js has a syntax error');
  assert.doesNotThrow(() => new Function(read('js/hero.js')), 'js/hero.js has a syntax error');
});
