import { hexToRgba, positionColorsFromChart } from './chartAppearance.js';

const HANDLE_RADIUS = 8;

function drawCenteredLabel(ctx, centerX, y, text, { bg = 'rgba(15,23,42,0.92)', color = '#e2e8f0' } = {}) {
  if (!text) return;
  ctx.font = '600 12px system-ui, Segoe UI, sans-serif';
  const padX = 8;
  const padY = 4;
  const w = ctx.measureText(text).width + padX * 2;
  const h = 16 + padY * 2;
  const x = centerX - w / 2;
  const top = y - h / 2;
  ctx.fillStyle = bg;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, top, w, h, 4);
  } else {
    ctx.rect(x, top, w, h);
  }
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, centerX, y);
}

function fillZone(ctx, left, top, width, height, color, opacity) {
  if (width <= 0 || height <= 0) return;
  ctx.fillStyle = hexToRgba(color, opacity);
  ctx.fillRect(left, top, width, height);
  ctx.strokeStyle = hexToRgba(color, Math.min(0.95, opacity + 0.35));
  ctx.lineWidth = 2;
  ctx.strokeRect(left + 0.5, top + 0.5, width - 1, height - 1);
}

/**
 * Dessine un outil Long / Short façon TradingView.
 */
export function drawPositionProjection(
  ctx,
  drawing,
  chart,
  series,
  canvasWidth,
  metrics,
  isSelected,
  appearance,
) {
  const { entry, target, stop, anchorTime, endTime } = drawing.coordinates ?? {};
  if ([entry, target, stop, anchorTime, endTime].some((v) => v == null)) return;

  const x1 = chart.timeScale().timeToCoordinate(anchorTime);
  const x2 = chart.timeScale().timeToCoordinate(endTime);
  const yEntry = series.priceToCoordinate(entry);
  const yTarget = series.priceToCoordinate(target);
  const yStop = series.priceToCoordinate(stop);
  if ([x1, x2, yEntry, yTarget, yStop].some((v) => v == null)) return;

  const left = Math.min(x1, x2);
  const boxW = Math.max(56, Math.abs(x2 - x1));
  const right = Math.min(canvasWidth, left + boxW);
  const w = right - left;
  const isLong = drawing.type === 'long_position';
  const palette = positionColorsFromChart(appearance);
  const targetColor = isLong ? palette.longTarget : palette.shortTarget;
  const stopColor = isLong ? palette.longStop : palette.shortStop;
  const opacity = isSelected ? Math.min(0.75, palette.fillOpacity + 0.12) : palette.fillOpacity;

  const topY = Math.min(yTarget, yEntry);
  const midTop = Math.max(yTarget, yEntry);
  const bottomY = Math.max(yEntry, yStop);
  const midBot = Math.min(yEntry, yStop);

  ctx.save();
  fillZone(ctx, left, topY, w, midTop - topY, targetColor, opacity);
  fillZone(ctx, left, midBot, w, bottomY - midBot, stopColor, opacity);

  ctx.setLineDash([]);
  ctx.lineWidth = isSelected ? 2.5 : 2;
  ctx.strokeStyle = palette.entryLine;
  ctx.beginPath();
  ctx.moveTo(left, yEntry);
  ctx.lineTo(right, yEntry);
  ctx.stroke();

  const centerX = left + w / 2;
  drawCenteredLabel(ctx, centerX, yTarget - 14, metrics?.targetLine, {
    color: '#f0fdf4',
    bg: hexToRgba(targetColor, 0.92),
  });
  drawCenteredLabel(ctx, centerX, yStop + 16, metrics?.stopLine, {
    color: '#fff7ed',
    bg: hexToRgba(stopColor, 0.92),
  });
  drawCenteredLabel(ctx, centerX, yEntry - 16, metrics?.entryLine, {
    color: '#0f172a',
    bg: hexToRgba(palette.entryLine, 0.92),
  });

  const centerBlock = metrics?.centerLines?.join('  ·  ') ?? '';
  drawCenteredLabel(ctx, centerX, (yEntry + yTarget) / 2, centerBlock, {
    color: '#f8fafc',
    bg: 'rgba(15,23,42,0.92)',
  });

  if (isSelected) {
    ctx.fillStyle = palette.entryLine;
    ctx.strokeStyle = hexToRgba(targetColor, 1);
    for (const [y, color] of [
      [yEntry, palette.entryLine],
      [yTarget, targetColor],
      [yStop, stopColor],
    ]) {
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(centerX, y, HANDLE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export { HANDLE_RADIUS as POSITION_HANDLE_RADIUS };
