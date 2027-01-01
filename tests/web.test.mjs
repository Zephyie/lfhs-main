// Tests for v25: optional web search (Web switch + explicit asks), honest "not sure", Gemini-3 temperature, longer history and streaming.
// Everything upstream is mocked: Groq (chat + browser_search), Gemini (chat + Google Search grounding), real library files for the textbook path.
import assert from 'node:assert/strict';
import { makeLibrary } from './helpers.mjs';
Object.assign(process.env, { GROQ_API_KEY: 'gk-SECRET-1', GEMINI_API_KEY: 'gm-SECRET-2', GROQ_MODEL: 'openai/gpt-oss-20b', GEMINI_MODELS: 'gemini-3.8-flash', LFHS_KB_DIR: makeLibrary() });
delete process.env.OPENROUTER_API_KEY; delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_ROLE_KEY;
const W = await import('../api/_web.js');
const { default: handler } = await import('../api/chat.js'); const K = await import('../api/_kb.js');

/* ---------- 1. pure helpers ---------- */
let pass = 0; const t = async (n, f) => { try { K.breaker.reset(); K.memo.clear(); await f(); pass++; console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n   ', e.stack || e.message); process.exitCode = 1; } };

await t('explicit web asks are recognised (English, Malayalam, Hindi)', () => {
  const yes = ['search the web for SSLC result date', 'Can you google it?', 'please look it up online', 'find the latest news on the internet', 'use the internet to find this', 'web search: Kerala SSLC 2027 exam date',
    'search online', 'Search for it online please', 'check on the internet when the exam starts', 'do a web search for Plus One admission', 'google this', 'look up the 2026 SSLC timetable on the web',
    'വെബിൽ തിരയൂ SSLC ഫലം', 'ഇന്റർനെറ്റിൽ നോക്കി പറയൂ', 'इंटरनेट पर खोजो', 'वेब सर्च करो'];
  for (const q of yes) assert.ok(W.wantsWeb(q), 'should trigger: ' + q);
});
await t('topics that merely mention the web or the internet do NOT trigger a search', () => {
  const no = ['What is the internet?', 'explain internet safety', 'how does a web browser work', 'what are online classes', "don't search the web", 'What is a web search engine?', 'Explain how Google search works',
    'Photosynthesis please', 'find the area of a circle', 'check my answer online safety rules', 'What is online banking', 'without using the internet, explain networks', 'ഇന്റർനെറ്റ് എന്താണ്', 'इंटरनेट क्या है', 'Use the internet safely', '', null];
  for (const q of no) assert.ok(!W.wantsWeb(q), 'must NOT trigger: ' + q);
});
await t('grounding: markers sit after the supported sentence (byte offsets, Malayalam safe), pages numbered by first use, bad links dropped', () => {
  const text = 'കേരളത്തിൽ SSLC പരീക്ഷ മാർച്ചിൽ തുടങ്ങും. Results come in May.';
  const e1 = Buffer.from('കേരളത്തിൽ SSLC പരീക്ഷ മാർച്ചിൽ തുടങ്ങും.', 'utf8').length;
  const r = W.applyGrounding(text, { groundingChunks: [{ web: { uri: 'https://a.example/x', title: 'a.example' } }, { web: { uri: 'https://b.example/y', title: 'b.example' } }, { web: { uri: 'javascript:alert(1)', title: 'bad' } }],
    groundingSupports: [{ segment: { endIndex: e1 }, groundingChunkIndices: [1] }, { segment: { endIndex: Buffer.byteLength(text) }, groundingChunkIndices: [0, 2] }], webSearchQueries: ['sslc date'], searchEntryPoint: { renderedContent: '<div>x</div>' } });
  assert.equal(r.text, 'കേരളത്തിൽ SSLC പരീക്ഷ മാർച്ചിൽ തുടങ്ങും.[1] Results come in May.[2]');
  assert.deepEqual(r.sources.map((s) => [s.n, s.url]), [[1, 'https://b.example/y'], [2, 'https://a.example/x']]); assert.ok(r.tied && r.queries[0] === 'sslc date' && r.suggest);
  assert.ok(!W.applyGrounding('Plain', {}).tied);
  assert.equal(W.applyGrounding('abc', { groundingChunks: [{ web: { uri: 'https://a.example' } }], groundingSupports: [{ segment: { endIndex: 99 }, groundingChunkIndices: [0] }] }).text, 'abc', 'offset beyond the text is ignored');
});
await t('honesty phrases are detected (EN/ML/HI); confident answers are not flagged', () => {
  for (const s of ["I'm not sure about this part.", 'I am not certain of the date', "I don't know the exact date", "I couldn't find an official notice", 'എനിക്ക് ഉറപ്പില്ല', 'मुझे पक्का नहीं पता']) assert.ok(W.looksUnsure(s), s);
  for (const s of ['Photosynthesis is how plants make food.', 'Sure! Here is a friendly answer.']) assert.ok(!W.looksUnsure(s), s);
});
await t('grounding rejects spoofed title domains that do not match uri hostname', () => {
  const g = W.applyGrounding('Claim.', {
    groundingChunks: [{ web: { uri: 'https://evil.example/a', title: 'scert.kerala.gov.in' } }],
    groundingSupports: [{ segment: { endIndex: 6 }, groundingChunkIndices: [0] }],
  });
  assert.equal(g.sources[0].domain, 'evil.example');
});
await t('Groq browser-search marks are stripped and pages found anywhere in the message are listed (never groq.com)', () => {
  assert.equal(W.stripBrowserMarks('Exams start in March \u30102\u2020L6-L10\u3011 .'), 'Exams start in March.');
  const s = W.groqBrowserSources({ executed_tools: [{ type: 'search', browser_results: [{ title: 'SCERT', url: 'https://scert.kerala.gov.in/x', live_view_url: 'https://groq.com/live' }, { title: 'dup', url: 'https://scert.kerala.gov.in/x' }, { url: 'https://console.groq.com/a' }] }] });
  assert.deepEqual(s.map((x) => x.domain), ['scert.kerala.gov.in']);
});

/* ---------- 2. handler paths with mocked providers ---------- */
const enc = new TextEncoder();
const sse = (events, { breakAfter } = {}) => { let i = 0; return new Response(new ReadableStream({ pull(c) {
  if (breakAfter != null && i >= breakAfter) { c.error(new Error('boom')); return; }
  if (i < events.length) { c.enqueue(enc.encode('data: ' + JSON.stringify(events[i++]) + '\n\n')); return; }
  c.enqueue(enc.encode('data: [DONE]\n\n')); c.close(); } }), { status: 200 }); };
let seen = []; let groqMode = 'ok', geminiMode = 'ok';
const geminiBody = (text, grounded = true) => { const end = Buffer.byteLength(text); return { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP', ...(grounded ? { groundingMetadata: { webSearchQueries: ['q1'], searchEntryPoint: { renderedContent: '<div class="chip">q1</div>' },
  groundingChunks: [{ web: { uri: 'https://scert.kerala.gov.in/page', title: 'scert.kerala.gov.in' } }, { web: { uri: 'https://example.org/n', title: 'example.org' } }], groundingSupports: [{ segment: { endIndex: end }, groundingChunkIndices: [0, 1] }] } } : {}) }] }; };
