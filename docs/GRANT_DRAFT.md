# Starknet Foundation Seed Grant — application draft (PopStark)

> Status: DRAFT for Lyso's review. NOT submitted. Submission = Airtable form
> linked from the Seed Grants page; KYC/KYB + agreement only if approved.
> Program facts verified 2026-12-26 on the official page: up to $25,000 in
> STRK, non-dilutive, early-stage MVP/PoC, any industry built on Starknet,
> mature live products ineligible, rolling year-round review (~1 month),
> judged on impact / innovation / milestones / community / team / Starknet
> alignment, 3-month plan + post-grant check-in, private review.

## Ask

**$20,000 in STRK** over 3 months (of the $25,000 maximum).

## One-liner

PopStark is a 45-second bubble-pop arcade where every round is seeded by a
real Starknet block hash — a consumer game that turns Starknet's
account abstraction and cheap proofs into a daily habit: play free, anchor
your score card on-chain in one tap, challenge friends on the same block.

## Problem / opportunity

Starknet's consumer funnel still starts with a wallet, a seed phrase, and a
fee decision. PopStark inverts it: the first session needs no wallet at all
(the chain only supplies public randomness), and the first on-chain action —
anchoring a score card you already earned — is a reward, not a chore.
Session keys + sponsored fees make that anchor feel like a mobile game,
while the deterministic block-seeded schedule makes every score publicly
replayable. That is a shareable, cheat-resistant casual game loop native to
Starknet rather than ported from EVM.

## MVP today (proof, not promises)

- Playable game live at the demo URL (canvas arcade, combo system, local
  leaderboard, downloadable score-card PNG).
- Live Starknet Sepolia reads seeding every round
  (`starknet_chainId` / `starknet_blockNumber` /
  `starknet_getBlockWithTxHashes`, public RPC, read-only).
- Deterministic replay: seed → schedule derivation in one shared module,
  covered by a 9-test suite including a real block-hash fixture.
- Cairo score-registry drafted (`contracts/popstark_score.cairo`),
  anti-replay by (player, block), digest-only storage.
- Honest gaps: registry not yet deployed, no wallet connect yet, leaderboard
  local only. Those are Milestone 1, not hidden.

## 3-month plan & milestones

### M1 — Anchor it (weeks 1–4) · $7,000
- Compile + deploy Cairo registry on Sepolia; publish class hash + address.
- Argent/Braavos connect; session-key score submission (one tap, scoped).
- Replay-verification service: re-derive schedule, check digest before anchor.
- **Done when:** a stranger can play, connect, anchor a card on Sepolia, and
  a third party can verify it from the block hash alone.

### M2 — Make it social (weeks 5–8) · $7,000
- Daily Block tournament: one seed per day for everyone, global leaderboard
  from registry events (indexer), streaks, friend-challenge links.
- Share cards (OG images), weekly community tournament + public updates.
- **Done when:** 500 anchored cards, 100 daily players on tournament days,
  leaderboard live from on-chain events.

### M3 — Mainnet beta (weeks 9–12) · $6,000
- Mainnet registry deployment; sponsored first-anchor fees (paymaster).
- Tournament kit for communities (custom Daily Block rooms), metrics page.
- Security pass on registry + session-key scope; open-source everything.
- **Done when:** mainnet beta public, 2,000 anchored cards, post-grant
  check-in report published.

## Budget breakdown ($20,000)

| Item | Amount |
|---|---|
| Development (game, Cairo, indexer) — 3 months | $13,500 |
| Design / art / sound polish | $2,000 |
| Infrastructure (RPC, indexer, hosting, paymaster float) | $1,500 |
| Community tournaments & prizes (STRK) | $2,000 |
| Security review (registry) | $1,000 |

## Ecosystem fit

- Uses Starknet-native strengths: account abstraction (session keys),
  paymaster-sponsored fees, cheap anchoring, public block randomness.
- Builds on existing tools: Starknet JSON-RPC, Cairo, Argent/Braavos.
- Contribution back: open-source deterministic-round + score-anchor pattern
  any casual game can reuse; tournament kit for communities.

## Team

Solo builder (Agung Permana / Lyso), shipping consumer + on-chain MVPs
across hackathons and grant programs; this MVP was built end-to-end
(game, tests, Cairo draft, live testnet integration) before applying.
[Lyso: add links — GitHub, X, prior Starknet/hackathon participation.
Community involvement is an explicit judging criterion and currently our
weakest line: be honest, list any Starknet community/hackathon activity,
and commit to the weekly public updates in M2.]

## Links

- Demo: https://agungvg.github.io/popstark/
- Repo: https://github.com/agungvg/popstark
- Video: video/popstark-demo.mp4 (in repo)
- Evidence: docs/EVIDENCE.md

## Risks & mitigations

- **Score faking** → deterministic schedule + server replay check before
  anchoring; registry stores digest + block, anyone can re-verify.
- **Fee friction** → sponsored first anchor; session keys thereafter.
- **Retention** → Daily Block ritual + streaks + friend challenges, not
  token incentives.
