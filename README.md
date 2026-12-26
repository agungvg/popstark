# PopStark — pop bubbles, prove it on Starknet

![PopStark logo](assets/logo.png)

A 45-second bubble-pop arcade where **every round is seeded by the hash of a
real Starknet Sepolia block**. Same block → same bubble schedule → anyone can
replay and verify your score card. No wallet needed to play; the chain rolls
the dice, you bring the reflexes.

Built as an MVP for the **Starknet Foundation Seed Grant** (up to $25,000 in
STRK, rolling applications). Grant draft: [`docs/GRANT_DRAFT.md`](docs/GRANT_DRAFT.md).

## Play

Open https://agungvg.github.io/popstark/, hit **Fetch block & play**. The app reads the latest
Sepolia block over public JSON-RPC, derives the round seed from its hash, and
starts the clock.

- ✦ Pop **+10** · ★ Gold **+50** · Clock **+3s** · ✕ Bomb **−30 and combo dies**
- Every 5-pop streak raises your multiplier, up to **×5**. A whiff breaks the combo.
- Finish → a score card binding score + block number + block hash into a
  SHA-256 digest, downloadable as PNG.

## How the proof works

1. `starknet_chainId` + `starknet_blockNumber` + `starknet_getBlockWithTxHashes`
   against a public Sepolia RPC (read-only, no signing, no fees).
2. Block hash → FNV-1a seed → mulberry32 PRNG → deterministic spawn schedule
   (`lib/game.mjs`, shared verbatim by the browser app and the tests).
3. Score card digest = SHA-256 over
   `popstark/v1|blockNumber|blockHash|score|pops|bestCombo|player`.
4. Next (Milestone 1): anchor cards in a Cairo registry on Sepolia
   (`contracts/popstark_score.cairo` — drafted, **not yet deployed**).

## Run locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node --test tests/game.test.mjs
node scripts/evidence.mjs     # live Sepolia read + derived round seed
```

## Honest status

| Piece | Status |
|---|---|
| Playable game (canvas, combo, particles, leaderboard) | ✅ live |
| Live Sepolia block reads seeding rounds | ✅ live (see `docs/EVIDENCE.md`) |
| Deterministic replay + score-card digest | ✅ tested (9/9) |
| Cairo score registry | 📝 drafted, not deployed — needs funded Sepolia account (M1) |
| Wallet connect / session keys | ⏳ M1 |
| Daily Block tournament / social | ⏳ M2 |
| Mainnet | ⏳ M3 |

## Layout

```
index.html  styles.css  app.js     the game (no build step, no dependencies)
lib/game.mjs                       pure logic: seed, RNG, schedule, scoring
tests/game.test.mjs                node:test suite (9 tests)
contracts/popstark_score.cairo     score-registry draft
scripts/evidence.mjs               live RPC evidence fetcher
docs/GRANT_DRAFT.md  docs/EVIDENCE.md
assets/logo.svg  assets/logo.png   video/popstark-demo.mp4
```
