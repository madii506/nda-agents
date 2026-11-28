// nda: a private wallet for an agent, on Solana Privacy Rings (@heliuslabs/zolana).
//
// The agent's own 32-byte Ed25519 seed is two things at once: its Solana signer (it pays its own fees) and
// the root of its shielded keys (the SDK derives them deterministically from that seed). Nothing here sends
// the seed anywhere. Proof inputs go, encrypted, to the ring's prover after it attests to its enclave.
//
// Every private spend passes the agent's rules first: the SDK hands each payment's intent to an approval hook
// before anything is proved, and nda refuses there if a payment breaks a cap or the allow list.
import {
  LocalKeys, ShieldedKeypair, SigningKey, Wallet, SOL_MINT, SPL_TOKEN_2022_PROGRAM_ID,
  buildDepositTransaction, buildMultiTransferTransaction, buildRegistrationTransaction, buildTransferTransaction,
  buildWithdrawalTransaction, getPrivateTokenBalances, getPrivateTransactions, initializePoseidon, syncWallet,
} from '@heliuslabs/zolana';
import { SignedTeePolicy, ZolanaClient } from '@heliuslabs/zolana/client';
import { approveIntent } from '@heliuslabs/zolana/wallet';
import { getUserRecordAddress } from '@heliuslabs/zolana/addresses';
import { address, createKeyPairSignerFromPrivateKeyBytes, getBase64EncodedWireTransaction, getSignatureFromTransaction, signTransactionWithSigners } from '@solana/kit';

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const LAMPORTS = 1_000_000_000n;
const HELIUS_HOST = 'mainnet.helius-rpc.com';

export function b58encode(bytes) {
  let n = 0n; for (const b of bytes) n = n * 256n + BigInt(b);
  let s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; }
  for (const b of bytes) { if (b === 0) s = '1' + s; else break; }
  return s;
}
export function b58decode(str) {
  let n = 0n; for (const c of str) { const i = B58.indexOf(c); if (i < 0) throw new Error('not base58'); n = n * 58n + BigInt(i); }
  const out = []; while (n > 0n) { out.unshift(Number(n % 256n)); n /= 256n; }
  for (const c of str) { if (c === '1') out.unshift(0); else break; }
  return new Uint8Array(out);
}

/** Reads a key in any common form: base58 (32-byte seed or 64-byte secret key), hex, or a Solana CLI JSON array. */
export function parseSeed(input) {
  if (input instanceof Uint8Array) return input.length === 64 ? input.slice(0, 32) : input;
  const s = String(input || '').trim();
  if (!s) throw new Error('nda needs the agent key (NDA_AGENT_KEY)');
  let bytes;
  if (s.startsWith('[')) bytes = Uint8Array.from(JSON.parse(s));
  else if (/^[0-9a-fA-F]{64}$|^[0-9a-fA-F]{128}$/.test(s)) bytes = Uint8Array.from(s.match(/../g).map(h => parseInt(h, 16)));
  else bytes = b58decode(s);
  if (bytes.length === 64) bytes = bytes.slice(0, 32);
  if (bytes.length !== 32) throw new Error('the agent key must be a 32-byte seed or a 64-byte secret key');
  return bytes;
}

/** "0.05" SOL → 50_000_000n lamports, without floating point. */
export function sol(v) {
  const [a, b = ''] = String(v).trim().split('.');
  if (!/^\d+$/.test(a || '0') || !/^\d*$/.test(b)) throw new Error('not an amount: ' + v);
  return BigInt(a || '0') * LAMPORTS + BigInt((b + '000000000').slice(0, 9));
}

function shieldedString(sa) { return b58encode(sa.toBytes()); }

