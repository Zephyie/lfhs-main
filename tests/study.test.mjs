import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../js/src/15-study.js', import.meta.url), 'utf8').replace(/\ninitStudy\(\);\s*$/, '\n');
function load() {
  const data = {};
  const ctx = { window: { addEventListener() {} }, store: { get: (k, d) => (k in data ? data[k] : d), set: (k, v) => { data[k] = JSON.parse(JSON.stringify(v)); } } };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { ctx, data };
}
const DAY = 86400000;

test('a missed question comes back after 1, 3 and 7 days, then retires', () => {
  const { ctx, data } = load();
  ctx.stAddMistakes({ cls: '10', subj: 'Physics', topic: 'Lens', items: [{ q: 'Q1', options: ['a', 'b'], answer: 1 }, { q: 'Q2', options: ['a', 'b'], answer: 0 }] }, { 0: 0, 1: 0 }, 1000);
  assert.equal(data['lfhs.mistakes'].length, 1);
  const id = data['lfhs.mistakes'][0].id;
  assert.equal(ctx.stDue(1000).length, 0);
  assert.equal(ctx.stDue(1000 + DAY).length, 1);
  ctx.stReview(id, true, 1); assert.equal(data["lfhs.mistakes"][0].due, 3 * DAY + 1);
  ctx.stReview(id, true, 1); assert.equal(data["lfhs.mistakes"][0].due, 7 * DAY + 1);
  ctx.stReview(id, false, 1); assert.equal(data["lfhs.mistakes"][0].due, DAY + 1);
  ctx.stReview(id, true, 1); ctx.stReview(id, true, 1); ctx.stReview(id, true, 1);
  assert.equal(data['lfhs.mistakes'].length, 0);
});

test('revision plan skips confident chapters and finishes before the exam', () => {
  const { ctx } = load();
  const all = ctx.stPlan('10', '2027-03-01', '2027-01-01');
  ctx.stSetStatus(ctx.stKey('10', 'physics', 'Lens'), 'sure');
  const plan = ctx.stPlan('10', '2027-03-01', '2027-01-01');
  assert.equal(plan.length, all.length - 1);
  assert.ok(plan.every((t) => t.due >= '2027-01-01' && t.due < '2027-03-01'));
  assert.equal(new Set(plan.map((t) => t.id)).size, plan.length);
  assert.equal(ctx.stPlan('10', '2027-01-02', '2027-01-01').length, 0);
});

test('server keeps the new study data when saving', () => {
  const s = fs.readFileSync(new URL('../api/account.js', import.meta.url), 'utf8');
  for (const k of ['out.chapters', 'out.pdfPages', 'out.mistakes', 'out.mockExams', "body.action === 'clientError'"]) assert.ok(s.includes(k), k);
});

test('calendar file is well formed: CRLF, short lines, start and end on every event', () => {
  const { ctx } = load();
  ctx.TextEncoder = TextEncoder;
  const ics = ctx.stIcs([{ id: 'a', title: 'Revise: Liberty, Equality, Fraternity; ' + 'ഗണിതം '.repeat(20), due: '2027-02-28' }, { id: 'b', title: 'no date' }]);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
  assert.equal(ics.replace(/\r\n/g, '').includes('\n'), false);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 1);
  assert.match(ics, /DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301/);
});
