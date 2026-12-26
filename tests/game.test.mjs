import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  seedFromBlockHash, makeRng, spawnSchedule, pickType,
  multiplierForCombo, scorePop, proofPayload, rankForScore,
} from '../lib/game.mjs';

// Real Starknet Sepolia block read 2026-12-26 (see docs/EVIDENCE.md)
const BLOCK_HASH = '0x327752333d94d27fef92474ed6e70e2bf2a9cd31d9eaecfa78bb23c90e25f31';

test('seed is deterministic for a real block hash', () => {
  assert.equal(seedFromBlockHash(BLOCK_HASH), seedFromBlockHash(BLOCK_HASH));
  assert.notEqual(seedFromBlockHash(BLOCK_HASH), seedFromBlockHash('0x66f057b514affa6293638331459ebd2b8746d1e67ee5aa2a1bbfad7ac0b27fc'));
});

test('seed rejects malformed hashes', () => {
  assert.throws(() => seedFromBlockHash('not-a-hash'), TypeError);
  assert.throws(() => seedFromBlockHash(123), TypeError);
});

test('rng is reproducible and in [0,1)', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

test('spawn schedule is replayable from the same seed (verifiable round)', () => {
  const seed = seedFromBlockHash(BLOCK_HASH);
  assert.deepEqual(spawnSchedule(seed), spawnSchedule(seed));
  const s = spawnSchedule(seed);
  assert.ok(s.length > 60, `expected a busy round, got ${s.length} spawns`);
  for (const b of s) {
    assert.ok(b.x >= 0.06 && b.x <= 0.94);
    assert.ok(['pop', 'gold', 'time', 'bomb'].includes(b.type));
    assert.ok(b.atMs < 45000);
  }
  // difficulty ramp: second half spawns denser than first half
  const first = s.filter(b => b.atMs < 22500).length;
  const second = s.filter(b => b.atMs >= 22500).length;
  assert.ok(second > first, `${second} !> ${first}`);
});

test('different blocks produce different rounds', () => {
  assert.notDeepEqual(spawnSchedule(1), spawnSchedule(2));
});

test('bubble type distribution roughly matches weights', () => {
  const rng = makeRng(7);
  const counts = { pop: 0, gold: 0, time: 0, bomb: 0 };
  for (let i = 0; i < 20000; i++) counts[pickType(rng())]++;
  assert.ok(counts.pop / 20000 > 0.68 && counts.pop / 20000 < 0.76);
  assert.ok(counts.bomb / 20000 > 0.07 && counts.bomb / 20000 < 0.13);
});

test('combo multiplier tiers cap at x5', () => {
  assert.equal(multiplierForCombo(0), 1);
  assert.equal(multiplierForCombo(5), 2);
  assert.equal(multiplierForCombo(19), 4);
  assert.equal(multiplierForCombo(100), 5);
  assert.throws(() => multiplierForCombo(-1), RangeError);
});

test('scoring: gold scales with combo, bomb resets it, time adds seconds', () => {
  assert.deepEqual(scorePop('gold', 10), { points: 150, combo: 11, bonusSeconds: 0 });
  assert.deepEqual(scorePop('bomb', 12), { points: -30, combo: 0, bonusSeconds: 0 });
  assert.deepEqual(scorePop('time', 0), { points: 5, combo: 1, bonusSeconds: 3 });
  assert.throws(() => scorePop('nope', 0), TypeError);
});

test('proof payload is canonical and rank ladder works', () => {
  assert.equal(
    proofPayload({ blockNumber: 20197370, blockHash: BLOCK_HASH.toUpperCase().replace('0X', '0x'), score: 900, pops: 40, bestCombo: 15, player: 'lyso' }),
    `popstark/v1|20197370|${BLOCK_HASH}|900|40|15|lyso`,
  );
  assert.equal(rankForScore(1600), 'STARK LEGEND');
  assert.equal(rankForScore(0), 'BUBBLE CURIOUS');
});