// A Helius RPC URL that carries the key also serves the ring's indexer and prover: the SDK resolves both to
// https://mainnet.helius-rpc.com/v1/spr?api-key=… by itself. Name your own indexerUrl / proverUrl to override.
export function makeClient({ heliusApiKey, rpcUrl, indexerUrl, proverUrl, network = 'mainnet', priorityFeeLamports } = {}) {
  const solanaRpcUrl = rpcUrl || (heliusApiKey ? `https://${HELIUS_HOST}/?api-key=${encodeURIComponent(heliusApiKey)}` : null);
  if (!solanaRpcUrl) throw new Error('nda needs HELIUS_API_KEY (or rpcUrl, indexerUrl and proverUrl)');
  return new ZolanaClient({
    solanaRpcUrl,
    ...(indexerUrl ? { indexerUrl } : {}),
    ...(proverUrl ? { proverUrl } : {}),
    ...(priorityFeeLamports != null ? { priorityFeeLamports: BigInt(priorityFeeLamports) } : {}),
    proverTee: SignedTeePolicy.forNetwork(network),
  });
}

/**
 * Spend rules, checked inside the SDK's approval hook before a proof is made.
 *   maxPerPay: { [mint]: bigint }   largest single payment or withdrawal per asset (SOL under SOL_MINT)
 *   daily:     { [mint]: bigint }   total per asset per UTC day
 *   allow:     string[]             the only Solana addresses it may pay or withdraw to (empty: anyone)
 */
export function makeRules(r = {}) {
  const maxPerPay = { ...(r.maxPerPay || {}) }, daily = { ...(r.daily || {}) };
  if (r.maxPerPaySol != null) maxPerPay[SOL_MINT] = sol(r.maxPerPaySol);
  if (r.dailySol != null) daily[SOL_MINT] = sol(r.dailySol);
  const allow = new Set((r.allow || []).filter(Boolean));
  const spent = new Map(); // `${day}:${mint}` → bigint
  const day = () => new Date().toISOString().slice(0, 10);
  return {
    describe: () => ({
      maxPerPay: Object.fromEntries(Object.entries(maxPerPay).map(([k, v]) => [k, v.toString()])),
      daily: Object.fromEntries(Object.entries(daily).map(([k, v]) => [k, v.toString()])),
      allow: [...allow],
    }),
    checkRecipient(to) { if (allow.size && !allow.has(String(to))) throw new Error(`nda rule: ${to} is not on this agent's allow list`); },
    /** the same caps, checked up front without reserving, so a payment over a rule fails before any network call */
    precheck(mint, amount) {
      const m = String(mint), now = spent.get(`${day()}:${m}`) || 0n;
      if (maxPerPay[m] != null && amount > maxPerPay[m]) throw new Error(`nda rule: ${amount} is over the per-payment cap of ${maxPerPay[m]} for ${m}`);
      if (daily[m] != null && now + amount > daily[m]) throw new Error(`nda rule: this would take today's spend for ${m} to ${now + amount}, over the daily cap of ${daily[m]}`);
    },
    reserve(mint, amount) {
      const m = String(mint), k = `${day()}:${m}`;
      if (maxPerPay[m] != null && amount > maxPerPay[m]) throw new Error(`nda rule: ${amount} is over the per-payment cap of ${maxPerPay[m]} for ${m}`);
      const now = spent.get(k) || 0n;
      if (daily[m] != null && now + amount > daily[m]) throw new Error(`nda rule: this would take today's spend for ${m} to ${now + amount}, over the daily cap of ${daily[m]}`);
      spent.set(k, now + amount);
      return () => spent.set(k, (spent.get(k) || 0n) - amount); // release, if the transaction never lands
    },
    spentToday(mint = SOL_MINT) { return (spent.get(`${day()}:${mint}`) || 0n).toString(); },
  };
}

