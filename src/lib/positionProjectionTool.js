import { calculateLotSize, estimatePnl, SYMBOL_SPECS } from '../engine/positionSizer.js';

const TF_SECONDS = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1H': 3600,
  '4H': 14400,
  '1D': 86400,
};

function defaultStopPct(symbol) {
  return symbol === 'NAS100' ? 0.001785 : 0.00132;
}

function defaultTargetPct(symbol) {
  return symbol === 'NAS100' ? 0.00841 : 0.0062;
}

export function defaultPositionBoxTimes(anchorTime, timeframe) {
  const bar = TF_SECONDS[timeframe] ?? 300;
  return { anchorTime, endTime: anchorTime + bar * 80 };
}

function roundPrice(symbol, value) {
  const digits = symbol === 'NAS100' ? 2 : 2;
  return Number(Number(value).toFixed(digits));
}

/**
 * @returns {{ coordinates: object, side: 'long'|'short', quantity: number }}
 */
export function createPositionAt({
  side,
  time,
  entry,
  symbol,
  timeframe,
  balance,
  riskPercent,
}) {
  const stopPct = defaultStopPct(symbol);
  const targetPct = defaultTargetPct(symbol);
  const entryPx = roundPrice(symbol, entry);
  let stop;
  let target;
  if (side === 'long') {
    stop = roundPrice(symbol, entryPx * (1 - stopPct));
    target = roundPrice(symbol, entryPx * (1 + targetPct));
  } else {
    stop = roundPrice(symbol, entryPx * (1 + stopPct));
    target = roundPrice(symbol, entryPx * (1 - targetPct));
  }
  const { anchorTime, endTime } = defaultPositionBoxTimes(time, timeframe);
  const sizing = calculateLotSize({
    balance: balance ?? 100_000,
    riskPercent: riskPercent ?? 1,
    entryPrice: entryPx,
    stopLossPrice: stop,
    symbol,
  });
  return {
    side,
    quantity: sizing.lotSize,
    coordinates: {
      entry: entryPx,
      target,
      stop,
      anchorTime,
      endTime,
      quantity: sizing.lotSize,
    },
  };
}

function formatPoints(symbol, value) {
  const n = Number(value);
  if (symbol === 'NAS100') return n.toFixed(2);
  return n.toFixed(2);
}

function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * @returns {object} labels pour le rendu canvas
 */
export function computePositionProjectionMetrics({
  side,
  entry,
  target,
  stop,
  quantity,
  symbol,
  marketPrice,
}) {
  const qty = Number(quantity) || SYMBOL_SPECS[symbol]?.minLot || 0.01;
  const type = side === 'long' ? 'BUY' : 'SELL';
  const targetDist = Math.abs(target - entry);
  const stopDist = Math.abs(entry - stop);
  const targetPct = (targetDist / entry) * 100;
  const stopPct = (stopDist / entry) * 100;

  const rewardUsd = Math.abs(
    estimatePnl({ symbol, type, lotSize: qty, entryPrice: entry, exitPrice: target }),
  );
  const riskUsd = Math.abs(
    estimatePnl({ symbol, type, lotSize: qty, entryPrice: entry, exitPrice: stop }),
  );
  const rr = riskUsd > 0 ? rewardUsd / riskUsd : null;

  let openPnl = null;
  if (marketPrice != null && Number.isFinite(marketPrice)) {
    openPnl = estimatePnl({
      symbol,
      type,
      lotSize: qty,
      entryPrice: entry,
      exitPrice: marketPrice,
    });
  }

  return {
    side,
    entry,
    target,
    stop,
    quantity: qty,
    targetPoints: formatPoints(symbol, targetDist),
    stopPoints: formatPoints(symbol, stopDist),
    targetPct: targetPct.toFixed(3),
    stopPct: stopPct.toFixed(3),
    rewardUsd,
    riskUsd,
    riskReward: rr != null ? rr.toFixed(2) : '—',
    openPnl,
    centerLines: [
      openPnl != null ? `Ouverture P&L ${formatMoney(openPnl)}` : null,
      `Qté ${qty.toFixed(2)}`,
      `Ratio Risque/Récompense ${rr != null ? rr.toFixed(2) : '—'}`,
    ].filter(Boolean),
    targetLine: `Cible : ${formatPoints(symbol, targetDist)} (${targetPct.toFixed(3)}%)  ${formatMoney(
      rewardUsd,
    )}`,
    stopLine: `Stop : ${formatPoints(symbol, stopDist)} (${stopPct.toFixed(3)}%)  ${formatMoney(
      riskUsd,
    )}`,
    entryLine: `Ouverture : ${entry.toFixed(symbol === 'NAS100' ? 1 : 2)}`,
  };
}

export function isPositionDrawing(type) {
  return type === 'long_position' || type === 'short_position';
}