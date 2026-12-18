'use strict';
// Adapter: any plain text model call (callModel(prompt) -> { text, inTok, outTok }, e.g. `claude -p`) becomes a client for the agent loop.
// Protocol: the model replies with ONE JSON object, either {"tool": "<name>", "input": {...}} or {"answer": "<text>"}. Invalid output is retried once, then becomes an empty answer (the desk sends it to a person).
let n = 0;
function jsonLlm(callModel, { retries = 1 } = {}) {
  return {
    async send({ system, messages, tools }) {
      const hist = messages.map((m) => typeof m.content === 'string' ? 'USER: ' + m.content : m.content.map((b) => b.type === 'text' ? 'ASSISTANT: ' + b.text : b.type === 'tool_use' ? 'ASSISTANT CALLED ' + b.name + ' ' + JSON.stringify(b.input) : 'TOOL RESULT: ' + b.content).join('\n')).join('\n');
      const prompt = system + '\nTools: ' + tools.map((t) => t.name + ' - ' + t.description + ' input ' + JSON.stringify(t.inputSchema.properties)).join('; ')
        + '\nReply with ONE JSON object only: {"tool":"<name>","input":{...}} to call a tool, or {"answer":"<text>"} when done.\n' + hist;
      let inTok = 0, outTok = 0;
      for (let i = 0; i <= retries; i++) {
        const r = await callModel(prompt); inTok += r.inTok || 0; outTok += r.outTok || 0;
        const m = String(r.text || '').match(/\{[\s\S]*\}/); let o = null; try { o = m && JSON.parse(m[0]); } catch { }
        const usage = { input_tokens: inTok, output_tokens: outTok };
        if (o && typeof o.tool === 'string' && o.input && typeof o.input === 'object') return { content: [{ type: 'tool_use', id: 'tu_' + (++n), name: o.tool, input: o.input }], stopReason: 'tool_use', usage };
        if (o && typeof o.answer === 'string') return { content: [{ type: 'text', text: o.answer }], stopReason: 'end_turn', usage };
      }
      return { content: [{ type: 'text', text: '' }], stopReason: 'end_turn', usage: { input_tokens: inTok, output_tokens: outTok } };
    },
  };
}
module.exports = { jsonLlm };
