import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { createRepo, useAppStore } from '../store';
import { App } from './App';

describe('App kabuğu', () => {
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
});
