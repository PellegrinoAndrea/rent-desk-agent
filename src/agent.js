'use strict';
// The whole agent: call the model, run the tools it asks for, send the results back, repeat until it answers or a limit is hit.
// Guardrails built in: maxSteps, maxToolCalls, token budget, per-tool errors returned to the model (not thrown), and an approval hook.

async function runAgent({ llm, tools, system, task, maxSteps = 8, maxToolCalls = 12, tokenBudget = 20000, approve = null, onEvent = () => {} }) {
  const messages = [{ role: 'user', content: task }];
  const trace = []; let toolCalls = 0, tokens = 0;
  for (let step = 1; step <= maxSteps; step++) {
    const res = await llm.send({ system, messages, tools: tools.list() });
    tokens += (res.usage.input_tokens || 0) + (res.usage.output_tokens || 0);
    messages.push({ role: 'assistant', content: res.content });
    const uses = res.content.filter(b => b.type === 'tool_use');
    if (!uses.length) {
      const answer = res.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
      return { status: 'done', answer, steps: step, toolCalls, tokens, trace, messages };
    }
    if (tokens > tokenBudget) return { status: 'budget_exceeded', answer: '', steps: step, toolCalls, tokens, trace, messages };
    const results = [];
    for (const u of uses) {
      if (++toolCalls > maxToolCalls) return { status: 'too_many_tool_calls', answer: '', steps: step, toolCalls, tokens, trace, messages };
      let r;
      if (approve && !(await approve(u.name, u.input))) r = { ok: false, content: 'The user declined this action.' };
      else r = await tools.call(u.name, u.input, { step });
      trace.push({ step, tool: u.name, input: u.input, ok: r.ok, output: r.content.slice(0, 500) });
      onEvent({ type: 'tool', step, name: u.name, ok: r.ok });
      results.push({ type: 'tool_result', tool_use_id: u.id, content: r.content, ...(r.ok ? {} : { is_error: true }) });
    }
    messages.push({ role: 'user', content: results });
  }
  return { status: 'max_steps', answer: '', steps: maxSteps, toolCalls, tokens, trace, messages };
}

module.exports = { runAgent };
