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
    const data = who === 'gemini' ? { candidates: [{ content: { parts: [{ text: 'Answer.' }] } }] } : { choices: [{ message: { content: 'Answer.' } }] };
    return { ok: true, status: 200, json: async () => data };
  };
  const out = {};
  await handler({ method: 'POST', headers: { 'x-forwarded-for': ip }, query: {}, body: { messages: [{ role: 'user', text: 'hello there' }], ctx: { cls: '10', action: 'chat', strong } } },
    { setHeader() {}, status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; } });
  return { seen, out };
}

test('normal mode uses Groq gpt-oss-20b first', async () => {
  const { seen, out } = await run(false);
  assert.equal(seen[0].model, 'openai/gpt-oss-20b');
  assert.equal(seen[0].body.reasoning_effort, 'low');
  assert.equal(out.body.strong, false);
});

test('normal fallback order: qwen, gemini lite, gemini flash, then the three OpenRouter models', async () => {
  const { seen } = await run(false, (m) => !String(m).startsWith('google/'), '2.2.2.2');
  assert.deepEqual(seen.map((s) => s.model), ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'google/gemma-4-26b-a4b-it:free']);
  assert.equal(seen[1].body.reasoning_effort, 'none');
  assert.deepEqual(seen[4].body.models, ['google/gemma-4-26b-a4b-it:free', 'recursive/flint-v1.1:free', 'openrouter/free']);
});

test('strong mode goes Helium (medium), OpenRouter strong trio, gpt-oss-120b', async () => {
  const { seen } = await run(true, (m) => m === 'gemini-helium' || m === 'z-ai/glm-5.3:free', '3.3.3.3');
  assert.deepEqual(seen.map((s) => s.model), ['gemini-helium', 'z-ai/glm-5.3:free', 'openai/gpt-oss-120b']);
  assert.equal(seen[0].body.generationConfig.thinkingConfig.thinkingLevel, 'medium');
  assert.equal('temperature' in seen[0].body.generationConfig, false);
  assert.deepEqual(seen[1].body.models, ['z-ai/glm-5.3:free', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'prime-intellect/intellect-4:free']);
  assert.equal(seen[1].body.reasoning.effort, 'high');
  assert.equal(seen[2].body.reasoning_effort, 'high');
});

test('if every strong model fails, a normal model answers and says so', async () => {
  const { out } = await run(true, (m) => ['gemini-helium', 'z-ai/glm-5.3:free', 'openai/gpt-oss-120b'].includes(m), '4.4.4.4');
  assert.equal(out.code, 200);
  assert.equal(out.body.strongFallback, true);
  assert.equal(out.body.strong, false);
});
