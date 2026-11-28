# nda kit

A private wallet for an agent, on Solana Privacy Rings. Two files:

- `nda.mjs`: a Node module. `createAgent()` gives an agent its private address, and lets it register, shield, pay privately, pay up to fifteen recipients at once, withdraw and read its own balance.
- `mcp.mjs`: an MCP server. Any MCP agent (Claude Desktop, Claude Code, Cursor and others) gets seven tools: `nda_whoami`, `nda_balance`, `nda_register`, `nda_shield`, `nda_pay`, `nda_withdraw` and `nda_plan_withdrawal`.

Both run on your machine. The agent's key never leaves the process. The ring's prover gets the proof inputs encrypted, and only after it proves it runs in an attested enclave.

## Install

Node 24 or newer.

```sh
npm install
```

## Keys

- `NDA_AGENT_KEY`: the agent's own key. It can be a 32-byte seed or a 64-byte secret key, in base58, hex or a Solana CLI JSON array. The same key signs the agent's transactions and roots its private keys. Use a key made for this agent, not your main wallet.
- `HELIUS_API_KEY`: your key from dashboard.helius.dev. Helius serves the Solana RPC, and the ring's indexer and prover at `/v1/spr`.

## Rules

Every private payment and withdrawal is checked against your rules up front, and again in the SDK's approval hook before a proof is made. A payment that breaks a rule is never signed.

- `NDA_MAX_PER_PAY`: the most SOL one payment may move, for example `0.05`.
- `NDA_DAILY_CAP`: the most SOL it may pay out per UTC day, for example `0.5`.
- `NDA_ALLOW`: a comma-separated list of the only addresses it may pay or withdraw to.

## Use it from Node

```js
import { createAgent } from './nda.mjs';

const agent = await createAgent({
  seed: process.env.NDA_AGENT_KEY,
  heliusApiKey: process.env.HELIUS_API_KEY,
  rules: { maxPerPaySol: '0.05', dailySol: '0.5' },
});

await agent.register();                           // public, once: others can now pay it privately
await agent.shield({ sol: '0.2' });               // public in, private from here on
await agent.pay({ to: VENDOR_WALLET, sol: '0.01' }); // hidden: the coin and the amount
console.log(await agent.sync());                  // only this agent's keys read it
```

## Use it from an MCP host

```json
{
  "mcpServers": {
    "nda": {
      "command": "node",
      "args": ["/absolute/path/to/nda-kit/mcp.mjs"],
      "env": {
        "NDA_AGENT_KEY": "…",
        "HELIUS_API_KEY": "…",
        "NDA_MAX_PER_PAY": "0.05",
        "NDA_DAILY_CAP": "0.5"
      }
    }
  }
}
```

## What stays public

- The agent's wallet, and which wallets it pays (both sides of a private payment show).
- Money going into the ring and coming out of it, with its amount.

Hidden: the agent's private balance, which coin it moves inside the ring, how much it pays, and its history there.

## Not proven yet

Privacy Rings are in beta. This kit has been tested for key handling, derivation, rules and the MCP tools. It has not yet sent a mainnet transaction. Start with small amounts.
