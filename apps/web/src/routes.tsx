// 02 Bölüm 9: Rota tanımları K3'tedir; K4'ün teacherRoutes listesi buraya bağlanır.
// Arayüz adrese göre ayrılır: / rol seçtirir, /ogrenci/* öğrenci ekranları, /ogretmen/* öğretmen paneli.
import { Navigate, Route, Routes } from 'react-router-dom';
import { OnboardingPage } from './features/onboarding/OnboardingPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { DiagnosisPage } from './features/student/DiagnosisPage';
import { StudentHomePage } from './features/student/StudentHomePage';
import { TasksPage } from './features/student/TasksPage';
import { ReturnPage, teacherRoutes } from './features/teacher';
import { RoleChooser } from './app/RoleChooser';
import { useDefter } from './store';

function HomeGate() {
  const { defter, hydrated } = useDefter();
  if (!hydrated) {
    return (
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-6 text-center text-base font-bold text-slate-700">
        Yükleniyor...
      </div>
    );
  }
  return defter ? <StudentHomePage /> : <OnboardingPage />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RoleChooser />} />
      <Route path="/ogrenci" element={<HomeGate />} />
      <Route path="/ogrenci/teshis" element={<DiagnosisPage />} />
      <Route path="/ogrenci/gorevler" element={<TasksPage />} />
      <Route path="/ogrenci/donus" element={<ReturnPage />} />
      <Route path="/ayarlar" element={<SettingsPage />} />
      {teacherRoutes.map((r) => (
        <Route key={r.path} path={r.path} element={r.element} />
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
