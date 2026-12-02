/**
 * Import d’images de courbe (PNG, JPG, WebP…) en mode manuel — référence visuelle.
 * Les prix numériques ne sont pas extraits automatiquement depuis une image.
 */

export const CHART_IMAGE_ACCEPT =
  'image/png,image/jpeg,image/jpg,image/webp,image/bmp,image/gif,.png,.jpg,.jpeg,.webp,.bmp,.gif';

export const MARKET_FILE_ACCEPT = `.csv,.txt,.tsv,.prn,.json,text/csv,text/plain,text/tab-separated-values,application/json,${CHART_IMAGE_ACCEPT}`;

const IMAGE_EXT = /\.(png|jpe?g|webp|bmp|gif)$/i;

export function isChartImageFile(file) {
  if (!file) return false;
  const type = String(file.type ?? '').toLowerCase();
  if (type.startsWith('image/')) return true;
  return IMAGE_EXT.test(String(file.name ?? ''));
}

const MAX_PERSIST_BYTES = 2_500_000;

export function canPersistChartImageDataUrl(dataUrl) {
  return String(dataUrl ?? '').length <= MAX_PERSIST_BYTES;
}

/**
 * @returns {Promise<{ dataUrl: string, name: string, width: number, height: number }>}
 */
export function loadChartImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!isChartImageFile(file)) {
      reject(new Error('Fichier image non reconnu.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Image illisible.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Format image non supporté.'));
      img.onload = () => {
        resolve({
          dataUrl,
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}