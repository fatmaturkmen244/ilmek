import type { ReactElement } from 'react';
import { EditPage } from './EditPage';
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
  { path: '/ogretmen', element: <TeacherHome /> },
  { path: '/ogretmen/gonderen', element: <SenderPage /> },
  { path: '/ogretmen/duzenle', element: <EditPage /> },
  { path: '/ogretmen/alan', element: <ReceiverPage /> },
  { path: '/ogretmen/donus', element: <ReturnPage /> },
];
