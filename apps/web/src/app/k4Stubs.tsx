// TODO(K4): K4 /ogretmen/donus (E-06 dönüş toparlama) rotasını teacherRoutes içine eklediğinde
// bu geçici sayfa kaldırılacak.
import { useNavigate } from 'react-router-dom';
import { BigButton } from '../ui/BigButton';

export function TeacherReturnPendingPage() {
  const navigate = useNavigate();
  return (
    <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
      <h2 className="text-xl font-extrabold text-slate-950">Okula Dönüş Kaydedildi</h2>
      <p className="text-base leading-relaxed text-slate-700">
        Dönüş tarihin Yol Defterine işlendi. Öğretmen dönüş toparlama ekranı (E-06) eklendiğinde
        burada açılacak. Şimdilik Alan Öğretmen ekranından defterini inceleyebilirsin.
      </p>
      <BigButton variant="primary" fullWidth onClick={() => navigate('/ogretmen/alan')}>
        Alan Öğretmen Ekranına Geç
      </BigButton>
    </section>
  );
}
