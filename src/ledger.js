'use strict';
// Synthetic rent ledger (fictional tenants, seeded). No real data, ever. "Today" is fixed so results are reproducible.
const { rng } = require('./rng');
const TODAY = '2026-12-16';
const NAMES = ['Marta Rossi', 'Luca Bianchi', 'Sara Conti', 'Paolo Greco', 'Elena Fontana', 'Davide Riva', 'Chiara Moretti', 'Andrea Costa', 'Giulia Ferri', 'Matteo Serra', 'Irene Galli', 'Franco Villa'];
const addMonths = (iso, m) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
function makeLedger(seed = 20261216) {
  const r = rng(seed), tenants = {};
  NAMES.forEach((name, i) => {
    const rent = r.pick([420, 480, 520, 560, 640, 700]), start = addMonths('2025-01-05', r.int(0, 10)), due = r.pick([1, 5, 10]);
    const lease = { tenant: name, unit: 'Unit ' + (i + 1) + String.fromCharCode(65 + (i % 3)), rent, dueDay: due, start, end: addMonths(start, r.pick([12, 24, 36])), deposit: rent * 2 };
    const payments = []; let owed = 0;
    for (let m = 0; m < 12; m++) {
      const dueDate = addMonths(start.slice(0, 8) + String(due).padStart(2, '0'), m + 1);
      if (dueDate > TODAY) break;
      const late = r.int(0, 9) === 0, short = r.int(0, 14) === 0, missing = r.int(0, 19) === 0;
      const paid = missing ? 0 : short ? Math.round(rent * 0.6) : rent;
      if (paid) payments.push({ due: dueDate, paid: addMonths(dueDate, 0).slice(0, 8) + String(Math.min(28, due + (late ? r.int(3, 9) : 0))).padStart(2, '0'), amount: paid });
      owed += rent - paid;
    }
    tenants[name] = { lease, payments, balance: owed };
  });
  return { today: TODAY, tenants };
}
module.exports = { makeLedger, TODAY, NAMES };
