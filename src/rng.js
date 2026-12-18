// Seeded RNG (mulberry32): same seed = same dataset, so results are reproducible.
function rng(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.shuffle = (arr) => { const o = arr.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  return next;
}
module.exports = { rng };
