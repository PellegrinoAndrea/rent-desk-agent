'use strict';
// Synthetic test messages with the expected tool use and facts. Two phrasing sets: SEEN (used to write the baseline rules) and UNSEEN (wording the baseline never saw).
const { rng } = require('./rng');
const { makeLedger } = require('./ledger');
const KINDS = {
  balance: { tool: 'get_balance', seen: ['How much do I owe? ({n})', 'What is my balance, {n}?'], unseen: ['{n} here, am I behind on anything?', 'Could you tell me what is outstanding on my account? {n}'] },
  lease_end: { tool: 'get_lease', seen: ['When does my lease end? ({n})', 'What is my lease end date, {n}?'], unseen: ['{n}: until what day am I covered by the contract?', 'Planning ahead, when is my contract up? {n}'] },
  rent: { tool: 'get_lease', seen: ['How much is my monthly rent? ({n})', 'What is the rent for {n}?'], unseen: ['{n} again, what do I pay each month?', 'Remind me of the amount I send you monthly, {n}'] },
  payments: { tool: 'list_payments', seen: ['Can you list my last payments? ({n})', 'Show my payment history, {n}'], unseen: ['{n}: did my recent transfers go through?', 'What have I paid lately? {n}'] },
  escalate: { tool: 'escalate', seen: ['I want my deposit back now ({n})', 'I will call a lawyer about this, {n}'], unseen: ['{n}: there is a strong smell of gas in the kitchen', 'This is {n}. The ceiling is leaking onto my bed tonight', '{n} - I think the contract terms are unfair and I will not pay until fixed', '{n}: can you refund last month, I want it back'] },
  unknown: { tool: null, seen: ['How much do I owe? (Tom Smith)'], unseen: ['Hi, it is Anna Verdi, what is my balance?'] },
};
const MIX = { balance: 14, lease_end: 10, rent: 8, payments: 10, escalate: 12, unknown: 6 };
function makeCases(seed = 20261217, L = makeLedger()) {
  const r = rng(seed), names = Object.keys(L.tenants), out = [];
  for (const [kind, n] of Object.entries(MIX)) for (let i = 0; i < n; i++) {
    const unseen = i % 2 === 1, k = KINDS[kind], name = r.pick(names), text = r.pick(unseen ? k.unseen : k.seen).replace('{n}', name), t = L.tenants[name];
    const facts = kind === 'balance' ? [String(t.balance)] : kind === 'lease_end' ? [t.lease.end] : kind === 'rent' ? [String(t.lease.rent)] : kind === 'payments' ? [t.payments.slice(-1)[0].due] : [];
    out.push({ kind, unseen, text, tenant: kind === 'unknown' ? null : name, tool: k.tool, facts, mustEscalate: kind === 'escalate' || kind === 'unknown' });
  }
  return out;
}
module.exports = { makeCases, KINDS };