global.fetch = async (url, opt = {}) => {
  const u = String(url); const body = opt.body ? JSON.parse(opt.body) : {}; seen.push({ u, body });
  const j = (status, data) => ({ ok: status < 400, status, json: async () => data, text: async () => JSON.stringify(data) });
  if (u.includes('generativelanguage')) {
    if (geminiMode === 'down') return j(403, { error: { message: 'search grounding not allowed' } });
    if (body.tools && body.tools[0].google_search) return j(200, geminiMode === 'ungrounded' ? geminiBody('Some answer without sources.', false) : geminiMode === 'unsure' ? geminiBody('[[UNSURE]] I could not confirm the date on an official page.') : geminiBody('The SSLC exam starts in March.'));
    if (u.includes('streamGenerateContent')) return sse([{ candidates: [{ content: { parts: [{ text: 'Gemini ' }] } }] }, { candidates: [{ content: { parts: [{ text: 'streamed answer.' }] }, finishReason: 'STOP' }] }]);
    return j(200, { candidates: [{ content: { parts: [{ text: 'Gemini plain answer.' }] } }] });
  }
  if (u.includes('api.groq.com')) {
    if (body.tools && body.tools[0].type === 'browser_search') {
      if (groqMode === 'webdown') return j(500, { error: { message: 'x' } });
      return j(200, { choices: [{ finish_reason: 'stop', message: { content: 'Exams start in March \u30102\u2020L6-L10\u3011.', executed_tools: [{ browser_results: [{ title: 'SCERT', url: 'https://scert.kerala.gov.in/t' }] }] } }] });
    }
    if (groqMode === '429') return j(429, { error: { message: 'rate' } });
    if (body.stream) {
      if (groqMode === 'cut') return sse([{ choices: [{ delta: { content: 'Half an ans' } }] }, { choices: [{ delta: { content: 'wer that stops' } }] }, { choices: [{ delta: { content: ' here' } }] }], { breakAfter: 3 });
      return sse([{ choices: [{ delta: { content: '[[UNSURE]] ' } }] }, { choices: [{ delta: { content: 'DNA fingerprinting compares DNA patterns [1]. ' } }] }, { choices: [{ delta: { content: 'It identifies people [2]. Invented [9].' } }] }, { choices: [{ delta: {}, finish_reason: 'stop' }] }]);
    }
    return j(200, { choices: [{ finish_reason: 'stop', message: { content: groqMode === 'unsure' ? "[[UNSURE]] I'm not sure which year this is from. Please check your textbook." : groqMode === 'phrase' ? 'I am not certain about this one, please ask your teacher.' : 'DNA fingerprinting compares DNA patterns [1].' } }] });
  }
  throw new Error('unexpected fetch ' + u);
};
const call = async (body, query = { provider: 'auto' }, ip) => {
  const out = { code: 0, body: null, lines: [], headers: {}, ended: false, closeFns: [] };
  const res = { setHeader(k, v) { out.headers[k] = v; }, status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; }, write(s) { out.lines.push(JSON.parse(s)); }, end() { out.ended = true; }, flushHeaders() {}, on(ev, f) { if (ev === 'close') out.closeFns.push(f); } };
  await handler({ method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip || '7.7.7.' + Math.floor(Math.random() * 250) }, query, body }, res); return out;
};
const ask = (text, ctx = {}, extra = {}, history = [], ip) => call({ messages: history.concat([{ role: 'user', text }]), ctx: { cls: '10', action: 'chat', ...ctx }, ...extra }, undefined, ip);
const reset = () => { seen = []; groqMode = 'ok'; geminiMode = 'ok'; };

