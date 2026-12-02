import assert from 'node:assert/strict';
import {
  parseChartColors,
  serializeChartColors,
  toCandlestickSeriesOptions,
  DEFAULT_CHART_COLORS,
} from '../src/lib/chartAppearance.js';

const parsed = parseChartColors('{"up":"#26A69A","down":"#EF5350"}');
assert.equal(parsed.up, '#26a69a');
assert.equal(parsed.wickUp, '#26a69a');

const series = toCandlestickSeriesOptions({
  up: '#fff',
  down: '#000',
  wickUp: '#ccc',
  wickDown: '#333',
});
assert.equal(series.upColor, '#ffffff');
assert.equal(series.downColor, '#000000');
assert.equal(series.wickUpColor, '#cccccc');

const round = parseChartColors(serializeChartColors({ up: '#26a69a', down: '#ef5350', wickUp: '#26a69a', wickDown: '#ef5350' }));
assert.equal(round.up, '#26a69a');
assert.equal(round.wickDown, '#ef5350');
assert.equal(round.longTarget, DEFAULT_CHART_COLORS.longTarget);

const neon = parseChartColors('{"longTarget":"#00FF9C","fillOpacity":0.9}');
assert.equal(neon.longTarget, '#00ff9c');
assert.equal(neon.fillOpacity, 0.75);

console.log('chart appearance ok');
