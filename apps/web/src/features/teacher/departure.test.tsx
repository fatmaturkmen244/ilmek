import { describe, expect, it } from 'vitest';
import {
  applyTaskResult,
  bump,
  decodeDefter,
  encodeDefter,
  generateSigningKey,
  hasPostSignProgress,
} from '@ilmek/shared';
import { fixtureDefter, T0 } from '../qr/testFixture';
import { approveAndSign } from './handoff';
import { prepareForDeparture } from './departure';

async function approved() {
  const key = await generateSigningKey();
  return approveAndSign(fixtureDefter(), key, T0);
}

describe('prepareForDeparture', () => {
  it('imzalı defterde rev/updatedAt değişmez, imza geçerli kalır, sahte "yeni görev" notu yok', async () => {
    const d = await approved();
    const out = prepareForDeparture(d, T0 + 600);
    expect(out.trip.phase).toBe('road');
    expect(out.trip.leftAt).toBe(T0 + 600);
    expect(out.rev).toBe(d.rev);
    expect(out.updatedAt).toBe(d.updatedAt);
    expect(hasPostSignProgress(out)).toBe(false);
    const dec = await decodeDefter(encodeDefter(out, {}).code);
    expect(dec).toMatchObject({ ok: true, status: 'signed_valid', hasPostSignProgress: false });
  });

  it('çocuk imzadan sonra gerçekten görev yaptıysa uyarı korunur', async () => {
    const d = bump(applyTaskResult(await approved(), 'g1', 'k1', 'ok', T0 + 300), T0 + 300);
    const out = prepareForDeparture(d, T0 + 600);
    expect(hasPostSignProgress(out)).toBe(true);
  });

  it('imzasız defterde sürüm artar; zaten road ise defter aynen döner', () => {
    const plain = fixtureDefter();
    const a = prepareForDeparture(plain, T0 + 5);
    expect(a.rev).toBe(plain.rev + 1);
    expect(a.sig).toBeUndefined();
    expect(prepareForDeparture(a, T0 + 99)).toBe(a);
  });
});
