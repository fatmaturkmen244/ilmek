import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { bump } from '@ilmek/shared';
import { createRepo, useAppStore, type Repo } from '../../store';
import { fixtureDefter, T0 } from '../qr/testFixture';
import { codeOf } from '../qr/testFixture';
import { DiffBand } from './DiffBand';
import { ReceiverPage } from './ReceiverPage';
import { ReturnPage } from './ReturnPage';
import { daysAway, packTopics, pickReturnTopics } from './returnFlow';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const verification = { checks: ['schema' as const], solverAgrees: true };
const kitJson = {
  kitId: 'kit1',
  grade: 4,
  subject: 'matematik',
  reviewStatus: 'auto_verified',
  generatedAt: T0,
  items: (['medium', 'easy'] as const).map((level) => ({
    itemId: `k1-${level}`,
    topicId: 'k1',
    level,
    stem: 'Soru?',
    options: ['a', 'b', 'c'],
    correctIndex: 0,
    explainShort: 'Çünkü.',
    verification,
  })),
};
const task = (n: number) => ({
  taskId: `t${n}`,
  topicId: 'k1',
  minutes: 5,
  title: `Görev ${n}`,
  steps: [
    { kind: 'explain', text: 'Anlat.' },
    { kind: 'practice', text: 'Dene.' },
  ],
  check: { stem: 'Kontrol?', options: ['a', 'b', 'c'], correctIndex: 1, explainShort: 'Evet.' },
  verification,
});
const packJson = {
  packId: 'p1',
  grade: 4,
  subject: 'matematik',
  phase: 'return',
  reviewStatus: 'auto_verified',
  generatedAt: T0,
  tasks: [task(1), task(2), task(3)],
};

describe('returnFlow yardımcıları', () => {
  it('pickReturnTopics: en çok 4, önce destek gereken, kazanılan sona kalır', () => {
    const base = fixtureDefter().topics[0]!;
    const mk = (id: string, state: typeof base.state) => ({ ...base, id, state });
    const picked = pickReturnTopics(
      [
        mk('a', 'mastered'),
        mk('b', 'in_progress'),
        mk('c', 'needs_support'),
        mk('d', 'not_measured'),
        mk('e', 'needs_support'),
        mk('f', 'in_progress'),
      ],
      'matematik',
    );
    expect(picked.length).toBe(4);
    expect(picked.slice(0, 2).map((t) => t.state)).toEqual(['needs_support', 'needs_support']);
    expect(picked.some((t) => t.id === 'a')).toBe(false);
    expect(
      packTopics(
        Array.from({ length: 20 }, (_, i) => mk(`x${i}`, 'mastered')),
        'matematik',
      ).length,
    ).toBe(12);
  });

  it('daysAway: tarih yoksa undefined, 0..366 arası', () => {
    expect(daysAway(undefined, T0)).toBeUndefined();
    expect(daysAway(T0, T0 + 86400 * 100)).toBe(100);
    expect(daysAway(T0, T0 - 5)).toBe(0);
    expect(daysAway(T0, T0 + 86400 * 900)).toBe(366);
  });
});

describe('DiffBand (E-05)', () => {
  it('görev sayısı, iyileşen konu ve yeni etiketi gösterir', () => {
    const base = fixtureDefter();
    const cur = bump({
      ...base,
      tasks: { ...base.tasks, total: base.tasks.total + 3 },
      topics: base.topics.map((t) => (t.id === 'k1' ? { ...t, state: 'in_progress' as const } : t)),
      noteTags: ['gorsel_iyi', 'ek_sure'],
    });
    render(<DiffBand baseline={base} current={cur} />);
    expect(screen.getByText('Ayrıldığından beri')).toBeTruthy();
    expect(screen.getByText('3').tagName).toBe('STRONG');
    expect(screen.getByText('İlerleyen konular')).toBeTruthy();
    expect(screen.getByText(/Ek süre iyi gelir/)).toBeTruthy();
  });

  it('baseline yoksa dürüst mesaj verir, değişiklik yoksa bunu söyler', () => {
    const d = fixtureDefter();
    const { rerender } = render(<DiffBand baseline={null} current={d} />);
    expect(screen.getByText(/çıkış kaydı yok/)).toBeTruthy();
    rerender(<DiffBand baseline={d} current={d} />);
    expect(screen.getByText('Kayıtlı bir değişiklik görünmüyor.')).toBeTruthy();
  });
});

