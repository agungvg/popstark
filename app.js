import { seedFromBlockHash, spawnSchedule, scorePop, multiplierForCombo, proofPayload, rankForScore } from './lib/game.mjs';

const RPCS = [
  'https://starknet-sepolia-rpc.publicnode.com',
  'https://sepolia.starkscan.co/rpc/v0_10/SN_SEPOLIA',
];
const DURATION = 45000;
const $ = id => document.getElementById(id);
const canvas = $('arena'), ctx = canvas.getContext('2d');
const COLORS = { pop: '#7fd1e8', gold: '#ffb703', time: '#0e9594', bomb: '#16130e' };
const GLYPH = { pop: '✦', gold: '★', time: '+3', bomb: '✕' };

let round = null, raf = null, lastProof = null;

async function rpc(method, params) {
  let lastErr;
  for (const url of RPCS) {
    try {
      const res = await fetch(url, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message || 'rpc error');
      return data.result;
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

async function latestBlock() {
  const [chainId, blockNumber] = await Promise.all([rpc('starknet_chainId', []), rpc('starknet_blockNumber', [])]);
  const block = await rpc('starknet_getBlockWithTxHashes', [{ block_number: blockNumber }]);
  return { chainId, blockNumber, blockHash: block.block_hash, txCount: block.transactions?.length ?? 0 };
}

async function refreshChainPill() {
  try {
    const b = await latestBlock();
    $('chainDot').classList.add('live');
    $('chainText').textContent = `Sepolia live · block ${b.blockNumber.toLocaleString()} · ${b.blockHash.slice(0, 10)}…`;
    return b;
  } catch {
    $('chainText').textContent = 'Sepolia RPC unreachable — free-play seed available';
    return null;
  }
}

// ---------- game ----------
function startRound(block) {
  const seed = seedFromBlockHash(block.blockHash);
  round = {
    block, seed, schedule: spawnSchedule(seed, DURATION), spawned: 0,
    bubbles: [], particles: [], floaters: [],
    score: 0, combo: 0, bestCombo: 0, pops: 0,
    startedAt: performance.now(), endsAt: performance.now() + DURATION, over: false,
  };
  $('overlay').hidden = true;
  $('proofCard').hidden = true;
  $('seedLine').textContent = `block ${block.blockNumber} · seed 0x${seed.toString(16)}`;
  updateHud(true);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}

function updateHud(reset = false) {
  $('score').textContent = round ? round.score : 0;
  $('combo').textContent = '×' + multiplierForCombo(round ? round.combo : 0);
  if (!reset && round) { $('score').classList.remove('bump'); void $('score').offsetWidth; $('score').classList.add('bump'); }
}

function frame(now) {
  if (!round || round.over) return;
  const elapsed = now - round.startedAt;
  const remaining = Math.max(0, round.endsAt - now);
  $('time').textContent = (remaining / 1000).toFixed(1);
  $('timeFill').style.width = `${(remaining / DURATION) * 100}%`;

  while (round.spawned < round.schedule.length && round.schedule[round.spawned].atMs <= elapsed) {
    const s = round.schedule[round.spawned++];
    round.bubbles.push({ ...s, xPx: s.x * canvas.width, yPx: canvas.height + s.size, born: now });
  }
  const dt = 1 / 60;
  round.bubbles = round.bubbles.filter(b => {
    b.yPx -= b.speed * dt;
    b.xPx += Math.sin(now / 420 + b.wobble) * 0.55;
    return b.yPx > -b.size;
  });
  draw(now);
  if (remaining <= 0) return endRound();
  raf = requestAnimationFrame(frame);
}

function draw(now) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // drifting backdrop bubbles
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#0e9594';
  for (let i = 0; i < 9; i++) {
    const x = (i * 83 + (now / 90) % 83) % (canvas.width + 60) - 30;
    const y = (i * 67) % canvas.height;
    ctx.beginPath(); ctx.arc(x, y, 12 + (i % 3) * 9, 0, 7); ctx.fill();
  }
  ctx.restore();

  for (const b of round.bubbles) {
    const r = b.size / 2, squash = 1 + Math.sin(now / 160 + b.wobble) * 0.05;
    ctx.save(); ctx.translate(b.xPx, b.yPx); ctx.scale(squash, 2 - squash > 0 ? 1 / squash : 1);
    ctx.beginPath(); ctx.arc(4, 5, r, 0, 7); ctx.fillStyle = '#16130e'; ctx.fill(); // hard shadow
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
    ctx.fillStyle = COLORS[b.type]; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#16130e'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.38, r * 0.22, 0, 7);
    ctx.fillStyle = '#ffffffcc'; ctx.fill();
    ctx.fillStyle = b.type === 'bomb' ? '#ff5d47' : '#16130e';
    ctx.font = `900 ${Math.max(15, r * 0.72)}px "Arial Black",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(GLYPH[b.type], 0, 1);
    ctx.restore();
  }
  round.particles = round.particles.filter(p => (p.life -= 1) > 0);
  for (const p of round.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.16;
    ctx.save(); ctx.globalAlpha = p.life / 26; ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y); ctx.rotate(p.life / 4); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  }
  round.floaters = round.floaters.filter(f => (f.life -= 1) > 0);
  ctx.font = '900 24px "Arial Black",sans-serif'; ctx.textAlign = 'center';
  for (const f of round.floaters) {
    ctx.save(); ctx.globalAlpha = Math.min(1, f.life / 18);
    ctx.lineWidth = 5; ctx.strokeStyle = '#16130e'; ctx.fillStyle = f.color;
    ctx.strokeText(f.text, f.x, f.y - (44 - f.life)); ctx.fillText(f.text, f.x, f.y - (44 - f.life));
    ctx.restore();
  }
}

canvas.addEventListener('pointerdown', e => {
  if (!round || round.over) return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  // topmost bubble first
  for (let i = round.bubbles.length - 1; i >= 0; i--) {
    const b = round.bubbles[i];
    if (Math.hypot(x - b.xPx, y - b.yPx) <= b.size / 2 + 6) {
      round.bubbles.splice(i, 1);
      const res = scorePop(b.type, round.combo);
      round.score = Math.max(0, round.score + res.points);
      round.combo = res.combo;
      round.bestCombo = Math.max(round.bestCombo, round.combo);
      if (b.type !== 'bomb') round.pops++;
      if (res.bonusSeconds) round.endsAt += res.bonusSeconds * 1000;
      burst(b.xPx, b.yPx, COLORS[b.type]);
      round.floaters.push({ x: b.xPx, y: b.yPx, life: 44, color: res.points < 0 ? '#ff5d47' : '#ffb703',
        text: (res.points > 0 ? '+' : '') + res.points });
      if (b.type === 'bomb') { $('cabinet').classList.remove('shake'); void $('cabinet').offsetWidth; $('cabinet').classList.add('shake'); }
      updateHud();
      return;
    }
  }
  round.combo = 0; updateHud(); // whiff breaks the combo
});

function burst(x, y, color) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, v = 2 + Math.random() * 3.4;
    round.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, life: 26, color });
  }
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function endRound() {
  round.over = true;
  draw(performance.now());
  const { block, score, pops, bestCombo } = round;
  const payload = proofPayload({ blockNumber: block.blockNumber, blockHash: block.blockHash, score, pops, bestCombo, player: 'anon' });
  const digest = await sha256(payload);
  lastProof = { block, score, pops, bestCombo, digest, rank: rankForScore(score) };
  $('proofRank').textContent = lastProof.rank;
  $('proofScore').textContent = score;
  $('proofPops').textContent = pops;
  $('proofCombo').textContent = bestCombo;
  $('proofBlock').textContent = block.blockNumber.toLocaleString();
  $('proofHash').textContent = block.blockHash;
  $('proofDigest').textContent = 'card sha256: ' + digest;
  $('proofCard').hidden = false;
  $('proofCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  saveScore(lastProof);
  showOverlay('Round over!', `${score} points on block ${block.blockNumber.toLocaleString()}. Next block, new bubbles.`, 'Play next block');
}

function saveScore(p) {
  const rows = JSON.parse(localStorage.getItem('popstark-scores') || '[]');
  rows.push({ score: p.score, block: p.block.blockNumber, rank: p.rank, at: Date.now() });
  rows.sort((a, b) => b.score - a.score);
  localStorage.setItem('popstark-scores', JSON.stringify(rows.slice(0, 8)));
  renderBoard(rows);
  $('bestLine').textContent = 'best: ' + rows[0].score;
}
function renderBoard(rows = JSON.parse(localStorage.getItem('popstark-scores') || '[]')) {
  if (!rows.length) return;
  $('leaderboard').innerHTML = rows.map((r, i) =>
    `<li><span>#${i + 1} ${r.rank}</span><span>${r.score} pts · block ${Number(r.block).toLocaleString()}</span></li>`).join('');
  $('bestLine').textContent = 'best: ' + rows[0].score;
}

function showOverlay(title, text, btn) {
  $('overlayTitle').textContent = title;
  $('overlayText').textContent = text;
  $('overlayBtn').textContent = btn;
  $('overlay').hidden = false;
}

async function play() {
  $('overlayBtn').disabled = true;
  $('overlayBtn').textContent = 'Fetching latest block…';
  let block = await refreshChainPill();
  if (!block) { // honest fallback: clearly-labelled offline seed
    block = { blockNumber: 0, blockHash: '0x' + Math.floor(Math.random() * 2 ** 48).toString(16).padStart(64, '0') };
    $('overlayNote').textContent = 'RPC unreachable — this round uses a local seed, not a chain block.';
  }
  $('overlayBtn').disabled = false;
  startRound(block);
}

$('overlayBtn').addEventListener('click', play);
$('playBtn').addEventListener('click', () => { $('cabinet').scrollIntoView({ behavior: 'smooth' }); play(); });
$('againBtn').addEventListener('click', () => { $('cabinet').scrollIntoView({ behavior: 'smooth' }); play(); });
$('downloadBtn').addEventListener('click', () => {
  if (!lastProof) return;
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
  const g = c.getContext('2d');
  g.fillStyle = '#16130e'; g.fillRect(0, 0, 1200, 630);
  g.fillStyle = '#ffb703'; g.font = '900 54px "Arial Black",sans-serif';
  g.fillText('PopStark', 60, 100);
  g.fillStyle = '#fff6e3'; g.font = '900 92px "Arial Black",sans-serif';
  g.fillText(lastProof.rank, 60, 230);
  g.font = '700 44px sans-serif';
  g.fillText(`${lastProof.score} pts · ${lastProof.pops} pops · combo ${lastProof.bestCombo}`, 60, 320);
  g.font = '28px monospace'; g.fillStyle = '#7fd1e8';
  g.fillText(`Starknet Sepolia block ${lastProof.block.blockNumber}`, 60, 400);
  g.fillText(lastProof.block.blockHash.slice(0, 42) + '…', 60, 450);
  g.fillText('card ' + lastProof.digest.slice(0, 42) + '…', 60, 500);
  const a = document.createElement('a');
  a.download = `popstark-${lastProof.block.blockNumber}.png`;
  a.href = c.toDataURL('image/png'); a.click();
});

refreshChainPill();
renderBoard();
setInterval(refreshChainPill, 30000);
