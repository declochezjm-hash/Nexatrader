/**
 * Import / export OHLC du graphique.
 * Lecture : CSV, TXT, TSV, PRN (MetaTrader, Excel texte, broker) et JSON.
 * Export : CSV des bougies, PNG du graphique (côté composant).
 */

export const CANDLE_FILE_ACCEPT =
  '.csv,.txt,.tsv,.prn,.json,text/csv,text/plain,text/tab-separated-values,application/json';

const OPEN_KEYS = new Set(['open', 'o', 'ouverture', 'openprice', 'priceopen', 'bidopen']);
const HIGH_KEYS = new Set(['high', 'h', 'haut', 'plushaut', 'highprice', 'pricehigh', 'max']);
const LOW_KEYS = new Set(['low', 'l', 'bas', 'plusbas', 'lowprice', 'pricelow', 'min']);
const CLOSE_KEYS = new Set([
  'close',
  'c',
  'cloture',
  'fermeture',
  'closeprice',
  'priceclose',
  'last',
  'bidclose',
]);
const DATE_KEYS = new Set(['date', 'jour']);
const CLOCK_KEYS = new Set(['heure', 'hour', 'clock']);
const TIME_KEYS = new Set(['time', 'timestamp', 'datetime', 't', 'unix', 'epoch', 'dateheure']);

function stripBom(text) {
  const src = String(text ?? '');
  return src.charCodeAt(0) === 0xfeff ? src.slice(1) : src;
}

function normalizeHeader(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^<|>$/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

function parseNumber(raw) {
  if (typeof raw === 'number') return raw;
  let s = String(raw ?? '').trim().replace(/\s/g, '');
  if (!s) return NaN;
  if (s.includes(',') && s.includes('.')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function fromParts(year, month, day, hour = 0, minute = 0, second = 0) {
  const ms = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
  );
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 1000);
}

function parseDateString(value) {
  const t = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!t) return null;

  let m = t.match(
    /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (m) {
    return fromParts(m[1], m[2], m[3], m[4] ?? 0, m[5] ?? 0, m[6] ?? 0);
  }

  m = t.match(
    /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const year = m[3];
    const day = a > 12 ? a : b > 12 ? b : a;
    const month = a > 12 ? b : b > 12 ? a : b;
    return fromParts(year, month, day, m[4] ?? 0, m[5] ?? 0, m[6] ?? 0);
  }

  const d = new Date(t.includes('T') ? t : t.replace(' ', 'T'));
  const ms = d.getTime();
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 1000);
}

function parseTimeValue(raw, clock) {
  if (raw == null || raw === '') return null;
  const clockText = clock == null ? '' : String(clock).trim();
  const text = String(raw).trim();
  if (!clockText && /^-?\d+(\.\d+)?$/.test(text)) {
    const n = Number(text);
    if (!Number.isFinite(n)) return null;
    if (n > 1e12) return Math.floor(n / 1000);
    if (n > 1e9) return Math.floor(n);
  }
  const combined = clockText ? `${text} ${clockText}` : text;
  return parseDateString(combined);
}

function pickField(row, keys) {
  if (row == null || typeof row !== 'object') return undefined;
  for (const key of keys) {
    if (row[key] != null && row[key] !== '') return row[key];
  }
  const lower = new Map();
  for (const [key, value] of Object.entries(row)) {
    lower.set(normalizeHeader(key), value);
  }
  for (const key of keys) {
    const value = lower.get(normalizeHeader(key));
    if (value != null && value !== '') return value;
  }
  return undefined;
}

function rowToCandle(row, symbol) {
  if (Array.isArray(row)) {
    return rowToCandle(
      { time: row[0], open: row[1], high: row[2], low: row[3], close: row[4] },
      symbol,
    );
  }
  const date = pickField(row, ['date', 'jour']);
  const clock = pickField(row, ['heure', 'hour']);
  const timeRaw = pickField(row, ['time', 'timestamp', 'datetime', 'date_time', 'unix', 'epoch']);
  const clockPart = looksLikeClock(clock) ? clock : looksLikeClock(timeRaw) ? timeRaw : undefined;
  const time = date && clockPart
    ? parseTimeValue(date, clockPart)
    : parseTimeValue(timeRaw ?? date);
  const open = parseNumber(pickField(row, ['open', 'o', 'ouverture', 'Open']));
  const high = parseNumber(pickField(row, ['high', 'h', 'haut', 'High']));
  const low = parseNumber(pickField(row, ['low', 'l', 'bas', 'Low']));
  const close = parseNumber(pickField(row, ['close', 'c', 'cloture', 'clôture', 'fermeture', 'Close']));
  if (time == null || ![open, high, low, close].every(Number.isFinite)) return null;
  return { time, open, high, low, close, symbol };
}

function detectDelimiter(line) {
  const scores = [
    ['\t', (line.match(/\t/g) || []).length],
    [';', (line.match(/;/g) || []).length],
    ['|', (line.match(/\|/g) || []).length],
    [',', (line.match(/,/g) || []).length],
  ].sort((a, b) => b[1] - a[1]);
  return scores[0][1] > 0 ? scores[0][0] : ',';
}

function splitRow(line, delimiter) {
  return line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, ''));
}

