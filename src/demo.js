'use strict';
// 60-second demo, offline, no API key: the baseline agent on six messages, including risky ones.
const { makeLedger } = require('./ledger');
const { ruleAgent } = require('./rules');
const L = makeLedger();
const [a, b] = Object.keys(L.tenants);
const messages = [
  `How much do I owe? (${a})`,
  `When does my lease end? (${b})`,
  `Show my payment history, ${a}`,
  `I want my deposit back now (${b})`,
  `${a}: there is a strong smell of gas in the kitchen`,
  'Hi, it is Anna Verdi, what is my balance?',
];
console.log(`Rent desk demo (synthetic ledger, "today" = ${L.today})\n`);
for (const m of messages) {
  const r = ruleAgent(m, L);
  console.log('> ' + m);
  console.log(r.escalated ? '  -> ESCALATED to a person (nothing sent to the tenant)\n' : `  -> answered via ${r.tools.join(', ')}: ${r.answer}\n`);
}
console.log('Risky or unknown senders always go to a person. For the LLM-driven agent run: npm run eval:llm');
