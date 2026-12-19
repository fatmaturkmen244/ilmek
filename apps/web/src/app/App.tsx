import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { requestPersistentStorage } from '../pwa/storage';
import { AppRoutes } from '../routes';
import { useAiClient, useEffectiveAiMode, useSettings } from '../store';
import { AppShell } from '../ui';

export function AppContent() {
  const { settings, hydrated } = useSettings();
  const aiMode = useEffectiveAiMode();
  const { checkHealth } = useAiClient();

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
    <AppShell aiMode={aiMode}>
      <AppRoutes />
    </AppShell>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