function mapHeaders(headers) {
  const idx = {};
  const keys = headers.map((header) => normalizeHeader(header));
  keys.forEach((key, index) => {
    if (idx.date == null && DATE_KEYS.has(key)) idx.date = index;
  });
  keys.forEach((key, index) => {
    if (idx.clock == null && (CLOCK_KEYS.has(key) || (key === 'time' && idx.date != null))) {
      idx.clock = index;
    }
  });
  keys.forEach((key, index) => {
    if (idx.time == null && TIME_KEYS.has(key) && index !== idx.clock) idx.time = index;
    else if (idx.open == null && OPEN_KEYS.has(key)) idx.open = index;
    else if (idx.high == null && HIGH_KEYS.has(key)) idx.high = index;
    else if (idx.low == null && LOW_KEYS.has(key)) idx.low = index;
    else if (idx.close == null && CLOSE_KEYS.has(key)) idx.close = index;
  });
  return idx;
}

function headersLookNamed(cells) {
  return cells.some((cell) => /[a-zA-Z<]/.test(cell));
}

function looksLikeDate(value) {
  return /^\d{4}[./-]\d{1,2}[./-]\d{1,2}$/.test(String(value).trim())
    || /^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}$/.test(String(value).trim());
}

function looksLikeClock(value) {
  return /^\d{1,2}:\d{2}(:\d{2})?$/.test(String(value).trim());
}

function candleFromPositions(cells, symbol) {
  if (cells.length >= 6 && looksLikeDate(cells[0]) && looksLikeClock(cells[1])) {
    return rowToCandle(
      {
        date: cells[0],
        heure: cells[1],
        open: cells[2],
        high: cells[3],
        low: cells[4],
        close: cells[5],
      },
      symbol,
    );
  }
  if (cells.length >= 5) {
    return rowToCandle(
      {
        time: cells[0],
        open: cells[1],
        high: cells[2],
        low: cells[3],
        close: cells[4],
      },
      symbol,
    );
  }
  return null;
}

function candleFromMapped(cells, idx, symbol) {
  const complete = idx.open != null && idx.high != null && idx.low != null && idx.close != null
    && (idx.time != null || idx.date != null);
  if (!complete) return candleFromPositions(cells, symbol);
  const date = idx.date == null ? undefined : cells[idx.date];
  const clock = idx.clock == null ? undefined : cells[idx.clock];
  const time = idx.time == null ? date : cells[idx.time];
  return rowToCandle(
    {
      time: idx.date != null ? undefined : time,
      date: idx.date != null ? date ?? time : undefined,
      heure: clock,
      open: cells[idx.open],
      high: cells[idx.high],
      low: cells[idx.low],
      close: cells[idx.close],
    },
    symbol,
  );
}

function parseDelimited(text, symbol) {
  const lines = stripBom(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const sample = lines.slice(0, 8).sort(
    (a, b) => (b.match(/[\t;,|]/g) || []).length - (a.match(/[\t;,|]/g) || []).length,
  )[0];
  const delimiter = detectDelimiter(sample);
  const rows = lines
    .map((line) => splitRow(line, delimiter))
    .filter((cells) => cells.filter(Boolean).length >= 4);
  if (!rows.length) return [];

  const named = headersLookNamed(rows[0]);
  const idx = named ? mapHeaders(rows[0]) : null;
  const dataRows = named ? rows.slice(1) : rows;
  const candles = [];
  for (const cells of dataRows) {
    const candle = named ? candleFromMapped(cells, idx, symbol) : candleFromPositions(cells, symbol);
    if (candle) candles.push(candle);
  }
  candles.sort((a, b) => a.time - b.time);
  return candles;
}

function parseJson(text, symbol) {
  const data = JSON.parse(text);
  const arr = Array.isArray(data) ? data : data.candles ?? data.data ?? data.rates ?? [];
  if (!Array.isArray(arr)) return [];
  const candles = [];
  for (const item of arr) {
    const candle = rowToCandle(item, symbol);
    if (candle) candles.push(candle);
  }
  candles.sort((a, b) => a.time - b.time);
  return candles;
}

export function parseCandleFile(text, filename, symbol) {
  const lower = (filename ?? '').toLowerCase();
  const trimmed = stripBom(text).trim();
  if (!trimmed) return [];
  const asJson = lower.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[');
  if (asJson) {
    try {
      return parseJson(trimmed, symbol);
    } catch (error) {
      if (lower.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
        throw new Error('JSON illisible.');
      }
    }
  }
  return parseDelimited(trimmed, symbol);
}

export function candlesToCsv(candles) {
  const lines = ['time,open,high,low,close'];
  for (const candle of candles ?? []) {
    lines.push([candle.time, candle.open, candle.high, candle.low, candle.close].join(','));
  }
  return `${lines.join('\n')}\n`;
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const SAMPLE_CSV = `time,open,high,low,close
1730000000,2650.5,2652.1,2649.2,2651.0
1730000900,2651.0,2653.4,2650.8,2652.2
1730001800,2652.2,2654.0,2651.5,2653.1
`;

export function downloadSampleCsv() {
  downloadBlob(
    'nexatrader-exemple-bougies.csv',
    new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' }),
  );
}

export function downloadCandlesCsv(candles, filename) {
  downloadBlob(
    filename,
    new Blob([candlesToCsv(candles)], { type: 'text/csv;charset=utf-8' }),
  );
}
