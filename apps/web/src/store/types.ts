import type { CurriculumMap, DiagKit, Subject, TaskPack, YolDefteriV1 } from '@ilmek/shared';

export interface Settings {
  consent: boolean;
  aiEnabled: boolean;
  role: 'student' | 'sender' | 'receiver';
}

export const DEFAULT_SETTINGS: Settings = {
  consent: false,
  aiEnabled: false,
  role: 'student',
};

export interface Repo {
  getActive(): Promise<YolDefteriV1 | null>;
  saveActive(d: YolDefteriV1): Promise<void>;
  clearAll(): Promise<void>;
  saveBaseline(d: YolDefteriV1): Promise<void>;
  getBaseline(id: string): Promise<YolDefteriV1 | null>;
  saveMap(m: CurriculumMap): Promise<void>;
  getMap(grade: number, subject: Subject): Promise<CurriculumMap | null>;
  saveKit(k: DiagKit): Promise<void>;
  getKits(): Promise<DiagKit[]>;
  savePack(p: TaskPack): Promise<void>;
  getPacks(): Promise<TaskPack[]>;
  flagItem(itemId: string): Promise<void>;
  isFlagged(itemId: string): Promise<boolean>;
  getSigningKey(): Promise<{ pair: CryptoKeyPair; kid: string }>;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
}
