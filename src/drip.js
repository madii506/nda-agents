// a withdrawal, split: random pieces that add up exactly, at random times across a window.
// the console runs the plan for real; the home page draws it. the kit has the same function.
const R = () => { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; };
export const MIN_PIECE = 1_000_000n; // 0.001 SOL
export function planDrip(lamports, pieces = 5, hours = 6, now = Date.now()) {
  const total = BigInt(lamports), n = Math.max(2, Math.min(12, pieces | 0)), win = Math.max(1, +hours || 1) * 3600e3;
  if (total < MIN_PIECE * BigInt(n)) throw new Error(`too little to split ${n} ways: at least ${Number(MIN_PIECE * BigInt(n)) / 1e9} SOL`);
  // sizes: random weights, rounded to 0.00001 SOL, never under the minimum; the last piece takes what's left, so the sum is exact
  const w = Array.from({ length: n }, () => 0.35 + R() * 1.3), sw = w.reduce((a, b) => a + b, 0), STEP = 10_000n;
  const amts = []; let left = total;
  for (let i = 0; i < n - 1; i++) {
    let a = BigInt(Math.floor(Number(total) * w[i] / sw)) / STEP * STEP;
    const keep = MIN_PIECE * BigInt(n - 1 - i);
    if (a < MIN_PIECE) a = MIN_PIECE; if (left - a < keep) a = left - keep;
    amts.push(a); left -= a;
  }
  amts.push(left);
  for (let i = amts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [amts[i], amts[j]] = [amts[j], amts[i]]; }
  // times: one per slice of the window, at a random point inside it, so no two land together and the first is a few minutes out
  const slot = win / n;
  return amts.map((a, i) => ({ at: now + Math.round(slot * i + slot * (0.15 + R() * 0.7)), lamports: a }));
}
export const solStr = l => { const s = (Number(l) / 1e9).toFixed(9).replace(/0+$/, '').replace(/\.$/, ''); return s || '0'; };
export const inWords = ms => { const m = Math.max(0, Math.round(ms / 60000)); if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); };
