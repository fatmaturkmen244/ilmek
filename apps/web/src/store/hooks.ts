import { useCallback, useEffect } from 'react';
import { create } from 'zustand';
import type { AiMode, YolDefteriV1 } from '@ilmek/shared';
import { defaultRepo } from './repo';
import { DEFAULT_SETTINGS, type Repo, type Settings } from './types';

interface AppStoreState {
  repo: Repo;
  defter: YolDefteriV1 | null;
  settings: Settings;
  serverAiMode: AiMode;
  hydrated: boolean;
  hydrating: boolean;
  hydrate: () => Promise<void>;
  setDefter: (d: YolDefteriV1 | null) => void;
  setSettings: (s: Settings) => void;
  setServerAiMode: (m: AiMode) => void;
  setRepo: (r: Repo) => void;
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  repo: defaultRepo,
  defter: null,
  settings: { ...DEFAULT_SETTINGS },
  serverAiMode: 'off',
  hydrated: false,
  hydrating: false,

  async hydrate() {
    if (get().hydrated || get().hydrating) return;
    set({ hydrating: true });
    try {
      const repo = get().repo;
      const [defter, settings] = await Promise.all([repo.getActive(), repo.getSettings()]);
      set({ defter, settings, hydrated: true, hydrating: false });
    } catch {
      set({ hydrated: true, hydrating: false });
    }
  },

  setDefter(defter) {
    set({ defter });
  },

  setSettings(settings) {
    set({ settings });
  },

  setServerAiMode(serverAiMode) {
    set({ serverAiMode });
  },

  setRepo(repo) {
    set({
      repo,
      defter: null,
      settings: { ...DEFAULT_SETTINGS },
      serverAiMode: 'off',
      hydrated: false,
      hydrating: false,
    });
  },
}));

export function useRepo(): Repo {
  return useAppStore((s) => s.repo);
}

export function useDefter(): {
  defter: YolDefteriV1 | null;
  hydrated: boolean;
  update: (fn: (d: YolDefteriV1) => YolDefteriV1) => Promise<void>;
  replace: (d: YolDefteriV1 | null) => Promise<void>;
} {
  const repo = useAppStore((s) => s.repo);
  const defter = useAppStore((s) => s.defter);
  const hydrated = useAppStore((s) => s.hydrated);
  const hydrate = useAppStore((s) => s.hydrate);
  const setDefter = useAppStore((s) => s.setDefter);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const update = useCallback(
    async (fn: (d: YolDefteriV1) => YolDefteriV1) => {
      const current = useAppStore.getState().defter ?? (await repo.getActive());
      if (!current) return;
      const next = fn(current);
      await repo.saveActive(next);
      setDefter(next);
    },
    [repo, setDefter],
  );

  const replace = useCallback(
    async (next: YolDefteriV1 | null) => {
      if (next) {
        await repo.saveActive(next);
      }
      setDefter(next);
    },
    [repo, setDefter],
  );

  return { defter, hydrated, update, replace };
}

export function useSettings(): {
  settings: Settings;
  hydrated: boolean;
  save: (next: Settings) => Promise<void>;
} {
  const repo = useAppStore((s) => s.repo);
  const settings = useAppStore((s) => s.settings);
  const hydrated = useAppStore((s) => s.hydrated);
  const hydrate = useAppStore((s) => s.hydrate);
  const setSettings = useAppStore((s) => s.setSettings);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const save = useCallback(
    async (next: Settings) => {
      await repo.saveSettings(next);
      setSettings(next);
    },
    [repo, setSettings],
  );

  return { settings, hydrated, save };
}

export function useEffectiveAiMode(): AiMode {
  const settings = useAppStore((s) => s.settings);
  const serverAiMode = useAppStore((s) => s.serverAiMode);
  if (!settings.consent || !settings.aiEnabled) return 'off';
  return serverAiMode;
}