export async function createAgent({ seed, heliusApiKey, rpcUrl, indexerUrl, proverUrl, network, priorityFeeLamports, rules } = {}) {
  await initializePoseidon();
  const secret = parseSeed(seed);
  const signer = await createKeyPairSignerFromPrivateKeyBytes(secret);
  const keypair = ShieldedKeypair.fromKeypair(SigningKey.fromEd25519Bytes(secret));
  const privateAddress = shieldedString(keypair.shieldedAddress());
  let client = null; const C = () => client || (client = makeClient({ heliusApiKey, rpcUrl, indexerUrl, proverUrl, network, priorityFeeLamports }));
  let keys = null; const K = () => keys || (keys = LocalKeys.fromKeypair(keypair, C().proofService));
  const wallet = new Wallet({ identity: keypair.shieldedAddress() });
  const R = rules && rules.reserve ? rules : makeRules(rules);
  let pending = null; // release callback for the spend the approval hook reserved

  const approve = async ({ intent }) => {
    if (intent.kind === 'transfer' || intent.kind === 'withdrawal') pending = R.reserve(intent.asset, intent.amount);
    else if (intent.kind === 'multiTransfer') pending = R.reserve(intent.asset, intent.payments.reduce((s, p) => s + p.amount, 0n));
    return approveIntent(intent);
  };

  async function submit(tx) {
    const signed = await signTransactionWithSigners([signer], tx);
    const signature = getSignatureFromTransaction(signed);
    await C().solanaRpc.sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: 'base64', preflightCommitment: 'confirmed' }).send();
    const slot = await C().confirmTransaction(signature);
    return { signature: String(signature), slot: slot != null ? String(slot) : null };
  }
  async function spend(build) {
    pending = null;
    try {
      const tx = await build();
      const out = await submit(tx);
      pending = null;
      await syncWallet({ client: C(), wallet, keys: K(), config: { requireSlot: BigInt(out.slot) } }).catch(() => { });
      return out;
    } catch (e) { if (pending) pending(); pending = null; throw e; }
  }
  const assetOf = mint => (!mint || mint === 'SOL' || mint === SOL_MINT ? undefined : address(mint));
  const amountOf = p => (p.sol != null ? sol(p.sol) : BigInt(p.amount));

  return {
    address: String(signer.address),
    privateAddress,
    rules: R,
    /** has this agent published its private address on the ring's registry? */
    async registered() {
      const rec = await getUserRecordAddress(signer.address);
      const r = await C().solanaRpc.getAccountInfo(address(String(rec)), { encoding: 'base64', dataSlice: { offset: 0, length: 0 } }).send();
      return !!(r && r.value);
    },
    /** SOL the agent holds in public, which also pays its fees */
    async publicLamports() { return (await C().solanaRpc.getBalance(signer.address).send()).value.toString(); },
    /** one public transaction so other agents can pay it privately; a no-op if it already did */
    async register() {
      const tx = await buildRegistrationTransaction({ client: C(), owner: signer.address, address: keypair.shieldedAddress() });
      if (!tx) return { already: true };
      return submit(tx);
    },
    /** public → private: SOL ({ sol }) or a token ({ mint, amount, tokenAccount, token2022 }) */
    async shield(p) {
      const q = { client: C(), feePayer: signer.address, recipient: keypair.shieldedAddress(), amount: amountOf(p) };
      if (assetOf(p.mint)) { q.asset = assetOf(p.mint); q.splTokenAccount = address(p.tokenAccount); if (p.token2022) q.splTokenProgram = SPL_TOKEN_2022_PROGRAM_ID; }
      const out = await submit(await buildDepositTransaction(q));
      await syncWallet({ client: C(), wallet, keys: K(), config: { requireSlot: BigInt(out.slot) } }).catch(() => { });
      return out;
    },
    /** a private payment to another registered wallet: the coin and the amount are hidden, both wallets show */
    async pay(p) {
      R.checkRecipient(p.to); R.precheck(p.mint && p.mint !== 'SOL' ? p.mint : SOL_MINT, amountOf(p));
      return spend(() => buildTransferTransaction({ client: C(), wallet, keys: K(), feePayer: signer.address, recipient: address(p.to), amount: amountOf(p), asset: assetOf(p.mint), approve }));
    },
    /** up to fifteen private payments of one coin in one transaction */
    async payMany({ payments, mint }) {
      payments.forEach(p => R.checkRecipient(p.to)); R.precheck(mint && mint !== 'SOL' ? mint : SOL_MINT, payments.reduce((s, p) => s + amountOf(p), 0n));
      return spend(() => buildMultiTransferTransaction({ client: C(), wallet, keys: K(), feePayer: signer.address, payments: payments.map(p => ({ recipient: address(p.to), amount: amountOf(p) })), asset: assetOf(mint), approve }));
    },
    /** private → public, to any wallet: the amount and the recipient show */
    async withdraw(p) {
      R.checkRecipient(p.to); R.precheck(p.mint && p.mint !== 'SOL' ? p.mint : SOL_MINT, amountOf(p));
      return spend(() => buildWithdrawalTransaction({ client: C(), wallet, keys: K(), feePayer: signer.address, recipient: address(p.to), amount: amountOf(p), asset: assetOf(p.mint), ...(p.token2022 ? { splTokenProgram: SPL_TOKEN_2022_PROGRAM_ID } : {}), approve }));
    },
    /** read the ring with this agent's keys, then return what it holds privately */
    async sync() { await syncWallet({ client: C(), wallet, keys: K() }); return this.balances(); },
    balances() { return getPrivateTokenBalances(wallet).map(b => ({ mint: String(b.mint), amount: b.amount.toString() })); },
    history() { return getPrivateTransactions(wallet); },
  };
}

