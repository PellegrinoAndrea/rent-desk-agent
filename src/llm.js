'use strict';
// Two interchangeable "LLM clients". Both expose: async send({ system, messages, tools, maxTokens }) -> { content, stopReason, usage }
// - anthropic(): real calls to the Messages API (needs ANTHROPIC_API_KEY, Node 20+ for fetch).
// - scripted(): replays a list of canned responses. This is what makes your agent testable without spending a cent.

const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';

function anthropic({ apiKey = process.env.ANTHROPIC_API_KEY, model = process.env.AGENT_MODEL, retries = 2, fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey) throw new Error('Set ANTHROPIC_API_KEY (or pass apiKey).');
  if (!model) throw new Error('Set AGENT_MODEL to a model id from your Anthropic console (model names change, so none is hard-coded).');
  return {
    async send({ system, messages, tools, maxTokens = 1024 }) {
      const body = { model, max_tokens: maxTokens, messages };
      if (system) body.system = system;
      if (tools && tools.length) body.tools = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));
      let lastErr;
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          const res = await fetchImpl(API_URL, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': API_VERSION }, body: JSON.stringify(body) });
          if (res.status === 429 || res.status >= 500) throw Object.assign(new Error('retryable HTTP ' + res.status), { retryable: true });
          const json = await res.json();
          if (!res.ok) throw new Error('API error ' + res.status + ': ' + (json.error && json.error.message || 'unknown'));
          return { content: json.content, stopReason: json.stop_reason, usage: json.usage || {} };
        } catch (e) {
          lastErr = e;
          if (!e.retryable || attempt === retries) throw e;
          await new Promise(r => setTimeout(r, 500 * 2 ** attempt)); // simple exponential backoff
        }
      }
      throw lastErr;
    },
  };
}

// Helpers to write scripted responses quickly.
const text = t => ({ type: 'text', text: t });
let n = 0;
const toolUse = (name, input, id = 'toolu_test_' + (++n)) => ({ type: 'tool_use', id, name, input });
const reply = (...blocks) => ({ content: blocks, stopReason: blocks.some(b => b.type === 'tool_use') ? 'tool_use' : 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } });

function scripted(responses) {
  const queue = [...responses]; const calls = [];
  return {
    calls,
    async send(req) {
      calls.push(JSON.parse(JSON.stringify(req)));
      if (!queue.length) throw new Error('scripted LLM ran out of responses');
      return queue.shift();
    },
  };
}

module.exports = { anthropic, scripted, text, toolUse, reply };
