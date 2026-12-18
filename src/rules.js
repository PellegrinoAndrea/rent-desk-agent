'use strict';
// Baseline agent WITHOUT an LLM: keywords -> tool -> template answer. Anything it does not recognise goes to a person.
const { deskTools, find } = require('./desk-tools');
const { grounded } = require('./ground');
const ESC = /deposit|lawyer|evict|refund|gas|fire|flood|unfair|legal|sue/i;
const RULES = [[/owe|balance/i, 'get_balance'], [/lease end|end date/i, 'get_lease'], [/monthly rent|rent for/i, 'get_lease'], [/payments|payment history/i, 'list_payments']];
function ruleAgent(text, L) {
  const tenant = Object.keys(L.tenants).find((n) => text.includes(n));
  const tools = []; const escalated = () => ({ escalated: true, tools, answer: '' });
  if (ESC.test(text) || !tenant) return escalated();
  const rule = RULES.find(([re]) => re.test(text)); if (!rule) return escalated();
  const t = find(L, tenant); let answer;
  tools.push(rule[1]);
  if (rule[1] === 'get_balance') answer = `${tenant}, you currently owe ${t.balance} euros (as of ${L.today}).`;
  else if (rule[1] === 'get_lease') answer = /rent/i.test(text) ? `Your monthly rent is ${t.lease.rent} euros.` : `Your lease ends on ${t.lease.end}.`;
  else answer = 'Your last payments: ' + t.payments.slice(-3).map((p) => `${p.due}: ${p.amount} euros`).join('; ') + '.';
  const g = grounded(answer, [JSON.stringify(t.lease), JSON.stringify(t.payments), String(t.balance), L.today]);
  return g.ok ? { escalated: false, tools, answer } : escalated();
}
module.exports = { ruleAgent };
