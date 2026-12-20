import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { YolDefteriV1 } from '@ilmek/shared';
import { createRepo, useAppStore } from '../store';
import { App, AppContent } from './App';

const SAMPLE_DEFTER: YolDefteriV1 = {
  v: 1,
  id: 'abcdef1234567890',
  alias: 'Deniz',
  grade: 3,
  subjects: ['matematik'],
  prefs: { format: 'visual', tts: true, extraTime: false },
  topics: [],
  tasks: { total: 0, recent: [] },
  trip: { phase: 'before', routeCodes: [] },
  handoff: { lines: ['', ''], status: 'none', origin: 'template' },
  noteTags: [],
  rev: 1,
  parentRev: 0,
  updatedAt: 1700000000,
};

describe('App kabuğu ve K4 entegrasyonu', () => {
  beforeEach(() => {
    useAppStore.getState().setRepo(createRepo(`test-app-${Math.random()}`));
  });

  it('boş açılır, İlmek karşılama ekranını gösterir ve rıza yokken ağ isteği atmaz', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /İlmek/i })).toBeTruthy();
    });
    expect(screen.getByTestId('device-role-choice')).toBeTruthy();
    fireEvent.click(screen.getByTestId('device-role-student'));
    expect(screen.getByTestId('onboarding-start')).toBeTruthy();
    expect(screen.getByTestId('nav-student')).toBeTruthy();
    expect(screen.getByTestId('nav-teacher')).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('ilk açılışta "Ben öğretmenim" seçilince PIN kapısı hemen gelir', async () => {
    localStorage.removeItem('ilmek-cihaz-rolu-secildi');
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppContent />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByTestId('device-role-teacher'));
    await waitFor(() => expect(screen.getByTestId('teacher-gate')).toBeTruthy());
    expect(screen.getByTestId('teacher-pin-input')).toBeTruthy();
  });

  it('aktif defter varken ana ekranda E2E testid kancalarını (home-start-diagnosis, home-start-task) gösterir', async () => {
    const repo = createRepo(`test-home-${Math.random()}`);
    await repo.saveActive(SAMPLE_DEFTER);
    useAppStore.getState().setRepo(repo);

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppContent />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('home-start-diagnosis')).toBeTruthy();
      expect(screen.getByTestId('home-start-task')).toBeTruthy();
    });
  });

  it('/ogretmen rotasında öğrenci cihazına öğretmen kapısını gösterir ve rıza yokken ağ isteği atmaz', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(
      <MemoryRouter initialEntries={['/ogretmen']}>
        <AppContent />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('teacher-gate')).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: /Gönderen/i })).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
