import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { YolDefteriV1 } from '@ilmek/shared';
import { createRepo, useAppStore } from '../store';
import { App, AppContent } from './App';
import { clearDeviceRole, getDeviceRole, setDeviceRole } from './deviceRole';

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
    clearDeviceRole();
  });

  it('boş açılır, rol seçtirir; öğrenci seçilince karşılama ekranı gelir ve rıza yokken ağ isteği atmaz', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /İlmek/i })).toBeTruthy();
    });
    expect(screen.getByTestId('device-role-choice')).toBeTruthy();
    // Rol seçilmeden hiçbir panele gezinme sekmesi yok
    expect(screen.queryByTestId('nav-student')).toBeNull();
    expect(screen.queryByTestId('nav-teacher')).toBeNull();

    fireEvent.click(screen.getByTestId('device-role-student'));
    await waitFor(() => {
      expect(screen.getByTestId('onboarding-start')).toBeTruthy();
    });
    expect(getDeviceRole()).toBe('ogrenci');
    expect(screen.getByTestId('nav-student')).toBeTruthy();
    expect(screen.queryByTestId('nav-teacher')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('hatırlanan rol ana sayfada o bölüme yönlendirir: öğretmen panelinde öğrenci sekmesi görünmez', async () => {
    setDeviceRole('ogretmen');
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppContent />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('teacher-gate')).toBeTruthy();
    });
    expect(screen.getByTestId('nav-teacher')).toBeTruthy();
    expect(screen.queryByTestId('nav-student')).toBeNull();
    expect(screen.getByTestId('nav-settings')).toBeTruthy();
  });

  it('öğrenci bölümünde öğretmen sekmesi görünmez; rol seçilmemişse cihaz öğrenci olarak hatırlanır', async () => {
    render(
      <MemoryRouter initialEntries={['/ogrenci']}>
        <AppContent />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('onboarding-start')).toBeTruthy();
    });
    expect(screen.getByTestId('nav-student')).toBeTruthy();
    expect(screen.queryByTestId('nav-teacher')).toBeNull();
    expect(getDeviceRole()).toBe('ogrenci');
  });

  it('Ayarlar sayfası hatırlanan rolün sekmesini gösterir ve rol değiştirilince ana sayfa yeniden sorar', async () => {
    setDeviceRole('ogretmen');
    render(
      <MemoryRouter initialEntries={['/ayarlar']}>
        <AppContent />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('settings-change-role')).toBeTruthy();
    });
    expect(screen.getByTestId('nav-teacher')).toBeTruthy();
    expect(screen.queryByTestId('nav-student')).toBeNull();

    fireEvent.click(screen.getByTestId('settings-change-role'));
    await waitFor(() => {
      expect(screen.getByTestId('device-role-choice')).toBeTruthy();
    });
    expect(getDeviceRole()).toBeNull();
  });

  it('defteri olan eski kurulum ana sayfada rol sorulmadan öğrenci ana ekranına gider', async () => {
    const repo = createRepo(`test-legacy-${Math.random()}`);
    await repo.saveActive(SAMPLE_DEFTER);
    useAppStore.getState().setRepo(repo);
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppContent />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('home-start-diagnosis')).toBeTruthy();
    });
    expect(getDeviceRole()).toBe('ogrenci');
  });

  it('eski dönüş adresi (/ogretmen/donus) öğrenci bölümündeki dönüş akışına yönlendirir', async () => {
    setDeviceRole('ogrenci');
    render(
      <MemoryRouter initialEntries={['/ogretmen/donus']}>
        <AppContent />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('nav-student')).toBeTruthy();
    });
    expect(screen.queryByTestId('nav-teacher')).toBeNull();
    expect(screen.queryByTestId('teacher-gate')).toBeNull();
  });

  it('aktif defter varken ana ekranda E2E testid kancalarını (home-start-diagnosis, home-start-task) gösterir', async () => {
    const repo = createRepo(`test-home-${Math.random()}`);
    await repo.saveActive(SAMPLE_DEFTER);
    useAppStore.getState().setRepo(repo);

    render(
      <MemoryRouter initialEntries={['/ogrenci']}>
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
