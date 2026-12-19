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
  const d = await approveAndSign(fixtureDefter(), key, T0);
  return { d, key };
}

describe('prepareForDeparture', () => {
  it('imzalı defterde çıkışa hazırla sahte "onaydan sonra yeni görev" notu üretmez', async () => {
    const { d, key } = await approved();
    const out = await prepareForDeparture(d, async () => key, T0 + 600);
    expect(out.trip.phase).toBe('road');
    expect(out.trip.leftAt).toBe(T0 + 600);
    expect(hasPostSignProgress(out)).toBe(false);
    const dec = await decodeDefter(encodeDefter(out, {}).code);
    expect(dec).toMatchObject({ ok: true, status: 'signed_valid', hasPostSignProgress: false });
  });

  it('çocuk imzadan sonra gerçekten görev yaptıysa uyarı korunur', async () => {
    const { d, key } = await approved();
    // Gerçek öğrenci aktivitesi (görev) + bump; boş bump ilerleme sayılmaz (hasPostSignProgress)
    const progressed = bump(applyTaskResult(d, 'g1', 'k1', 'ok', T0 + 300), T0 + 300);
    const out = await prepareForDeparture(progressed, async () => key, T0 + 600);
    expect(hasPostSignProgress(out)).toBe(true);
    expect(out.sig?.signedAt).toBe(T0);
  });

  it('imzasız defterde imza eklenmez; anahtar hatasında kayıt yine yapılır', async () => {
    const plain = fixtureDefter();
    const a = await prepareForDeparture(plain, async () => Promise.reject(new Error('x')), T0 + 5);
    expect(a.sig).toBeUndefined();
    const { d } = await approved();
    const b = await prepareForDeparture(d, async () => Promise.reject(new Error('x')), T0 + 5);
    expect(b.trip.phase).toBe('road');
  });
});
