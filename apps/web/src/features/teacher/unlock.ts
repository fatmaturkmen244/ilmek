import { useSyncExternalStore } from 'react';
import { useSettings } from '../../store';

/** Bu sekme oturumunda öğretmen kilidi açık mı? Sekme kapanınca biter; yenilemede korunur. */
const SS_KEY = 'ilmek-ogretmen-acik';
const listeners = new Set<() => void>();
let memory = false;

function read(): boolean {
  if (memory) return true;
  try {
    return sessionStorage.getItem(SS_KEY) === '1';
  } catch {
    return false;
  }
}

export function unlockTeacher(): void {
  memory = true;
  try {
    sessionStorage.setItem(SS_KEY, '1');
  } catch {
    /* sessionStorage yoksa yalnızca bellek */
  }
  listeners.forEach((l) => l());
}

export function lockTeacher(): void {
  memory = false;
  try {
    sessionStorage.removeItem(SS_KEY);
  } catch {
    /* yok say */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useTeacherUnlocked(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}

/**
 * Öğretmen erişimi: cihaz öğretmen cihazı (role sender/receiver) VE kilit açık.
 * İmza yalnızca bu durumda atılır; öğrenci cihazında imza anahtarı hiç üretilmez.
 */
export function useTeacherAccess(): {
  isTeacherDevice: boolean;
  unlocked: boolean;
  canSign: boolean;
} {
  const { settings } = useSettings();
  const unlocked = useTeacherUnlocked();
  const isTeacherDevice = settings.role !== 'student';
  return { isTeacherDevice, unlocked, canSign: isTeacherDevice && unlocked };
}

/**
 * Cihaz rolü baştan seçildi mi? (Öğrenci mi, öğretmen mi.) Seçim bu cihazda kalıcıdır; kimlik doğrulamaz.
 * Defteri olan eski cihazlar seçilmiş sayılır (bkz. HomeGate).
 */
const CHOSEN_KEY = 'ilmek-cihaz-rolu-secildi';

export function isDeviceRoleChosen(): boolean {
  try {
    return localStorage.getItem(CHOSEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markDeviceRoleChosen(): void {
  try {
    localStorage.setItem(CHOSEN_KEY, '1');
  } catch {
    /* localStorage yoksa her açılışta sorulur */
  }
}