/** An SDK error as one readable line: its code, its message and whatever caused it. */
export function explain(e) {
  const parts = []; let x = e, n = 0;
  while (x && n++ < 5) { const t = [x.code, x.message].filter(Boolean).join(': '); if (t && !parts.includes(t)) parts.push(t); if (x.details) parts.push(JSON.stringify(x.details, (k, v) => typeof v === 'bigint' ? v.toString() : v)); x = x.cause; }
  return parts.join(' ← ') || String(e);
}

/** Rules from environment variables, as the MCP server reads them. */
export function rulesFromEnv(env = process.env) {
  return {
    maxPerPaySol: env.NDA_MAX_PER_PAY || null,
    dailySol: env.NDA_DAILY_CAP || null,
    allow: (env.NDA_ALLOW || '').split(',').map(s => s.trim()).filter(Boolean),
  };
}

/** A withdrawal split into random pieces at random times, so what comes out doesn't line up with what went in.
 *  Give it `sol` (a string like '0.5') or `lamports`, 2 to 12 `pieces` and a window in `hours`. It sends nothing:
 *  it returns [{ atMs, at, sol, lamports }] sorted by time, and the amounts add up exactly. */
export function planDrip({ sol, lamports, pieces = 5, hours = 6, now = Date.now() } = {}) {
  const R = () => { const u = new Uint32Array(1); globalThis.crypto.getRandomValues(u); return u[0] / 4294967296; };
  let total = lamports != null ? BigInt(lamports) : null;
  if (total == null) { const [a, b = ''] = String(sol ?? '').trim().split('.'); if (!/^\d+$/.test(a || '0') || !/^\d*$/.test(b)) throw new Error('planDrip needs sol, like "0.5"'); total = BigInt(a || '0') * 1_000_000_000n + BigInt((b + '000000000').slice(0, 9)); }
  const n = Math.max(2, Math.min(12, pieces | 0)), win = Math.max(1, +hours || 1) * 3600e3, MIN = 1_000_000n, STEP = 10_000n;
  if (total < MIN * BigInt(n)) throw new Error(`too little to split ${n} ways: at least ${Number(MIN * BigInt(n)) / 1e9} SOL`);
  const w = Array.from({ length: n }, () => 0.35 + R() * 1.3), sw = w.reduce((x, y) => x + y, 0), amts = []; let left = total;
  for (let i = 0; i < n - 1; i++) { let a = BigInt(Math.floor(Number(total) * w[i] / sw)) / STEP * STEP; const keep = MIN * BigInt(n - 1 - i); if (a < MIN) a = MIN; if (left - a < keep) a = left - keep; amts.push(a); left -= a; }
  amts.push(left);
  for (let i = amts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [amts[i], amts[j]] = [amts[j], amts[i]]; }
  const slot = win / n;
  return amts.map((a, i) => { const atMs = now + Math.round(slot * i + slot * (0.15 + R() * 0.7)); return { atMs, at: new Date(atMs).toISOString(), sol: (Number(a) / 1e9).toString(), lamports: a.toString() }; });
}
