// PopStark pure game logic — shared by browser app and node tests.
// A round is fully determined by its seed (derived from a Starknet Sepolia
// block hash), so anyone can replay/verify the spawn schedule.

export function seedFromBlockHash(blockHash) {
  if (typeof blockHash !== 'string' || !/^0x[0-9a-fA-F]+$/.test(blockHash)) {
    throw new TypeError('blockHash must be a 0x-prefixed hex string');
  }
  // FNV-1a over the hash bytes -> uint32 seed
  let h = 0x811c9dc5;
  const hex = blockHash.slice(2).padStart(64, '0');
  for (let i = 0; i < hex.length; i += 2) {
    h ^= parseInt(hex.slice(i, i + 2), 16);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// mulberry32 PRNG — small, deterministic, good enough for spawn scheduling.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const BUBBLE_TYPES = {
  pop:   { points: 10, weight: 0.72, label: 'POP' },
  gold:  { points: 50, weight: 0.10, label: 'GOLD' },
  time:  { points: 5,  weight: 0.08, label: '+3s', bonusSeconds: 3 },
  bomb:  { points: -30, weight: 0.10, label: 'BOMB' },
};

export function pickType(r) {
  let acc = 0;
  for (const [name, cfg] of Object.entries(BUBBLE_TYPES)) {
    acc += cfg.weight;
    if (r < acc) return name;
  }
  return 'pop';
}

// Deterministic spawn schedule for a round: [{atMs, x, size, type, speed}]
export function spawnSchedule(seed, durationMs = 45000) {
  const rng = makeRng(seed);
  const spawns = [];
  let t = 350;
  while (t < durationMs - 600) {
    spawns.push({
      atMs: Math.round(t),
      x: 0.06 + rng() * 0.88,          // fraction of arena width
      size: 44 + Math.round(rng() * 42), // px diameter
      type: pickType(rng()),
      speed: 55 + rng() * 85,          // px/sec upward
      wobble: rng() * Math.PI * 2,
    });
    // spawn interval tightens as the round progresses (difficulty ramp)
    const progress = t / durationMs;
    t += 620 - progress * 330 + rng() * 160;
  }
  return spawns;
}

// Combo multiplier: every 5 consecutive non-bomb pops raises tier, cap x5.
export function multiplierForCombo(combo) {
  if (combo < 0) throw new RangeError('combo must be >= 0');
  return Math.min(5, 1 + Math.floor(combo / 5));
}

export function scorePop(type, combo) {
  const cfg = BUBBLE_TYPES[type];
  if (!cfg) throw new TypeError(`unknown bubble type: ${type}`);
  if (type === 'bomb') return { points: cfg.points, combo: 0, bonusSeconds: 0 };
  return {
    points: cfg.points * multiplierForCombo(combo),
    combo: combo + 1,
    bonusSeconds: cfg.bonusSeconds ?? 0,
  };
}

// Canonical string that gets hashed into the shareable proof card.
export function proofPayload({ blockNumber, blockHash, score, pops, bestCombo, player }) {
  return ['popstark/v1', blockNumber, String(blockHash).toLowerCase(), score, pops, bestCombo, player || 'anon'].join('|');
}

export function rankForScore(score) {
  if (score >= 1500) return 'STARK LEGEND';
  if (score >= 1000) return 'BLOCK BREAKER';
  if (score >= 650) return 'COMBO CAPTAIN';
  if (score >= 350) return 'POP ROOKIE';
  return 'BUBBLE CURIOUS';
}