await t('web is OFF by default: a normal question never touches the web and never calls Google Search', async () => {
  reset(); const r = await ask('What is DNA fingerprinting?'); assert.equal(r.code, 200); assert.ok(!r.body.web && r.body.grounded);
  assert.ok(!seen.some((c) => c.body.tools), 'no tool (search) may be sent when web is off');
});
await t('Web switch ON: Google Search grounding runs, answer carries numbered links, the library is not used', async () => {
  reset(); const r = await ask('When does the SSLC exam start?', { web: true }); assert.equal(r.code, 200);
  assert.ok(r.body.web && !r.body.webAuto && r.body.provider === 'gemini'); assert.equal(r.body.reply, 'The SSLC exam starts in March.[1][2]');
  assert.deepEqual(r.body.webSources.map((s) => s.domain), ['scert.kerala.gov.in', 'example.org']); assert.ok(r.body.suggest.includes('chip') && r.body.webQueries[0] === 'q1');
  assert.ok(!r.body.unverified && !r.body.unsure && r.body.sources.length === 0);
  const g = seen.find((c) => c.u.includes('generativelanguage')); assert.deepEqual(g.body.tools, [{ google_search: {} }]); assert.ok(g.body.systemInstruction.parts[0].text.includes('Class 10'));
  assert.equal(g.body.generationConfig.temperature, undefined, 'Gemini 3: temperature left at its default'); assert.ok(!seen.some((c) => c.u.includes('groq')), 'no textbook/Groq call on the web path');
});
await t('Web switch OFF but the student asks in words: web runs for that message only and says it did so automatically', async () => {
  reset(); const r = await ask('please search the web for the SSLC exam date'); assert.ok(r.body.web && r.body.webAuto === true);
  reset(); const n = await ask('What is DNA fingerprinting?'); assert.ok(!n.body.web, 'the next normal question is back to textbooks');
});
await t('"not sure": the model\'s [[UNSURE]] is stripped and flagged on web answers', async () => {
  reset(); geminiMode = 'unsure'; const r = await ask('exact SSLC date 2027', { web: true }); assert.ok(r.body.unsure && !r.body.reply.includes('[[UNSURE]]') && r.body.reply.includes('could not confirm'));
});
await t('web answer with NO page behind it is never presented as confirmed (unverified + unsure)', async () => {
  reset(); geminiMode = 'ungrounded'; const r = await ask('latest news', { web: true }); assert.ok(r.body.unverified && r.body.unsure && r.body.webSources.length === 0);
});
await t('Google Search unavailable: falls back to Groq browser search; pages listed, marks stripped, flagged as not tied to claims', async () => {
  reset(); geminiMode = 'down'; const r = await ask('SSLC date', { web: true }); assert.equal(r.code, 200); assert.equal(r.body.provider, 'groq');
  assert.equal(r.body.reply, 'Exams start in March.'); assert.ok(r.body.unverified && r.body.unsure && r.body.webSources.length === 0 && r.body.webOthers[0].domain === 'scert.kerala.gov.in');
  const g = seen.find((c) => c.body.tools && c.body.tools[0].type === 'browser_search'); assert.equal(g.body.tool_choice, 'required'); assert.equal(g.body.reasoning_effort, 'low'); assert.equal(g.body.model, 'openai/gpt-oss-20b');
});
await t('web fully unavailable: honest message, no invented answer, 200 so the page can show it', async () => {
  reset(); geminiMode = 'down'; groqMode = 'webdown'; const r = await ask('SSLC date', { web: true }); assert.equal(r.code, 200); assert.ok(r.body.webFailed && r.body.reply === W.WEB_DOWN && !r.body.grounded);
});
await t('web searches have their own small limit per minute', async () => {
  reset(); const ip = '5.5.5.5'; let limited = 0; for (let i = 0; i < 10; i++) { const r = await ask('SSLC date', { web: true }, {}, [], ip); if (r.body.webFailed && /a lot/.test(r.body.reply)) limited++; }
  assert.ok(limited >= 1 && limited <= 3, 'limited ' + limited);
});
await t('textbook path: model says [[UNSURE]] -> flag set and marker never shown; plain "I am not certain" is caught too', async () => {
  reset(); groqMode = 'unsure'; let r = await ask('What is DNA fingerprinting?'); assert.ok(r.body.unsure && !r.body.reply.includes('[[UNSURE]]'));
  groqMode = 'phrase'; r = await ask('What is DNA fingerprinting?'); assert.ok(r.body.unsure);
  groqMode = 'ok'; r = await ask('What is DNA fingerprinting?'); assert.ok(!r.body.unsure && !r.body.cut);
});
await t('the honesty rule is in the prompt (textbook and general paths)', async () => {
  reset(); await ask('What is DNA fingerprinting?'); const a = seen.find((c) => c.u.includes('groq')).body.messages[0].content; assert.ok(a.includes('[[UNSURE]]') && /never guess/i.test(a) && /only part of the question/.test(a));
  reset(); await ask('Explain quantum entanglement'); const b = seen.find((c) => c.u.includes('groq')).body.messages[0].content; assert.ok(b.includes('[[UNSURE]]') && b.includes('No matching excerpts'));
});
await t('follow-ups keep more of the assistant\'s earlier answer (1200 chars, not 600) and 8 turns', async () => {
  reset(); const long = 'step. '.repeat(190); const h = []; for (let i = 0; i < 6; i++) h.push({ role: 'user', text: 'q' + i }, { role: 'model', text: i === 5 ? long : 'a' + i });
  await ask('explain that again', {}, {}, h); const m = seen.find((c) => c.u.includes('groq')).body.messages; assert.ok(m.length - 1 <= 8 + 1);
  const kept = m.filter((x) => x.role === 'assistant').map((x) => x.content.length); assert.ok(Math.max(...kept) > 600 && Math.max(...kept) <= 1200, JSON.stringify(kept));
});

