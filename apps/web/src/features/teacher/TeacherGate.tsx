import { useEffect, useState, type ReactNode } from 'react';
import { BigButton } from '../../ui';
import { useSettings } from '../../store';
import { checkPin, hasPin, PIN_RE, setPin } from './pin';
import { markDeviceRoleChosen, unlockTeacher, useTeacherUnlocked } from './unlock';

const KIMLIK_NOTU =
  'Bu kilit kimlik doğrulamaz; öğrencinin onay ve imza ekranlarına kazara girmesini önler. PIN yalnızca bu cihazda durur. Unutulursa tek yol tarayıcı verisini silmektir (defter de silinir).';

/**
 * Öğretmen sayfalarının kapısı. Öğrenci cihazı (role 'student') öğretmen cihazına ancak PIN ile çevrilir;
 * öğretmen cihazında her yeni oturumda PIN istenir.
 */
export function TeacherGate({ children }: { children: ReactNode }) {
  const { settings, hydrated, save } = useSettings();
  const unlocked = useTeacherUnlocked();
  const [pinExists, setPinExists] = useState<boolean | null>(null);
  const [pin, setPinText] = useState('');
  const [pin2, setPin2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void hasPin().then((v) => alive && setPinExists(v));
    return () => {
      alive = false;
    };
  }, []);

  const isStudentDevice = settings.role === 'student';
  if (hydrated && unlocked && !isStudentDevice) return <>{children}</>;
  if (!hydrated || pinExists === null) return <p className="p-4 text-lg">Yükleniyor…</p>;

  const finish = async () => {
    if (isStudentDevice) await save({ ...settings, role: 'sender' });
    markDeviceRoleChosen();
    unlockTeacher();
  };

  const submit = async () => {
    setError(null);
    if (!PIN_RE.test(pin)) {
      setError('PIN 4-6 rakamdan oluşmalı.');
      return;
    }
    setBusy(true);
    try {
      if (!pinExists) {
        if (pin !== pin2) {
          setError('İki PIN aynı değil.');
          return;
        }
        await setPin(pin);
        setPinExists(true);
        await finish();
        return;
      }
      const r = await checkPin(pin);
      if (r.ok) await finish();
      else if (r.reason === 'locked')
        setError(`Çok fazla yanlış deneme. ${r.waitSec} saniye bekleyin.`);
      else if (r.reason === 'wrong') setError(`PIN yanlış. Kalan deneme: ${r.left}.`);
      else setError('Bu cihazda PIN yok. Sayfayı yenileyip PIN belirleyin.');
    } finally {
      setBusy(false);
      setPinText('');
      setPin2('');
    }
  };

  const creating = !pinExists;
  return (
    <main data-testid="teacher-gate" className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-3xl font-bold">Öğretmen cihazı</h1>
      {isStudentDevice ? (
        <p className="text-lg">
          Bu bir <strong>öğrenci cihazı</strong>. Öğretmenseniz cihazı öğretmen cihazına çevirin;
          onay ve imza yalnızca öğretmen cihazında yapılır.
        </p>
      ) : (
        <p className="text-lg">Öğretmen paneli için PIN’inizi girin.</p>
      )}
      <label className="block text-lg font-semibold" htmlFor="ogretmen-pin">
        {creating ? 'Yeni PIN belirleyin (4-6 rakam)' : 'PIN'}
      </label>
      <input
        id="ogretmen-pin"
        data-testid="teacher-pin-input"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={pin}
        onChange={(e) => setPinText(e.target.value.replace(/\D/g, ''))}
        className="min-h-[56px] w-full rounded-lg border-2 border-slate-500 px-3 text-2xl tracking-widest"
      />
      {creating && (
        <>
          <label className="block text-lg font-semibold" htmlFor="ogretmen-pin2">
            PIN’i tekrar girin
          </label>
          <input
            id="ogretmen-pin2"
            data-testid="teacher-pin-confirm"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={pin2}
            onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))}
            className="min-h-[56px] w-full rounded-lg border-2 border-slate-500 px-3 text-2xl tracking-widest"
          />
        </>
      )}
      {error && (
        <p
          role="alert"
          data-testid="teacher-pin-error"
          className="rounded-lg border-2 border-red-700 bg-red-50 p-3 text-lg"
        >
          {error}
        </p>
      )}
      <BigButton data-testid="teacher-pin-submit" disabled={busy} onClick={() => void submit()}>
        {isStudentDevice ? 'Bu cihazı öğretmen cihazına çevir' : 'Kilidi aç'}
      </BigButton>
      <p className="text-base text-slate-700">{KIMLIK_NOTU}</p>
    </main>
  );
}
