/* LFHS Academic Hub - Mock exam: timing, tracking and result logic. No DOM and no storage here, so it can be unit-tested in Node.
   Time is always computed from real timestamps (Date.now()) and never counted tick by tick, so the clock stays correct when the phone
   sleeps, the tab is in the background, or the page is reloaded. */
(function (root) {
  'use strict';
  var MIN = 60000;

  function clamp(n, lo, hi, dflt) { n = Math.round(Number(n)); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; }

  /* What to pre-fill, from what was read off the paper's cover (data/exam-rules.json): { min, score, cool } - any may be missing. */
  function defaults(rule) {
    rule = rule || {};
    var total = rule.score || 40;
    return { total: total, mins: rule.min || (total >= 80 ? 150 : 90), cool: rule.cool != null ? rule.cool : 15, found: !!(rule.min || rule.score || rule.cool != null) };
  }

  /* o: { paperId, mode: 'hall' | 'practice', mins, coolMins, total, questions, now } */
  function create(o) {
    var q = clamp(o.questions, 1, 60, 20), marks = [];
    for (var i = 0; i < q; i++) marks.push('u');
    return {
      v: 1, id: 'm' + o.now.toString(36), paperId: String(o.paperId), mode: o.mode === 'practice' ? 'practice' : 'hall',
      startAt: o.now, coolMs: clamp(o.coolMins, 0, 30, 0) * MIN, examMs: clamp(o.mins, 5, 300, 90) * MIN,
      total: clamp(o.total, 1, 200, 40), q: q, marks: marks, pausedAt: 0, pausedMs: 0, submittedAt: 0
    };
  }

  /* Milliseconds of exam clock used so far (cool-off included); frozen while paused and after submitting. */
  function elapsed(s, now) { return Math.max(0, (s.submittedAt || s.pausedAt || now) - s.startAt - s.pausedMs); }

  /* { name: 'cool' | 'write' | 'over' | 'submitted', left: ms until the next change } */
  function phase(s, now) {
    if (s.submittedAt) return { name: 'submitted', left: 0 };
    var e = elapsed(s, now), end = s.coolMs + s.examMs;
    if (e < s.coolMs) return { name: 'cool', left: s.coolMs - e };
    if (e < end) return { name: 'write', left: end - e };
    return { name: 'over', left: 0 };
  }

  /* Writing time used, in ms (the cool-off is not counted). */
  function usedMs(s, now) { return Math.max(0, Math.min(elapsed(s, now), s.coolMs + s.examMs) - s.coolMs); }

  /* Practice mode only: the real exam hall has no pause. */
  function pause(s, now) { if (s.mode === 'practice' && !s.pausedAt && !s.submittedAt) s.pausedAt = now; return s; }
  function resume(s, now) { if (s.pausedAt) { s.pausedMs += now - s.pausedAt; s.pausedAt = 0; } return s; }

  /* Hand in the paper. If the time had already run out, the clock stops exactly at the end of the exam, not at "now". */
  function submit(s, now) {
    resume(s, now);
    if (s.submittedAt) return s;
    var end = s.startAt + s.pausedMs + s.coolMs + s.examMs;
    s.submittedAt = Math.min(now, end);
    return s;
  }

  /* unseen -> answered -> flagged -> unseen */
  function cycle(s, i) {
    if (i < 0 || i >= s.marks.length) return s;
    var c = s.marks[i]; s.marks[i] = c === 'u' ? 'a' : c === 'a' ? 'f' : 'u'; return s;
  }
  function counts(s) {
    var c = { a: 0, f: 0, u: 0 };
    for (var i = 0; i < s.marks.length; i++) c[s.marks[i]]++;
    return { answered: c.a, flagged: c.f, unseen: c.u, flaggedNumbers: s.marks.map(function (m, i) { return m === 'f' ? i + 1 : 0; }).filter(Boolean) };
  }

  /* 5400000 -> "1:30:00", 65000 -> "01:05". Rounds up, so "00:00" appears only when the time is really over. */
  function fmt(ms) {
    var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
    return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }

  /* The score the student types: a whole number between 0 and the total, or null. */
  function validScore(score, total) {
    if (score === '' || score === null || score === undefined) return null;
    var n = Number(score); if (!isFinite(n) || n < 0 || n > total) return null;
    return Math.round(n * 2) / 2;     // half marks are allowed
  }
  function percent(score, total) { return total > 0 ? Math.round((score / total) * 100) : 0; }

  /* One finished attempt, as kept in the history. */
  function entry(s, score, note, now) {
    var c = counts(s);
    return { id: s.id, paperId: s.paperId, date: now, mode: s.mode, total: s.total, score: score, usedMin: Math.round(usedMs(s, now) / MIN),
      allowedMin: Math.round(s.examMs / MIN), q: s.q, answered: c.answered, flagged: c.flagged, note: String(note || '').trim().slice(0, 200) };
  }
  function addHistory(list, e, max) {
    var out = (Array.isArray(list) ? list : []).filter(function (x) { return x && x.id !== e.id; });
    out.push(e); return out.slice(-(max || 30));
  }

  var api = { defaults: defaults, create: create, elapsed: elapsed, phase: phase, usedMs: usedMs, pause: pause, resume: resume, submit: submit,
    cycle: cycle, counts: counts, fmt: fmt, validScore: validScore, percent: percent, entry: entry, addHistory: addHistory };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LFHSMock = api;
})(typeof window !== 'undefined' ? window : this);
