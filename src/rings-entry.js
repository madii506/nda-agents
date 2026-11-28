// nda in the browser: an agent whose key lives in this tab (Solana Privacy Rings, @heliuslabs/zolana).
// Its 32-byte seed is its Solana signer and the root of its private keys. It signs its own transactions here;
// the site relays the ring's indexer and prover (CORS) and adds the site's Helius key on the server.
import { LocalKeys, ShieldedKeypair, SigningKey, Wallet, initializePoseidon, syncWallet, getPrivateTokenBalances, buildDepositTransaction, buildRegistrationTransaction, buildTransferTransaction, buildWithdrawalTransaction } from '@heliuslabs/zolana';
import { ZolanaClient, SignedTeePolicy } from '@heliuslabs/zolana/client';
import { approveIntent } from '@heliuslabs/zolana/wallet';
import { address, getBase64EncodedWireTransaction } from '@solana/kit';

const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const b58 = bytes => { let n = 0n; for (const b of bytes) n = n * 256n + BigInt(b); let s = ''; while (n > 0n) { s = A[Number(n % 58n)] + s; n /= 58n; } for (const b of bytes) { if (b === 0) s = '1' + s; else break; } return s; };
let client = null, sk = null, kp = null, keys = null, wallet = null, me = null, priv = null;
let HOSTS = {};
const relay = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  let u; try { u = new URL(url, location.href); } catch (e) { return fetch(input, init); }
  const k = HOSTS[u.host]; if (!k) return fetch(input, init);
  if (typeof input !== 'string' && !(input instanceof URL)) { init = { method: input.method, headers: input.headers, body: input.method === 'GET' || input.method === 'HEAD' ? undefined : await input.arrayBuffer(), signal: input.signal, ...init }; }
  const h = new Headers(init.headers || {}); const ct = h.get('content-type'); if (ct) h.set('x-hx-ct', ct); if (init.body != null) h.set('content-type', 'application/octet-stream');
  return fetch('/api/hx?h=' + k + '&p=' + encodeURIComponent(u.pathname.replace(/^\/+/, '') + u.search), { ...init, headers: h });
};
export function setup(cfg) {
  HOSTS = {}; try { HOSTS[new URL(cfg.indexerUrl).host] = 'ix'; HOSTS[new URL(cfg.proverUrl).host] = 'pv'; } catch (e) { }
  HOSTS['d3gbdb0egjwcw9.cloudfront.net'] = 'tp';
  client = new ZolanaClient({ solanaRpcUrl: new URL('/api/rpc', location.origin).href, indexerUrl: cfg.indexerUrl, proverUrl: cfg.proverUrl, proverTee: SignedTeePolicy.forNetwork(cfg.network || 'mainnet'), fetch: relay });
}
export async function checkProver() { const t0 = performance.now(); await client.attestProver(); return Math.round(performance.now() - t0); }

/** load an agent from its 32-byte seed: its Solana address and its private address, derived here */
export async function load(seed) {
  await initializePoseidon();
  sk = SigningKey.fromEd25519Bytes(seed);
  kp = ShieldedKeypair.fromKeypair(sk);
  const sa = kp.shieldedAddress();
  me = String(sa.solanaAddress()); priv = b58(sa.toBytes());
  keys = LocalKeys.fromKeypair(kp, client.proofService);
  wallet = new Wallet({ identity: sa });
  return { address: me, privateAddress: priv };
}
export function forget() { try { sk && sk.destroy(); } catch (e) { } sk = kp = keys = wallet = me = priv = null; }

// the agent signs its own transactions: an Ed25519 signature over the message, in the slot kit compiled for it
const sign = tx => getBase64EncodedWireTransaction({ ...tx, signatures: { ...tx.signatures, [me]: sk.sign(tx.messageBytes) } });

// rules, checked in the SDK's approval hook before a proof is made (the console also checks them up front)
let RULE = { max: null, day: null, allow: [] }, spent = 0n, spentDay = '';
export function setRules({ max, day, allow }) { RULE = { max: max == null ? null : BigInt(max), day: day == null ? null : BigInt(day), allow: allow || [] }; }
const today = () => new Date().toISOString().slice(0, 10);
export function precheck(to, amount) {
  if (today() !== spentDay) { spentDay = today(); spent = 0n; }
  if (to && RULE.allow.length && !RULE.allow.includes(to)) throw new Error(`rule: ${to.slice(0, 6)}… is not on this agent's list`);
  if (RULE.max != null && amount > RULE.max) throw new Error(`rule: over the ${Number(RULE.max) / 1e9} SOL cap per payment`);
  if (RULE.day != null && spent + amount > RULE.day) throw new Error(`rule: that would take today to ${Number(spent + amount) / 1e9} SOL, over the ${Number(RULE.day) / 1e9} SOL daily cap`);
}
const approve = async ({ intent }) => { if (intent.kind === 'transfer' || intent.kind === 'withdrawal') precheck(null, intent.amount); return approveIntent(intent); };
export function spentNow(amount) { spent += BigInt(amount); }

export async function register() { const tx = await buildRegistrationTransaction({ client, owner: address(me), address: kp.shieldedAddress() }); return tx ? sign(tx) : null; }
export async function shield(lamports) { return sign(await buildDepositTransaction({ client, feePayer: address(me), recipient: kp.shieldedAddress(), amount: BigInt(lamports) })); }
export async function pay(to, lamports) { return sign(await buildTransferTransaction({ client, wallet, keys, feePayer: address(me), recipient: address(to), amount: BigInt(lamports), approve })); }
export async function withdraw(to, lamports) { return sign(await buildWithdrawalTransaction({ client, wallet, keys, feePayer: address(me), recipient: address(to), amount: BigInt(lamports), approve })); }
export async function sync(slot) { await syncWallet({ client, wallet, keys, ...(slot ? { config: { requireSlot: BigInt(slot) } } : {}) }); return balances(); }
export function balances() { return wallet ? getPrivateTokenBalances(wallet).map(b => ({ mint: String(b.mint), amount: b.amount.toString() })) : []; }
