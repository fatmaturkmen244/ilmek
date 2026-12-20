import { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useDefter } from '../store';
import { APP_AD, ROL_METIN } from './metin';
import { ROLE_HOME, setDeviceRole, useDeviceRole, type DeviceRole } from './deviceRole';

/**
 * Ana sayfa (/): cihaz bir rol hatırlıyorsa o bölüme yönlendirir, yoksa rol seçtirir.
 * Seçim yalnızca bu cihazda durur; öğretmen paneli ayrıca PIN kapısıyla korunur.
 */
export function RoleChooser() {
  const role = useDeviceRole();
  const navigate = useNavigate();
  const { defter, hydrated } = useDefter();

  // Defteri olan eski kurulumlar öğrenci cihazı sayılır, yeniden sorulmaz.
  useEffect(() => {
    if (!role && hydrated && defter) setDeviceRole('ogrenci');
  }, [role, hydrated, defter]);

  if (role) return <Navigate to={ROLE_HOME[role]} replace />;
  if (!hydrated || defter) {
    return (
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-6 text-center text-base font-bold text-slate-700">
        Yükleniyor...
      </div>
    );
  }

  const choose = (r: DeviceRole) => {
    setDeviceRole(r);
    navigate(ROLE_HOME[r], { replace: true });
  };

  const cardClass =
    'flex min-h-[96px] w-full flex-col items-start justify-center gap-1 rounded-3xl border-2 border-slate-300 bg-white p-5 text-left hover:border-blue-700 hover:bg-blue-50 focus-visible:outline-4 focus-visible:outline-blue-700 cursor-pointer';

  return (
    <div className="space-y-5" data-testid="device-role-choice">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-slate-950">{APP_AD}</h1>
        <p className="mt-2 text-xl font-bold text-slate-900">{ROL_METIN.baslik}</p>
      </div>
      <button
        type="button"
        className={cardClass}
        onClick={() => choose('ogrenci')}
        data-testid="device-role-student"
      >
        <span className="text-xl font-extrabold text-slate-950">{ROL_METIN.ogrenci}</span>
        <span className="text-base text-slate-700">{ROL_METIN.ogrenciAciklama}</span>
      </button>
      <button
        type="button"
        className={cardClass}
        onClick={() => choose('ogretmen')}
        data-testid="device-role-teacher"
      >
        <span className="text-xl font-extrabold text-slate-950">{ROL_METIN.ogretmen}</span>
        <span className="text-base text-slate-700">{ROL_METIN.ogretmenAciklama}</span>
      </button>
      <p className="text-center text-sm text-slate-700">{ROL_METIN.aciklama}</p>
    </div>
  );
}
