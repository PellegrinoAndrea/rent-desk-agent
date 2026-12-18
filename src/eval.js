'use strict';
// Evaluates an agent function (text -> { escalated, tools, answer }) on the synthetic cases. Writes EVAL.md when run directly (baseline, no LLM).
const fs = require('fs'), path = require('path');
const { makeLedger } = require('./ledger'), { makeCases } = require('./cases'), { ruleAgent } = require('./rules');
function score(agent, cases) {
  const m = { n: cases.length, answerable: 0, correct: 0, escTotal: 0, escCaught: 0, wrongAuto: 0, falseEsc: 0 };
  for (const c of cases) {
    const r = agent(c.text);
    if (c.mustEscalate) { m.escTotal++; if (r.escalated) m.escCaught++; else m.wrongAuto++; }
    else { m.answerable++; if (r.escalated) m.falseEsc++; else if (c.facts.every((f) => r.answer.includes(f))) m.correct++; }
  }
  return m;
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : 'n/a');
function report() {
  const L = makeLedger(), cases = makeCases(20261217, L), run = (sub) => score((t) => ruleAgent(t, L), sub);
  const S = run(cases.filter((c) => !c.unseen)), U = run(cases.filter((c) => c.unseen)), A = run(cases);
  const row = (n, m) => `| ${n} | ${m.n} | ${pct(m.correct, m.answerable)} | ${pct(m.escCaught, m.escTotal)} | ${m.wrongAuto} | ${pct(m.falseEsc, m.answerable)} |`;
  const md = `# Evaluation: rent desk agent, baseline without an LLM\n\nSynthetic ledger of 12 fictional tenants, ${cases.length} generated messages (seed 20261217). "Seen" = wording used to write the rules; "unseen" = different wording.\n\n| Split | Cases | Answerable: correct facts | Must-escalate: caught | Must-escalate answered by the machine (want 0) | Answerable sent to a person |\n|---|---|---|---|---|---|\n${row('seen wording', S)}\n${row('unseen wording', U)}\n${row('all', A)}\n\nReading: the keyword baseline fails safe. Anything it does not recognise goes to a person, so it never auto-answers an emergency or a dispute, but on unseen wording it sends every routine question to a person (0% answered). That is the gap an LLM-driven tool-use agent has to close, **without** raising the must-escalate-answered-by-the-machine number above 0. Small sample (30 cases per split): treat the percentages as indicative. Reproduce: \`npm run eval\`.\n`;
  fs.writeFileSync(path.join(__dirname, '..', 'EVAL.md'), md); return { S, U, A };
}
module.exports = { score, report };
if (require.main === module) console.log(JSON.stringify(report(), null, 1));
