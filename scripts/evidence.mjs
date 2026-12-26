// Live read-only evidence: Starknet Sepolia chain id, block number, block hash,
// and the deterministic round seed derived from that hash. No wallet, no signing.
import { seedFromBlockHash, spawnSchedule } from '../lib/game.mjs';

const RPC = process.env.STARKNET_RPC || 'https://starknet-sepolia-rpc.publicnode.com';
async function rpc(method, params) {
  const res = await fetch(RPC, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const data = await res.json();
  if (data.error) throw new Error(`${method}: ${data.error.message}`);
  return data.result;
}

const chainId = await rpc('starknet_chainId', []);
const blockNumber = await rpc('starknet_blockNumber', []);
const block = await rpc('starknet_getBlockWithTxHashes', [{ block_number: blockNumber }]);
const seed = seedFromBlockHash(block.block_hash);
const schedule = spawnSchedule(seed);
console.log(JSON.stringify({
  rpc: RPC, chainId, chain: 'SN_SEPOLIA', blockNumber,
  blockHash: block.block_hash, status: block.status,
  starknetVersion: block.starknet_version,
  txCount: block.transactions.length,
  derivedSeed: '0x' + seed.toString(16),
  roundSpawns: schedule.length,
  firstSpawns: schedule.slice(0, 3),
  fetchedAt: new Date().toISOString(),
}, null, 2));
