'use strict';
// Grounding gate: every number and date in a drafted answer must appear in the tool results of the same run. Anything else is a possible invention -> a person reads it first.
const nums = (s) => (String(s).match(/\d{4}-\d{2}-\d{2}|\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.'));
function grounded(answer, toolOutputs) {
  const src = new Set(toolOutputs.flatMap(nums));
  // dates in the answer may be written as 2027-03-05 only (the tools return ISO dates), so a different format counts as ungrounded on purpose
  const bad = nums(answer).filter((n) => !src.has(n) && !/^[0-9]$/.test(n));
  return { ok: bad.length === 0, ungrounded: bad };
}
module.exports = { grounded, nums };
