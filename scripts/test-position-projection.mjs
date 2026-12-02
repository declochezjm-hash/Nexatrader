import assert from 'node:assert/strict';
import {
  computePositionProjectionMetrics,
  createPositionAt,
} from '../src/lib/positionProjectionTool.js';

const built = createPositionAt({
  side: 'long',
  time: 1_730_000_000,
  entry: 27222.4,
  symbol: 'NAS100',
  timeframe: '15m',
  balance: 100_000,
  riskPercent: 1,
});
assert.equal(built.coordinates.entry, 27222.4);
assert.ok(built.coordinates.stop < built.coordinates.entry);
assert.ok(built.coordinates.target > built.coordinates.entry);
assert.ok(built.coordinates.quantity > 0);

const metrics = computePositionProjectionMetrics({
  side: 'long',
  ...built.coordinates,
  symbol: 'NAS100',
  marketPrice: 27302.7,
});
assert.ok(Number(metrics.riskReward) >= 3);
assert.ok(metrics.targetLine.includes('Cible'));
assert.ok(metrics.stopLine.includes('Stop'));
assert.ok(metrics.centerLines.some((l) => l.includes('Ratio Risque/Récompense')));

console.log('position projection ok');