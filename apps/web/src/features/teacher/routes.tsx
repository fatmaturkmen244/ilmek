import type { ReactElement } from 'react';
import { EditPage } from './EditPage';
import { TeacherGate } from './TeacherGate';
import { ReceiverPage } from './ReceiverPage';
import { ReturnPage } from './ReturnPage';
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
  // Dönüş akışı (teşhis + köprü paketi) öğrencinin işidir; kapı dışında. Onay bağlantısı yalnızca öğretmen erişiminde görünür.
  { path: '/ogretmen/donus', element: <ReturnPage /> },
];
