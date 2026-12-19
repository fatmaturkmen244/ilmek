import { describe, expect, it } from 'vitest';
import QRCode from 'qrcode';
import { readQrText } from './qrImage';
import { codeOf, fixtureDefter } from './testFixture';

/** QR matrisini beyaz zeminli RGBA piksellere çizer (canvas gerektirmez). */
function render(text: string, scale = 6, margin = 4, invert = false) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  const side = (n + margin * 2) * scale;
  const data = new Uint8ClampedArray(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const mx = Math.floor(x / scale) - margin;
      const my = Math.floor(y / scale) - margin;
      const dark = mx >= 0 && my >= 0 && mx < n && my < n && qr.modules.get(mx, my) === 1;
      const v = dark !== invert ? 0 : 255;
      const o = (y * side + x) * 4;
      data[o] = data[o + 1] = data[o + 2] = v;
      data[o + 3] = 255;
    }
  }
  return { data, width: side, height: side };
}

describe('readQrText', () => {
  it('QR piksellerinden ILM1 kodunu aynen okur', async () => {
    const code = await codeOf(fixtureDefter());
    expect(readQrText(render(code))).toBe(code);
  });

  it('renkleri ters çevrilmiş QR da okunur', async () => {
    const code = await codeOf(fixtureDefter());
    expect(readQrText(render(code, 6, 4, true))).toBe(code);
  });

  it('QR olmayan görselde null döner', () => {
    const data = new Uint8ClampedArray(100 * 100 * 4).fill(255);
    expect(readQrText({ data, width: 100, height: 100 })).toBeNull();
  });
});