let repo: Repo;
async function boot(opts: { ai: boolean; defter?: ReturnType<typeof fixtureDefter> }) {
  repo = createRepo(`ret-test-${Math.random()}`);
  await repo.saveActive(
    opts.defter ??
      fixtureDefter({
        trip: { phase: 'return', leftAt: T0 - 86400 * 30, returnedAt: T0, routeCodes: [] },
      }),
  );
  await repo.saveSettings({ consent: opts.ai, aiEnabled: opts.ai, role: 'receiver' });
  useAppStore.getState().setRepo(repo);
  await useAppStore.getState().hydrate();
}
const jsonRes = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });

describe('ReceiverPage + E-05', () => {
  it('çıkış kaydı olan cihazda dönüş kodunu okuyunca fark bandı görünür', async () => {
    repo = createRepo(`recv-${Math.random()}`);
    const base = fixtureDefter();
    await repo.saveBaseline(base);
    useAppStore.getState().setRepo(repo);
    await useAppStore.getState().hydrate();
    const back = bump({ ...base, tasks: { ...base.tasks, total: base.tasks.total + 2 } });
    render(
      <MemoryRouter>
        <ReceiverPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText('Kodu buraya yapıştırın'), {
      target: { value: await codeOf(back) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Defteri oku' }));
    expect(await screen.findByLabelText('Ayrıldığından beri')).toBeTruthy();
  });
});

describe('ReturnPage (E-06)', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch');
  });

  it('YZ kapalıyken teşhis başlatılmaz, ağ isteği yok, dürüst mesaj verilir', async () => {
    await boot({ ai: false });
    render(
      <MemoryRouter>
        <ReturnPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Kısa teşhisi başlat' }));
    expect((await screen.findByRole('alert')).textContent).toContain('kapalı');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('dönüş tarihi yoksa tarih alır ve evreyi return yapar', async () => {
    await boot({ ai: false, defter: fixtureDefter({ trip: { phase: 'road', routeCodes: [] } }) });
    render(
      <MemoryRouter>
        <ReturnPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Dönüşü kaydet' }));
    await waitFor(async () => {
      const d = (await repo.getActive())!;
      expect(d.trip.phase).toBe('return');
      expect(d.trip.returnedAt).toBeGreaterThan(0);
    });
  });

  it('teşhis: ≤4 konu ister, kit oynanır, sonuç deftere işlenir; sonra köprü paketi return evresiyle istenir', async () => {
    vi.mocked(globalThis.fetch).mockImplementation(async (url) =>
      String(url).endsWith('diagnostic-kit') ? jsonRes(kitJson) : jsonRes(packJson),
    );
    await boot({ ai: true });
    render(
      <MemoryRouter>
        <ReturnPage />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Kısa teşhisi başlat' }));
    // medium soruyu doğru (0) yanıtla: konu kazanıldı sayılır, kit biter
    fireEvent.click(await screen.findByTestId('diagnosis-option-0'));
    await screen.findByTestId('diagnosis-complete');
    await waitFor(async () =>
      expect((await repo.getActive())!.topics.find((t) => t.id === 'k1')!.state).toBe('mastered'),
    );

    const kitCall = vi.mocked(globalThis.fetch).mock.calls[0]!;
    expect(kitCall[0]).toBe('/api/ai/diagnostic-kit');
    const kitBody = JSON.parse(String((kitCall[1] as RequestInit).body)) as {
      topics: unknown[];
    };
    expect(kitBody.topics.length).toBeLessThanOrEqual(4);
    expect(String((kitCall[1] as RequestInit).body)).not.toContain('fixture');

    fireEvent.click(await screen.findByRole('button', { name: 'Köprü paketine geç' }));
    expect(await screen.findByText(/Görev 1/)).toBeTruthy();
    const packCall = vi
      .mocked(globalThis.fetch)
      .mock.calls.find((c) => c[0] === '/api/ai/task-pack')!;
    const packBody = JSON.parse(String((packCall[1] as RequestInit).body)) as {
      phase: string;
      daysAway: number;
    };
    expect(packBody.phase).toBe('return');
    expect(packBody.daysAway).toBe(30);
    expect((await repo.getPacks()).length).toBe(1);
  });
});
