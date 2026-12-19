import { useEffect, useState } from 'react';
import { Btn } from '../qr/Btn';
import { TLink } from './TLink';
import { useTeacherRepo, type TeacherRole } from './repo';

/** E-01: rol seçici. Aktif rol ve ilgili eylem bağlantıları net görünür. */
export function TeacherHome() {
  const repo = useTeacherRepo();
  const [role, setRole] = useState<TeacherRole>('student');

  useEffect(() => {
    void repo.getRole().then(setRole);
  }, [repo]);

  const choose = async (r: TeacherRole) => {
    await repo.setRole(r);
    setRole(r);
  };

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-3xl font-bold">Öğretmen paneli</h1>
      <div role="group" aria-label="Rol seçimi" className="grid gap-3 sm:grid-cols-2">
        <Btn
          aria-pressed={role === 'sender'}
          variant={role === 'sender' ? 'primary' : 'secondary'}
          onClick={() => void choose('sender')}
        >
          Gönderen (çıkış)
        </Btn>
        <Btn
          aria-pressed={role === 'receiver'}
          variant={role === 'receiver' ? 'primary' : 'secondary'}
          onClick={() => void choose('receiver')}
        >
          Alan (varış)
        </Btn>
      </div>

      {role === 'sender' && (
        <section className="space-y-3">
          <p className="text-lg">Çocuk yola çıkmadan önce defteri hazırlayın ve kodunu verin.</p>
          <TLink href="/ogretmen/gonderen">Çıkışa hazırla</TLink>
        </section>
      )}
      {role === 'receiver' && (
        <section className="space-y-3">
          <p className="text-lg">Yeni gelen çocuğun Yol Defteri kodunu okuyun.</p>
          <TLink href="/ogretmen/alan">Defteri oku</TLink>
        </section>
      )}
      {role === 'student' && <p className="text-lg text-slate-700">Başlamak için bir rol seçin.</p>}
    </main>
  );
}
