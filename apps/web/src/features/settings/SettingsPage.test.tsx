import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { YolDefteriV1 } from '@ilmek/shared';
import { createRepo, useAppStore } from '../../store';
import { SettingsPage } from './SettingsPage';

const SAMPLE_DEFTER: YolDefteriV1 = {
  v: 1,
  id: 'abcdef1234567890',
  alias: 'Deniz',
  grade: 5,
  subjects: ['matematik'],
  prefs: { format: 'steps', tts: true, extraTime: false },
  topics: [],
  tasks: { total: 0, recent: [] },
  trip: { phase: 'before', routeCodes: [] },
  handoff: { lines: ['', ''], status: 'none', origin: 'template' },
  noteTags: [],
  rev: 1,
  parentRev: 0,
  updatedAt: 1700000000,
};

describe('SettingsPage', () => {
  beforeEach(async () => {
    const repo = createRepo(`settings-test-${Math.random()}`);
    await repo.saveActive(SAMPLE_DEFTER);
    await repo.saveSettings({ consent: true, aiEnabled: true, role: 'student' });
    useAppStore.getState().setRepo(repo);
    await useAppStore.getState().hydrate();
  });

  it('YZ kapatınca ayarı anında günceller ve Cihazdaki Veriyi Sil her şeyi temizler', async () => {
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId('toggle-ai'));
    await waitFor(async () => {
      expect((await useAppStore.getState().repo.getSettings()).aiEnabled).toBe(false);
    });

    fireEvent.click(screen.getByTestId('clear-all-button'));
    fireEvent.click(screen.getByTestId('confirm-dialog-ok'));

    await waitFor(async () => {
      expect(await useAppStore.getState().repo.getActive()).toBeNull();
      expect(useAppStore.getState().defter).toBeNull();
      expect((await useAppStore.getState().repo.getSettings()).consent).toBe(false);
    });
  });
});
