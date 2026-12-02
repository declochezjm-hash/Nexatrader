import assert from 'node:assert/strict';
import { candlesToCsv, parseCandleFile } from '../src/lib/candleImport.js';

const csv = parseCandleFile(
  'time,open,high,low,close\n1730000000,2650.5,2652.1,2649.2,2651\n',
  'modele.csv',
  'XAUUSD',
);
assert.equal(csv.length, 1);
assert.equal(csv[0].time, 1730000000);
assert.equal(csv[0].close, 2651);

const semi = parseCandleFile(
  'date;heure;ouverture;haut;bas;cloture\n02/12/2024;14:30;2650,5;2652,1;2649,2;2651,0\n',
  'excel.csv',
  'XAUUSD',
);
assert.equal(semi.length, 1);
assert.equal(semi[0].open, 2650.5);
assert.equal(semi[0].time, Date.UTC(2024, 11, 2, 14, 30) / 1000);

const mt = parseCandleFile(
  '<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>\t<TICKVOL>\n2024.01.02\t00:00:00\t2060.12\t2062.40\t2058.10\t2061.55\t120\n',
  'XAUUSD.txt',
  'XAUUSD',
);
assert.equal(mt.length, 1);
assert.equal(mt[0].high, 2062.4);
assert.equal(mt[0].time, Date.UTC(2024, 0, 2, 0, 0, 0) / 1000);

const bare = parseCandleFile(
  '2024.03.04,08:15,1.08,1.09,1.07,1.085,10\n',
  'EURUSD.tsv',
  'EURUSD',
);
assert.equal(bare.length, 1);
assert.equal(bare[0].low, 1.07);

const json = parseCandleFile(
  JSON.stringify([{ Ouverture: 10, Haut: 12, Bas: 9, 'Clôture': 11, time: 1730000000 }]),
  'courbe.json',
  'NAS100',
);
assert.equal(json.length, 1);
assert.equal(json[0].close, 11);

const rows = parseCandleFile(
  '[[1730000000, 10, 12, 9, 11]]',
  'rows.json',
  'NAS100',
);
assert.equal(rows.length, 1);
assert.equal(rows[0].open, 10);

assert.throws(() => parseCandleFile('{', 'mauvais.json', 'XAUUSD'), /JSON illisible/);
assert.equal(parseCandleFile('pas des bougies', 'note.txt', 'XAUUSD').length, 0);

const roundTrip = parseCandleFile(candlesToCsv(mt), 'export.csv', 'XAUUSD');
assert.equal(roundTrip[0].time, mt[0].time);
assert.equal(roundTrip[0].close, mt[0].close);

console.log('candle import ok');
