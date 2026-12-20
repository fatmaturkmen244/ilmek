import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { requestPersistentStorage } from '../pwa/storage';
import { AppRoutes } from '../routes';
import { useAiClient, useEffectiveAiMode, useSettings } from '../store';
import { AppShell } from '../ui';
import { getDeviceRole, sectionOf, setDeviceRole } from './deviceRole';

export function AppContent() {
  const { settings, hydrated } = useSettings();
  const aiMode = useEffectiveAiMode();
  const { checkHealth } = useAiClient();

  const { pathname } = useLocation();

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  // Rol hiç seçilmemişken öğrenci bölümüne doğrudan gelindiyse cihaz öğrenci olarak hatırlanır.
  // Öğretmen rolü yalnızca açık seçimle (ana sayfa) hatırlanır.
  useEffect(() => {
    if (getDeviceRole() === null && sectionOf(pathname) === 'ogrenci') setDeviceRole('ogrenci');
  }, [pathname]);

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
