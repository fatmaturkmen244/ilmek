import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createRepo, useAppStore } from '../store';
import { App, AppContent } from './App';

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
    expect(screen.getByTestId('onboarding-start')).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('/ogretmen rotasında K4 öğretmen panelini açar ve rıza yokken ağ isteği atmaz', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(
      <MemoryRouter initialEntries={['/ogretmen']}>
        <AppContent />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Gönderen/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Alan/i })).toBeTruthy();
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
