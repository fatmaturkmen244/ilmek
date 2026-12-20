import type { ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { EditPage } from './EditPage';
import { TeacherGate } from './TeacherGate';
import { ReceiverPage } from './ReceiverPage';
import { SenderPage } from './SenderPage';
import { TeacherHome } from './TeacherHome';

export interface TeacherRoute {
  path: string;
  element: ReactElement;
}

/** K3 bunları kendi yönlendiricisine bağlar (02 bölüm 9). Yollar mutlaktır. */
export const teacherRoutes: TeacherRoute[] = [
  {
    path: '/ogretmen',
    element: (
      <TeacherGate>
        <TeacherHome />
      </TeacherGate>
    ),
  },
  {
    path: '/ogretmen/gonderen',
    element: (
      <TeacherGate>
        <SenderPage />
      </TeacherGate>
    ),
  },
  {
    path: '/ogretmen/duzenle',
    element: (
      <TeacherGate>
        <EditPage />
      </TeacherGate>
    ),
  },
  {
    path: '/ogretmen/alan',
    element: (
      <TeacherGate>
        <ReceiverPage />
      </TeacherGate>
    ),
  },
  // Dönüş akışı (teşhis + köprü paketi) öğrencinin işidir: öğrenci bölümünde /ogrenci/donus adresinde açılır.
  // Eski adres kırılmasın diye oraya yönlendirilir.
  { path: '/ogretmen/donus', element: <Navigate to="/ogrenci/donus" replace /> },
];
