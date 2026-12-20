// Checks for the figures layer (js/src/14-guides-figures.js): the chart, stream chains and the wrappers that add them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = ['12-ict-careers', '13-guides-ui', '14-guides-figures'].map((f) => fs.readFileSync(`js/src/${f}.js`, 'utf8')).join('\n');
const sandbox = {
  localStorage: { getItem: () => null, setItem() {} },
  document: { getElementById: () => null, createElement: () => ({}), addEventListener() {}, documentElement: { classList: { add() {}, remove() {} } }, body: {} },
  window: { addEventListener() {} },
  esc: (s) => String(s), OFFICIAL: [], $: () => null, nhash: () => '#', route: () => {},
};
vm.createContext(sandbox);
vm.runInContext(src + '\n;this.__d={cfg:gxCfg(),streams:CR_STREAMS,routes:CR_ROUTES,html:gxGantt()}', sandbox);
const d = sandbox.__d;

test('year chart: every row has a study bar, and every bar fits the 0-6 year axis', () => {
  assert.equal(d.cfg.gantt.length, d.routes.length, 'one row per route');
  for (const [name, segs] of d.cfg.gantt) {
    assert.ok(segs.some((s) => s[3] === 'core'), `${name}: needs a study bar`);
    for (const [from, to, , kind] of segs) {
      assert.ok(from >= 0 && to <= 6 && to > from, `${name}: bar ${from}-${to} is outside the axis`);
      assert.ok(['core', 'range', 'next'].includes(kind), `${name}: unknown bar type ${kind}`);
    }
  }
  assert.match(d.html, /role="group" aria-label="Higher Secondary: Plus One, Two, then Degree course"/);
});

test('every stream has an unlock chain with a label', () => {
  for (const s of d.streams) {
    const u = d.cfg.unlock[s.id];
    assert.ok(u && u.label && u.rows.length >= 1, `${s.id}: missing unlock chain`);
    for (const r of u.rows) assert.ok(r.length >= 2 && r.length <= 3, `${s.id}: a chain needs 2-3 steps`);
  }
});

test('the figures layer wraps the base renderers and runs its touches after them', () => {
  assert.match(src, /var gxBaseCoding=renderCoding;renderCoding=function\(\)\{gxBaseCoding\(\);gxIct\(\)\}/);
  assert.match(src, /var gxBaseCareers=careersInit;careersInit=function\(\)\{gxBaseCareers\(\);gxCar\(\)\}/);
  assert.match(src, /gxIct\(\);gxCar\(\);\s*$/);
});
