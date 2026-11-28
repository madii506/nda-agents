#!/usr/bin/env node
// nda MCP server: gives any MCP agent (Claude Desktop, Claude Code, Cursor and others) a private wallet on
// Solana Privacy Rings. It runs on your machine, over stdio. The agent's key never leaves this process.
//
//   NDA_AGENT_KEY    the agent's key: a 32-byte seed or 64-byte secret key (base58, hex or a Solana CLI JSON array)
//   HELIUS_API_KEY   your Helius key (Solana RPC + the ring's indexer and prover)
//   NDA_MAX_PER_PAY  optional: the most SOL one payment or withdrawal may move, e.g. 0.05
//   NDA_DAILY_CAP    optional: the most SOL it may pay out per UTC day, e.g. 0.5
//   NDA_ALLOW        optional: comma-separated Solana addresses, the only ones it may pay or withdraw to
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createAgent, explain, rulesFromEnv, planDrip } from './nda.mjs';

const agent = await createAgent({
  seed: process.env.NDA_AGENT_KEY,
  heliusApiKey: process.env.HELIUS_API_KEY,
  rpcUrl: process.env.NDA_RPC_URL || undefined,
  indexerUrl: process.env.NDA_INDEXER_URL || undefined,
  proverUrl: process.env.NDA_PROVER_URL || undefined,
  rules: rulesFromEnv(),
});

const SOLSCAN = s => `https://solscan.io/tx/${s}`;
const text = o => ({ content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o, null, 2) }] });
const fail = e => ({ isError: true, content: [{ type: 'text', text: explain(e) }] });
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(what + ' did not answer in time')), ms))]);
const lamportsToSol = l => (Number(BigInt(l)) / 1e9).toString();
const solAmount = z.string().regex(/^\d+(\.\d{1,9})?$/, 'an amount of SOL, like 0.05');
const wallet = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, 'a Solana address');

const server = new McpServer({ name: 'nda', version: '0.1.0' });

server.registerTool('nda_whoami', {
  title: 'who am I',
  description: "This agent's public Solana address, its private address on the ring, whether it is registered, the SOL it holds in public (which pays its fees) and its spend rules.",
  inputSchema: {},
}, async () => {
  const out = { address: agent.address, privateAddress: agent.privateAddress, rules: agent.rules.describe(), spentTodayLamports: agent.rules.spentToday() };
  try { out.registered = await withTimeout(agent.registered(), 15000, 'the RPC'); } catch (e) { out.registered = 'unknown: ' + e.message; }
  try { out.publicSol = lamportsToSol(await withTimeout(agent.publicLamports(), 15000, 'the RPC')); } catch (e) { out.publicSol = 'unknown: ' + e.message; }
  return text(out);
});

server.registerTool('nda_balance', {
  title: 'private balance',
  description: "Syncs this agent's private wallet with the ring and returns what it holds privately, per mint (SOL is So1111…1112), in base units. Only this agent's keys can read these.",
  inputSchema: {},
}, async () => { try { return text(await withTimeout(agent.sync(), 90000, 'the ring indexer')); } catch (e) { return fail(e); } });

server.registerTool('nda_register', {
  title: 'register',
  description: 'One public transaction that publishes this agent\'s private address, so other wallets can pay it privately. Needs a little SOL for rent and fees. Does nothing if already registered.',
  inputSchema: {},
}, async () => { try { const r = await agent.register(); return text(r.already ? 'already registered' : { ...r, explorer: SOLSCAN(r.signature) }); } catch (e) { return fail(e); } });

server.registerTool('nda_shield', {
  title: 'shield SOL',
  description: 'Moves SOL from this agent\'s public wallet into its private balance. Public: the wallet and the amount going in. Keep some SOL outside to pay fees.',
  inputSchema: { sol: solAmount },
}, async ({ sol }) => { try { const r = await agent.shield({ sol }); return text({ ...r, explorer: SOLSCAN(r.signature) }); } catch (e) { return fail(e); } });

server.registerTool('nda_pay', {
  title: 'pay privately',
  description: 'Pays SOL from the private balance to another registered wallet. Hidden: the coin and the amount. Public: both wallets. Checked against the spend rules before anything is proved.',
  inputSchema: { to: wallet, sol: solAmount },
}, async ({ to, sol }) => { try { const r = await agent.pay({ to, sol }); return text({ ...r, explorer: SOLSCAN(r.signature) }); } catch (e) { return fail(e); } });

server.registerTool('nda_withdraw', {
  title: 'withdraw',
  description: 'Moves SOL from the private balance to any public wallet. Public: the amount and the recipient. Checked against the spend rules first.',
  inputSchema: { to: wallet, sol: solAmount },
}, async ({ to, sol }) => { try { const r = await agent.withdraw({ to, sol }); return text({ ...r, explorer: SOLSCAN(r.signature) }); } catch (e) { return fail(e); } });

server.registerTool('nda_plan_withdrawal', {
  title: 'plan a drip withdrawal',
  description: 'Splits a withdrawal into 2 to 12 pieces of random size at random times across a window, so no single exit matches what went in. It sends nothing: call nda_withdraw for each piece at its time.',
  inputSchema: { sol: solAmount, pieces: z.number().int().min(2).max(12).optional(), hours: z.number().min(1).max(168).optional() },
}, async ({ sol, pieces, hours }) => { try { return text({ plan: planDrip({ sol, pieces, hours }), note: 'send each piece with nda_withdraw at its time. the amounts add up exactly.' }); } catch (e) { return fail(e); } });

await server.connect(new StdioServerTransport());
