import { useSyncExternalStore } from 'react';

/**
 * Cihazın arayüz rolü: öğrenci ekranları mı, öğretmen paneli mi açılsın?
 * Yalnızca bu cihazda (localStorage) durur, sunucuya gitmez, kişisel veri değildir.
 * Güvenlik sağlamaz; öğretmen paneli ayrıca TeacherGate (PIN) ile korunur.
 */
export type DeviceRole = 'ogrenci' | 'ogretmen';

const LS_KEY = 'ilmek-cihaz-rolu';
const listeners = new Set<() => void>();
let memory: DeviceRole | null = null;

function isRole(v: unknown): v is DeviceRole {
  return v === 'ogrenci' || v === 'ogretmen';
}

export function getDeviceRole(): DeviceRole | null {
  try {
    const v = localStorage.getItem(LS_KEY);
    return isRole(v) ? v : memory;
  } catch {
    return memory;
  }
}

function emit(): void {
  listeners.forEach((l) => l());
}

export function setDeviceRole(role: DeviceRole): void {
  memory = role;
  try {
    localStorage.setItem(LS_KEY, role);
  } catch {
    /* localStorage yoksa yalnızca bellek */
  }
  emit();
}

export function clearDeviceRole(): void {
  memory = null;
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    /* yok say */
  }
  emit();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useDeviceRole(): DeviceRole | null {
  return useSyncExternalStore(subscribe, getDeviceRole, () => null);
}

export const ROLE_HOME: Record<DeviceRole, string> = {
  ogrenci: '/ogrenci',
  ogretmen: '/ogretmen',
};

/** Adresin hangi bölüme ait olduğu. Dönüş akışı öğrencinin işidir. */
export function sectionOf(pathname: string): DeviceRole | null {
  if (pathname === '/ogretmen/donus') return 'ogrenci';
  if (pathname === '/ogretmen' || pathname.startsWith('/ogretmen/')) return 'ogretmen';
  if (pathname === '/ogrenci' || pathname.startsWith('/ogrenci/')) return 'ogrenci';
  return null;
}
