import { useNavigate } from 'react-router-dom';
import { BigButton } from '../../ui';
import { markDeviceRoleChosen } from './unlock';

/**
 * İlk açılışta cihazın kim için olduğunu sorar. Öğretmen seçilirse PIN hemen o anda istenir
 * (öğretmen kapısı); öğrenci seçilirse kurulum başlar.
 */
export function DeviceRoleChoice({ onStudent }: { onStudent: () => void }) {
  const navigate = useNavigate();
  return (
    <main data-testid="device-role-choice" className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-3xl font-bold">İlmek</h1>
      <h2 className="text-2xl font-semibold">Bu cihazı kim kullanıyor?</h2>
      <BigButton
        data-testid="device-role-student"
        onClick={() => {
          markDeviceRoleChosen();
          onStudent();
        }}
      >
        Ben öğrenciyim
      </BigButton>
      <BigButton
        data-testid="device-role-teacher"
        variant="secondary"
        onClick={() => {
          markDeviceRoleChosen();
          navigate('/ogretmen');
        }}
      >
        Ben öğretmenim
      </BigButton>
    </main>
  );
}
