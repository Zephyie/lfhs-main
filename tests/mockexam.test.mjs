// lib/mockexam.js (timing and result logic) and scripts/extract-exam-rules.mjs (reads time/score off the paper's cover page).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMinutes, parseScore, parseCoolOff, parseRules } from '../scripts/extract-exam-rules.mjs';
// lib/mockexam.js is a classic browser script. It is run here against a stand-in `window`, so the test does not depend on whether
// package.json makes .js files CommonJS or ES modules.
const win = {}; new Function('window', fs.readFileSync(new URL('../lib/mockexam.js', import.meta.url), 'utf8'))(win);
const M = win.LFHSMock;
const MIN = 60000, T0 = 1_700_000_000_000;
const mk = (o = {}) => M.create({ paperId: 'LFHS-1', mode: 'hall', mins: 90, coolMins: 15, total: 40, questions: 5, now: T0, ...o });

test('hall exam: cool-off, then writing, then over - from timestamps only', () => {
  const s = mk();
  assert.deepEqual(M.phase(s, T0), { name: 'cool', left: 15 * MIN });
  assert.deepEqual(M.phase(s, T0 + 15 * MIN - 1), { name: 'cool', left: 1 });
  assert.deepEqual(M.phase(s, T0 + 15 * MIN), { name: 'write', left: 90 * MIN });
  assert.equal(M.phase(s, T0 + 105 * MIN - 1).name, 'write');
  assert.equal(M.phase(s, T0 + 105 * MIN).name, 'over');
  assert.equal(M.usedMs(s, T0 + 10 * MIN), 0);                         // cool-off is not writing time
  assert.equal(M.usedMs(s, T0 + 55 * MIN), 40 * MIN);
  assert.equal(M.usedMs(s, T0 + 999 * MIN), 90 * MIN);                 // capped at the exam length
});

test('a sleeping phone or reload cannot change the clock: same timestamps, same answer', () => {
  const s = JSON.parse(JSON.stringify(mk()));                          // what survives a reload (localStorage)
  assert.deepEqual(M.phase(s, T0 + 60 * MIN), { name: 'write', left: 45 * MIN });
});

test('hall mode cannot be paused; practice mode can, and the paused time is not counted', () => {
  const hall = mk(); M.pause(hall, T0 + 20 * MIN); assert.equal(hall.pausedAt, 0);
  const p = mk({ mode: 'practice', coolMins: 0 });
  M.pause(p, T0 + 30 * MIN);
  assert.equal(M.phase(p, T0 + 500 * MIN).left, 60 * MIN);             // frozen while paused
  M.resume(p, T0 + 50 * MIN);                                          // paused for 20 minutes
  assert.equal(M.phase(p, T0 + 60 * MIN).left, 90 * MIN - 40 * MIN);   // 30 before + 10 after = 40 used
});

test('submitting early freezes the clock; submitting after time-out stops at the end of the exam', () => {
  const s = mk(); M.submit(s, T0 + 70 * MIN);
  assert.equal(M.phase(s, T0 + 999 * MIN).name, 'submitted'); assert.equal(M.usedMs(s, T0 + 999 * MIN), 55 * MIN);
  const late = mk(); M.submit(late, T0 + 400 * MIN);
  assert.equal(M.usedMs(late, T0 + 400 * MIN), 90 * MIN);
  M.submit(late, T0 + 500 * MIN); assert.equal(late.submittedAt, T0 + 105 * MIN);   // second submit changes nothing
});

test('question tracker cycles unseen -> answered -> flagged -> unseen and counts correctly', () => {
  const s = mk({ questions: 4 });
  M.cycle(s, 0); M.cycle(s, 1); M.cycle(s, 1); M.cycle(s, 2); M.cycle(s, 2); M.cycle(s, 2); M.cycle(s, 99);
  assert.deepEqual(s.marks, ['a', 'f', 'u', 'u']);
  assert.deepEqual(M.counts(s), { answered: 1, flagged: 1, unseen: 2, flaggedNumbers: [2] });
});

