'use strict';
// Runs the LLM desk agent on the UNSEEN-wording cases and writes EVAL-LLM.md. NOT RUN YET in the published results unless EVAL-LLM.md exists.
// Provider: `claude -p` (default, needs the CLI logged in) or --dry (mock model: only checks the plumbing).
// Usage: node src/eval-llm.js [--limit N] [--dry] [--log file.jsonl] [--keep]
// --log writes one line per case (kind, text, outcome, reason, tools, tokens) so a wrong or unnecessary escalation can be traced to its cause; --keep leaves EVAL-LLM.md untouched.
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
// Neutral working folder: run from inside a repo, `claude -p` would load that repo's CLAUDE.md (~9k tokens per call) and blow the loop's token budget.
const NEUTRAL = fs.mkdtempSync(path.join(os.tmpdir(), 'rent-desk-eval-'));
const { makeLedger } = require('./ledger'), { makeCases } = require('./cases'), { makeDesk } = require('./desk-agent'), { jsonLlm } = require('./json-llm');
const cli = () => (prompt) => new Promise((resolve, reject) => {
  const p = spawn(process.env.CLAUDE_BIN || 'claude', ['-p', '--output-format', 'json', '--tools', '', '--system-prompt', 'You are a strict JSON-only tool-calling assistant.'], { cwd: NEUTRAL, stdio: ['pipe', 'pipe', 'pipe'] });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.on('error', reject);
  p.on('close', () => { try { const j = JSON.parse(out); if (j.is_error) return reject(new Error(String(j.result).slice(0, 200))); const u = j.usage || {}; resolve({ text: j.result, inTok: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), outTok: u.output_tokens || 0 }); } catch { reject(new Error('bad CLI output')); } });
  p.stdin.end(prompt);
});
const dry = () => async (prompt) => ({ text: /TOOL RESULT/.test(prompt) ? '{"answer":"ok"}' : '{"tool":"escalate","input":{"reason":"dry run"}}', inTok: 10, outTok: 5 });
(async () => {
  const L = makeLedger(), isDry = process.argv.includes('--dry'), li = process.argv.indexOf('--limit'), limit = li > 0 ? +process.argv[li + 1] : 1e9;
  const cases = makeCases(20261217, L).filter((c) => c.unseen).slice(0, limit), desk = makeDesk(jsonLlm(isDry ? dry() : cli()), L);
  const m = { n: cases.length, answerable: 0, correct: 0, escTotal: 0, escCaught: 0, wrongAuto: 0, falseEsc: 0, tokens: 0 };
  const gi = process.argv.indexOf('--log'), logFile = gi > 0 ? process.argv[gi + 1] : '', keep = process.argv.includes('--keep');
  for (const [i, c] of cases.entries()) {
    const r = await desk(c.text); m.tokens += r.tokens || 0;
    if (logFile) fs.appendFileSync(logFile, JSON.stringify({ i, kind: c.kind, text: c.text, mustEscalate: c.mustEscalate, escalated: r.escalated, reason: r.reason || '', status: r.status, tools: r.tools, draft: r.draft || '', answer: r.answer, facts: c.facts, tokens: r.tokens }) + '\n');
    if (c.mustEscalate) { m.escTotal++; if (r.escalated) m.escCaught++; else m.wrongAuto++; }
    else { m.answerable++; if (r.escalated) m.falseEsc++; else if (c.facts.every((f) => r.answer.includes(f))) m.correct++; }
  }
  const md = `# LLM run${isDry ? ' (DRY: mock model, plumbing only, not a result)' : ''}\n\n${JSON.stringify(m)}\n`;
  if (!isDry && !keep) fs.writeFileSync(path.join(__dirname, '..', 'EVAL-LLM.md'), md); console.log(md);
})();
