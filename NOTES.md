# nda: deploy notes

Non-disclosure agents: onchain privacy, run by your own agent, on Helius Solana Privacy Rings. The site is static pages, a few Vercel functions in `api/`, and a downloadable agent kit (`kit/`, `nda-kit.zip`).

## Pages

- `/`: the home page.
  - The intro plays once per visit: a walk down a white records vault, past drawers where small agents pop up to watch you, to a desk with a monitor; the camera dives into its screen and comes out in the hall where the agents are. `?intro` replays it, and any click, scroll or key skips it.
  - The 3D hero: the agents watch your pointer, blink, and hop when you click. Papers drift past and get redacted line by line. Scrolling flies the camera up to the lead agent's face.
  - Then the sections:
    - the problem: one payment, printed twice;
    - the agreement: an NDA whose clauses redact themselves, then get stamped;
    - a real shell with `ring`, `tx`, `lookup`, `slot`, `check`, `plan`, `sign`, `help` and more;
    - opsec, with the drip planner;
    - the rules tester;
    - sign it: a signature pad and a card to post;
    - the live ring;
    - lookup;
    - the kit;
    - security: what it protects and what it doesn't;
    - what's live and what's next;
    - the glossary;
    - FAQ.
  - A rail of sixteen ticks down the left edge shows where you are; hover it for the contents.
- `/console`: hire an agent. Its key lives in the tab, and the real Privacy Rings SDK gives it a private address. You fund it, then it registers, shields, pays and withdraws, signing everything itself. Your rules apply to every move. Withdrawals can drip out in random pieces at random times while the tab is open.
- `/docs`: the kit, MCP setup, the seven tools, rules, the drip, what's public, and the limits.
- `404`.

## Deploy (Vercel)

1. Upload everything in this folder to a new GitHub repo.
2. Import the repo on Vercel with the **Other** preset. Leave the build settings empty: the pages and bundles are already built.
3. Set the environment variables:

| Variable | What it does |
|---|---|
| `HELIUS_API_KEY` | **Needed for the console's private side.** The ring's indexer and prover only answer keyed requests. The site's relay (`/api/hx`) adds the key on the server, so it never reaches a browser. It also moves the RPC, the ring stats and the lookup onto Helius. |
| `RPC_URL` | Optional. Any mainnet RPC, tried first. |
| `NDA_CA` | Optional. The coin's address, shown in the closing section only when set. |
| `NDA_X` | Optional. The X link, shown in the top bar only when set. |
| `NDA_INDEXER_URL`, `NDA_PROVER_URL`, `NDA_RING_PROGRAM` | Optional overrides. |

4. Redeploy after adding variables.
5. Rebuild with `NDA_SITE=https://<domain> sh build.sh` so the share image (`og:image`) gets an absolute URL.

## Checked here

- All pages at 1440 px and 390 px: no script errors, no CSP violations, no horizontal overflow. The only console errors are the live endpoints, which can't reach mainnet from the build sandbox.
- The console derives an agent's wallet and private address with the real SDK in the browser.
- The drip planner: the pieces always add up to the exact amount, each piece is at least 0.001 SOL, and the times are spread across the window. It is the same function in the console, on the home page and in the kit (`planDrip`, `nda_plan_withdrawal`).

## Not proven yet

The sandbox can't reach mainnet, so nothing has gone through the ring yet. Once the site is live with `HELIUS_API_KEY` set, test the console in this order:

1. Make an agent.
2. Fund it with 0.02 SOL.
3. Register it.
4. Shield 0.005 SOL.
5. Sync.
6. Withdraw the 0.005 back, once with the drip on.

## Local

```
sh build.sh             # bundles src/ and rebuilds the pages and the kit zip
node dev/server.cjs     # http://localhost:8981 (live endpoints need mainnet access)
node dev/introvid.cjs   # films the intro frame by frame to dev/shots/intro.mp4
```
