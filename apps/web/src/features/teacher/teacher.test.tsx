import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { YolDefteriV1 } from '@ilmek/shared';
import { codeOf, fixtureDefter, signedDefter } from '../qr/testFixture';
import { buildFirstDay } from './firstDay';
import { planReceive } from './receive';
import { createMemoryRepo, TeacherRepoProvider } from './repo';
import { CompetencyMap } from './CompetencyMap';
import { FirstDayCard } from './FirstDayCard';
import { ReceiverPage } from './ReceiverPage';
import { SenderPage } from './SenderPage';
import { TeacherHome } from './TeacherHome';

afterEach(cleanup);

function topic(id: string, state: YolDefteriV1['topics'][number]['state'], c: number, at = 1) {
  return { ...fixtureDefter().topics[0]!, id, title: `Konu ${id}`, state, confidence: c, at };
}

describe('buildFirstDay', () => {
  it('destek konularını en çok 2, güçlü yönleri en çok 3 ile sınırlar', () => {
    const d = fixtureDefter({
      topics: [
        topic('a', 'needs_support', 0.55),
        topic('b', 'needs_support', 0.6),
        topic('c', 'needs_support', 0.5),
        topic('d', 'mastered', 0.65),
        topic('e', 'mastered', 0.7),
        topic('f', 'mastered', 0.6),
        topic('g', 'mastered', 0.55),
        topic('h', 'not_measured', 0),
      ],
    });
    const f = buildFirstDay(d);
    expect(f.support.map((t) => t.id)).toEqual(['b', 'a']);
    expect(f.strengths.map((t) => t.id)).toEqual(['e', 'd', 'f']);
  });

  it('özet yokken satır döndürmez, notu yalnızca varsa ekler', () => {
    const d = fixtureDefter({
      handoff: { lines: ['', ''], status: 'none', origin: 'template' },
    });
    const f = buildFirstDay(d);
    expect(f.summary.lines).toEqual([]);
    expect('note' in f).toBe(false);
    expect(buildFirstDay(fixtureDefter({ note: 'Merhaba' })).note).toBe('Merhaba');
  });
});

describe('planReceive', () => {
  it('boş cihazda kaydeder, aynı id ile birleştirir, farklı id için onay ister', () => {
    const a = fixtureDefter();
    expect(planReceive(null, a).kind).toBe('save');
    expect(planReceive(a, { ...a, rev: 5, updatedAt: a.updatedAt + 10 }).kind).toBe('merge');
    const other = fixtureDefter({ id: 'zz9999999999bb', alias: 'baska' });
    const p = planReceive(a, other);
    expect(p.kind).toBe('replace_needs_confirm');
    if (p.kind === 'replace_needs_confirm') expect(p.existingAlias).toBe('fixture');
  });
});

describe('FirstDayCard', () => {
  it('önce güçlü yönleri, sonra destek konusunu ve etiketleri gösterir', () => {
    render(<FirstDayCard defter={fixtureDefter({ note: 'Sabah daha rahat.' })} />);
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings.indexOf('Güçlü yönler')).toBeLessThan(
      headings.indexOf('Birlikte güçlendirilecek konular'),
    );
    expect(screen.getByText('Toplamada güçlü.')).toBeTruthy();
    expect(screen.getByText('Görselle daha kolay öğrenir')).toBeTruthy();
    expect(screen.getByText(/Sabah daha rahat\./)).toBeTruthy();
    expect(screen.getByText('Onaysız taslak')).toBeTruthy();
  });
});

describe('CompetencyMap', () => {
  it('"Destek gereken" filtresi yalnızca needs_support konuları bırakır', () => {
    render(<CompetencyMap defter={fixtureDefter()} />);
    expect(screen.getAllByRole('listitem').length).toBe(3);
    fireEvent.click(screen.getByRole('button', { name: 'Destek gereken' }));
    expect(screen.getAllByRole('listitem').length).toBe(1);
    expect(screen.getByText('Konu k1')).toBeTruthy();
  });
});

describe('TeacherHome', () => {
  it('rol seçince ilgili eylem bağlantısı çıkar ve rol kaydedilir', async () => {
    const repo = createMemoryRepo();
    render(
      <TeacherRepoProvider repo={repo}>
        <TeacherHome />
      </TeacherRepoProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Alan (varış)' }));
    expect((await screen.findByRole('link', { name: 'Defteri oku' })).getAttribute('href')).toBe(
      '/ogretmen/alan',
    );
    expect(await repo.getRole()).toBe('receiver');
    fireEvent.click(screen.getByRole('button', { name: 'Gönderen (çıkış)' }));
    expect(await screen.findByRole('link', { name: 'Çıkışa hazırla' })).toBeTruthy();
  });
});

describe('SenderPage', () => {
  it('defter yokken uyarır', async () => {
    render(
      <TeacherRepoProvider repo={createMemoryRepo()}>
        <SenderPage />
      </TeacherRepoProvider>,
    );
    expect(await screen.findByText(/Yol Defteri yok/)).toBeTruthy();
  });

  it('hazırlayınca baseline kaydeder, evreyi yola çevirir ve QR gösterir', async () => {
    const repo = createMemoryRepo();
    const d = fixtureDefter({ trip: { phase: 'before', routeCodes: [] } });
    await repo.saveActive(d);
    render(
      <TeacherRepoProvider repo={repo}>
        <SenderPage />
      </TeacherRepoProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: /Durumu kaydet/ }));
    expect(await screen.findByAltText('Yol Defteri QR kodu')).toBeTruthy();
    const base = await repo.getBaseline(d.id);
    expect(base?.trip.phase).toBe('road');
    expect(base?.trip.leftAt).toBeGreaterThan(0);
    expect(base?.rev).toBe(d.rev + 1);
    expect((await repo.getActive())?.rev).toBe(d.rev + 1);
  });
});

describe('ReceiverPage', () => {
  async function readCode(repo = createMemoryRepo(), d?: YolDefteriV1) {
    render(
      <TeacherRepoProvider repo={repo}>
        <ReceiverPage />
      </TeacherRepoProvider>,
    );
    fireEvent.change(screen.getByLabelText('Kodu buraya yapıştırın'), {
      target: { value: await codeOf(d ?? (await signedDefter())) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Defteri oku' }));
    await screen.findByLabelText('İlk Gün Kartı');
    return repo;
  }

  it('kodu okur, doğrulama durumu ve İlk Gün Kartını gösterir, cihaza kaydeder', async () => {
    const repo = await readCode();
    expect(screen.getByText('Öğretmen onaylı, imza geçerli')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bu öğrenciyi kaydet' }));
    await waitFor(async () => expect((await repo.getActive())?.id).toBe('fx0000000000aa'));
  });

  it('cihazda başka defter varken kaydetmeden önce onay ister', async () => {
    const repo = createMemoryRepo();
    await repo.saveActive(fixtureDefter({ id: 'zz9999999999bb', alias: 'baska' }));
    await readCode(repo);
    fireEvent.click(screen.getByRole('button', { name: 'Bu öğrenciyi kaydet' }));
    expect((await screen.findByRole('alert')).textContent).toContain('yerine geçecek');
    expect((await repo.getActive())?.id).toBe('zz9999999999bb');
    fireEvent.click(screen.getByRole('button', { name: 'Evet, değiştir' }));
    await waitFor(async () => expect((await repo.getActive())?.id).toBe('fx0000000000aa'));
  });
});