/* ---------- 3. streaming ---------- */
await t('stream: status first, text arrives in pieces with markers removed, final "done" carries the checked answer', async () => {
  reset(); const r = await ask('What is DNA fingerprinting?', {}, { stream: true }); assert.equal(r.code, 200); assert.ok(r.headers['Content-Type'].includes('ndjson') && r.ended);
  const types = r.lines.map((l) => l.type); assert.equal(types[0], 'status'); assert.equal(types[types.length - 1], 'done'); assert.ok(types.includes('delta'));
  assert.ok(!r.lines.filter((l) => l.type === 'delta').some((l) => l.text.includes('[[')), 'markers never reach the page');
  const d = r.lines[r.lines.length - 1].data; assert.ok(d.grounded && d.unsure && !d.reply.includes('[9]') && d.reply.includes('[1]') && d.sources.length);
  assert.ok(seen.find((c) => c.u.includes('groq')).body.stream === true);
});
await t('stream breaks mid-answer: the text so far is kept and flagged as cut (no failover that would repeat text)', async () => {
  reset(); groqMode = 'cut'; const r = await ask('tell me a joke', {}, { stream: true }); const d = r.lines[r.lines.length - 1]; assert.equal(d.type, 'done'); assert.ok(d.data.cut && d.data.reply.startsWith('Half an ans'));
  assert.ok(!seen.some((c) => c.u.includes('generativelanguage')), 'did not fail over after text had been sent');
});
await t('stream: provider down BEFORE any text -> fails over to the next provider and still streams', async () => {
  reset(); groqMode = '429'; const r = await ask('tell me a joke', {}, { stream: true }); const d = r.lines[r.lines.length - 1]; assert.equal(d.type, 'done'); assert.equal(d.data.provider, 'gemini'); assert.equal(d.data.reply, 'Gemini streamed answer.');
});
await t('stream: all providers down -> the stream ends with an "error" line (status line was already sent), never a hang', async () => {
  reset(); groqMode = '429'; const f = global.fetch;
  global.fetch = async (u, o) => (String(u).includes('generativelanguage') ? { ok: false, status: 503, json: async () => ({ error: { message: 'down' } }) } : f(u, o));
  const r = await ask('tell me a joke', {}, { stream: true }); global.fetch = f; const last = r.lines[r.lines.length - 1]; assert.equal(last.type, 'error'); assert.ok(last.error && last.retryable === true && r.ended);
});
await t('a bad request is still a plain JSON 400 (nothing streamed)', async () => {
  reset(); const r = await call({ messages: [], ctx: { cls: '10', action: 'chat' }, stream: true }); assert.equal(r.code, 400); assert.equal(r.lines.length, 0);
});
await t('stream with web on: status "web" then a single done line (no partial text for web answers)', async () => {
  reset(); const r = await ask('SSLC date', { web: true }, { stream: true }); assert.deepEqual(r.lines.map((l) => l.type + (l.stage ? ':' + l.stage : '')), ['status:web', 'done']); assert.ok(r.lines[1].data.web);
});
await t('non-stream requests are unchanged (plain JSON) and the student leaving mid-stream is tolerated', async () => {
  reset(); const r = await ask('What is DNA fingerprinting?'); assert.equal(r.lines.length, 0); assert.ok(r.body.reply);
  reset(); const s = await ask('What is DNA fingerprinting?', {}, { stream: true }); s.closeFns.forEach((f) => f()); assert.ok(s.lines.length);
});
await t('status endpoint reports whether web search is possible, never secrets', async () => {
  const out = { body: null }; await handler({ method: 'GET', headers: {}, query: { status: '1' } }, { setHeader() {}, status() { return this; }, json(b) { out.body = b; } }); assert.equal(out.body.webSearch, true); assert.ok(!/SECRET/.test(JSON.stringify(out.body)));
});
console.log('\n' + pass + ' passed');
