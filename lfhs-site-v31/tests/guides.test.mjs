// Data checks for the ICT and Career tabs (data in js/src/12-ict-careers.js, UI and extra tables in js/src/13-guides-ui.js):
// every table the renderers index into stays consistent.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/src/12-ict-careers.js', 'utf8') + '\n' + fs.readFileSync('js/src/13-guides-ui.js', 'utf8');
const store = {};
const sandbox = {
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
  document: { getElementById: () => null, createElement: () => ({}), addEventListener() {}, documentElement: { classList: { add() {}, remove() {} } }, body: {} },
  window: { addEventListener() {} },
  esc: (s) => String(s), OFFICIAL: [], $: () => null, nhash: () => '#', route: () => {},
};
vm.createContext(sandbox);
// "var" declarations are not visible as sandbox properties unless we expose them, so append a probe.
vm.runInContext(src + '\n;this.__d={ICT_PROJ,ICT_CATS,ICT_SYL,ICT_TOOLS,ICT_REF,ICT_TOOL_GRP,ICT_SYL_META,ICT_REF_META,ICT_REF_TEASER,CR_ROUTES,CR_ROUTE_META,CR_STREAMS,CR_INT,CR_MATCH,CR_FIELDS,CR_FIELD_META,CR_EXAMS,CR_PLAN,CR_ASK,CR_AID,GX_ICON}', sandbox);
const d = sandbox.__d;

test('every ICT project has a known category, level, and at least one step', () => {
  const cats = new Set(d.ICT_CATS.map((c) => c[0]));
  const ids = new Set();
  for (const p of d.ICT_PROJ) {
    assert.ok(!ids.has(p[0]), `duplicate id ${p[0]}`); ids.add(p[0]);
    assert.ok(cats.has(p[1]) && p[1] !== 'all', `${p[0]}: unknown category ${p[1]}`);
    assert.ok(['Beginner', 'Intermediate', 'Advanced'].includes(p[2]), `${p[0]}: level ${p[2]}`);
    assert.ok(Array.isArray(p[8]) && p[8].length >= 3, `${p[0]}: needs steps`);
    assert.ok(d.GX_ICON[p[1]], `${p[0]}: no icon for ${p[1]}`);
  }
});

test('syllabus rows point at real projects and have an icon', () => {
  const ids = new Set(d.ICT_PROJ.map((p) => p[0]));
  d.ICT_SYL.forEach((r, i) => {
    assert.ok(d.ICT_SYL_META[i], `syllabus row ${i} has no icon`);
    if (r[3]) for (const id of r[3].split(',')) assert.ok(ids.has(id), `syllabus row ${i}: unknown project ${id}`);
  });
});

test('every tool is shown in exactly one group and links over https', () => {
  const grouped = d.ICT_TOOL_GRP.flatMap((g) => g[3]);
  for (const t of d.ICT_TOOLS) { assert.match(t[3], /^https:\/\//, `${t[0]} link`); assert.ok(grouped.includes(t[0]), `${t[0]} has no group`); }
  assert.equal(new Set(grouped).size, grouped.length, 'a tool is listed in two groups');
});

test('reference items each have an icon and a one-line teaser', () => {
  assert.equal(d.ICT_REF_META.length, d.ICT_REF.length);
  assert.equal(d.ICT_REF_TEASER.length, d.ICT_REF.length);
});

test('careers: routes, fields, plan and streams line up', () => {
  assert.equal(d.CR_ROUTE_META.length, d.CR_ROUTES.length);
  assert.equal(d.CR_FIELD_META.length, d.CR_FIELDS.length);
  for (const m of d.CR_FIELD_META) assert.ok(m[2].length >= 2 && m[2].length <= 4, 'path chain should have 2-4 nodes');
  for (const f of d.CR_FIELDS) { assert.match(f[2], /^https:\/\//); assert.ok(f[1].length >= 3, `${f[0]}: steps`); }
  for (const e of d.CR_EXAMS) assert.match(e[4], /^https:\/\//, `${e[0]} link`);
  assert.equal(d.CR_PLAN.length, 4);
  const ids = d.CR_STREAMS.map((s) => s.id);
  assert.equal(JSON.stringify(ids), JSON.stringify(['science', 'commerce', 'humanities', 'voc']));
  for (const s of d.CR_STREAMS) for (const k of ['name', 'icon', 'hue', 'tag', 'core', 'fit', 'doors', 'mind']) assert.ok(s[k] && s[k].length, `${s.id}.${k}`);
  for (const k of Object.keys(d.CR_MATCH)) assert.ok(d.CR_MATCH[k].length >= 2, `match ${k}`);
});

test('deep links: renderers return quietly until the data exists', () => {
  const s2 = { ...sandbox, document: { getElementById: () => null } };
  vm.createContext(s2);
  // run only the guards: with no data defined yet they must not throw and must remember the tab
  vm.runInContext('var gxLate; function ictNeed(){return true} function crNeed(){return true}' +
    'function renderCoding(){if(ictNeed()){gxLate="coding";return}} function careersInit(){if(crNeed()){gxLate="careers";return}}' +
    'renderCoding();careersInit();', s2);
  assert.equal(s2.gxLate, 'careers');
  assert.match(src, /function renderCoding\(\)\{\s*if\(ictNeed\(\)\)\{gxLate='coding';return\}/);
  assert.match(src, /function careersInit\(\)\{\s*if\(crNeed\(\)\)\{gxLate='careers';return\}/);
  assert.match(src, /if\(gxLate==='careers'\)careersInit\(\);else if\(gxLate==='coding'\)renderCoding\(\);/);
});
