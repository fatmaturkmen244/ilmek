import { BigButton } from '../../ui';
import { useSettings } from '../../store';
import { TLink } from './TLink';
import { lockTeacher } from './unlock';

/** E-01: rol seçici. Aktif rol ve ilgili eylem bağlantıları net görünür. Rol Settings.role'de saklanır. */
export function TeacherHome() {
  const { settings, hydrated, save } = useSettings();
  const role = settings.role;

  const choose = (r: 'sender' | 'receiver') => void save({ ...settings, role: r });

  if (!hydrated) return <p className="p-4 text-lg">Yükleniyor…</p>;

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-3xl font-bold">Öğretmen paneli</h1>
      <div role="group" aria-label="Rol seçimi" className="grid gap-3 sm:grid-cols-2">
        <BigButton
          data-testid="teacher-role-sender"
          aria-pressed={role === 'sender'}
          variant={role === 'sender' ? 'primary' : 'secondary'}
          onClick={() => choose('sender')}
        >
          Gönderen (çıkış)
        </BigButton>
        <BigButton
          data-testid="teacher-role-receiver"
          aria-pressed={role === 'receiver'}
          variant={role === 'receiver' ? 'primary' : 'secondary'}
          onClick={() => choose('receiver')}
        >
          Alan (varış)
        </BigButton>
      </div>

      {role === 'sender' && (
        <section className="space-y-3">
          <p className="text-lg">Çocuk yola çıkmadan önce defteri hazırlayın ve kodunu verin.</p>
          <div className="flex flex-wrap gap-3">
            <TLink to="/ogretmen/duzenle">Düzenle ve onayla</TLink>
            <TLink to="/ogretmen/gonderen">Çıkışa hazırla</TLink>
          </div>
        </section>
      )}
      {role === 'receiver' && (
        <section className="space-y-3">
          <p className="text-lg">Yeni gelen çocuğun Yol Defteri kodunu okuyun.</p>
          <TLink to="/ogretmen/alan">Defteri oku</TLink>
        </section>
      )}
      <BigButton
        data-testid="teacher-back-to-student"
        variant="secondary"
        onClick={() => {
          lockTeacher();
          void save({ ...settings, role: 'student' });
        }}
      >
        Öğrenci cihazına dön
      </BigButton>
    </main>
  );
}
