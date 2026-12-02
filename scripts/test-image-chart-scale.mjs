import assert from 'node:assert/strict';
import {
  containedImageRect,
  createImageChartAdapter,
  defaultImagePriceRange,
} from '../src/lib/imageChartScale.js';
import { createPositionAt } from '../src/lib/positionProjectionTool.js';

const rect = containedImageRect(1000, 500, 2000, 1000);
assert.equal(rect.width, 1000);
assert.equal(rect.height, 500);
assert.equal(rect.left, 0);
assert.equal(rect.top, 0);

const nas = defaultImagePriceRange('NAS100');
const adapter = createImageChartAdapter({
  ...rect,
  priceHigh: nas.priceHigh,
  priceLow: nas.priceLow,
  t0: 1000,
  t1: 2000,
});
const midY = adapter.series.priceToCoordinate((nas.priceHigh + nas.priceLow) / 2);
assert.ok(Math.abs(midY - 250) < 1);
const midP = adapter.series.coordinateToPrice(250);
assert.ok(Math.abs(midP - (nas.priceHigh + nas.priceLow) / 2) < 1);

const long = createPositionAt({
  side: 'long',
  time: 1500,
  entry: 27222.4,
  symbol: 'NAS100',
  timeframe: '15m',
  balance: 100_000,
  riskPercent: 1,
});
const short = createPositionAt({
  side: 'short',
  time: 1500,
  entry: 27222.4,
  symbol: 'NAS100',
  timeframe: '15m',
  balance: 100_000,
  riskPercent: 1,
});
assert.ok(long.coordinates.target > long.coordinates.entry);
assert.ok(long.coordinates.stop < long.coordinates.entry);
assert.ok(short.coordinates.target < short.coordinates.entry);
assert.ok(short.coordinates.stop > short.coordinates.entry);

console.log('image chart scale ok');
