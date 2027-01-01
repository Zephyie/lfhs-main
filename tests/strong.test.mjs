import test from 'node:test';
import assert from 'node:assert/strict';

Object.assign(process.env, { GROQ_API_KEY: 'gk', GEMINI_API_KEY: 'gm', OPENROUTER_API_KEY: 'or', OPENROUTER_MODELS: 'old/model' });
for (const k of ['GROQ_MODEL', 'GEMINI_MODELS', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) delete process.env[k];

async function run(strong, failWhen = () => false, ip = '1.1.1.1') {
  const { default: handler } = await import('../api/chat.js?s=' + Math.random());
  const seen = [];
  global.fetch = async (url, opt) => {
    const u = String(url); const body = JSON.parse(opt.body);
    const who = u.includes('groq') ? 'groq' : u.includes('openrouter') ? 'openrouter' : 'gemini';
    const model = who === 'gemini' ? u.match(/models\/([^:]+)/)[1] : body.model;
    seen.push({ who, model, body });
    if (failWhen(model)) return { ok: false, status: 429, json: async () => ({ error: { message: 'quota' } }) };
    const data = who === 'gemini'
      ? { candidates: [{ content: { parts: [{ text: 'Gemini thinking summary.', thought: true }, { text: 'Answer.' }] } }] }
      : { choices: [{ message: { content: 'Answer.', reasoning: 'Provider reasoning.' } }] };
    return { ok: true, status: 200, json: async () => data };
  };
  const out = {};
  await handler({ method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, query: {}, body: { messages: [{ role: 'user', text: 'hello there' }], ctx: { cls: '10', action: 'chat', strong } } },
    { setHeader() {}, status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; } });
  return { seen, out };
}

function sseRes(events) {
  const enc = new TextEncoder();
  const payload = events.map((e) => 'data: ' + JSON.stringify(e) + '\n\n').join('') + 'data: [DONE]\n\n';
  return {
    ok: true,
    status: 200,
    body: new ReadableStream({
      start(c) { c.enqueue(enc.encode(payload)); c.close(); },
    }),
  };
}

test('normal mode uses Groq gpt-oss-20b first with reasoning enabled', async () => {
  const { seen, out } = await run(false);
  assert.equal(seen[0].model, 'openai/gpt-oss-20b');
  assert.equal(seen[0].body.reasoning_effort, 'low');
  assert.equal(seen[0].body.include_reasoning, true);
  assert.equal(out.body.strong, false);
  assert.equal(out.body.thought, 'Provider reasoning.');
});

test('normal fallback order: qwen (low + reasoning), gemini lite, gemini flash (thoughts), then OpenRouter', async () => {
  const { seen, out } = await run(false, (m) => !String(m).startsWith('google/'), '2.2.2.2');
  assert.deepEqual(seen.map((s) => s.model), ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'google/gemma-4-26b-a4b-it:free']);
  assert.equal(seen[1].body.reasoning_effort, 'low');
  assert.equal(seen[1].body.include_reasoning, true);
  assert.equal(seen[2].body.generationConfig.thinkingConfig.includeThoughts, true);
  assert.equal(seen[3].body.generationConfig.thinkingConfig.includeThoughts, true);
  assert.deepEqual(seen[4].body.models, ['google/gemma-4-26b-a4b-it:free', 'recursive/flint-v1.1:free', 'openrouter/free']);
  assert.equal(seen[4].body.reasoning.exclude, false);
  assert.equal(out.body.thought, 'Provider reasoning.');
});

test('non-streaming Gemini returns thought summaries separately from reply', async () => {
  const { out } = await run(true, () => false, '6.6.6.6');
  assert.equal(out.body.provider, 'gemini');
  assert.equal(out.body.reply, 'Answer.');
  assert.equal(out.body.thought, 'Gemini thinking summary.');
});

test('strong mode goes Helium (medium + thoughts), active OpenRouter strong trio, gpt-oss-120b', async () => {
  const { seen } = await run(true, (m) => m === 'gemini-helium' || m === 'z-ai/glm-5.3:free', '3.3.3.3');
  assert.deepEqual(seen.map((s) => s.model), ['gemini-helium', 'z-ai/glm-5.3:free', 'openai/gpt-oss-120b']);
  assert.equal(seen[0].body.generationConfig.thinkingConfig.thinkingLevel, 'medium');
  assert.equal(seen[0].body.generationConfig.thinkingConfig.includeThoughts, true);
  assert.equal('temperature' in seen[0].body.generationConfig, false);
  assert.deepEqual(seen[1].body.models, ['z-ai/glm-5.3:free', 'prime-intellect/intellect-4:free', 'google/gemma-4-31b-it:free']);
  assert.equal(seen[1].body.reasoning.effort, 'high');
  assert.equal(seen[1].body.reasoning.exclude, false);
  assert.equal(seen[2].body.reasoning_effort, 'medium');
  assert.equal(seen[2].body.max_completion_tokens, 6000);
  assert.equal(seen[2].body.include_reasoning, true);
});

test('if every strong model fails, a normal model answers and says so', async () => {
  const { out } = await run(true, (m) => ['gemini-helium', 'z-ai/glm-5.3:free', 'openai/gpt-oss-120b'].includes(m), '4.4.4.4');
  assert.equal(out.code, 200);
  assert.equal(out.body.strongFallback, true);
  assert.equal(out.body.strong, false);
  assert.equal(out.body.thought, 'Provider reasoning.');
});

test('streaming separates thought chunks, resets on empty-answer failover, and preserves winning thought', async () => {
  const { default: handler } = await import('../api/chat.js?s=' + Math.random());
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes('gemini')) {
      return sseRes([
        { candidates: [{ content: { parts: [{ text: 'Stale helium thought', thought: true }] } }] },
      ]);
    }
    return sseRes([
      { choices: [{ delta: { reasoning: 'OpenRouter step 1. ' } }] },
      { choices: [{ delta: { reasoning_details: [{ type: 'reasoning.text', text: 'Step 2.' }] } }] },
      { choices: [{ delta: { content: 'Final answer.' } }] },
    ]);
  };
  const lines = [];
  await handler(
    { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '5.5.5.5' }, query: {}, body: { stream: true, messages: [{ role: 'user', text: 'explain ohms law' }], ctx: { cls: '10', action: 'chat', strong: true } } },
    { setHeader() {}, status() { return this; }, flushHeaders() {}, write(s) { lines.push(JSON.parse(s)); }, end() {}, on() {} }
  );
  assert.equal(lines.some((e) => e.type === 'thought' && e.text === 'Stale helium thought'), true);
  assert.equal(lines.some((e) => e.type === 'thought_reset'), true);
  const done = lines.find((e) => e.type === 'done');
  assert.ok(done);
  assert.equal(done.data.provider, 'openrouter');
  assert.equal(done.data.reply, 'Final answer.');
  assert.equal(done.data.thought, 'OpenRouter step 1. Step 2.');
});
