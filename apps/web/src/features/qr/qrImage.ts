// K4: QR görselinden metin okuma yardımcıları. Ağ isteği yapmaz.
import jsQR from 'jsqr';

export interface RawImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** RGBA piksellerinden QR metnini çıkarır; bulunamazsa null. */
export function readQrText(img: RawImage): string | null {
  const res = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
  return res ? res.data : null;
}

const MAX_SIDE = 1600;

/** Yüklenen görseli (png/jpg) çizip piksellerini alır. Büyük görseller küçültülür. */
export async function fileToRawImage(file: Blob): Promise<RawImage> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const px = ctx.getImageData(0, 0, w, h);
  return { data: px.data, width: w, height: h };
}