test('inputs are clamped to sensible limits', () => {
  const s = M.create({ paperId: 7, mode: 'nonsense', mins: 99999, coolMins: -5, total: 0, questions: 500, now: T0 });
  assert.equal(s.mode, 'hall'); assert.equal(s.examMs, 300 * MIN); assert.equal(s.coolMs, 0); assert.equal(s.total, 1); assert.equal(s.q, 60); assert.equal(s.paperId, '7');
  assert.equal(M.create({ paperId: 'x', mins: 'abc', total: 'abc', questions: 'abc', now: T0 }).examMs, 90 * MIN);
});

test('clock text', () => {
  assert.equal(M.fmt(90 * MIN), '1:30:00'); assert.equal(M.fmt(65000), '01:05'); assert.equal(M.fmt(1), '00:01'); assert.equal(M.fmt(0), '00:00'); assert.equal(M.fmt(-5), '00:00');
});

test('score entry and history', () => {
  assert.equal(M.validScore('31', 40), 31); assert.equal(M.validScore('31.5', 40), 31.5); assert.equal(M.validScore('31.3', 40), 31.5);
  assert.equal(M.validScore('41', 40), null); assert.equal(M.validScore('-1', 40), null); assert.equal(M.validScore('', 40), null); assert.equal(M.validScore('abc', 40), null);
  assert.equal(M.percent(31, 40), 78); assert.equal(M.percent(1, 0), 0);
  const s = mk({ questions: 3 }); M.cycle(s, 0); M.cycle(s, 1); M.cycle(s, 1); M.submit(s, T0 + 75 * MIN);
  const e = M.entry(s, 31, '  revise  acids  ' + 'x'.repeat(500), T0 + 76 * MIN);
  assert.equal(e.usedMin, 60); assert.equal(e.allowedMin, 90); assert.equal(e.answered, 1); assert.equal(e.flagged, 1); assert.equal(e.note.length, 200);
  let h = []; for (let i = 0; i < 40; i++) h = M.addHistory(h, { ...e, id: 'm' + i }, 30);
  assert.equal(h.length, 30); assert.equal(h[0].id, 'm10'); assert.equal(M.addHistory(h, { ...e, id: 'm39', score: 1 }, 30).filter((x) => x.id === 'm39').length, 1);
});

test('defaults: read from the paper when known, else the usual SSLC pattern', () => {
  assert.deepEqual(M.defaults({ min: 90, score: 40, cool: 15 }), { total: 40, mins: 90, cool: 15, found: true });
  assert.deepEqual(M.defaults({ score: 80 }), { total: 80, mins: 150, cool: 15, found: true });
  assert.deepEqual(M.defaults(null), { total: 40, mins: 90, cool: 15, found: false });
});

test('cover-page reader: real wording from the scanned papers', () => {
  assert.equal(parseMinutes('CHEMISTRY (English) Time : 1½ Hours Total Score : 40'), 90);
  assert.equal(parseMinutes('Time : 1¥2 Hours Green) Total Score : 40'), 90);          // the scan read ½ as ¥2
  assert.equal(parseMinutes('Time: 2½ Hours'), 150); assert.equal(parseMinutes('Time : 2 Hours'), 120); assert.equal(parseMinutes('Time : 90 minutes'), 90);
  assert.equal(parseMinutes('Time : 1 1/2 Hours'), 90); assert.equal(parseMinutes('no time here'), null); assert.equal(parseMinutes('Time : 9 Hours'), null);
  assert.equal(parseScore('Total Score : 80'), 80); assert.equal(parseScore('Maximum Score: 40'), 40); assert.equal(parseScore('Max. Marks 20'), 20); assert.equal(parseScore('Total Score : 4000'), null);
  assert.equal(parseCoolOff('The first 15 minutes are cool-off time.'), 15); assert.equal(parseCoolOff('First 15 minutes are cool off time'), 15); assert.equal(parseCoolOff('nothing'), null);
  assert.deepEqual(parseRules('Instructions : * First 15 minutes are cool-off time. Time : 1½ Hours Total Score : 40'), { min: 90, score: 40, cool: 15 });
  assert.deepEqual(parseRules('garbage'), {});
});
