/**
 * Échelle prix / temps sur une capture de courbe (object-contain).
 * Permet de poser Long / Short comme sur le graphique live.
 */

export function defaultImagePriceRange(symbol) {
  if (symbol === 'NAS100') {
    return { priceHigh: 27_400, priceLow: 27_080 };
  }
  return { priceHigh: 2_720, priceLow: 2_620 };
}

export function containedImageRect(containerW, containerH, imgW, imgH) {
  if (!containerW || !containerH) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }
  if (!imgW || !imgH) {
    return { left: 0, top: 0, width: containerW, height: containerH };
  }
  const scale = Math.min(containerW / imgW, containerH / imgH);
  const width = imgW * scale;
  const height = imgH * scale;
  return {
    left: (containerW - width) / 2,
    top: (containerH - height) / 2,
    width,
    height,
  };
}

export function createImageChartAdapter({
  left,
  top,
  width,
  height,
  priceHigh,
  priceLow,
  t0,
  t1,
}) {
  const high = Number(priceHigh);
  const low = Number(priceLow);
  const start = Number(t0);
  const end = Number(t1);
  const priceSpan = high - low;
  const timeSpan = end - start;

  const priceToCoordinate = (price) => {
    if (!height || !Number.isFinite(priceSpan) || priceSpan === 0) return null;
    const p = Number(price);
    if (!Number.isFinite(p)) return null;
    return top + ((high - p) / priceSpan) * height;
  };

  const coordinateToPrice = (y) => {
    if (!height || !Number.isFinite(priceSpan) || priceSpan === 0) return null;
    return high - ((y - top) / height) * priceSpan;
  };

  const timeToCoordinate = (time) => {
    if (!width || !Number.isFinite(timeSpan) || timeSpan === 0) return left;
    const t = Number(time);
    if (!Number.isFinite(t)) return null;
    return left + ((t - start) / timeSpan) * width;
  };

  const coordinateToTime = (x) => {
    if (!width || !Number.isFinite(timeSpan) || timeSpan === 0) return start;
    return Math.round(start + ((x - left) / width) * timeSpan);
  };

  return {
    chart: {
      timeScale() {
        return { timeToCoordinate, coordinateToTime };
      },
    },
    series: {
      priceToCoordinate,
      coordinateToPrice,
    },
  };
}

export function buildImageImportMeta(symbol, img) {
  const range = defaultImagePriceRange(symbol);
  const t1 = Math.floor(Date.now() / 1000);
  return {
    ...img,
    symbol,
    priceHigh: range.priceHigh,
    priceLow: range.priceLow,
    markPrice: (range.priceHigh + range.priceLow) / 2,
    t0: t1 - 12 * 3600,
    t1,
  };
}
