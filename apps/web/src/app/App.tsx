import { useEffect, useMemo } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { TeacherRepoProvider, type TeacherRepo } from '../features/teacher';
import { requestPersistentStorage } from '../pwa/storage';
import { AppRoutes } from '../routes';
import { useAiClient, useAppStore, useEffectiveAiMode, useRepo, useSettings } from '../store';
import { AppShell } from '../ui';

export function AppContent() {
  const repo = useRepo();
  const { settings, hydrated } = useSettings();
  const aiMode = useEffectiveAiMode();
  const { checkHealth } = useAiClient();

  // K4 öğretmen panelini K3'ün gerçek IndexedDB deposuna ve Zustand durumuna bağlar.
  const teacherRepo = useMemo<TeacherRepo>(
    () => ({
      getActive: () => repo.getActive(),
      saveActive: async (d) => {
        await repo.saveActive(d);
        useAppStore.getState().setDefter(d);
      },
      saveBaseline: (d) => repo.saveBaseline(d),
      getBaseline: (id) => repo.getBaseline(id),
      getSigningKey: () => repo.getSigningKey(),
      getRole: async () => (await repo.getSettings()).role,
      setRole: async (role) => {
        const current = await repo.getSettings();
        const next = { ...current, role };
        await repo.saveSettings(next);
        useAppStore.getState().setSettings(next);
      },
    }),
    [repo],
  );

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  // KR-5: Rıza ve YZ açık değilse /api/health dahil HİÇBİR /api çağrısı yapılmaz.
  useEffect(() => {
    if (hydrated && settings.consent && settings.aiEnabled) {
      void checkHealth();
    }
  }, [hydrated, settings.consent, settings.aiEnabled, checkHealth]);

  return (
    <TeacherRepoProvider repo={teacherRepo}>
      <AppShell aiMode={aiMode}>
        <AppRoutes />
      </AppShell>
    </TeacherRepoProvider>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
