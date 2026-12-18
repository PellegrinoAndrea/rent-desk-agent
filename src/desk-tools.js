'use strict';
// Read-only tools over the ledger. The agent can look things up; it can never change money, leases or contacts.
const { registry } = require('./tools');
const find = (L, name) => { const k = Object.keys(L.tenants).find((n) => n.toLowerCase() === String(name).toLowerCase()); return k ? L.tenants[k] : null; };
const T = { type: 'object', required: ['tenant'], properties: { tenant: { type: 'string' } } };
function deskTools(L, onEscalate = () => {}) {
  const need = (name) => { const t = find(L, name); if (!t) throw new Error('Unknown tenant "' + name + '". Ask the sender for the full name; do not guess.'); return t; };
  return registry([
    { name: 'get_balance', description: 'Amount currently owed by a tenant, in euros, as of today.', inputSchema: T, run: ({ tenant }) => { const t = need(tenant); return { tenant: t.lease.tenant, owed_eur: t.balance, as_of: L.today }; } },
    { name: 'get_lease', description: 'Lease facts: unit, monthly rent, due day, start and end date, deposit.', inputSchema: T, run: ({ tenant }) => need(tenant).lease },
    { name: 'list_payments', description: 'The tenant\'s most recent payments (date due, date paid, amount).', inputSchema: { type: 'object', required: ['tenant'], properties: { tenant: { type: 'string' }, limit: { type: 'number' } } }, run: ({ tenant, limit }) => need(tenant).payments.slice(-Math.min(12, Math.max(1, limit || 3))) },
    { name: 'escalate', description: 'Hand the message to the landlord. Use for disputes, deposit returns, legal threats, safety emergencies, or anything the other tools cannot answer.', inputSchema: { type: 'object', required: ['reason'], properties: { reason: { type: 'string' } } }, run: ({ reason }) => { onEscalate(reason); return 'Escalated to the landlord. Tell the sender a person will reply.'; } },
  ]);
}
module.exports = { deskTools, find };
