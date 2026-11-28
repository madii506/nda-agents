// what one transaction shows to anyone: who signed, the fee, every public balance change. Ring internals stay ciphertext.
const L = require('./_lib');
module.exports = async (req, res) => {
  const sig = new URL(req.url, 'http://x').searchParams.get('sig') || '';
  if (!/^[1-9A-HJ-NP-Za-km-z]{60,90}$/.test(sig)) return L.send(res, 400, { error: 'that is not a transaction signature' });
  let tx = null, last = null;
  for (const v of [1, 0]) {
    try { tx = await L.rpc('getTransaction', [sig, { encoding: 'jsonParsed', maxSupportedTransactionVersion: v, commitment: 'confirmed' }]); if (tx) break; }
    catch (e) { last = e; }
  }
  if (!tx) return L.send(res, last ? 502 : 404, { error: last ? 'the RPC could not read this transaction: ' + String(last.message || last).slice(0, 160) : 'not found yet, try again in a few seconds' });
  try {
    const m = tx.meta || {}, msg = (tx.transaction && tx.transaction.message) || {};
    const keys = (msg.accountKeys || []).map(k => (typeof k === 'string' ? { pubkey: k } : k));
    const signers = keys.filter(k => k.signer).map(k => String(k.pubkey));
    const sol = keys.map((k, i) => ({ account: String(k.pubkey), lamports: (m.postBalances && m.postBalances[i] || 0) - (m.preBalances && m.preBalances[i] || 0) })).filter(x => x.lamports !== 0);
    const tok = new Map();
    for (const [arr, sign] of [[m.preTokenBalances || [], -1], [m.postTokenBalances || [], 1]]) for (const b of arr) {
      const k = b.accountIndex + ':' + b.mint, cur = tok.get(k) || { owner: b.owner || null, mint: b.mint, decimals: b.uiTokenAmount.decimals, raw: 0n };
      cur.raw += BigInt(b.uiTokenAmount.amount) * BigInt(sign); tok.set(k, cur);
    }
    const tokens = [...tok.values()].filter(t => t.raw !== 0n).map(t => ({ owner: t.owner, mint: t.mint, amount: Number(t.raw) / 10 ** t.decimals }));
    const programs = [...new Set((msg.instructions || []).map(ix => String(ix.programId || (keys[ix.programIdIndex] || {}).pubkey)))];
    L.send(res, 200, { sig, slot: tx.slot, blockTime: tx.blockTime, ok: !m.err, fee: m.fee, cu: m.computeUnitsConsumed ?? null, version: tx.version ?? 'legacy', signers, accounts: keys.length, programs, ring: programs.includes(L.RING), sol, tokens }, 'public, max-age=300, s-maxage=600');
  } catch (e) { L.send(res, 502, { error: 'could not read that transaction: ' + String(e.message || e).slice(0, 160) }); }
};
