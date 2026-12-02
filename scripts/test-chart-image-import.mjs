import assert from 'node:assert/strict';
import {
  isChartImageFile,
  canPersistChartImageDataUrl,
} from '../src/lib/chartImageImport.js';

assert.equal(isChartImageFile({ name: 'courbe.PNG', type: '' }), true);
assert.equal(isChartImageFile({ name: 'data.csv', type: 'text/csv' }), false);
assert.equal(isChartImageFile({ name: 'x.jpg', type: 'image/jpeg' }), true);
assert.equal(canPersistChartImageDataUrl('data:image/png;base64,aaa'), true);
assert.equal(canPersistChartImageDataUrl(`data:image/png;base64,${'a'.repeat(3_000_000)}`), false);

console.log('chart image import ok');