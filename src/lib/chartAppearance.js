/** Couleurs des bougies et mèches (graphique). */

export const DEFAULT_CHART_COLORS = {
  up: '#10b981',
  down: '#f43f5e',
  wickUp: '#10b981',
  wickDown: '#f43f5e',
  longTarget: '#22c55e',
  longStop: '#ef4444',
  shortTarget: '#38bdf8',
  shortStop: '#f97316',
  entryLine: '#f8fafc',
  fillOpacity: 0.42,
};

export const POSITION_COLOR_PRESETS = [
  {
    id: 'tv',
    label: 'TradingView (vert / rouge)',
    colors: {
      longTarget: '#22c55e',
      longStop: '#ef4444',
      shortTarget: '#22c55e',
      shortStop: '#ef4444',
      entryLine: '#f8fafc',
      fillOpacity: 0.4,
    },
  },
  {
    id: 'contrast',
    label: 'Contraste fort',
    colors: {
      longTarget: '#4ade80',
      longStop: '#fb7185',
      shortTarget: '#67e8f9',
      shortStop: '#fdba74',
      entryLine: '#ffffff',
      fillOpacity: 0.55,
    },
  },
  {
    id: 'colorblind',
    label: 'Daltonien (bleu / orange)',
    colors: {
      longTarget: '#3b82f6',
      longStop: '#f97316',
      shortTarget: '#818cf8',
      shortStop: '#fb923c',
      entryLine: '#e2e8f0',
      fillOpacity: 0.48,
    },
  },
  {
    id: 'neon',
    label: 'Néon',
    colors: {
      longTarget: '#00ff9c',
      longStop: '#ff2d55',
      shortTarget: '#00d4ff',
      shortStop: '#ffb020',
      entryLine: '#ffffff',
      fillOpacity: 0.5,
    },
  },
];

export const CHART_COLOR_PRESETS = [
  {
    id: 'nexa',
    label: 'NexaTrader (vert / rouge)',
    colors: { ...DEFAULT_CHART_COLORS },
  },
  {
    id: 'classic',
    label: 'Classique bourse (blanc / noir)',
    colors: {
      up: '#e2e8f0',
      down: '#0f172a',
      wickUp: '#cbd5e1',
      wickDown: '#334155',
    },
  },
  {
    id: 'tv',
    label: 'TradingView (turquoise / rose)',
    colors: {
      up: '#26a69a',
      down: '#ef5350',
      wickUp: '#26a69a',
      wickDown: '#ef5350',
    },
  },
  {
    id: 'gold',
    label: 'Or / ardoise',
    colors: {
      up: '#eab308',
      down: '#64748b',
      wickUp: '#facc15',
      wickDown: '#94a3b8',
    },
  },
  {
    id: 'inverse',
    label: 'Inverse (rouge haussier)',
    colors: {
      up: '#f43f5e',
      down: '#10b981',
      wickUp: '#f43f5e',
      wickDown: '#10b981',
    },
  },
];

const HEX = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function sanitizeHexColor(value, fallback) {
  const raw = String(value ?? '').trim();
  if (HEX.test(raw)) {
    if (raw.length === 4) {
      const [, r, g, b] = raw;
      return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
    }
    return raw.toLowerCase();
  }
  return fallback;
}

export function hexToRgba(hex, alpha = 1) {
  const c = sanitizeHexColor(hex, '#000000').slice(1);
  const n = Number.parseInt(c, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function clampFillOpacity(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_CHART_COLORS.fillOpacity;
  return Math.min(0.75, Math.max(0.12, n));
}

export function normalizeChartColors(input) {
  const src = input && typeof input === 'object' ? input : {};
  return {
    up: sanitizeHexColor(src.up, DEFAULT_CHART_COLORS.up),
    down: sanitizeHexColor(src.down, DEFAULT_CHART_COLORS.down),
    wickUp: sanitizeHexColor(src.wickUp ?? src.up, DEFAULT_CHART_COLORS.wickUp),
    wickDown: sanitizeHexColor(src.wickDown ?? src.down, DEFAULT_CHART_COLORS.wickDown),
    longTarget: sanitizeHexColor(src.longTarget, DEFAULT_CHART_COLORS.longTarget),
    longStop: sanitizeHexColor(src.longStop, DEFAULT_CHART_COLORS.longStop),
    shortTarget: sanitizeHexColor(src.shortTarget, DEFAULT_CHART_COLORS.shortTarget),
    shortStop: sanitizeHexColor(src.shortStop, DEFAULT_CHART_COLORS.shortStop),
    entryLine: sanitizeHexColor(src.entryLine, DEFAULT_CHART_COLORS.entryLine),
    fillOpacity: clampFillOpacity(src.fillOpacity),
  };
}

export function positionColorsFromChart(colors) {
  const c = normalizeChartColors(colors);
  return {
    longTarget: c.longTarget,
    longStop: c.longStop,
    shortTarget: c.shortTarget,
    shortStop: c.shortStop,
    entryLine: c.entryLine,
    fillOpacity: c.fillOpacity,
  };
}

export function parseChartColors(raw) {
  if (!raw) return { ...DEFAULT_CHART_COLORS };
  if (typeof raw === 'object') return normalizeChartColors(raw);
  try {
    return normalizeChartColors(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CHART_COLORS };
  }
}

export function serializeChartColors(colors) {
  return JSON.stringify(normalizeChartColors(colors));
}

export function chartColorsFromSettings(settings) {
  return parseChartColors(settings?.chart_colors);
}

export function toCandlestickSeriesOptions(colors) {
  const c = normalizeChartColors(colors);
  return {
    upColor: c.up,
    downColor: c.down,
    borderUpColor: c.up,
    borderDownColor: c.down,
    wickUpColor: c.wickUp,
    wickDownColor: c.wickDown,
  };
}
