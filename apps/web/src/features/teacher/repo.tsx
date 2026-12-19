// K4: yerel depo erişimi. TODO(K3): store/ hazır olunca bu dosya yalnızca K3'ün useRepo()'sunu
// dışa aktarmalı (02 bölüm 8). Şimdilik sözleşmenin K4'ün kullandığı alt kümesini bellek içi uygular.
import { createContext, useContext, type ReactNode } from 'react';
import { generateSigningKey, type YolDefteriV1 } from '@ilmek/shared';

export type TeacherRole = 'student' | 'sender' | 'receiver';

export interface TeacherRepo {
  getActive(): Promise<YolDefteriV1 | null>;
  saveActive(d: YolDefteriV1): Promise<void>;
  saveBaseline(d: YolDefteriV1): Promise<void>;
  getBaseline(id: string): Promise<YolDefteriV1 | null>;
  getSigningKey(): Promise<{ pair: CryptoKeyPair; kid: string }>;
  getRole(): Promise<TeacherRole>;
  setRole(r: TeacherRole): Promise<void>;
}

export function createMemoryRepo(): TeacherRepo {
  let active: YolDefteriV1 | null = null;
  const baselines = new Map<string, YolDefteriV1>();
  let key: { pair: CryptoKeyPair; kid: string } | null = null;
  let role: TeacherRole = 'student';
  return {
    getActive: async () => active,
    saveActive: async (d) => void (active = d),
    saveBaseline: async (d) => void baselines.set(d.id, d),
    getBaseline: async (id) => baselines.get(id) ?? null,
    getSigningKey: async () => (key ??= await generateSigningKey()),
    getRole: async () => role,
    setRole: async (r) => void (role = r),
  };
}

const Ctx = createContext<TeacherRepo | null>(null);
let fallback: TeacherRepo | null = null;

export function TeacherRepoProvider({
  repo,
  children,
}: {
  repo: TeacherRepo;
  children: ReactNode;
}) {
  return <Ctx.Provider value={repo}>{children}</Ctx.Provider>;
}

export function useTeacherRepo(): TeacherRepo {
  return useContext(Ctx) ?? (fallback ??= createMemoryRepo());
}
