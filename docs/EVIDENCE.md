# Evidence — live Starknet Sepolia reads

Fetched 2026-12-26 via `node scripts/evidence.mjs` (read-only JSON-RPC,
no wallet, no signing, no fees). Raw output: `docs/evidence-live.json`.

| Check | Result |
|---|---|
| RPC | `https://starknet-sepolia-rpc.publicnode.com` |
| `starknet_chainId` | `0x534e5f5345504f4c4941` = SN_SEPOLIA ✔ |
| `starknet_blockNumber` | 20,197,406 |
| Block hash | `0x32621f0cf6b62555cd58a267f57b6b1888e922739397077f1193c776a528659` |
| Block status | `ACCEPTED_ON_L2`, Starknet v0.14.4, 2 txs |
| Derived round seed | `0xf3df0722` |
| Round spawns from that seed | 84 bubbles over 45 s |

Earlier same-session read: block 20,197,370,
hash `0x327752333d94d27fef92474ed6e70e2bf2a9cd31d9eaecfa78bb23c90e25f31`
(used as the fixed fixture in `tests/game.test.mjs`).

## Tests

`node --test tests/game.test.mjs` → **9/9 pass**: seed determinism on a real
block hash, malformed-hash rejection, RNG reproducibility, replayable spawn
schedule + difficulty ramp, cross-block divergence, bubble distribution,
combo tiers, scoring rules, proof payload canonicalisation.

## What is NOT proven yet (honest gaps)

- Cairo registry is drafted only — not compiled with Scarb, not deployed.
  Deployment needs a funded Sepolia account + signing, which is Milestone 1
  work after grant approval (deliberately not done pre-application).
- No wallet connect yet (Argent/Braavos + session keys = M1).
- Leaderboard is local-device only until the registry + indexer land (M1–M2).
- Anti-cheat today = deterministic schedule + digest; a determined player can
  still fake a local score, which is exactly why anchoring + replay checks
  are M1, not a claim made now.
