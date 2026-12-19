// K-03 + 02 Bölüm 8: IndexedDB (idb) ile yerel Repo uygulaması.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  CurriculumMapSchema,
  DiagKitSchema,
  TaskPackSchema,
  YolDefteriV1Schema,
  generateSigningKey,
  type CurriculumMap,
  type DiagKit,
  type Subject,
  type TaskPack,
  type YolDefteriV1,
} from '@ilmek/shared';
import { clearServiceWorkerCaches } from '../pwa/storage';
import { DEFAULT_SETTINGS, type Repo, type Settings } from './types';

interface StoredSigningKey {
  pair: CryptoKeyPair;
  kid: string;
}

interface IlmekDbSchema extends DBSchema {
  active: { key: string; value: YolDefteriV1 };
  baselines: { key: string; value: YolDefteriV1 };
  maps: { key: string; value: CurriculumMap };
  kits: { key: string; value: DiagKit };
  packs: { key: string; value: TaskPack };
  flags: { key: string; value: { itemId: string; flaggedAt: number } };
  keys: { key: string; value: StoredSigningKey };
  settings: { key: string; value: Settings };
}

const DB_VERSION = 1;
const ACTIVE_KEY = 'current';
const SIGNING_KEY = 'device-es256';
const SETTINGS_KEY = 'app-settings';

function mapKey(grade: number, subject: Subject): string {
  return `${grade}:${subject}`;
}

export function createRepo(dbName = 'ilmek-yol-defteri'): Repo {
  let dbPromise: Promise<IDBPDatabase<IlmekDbSchema>> | null = null;
  let memoryKeyFallback: StoredSigningKey | null = null;

  function getDb(): Promise<IDBPDatabase<IlmekDbSchema>> {
    if (!dbPromise) {
      dbPromise = openDB<IlmekDbSchema>(dbName, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('active')) db.createObjectStore('active');
          if (!db.objectStoreNames.contains('baselines')) db.createObjectStore('baselines');
          if (!db.objectStoreNames.contains('maps')) db.createObjectStore('maps');
          if (!db.objectStoreNames.contains('kits')) db.createObjectStore('kits');
          if (!db.objectStoreNames.contains('packs')) db.createObjectStore('packs');
          if (!db.objectStoreNames.contains('flags')) db.createObjectStore('flags');
          if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys');
          if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings');
        },
      });
    }
    return dbPromise;
  }

  return {
    async getActive() {
      const db = await getDb();
      const raw = await db.get('active', ACTIVE_KEY);
      if (!raw) return null;
      const parsed = YolDefteriV1Schema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    },

    async saveActive(d: YolDefteriV1) {
      const valid = YolDefteriV1Schema.parse(d);
      const db = await getDb();
      await db.put('active', valid, ACTIVE_KEY);
    },

    async clearAll() {
      const db = await getDb();
      const stores = [
        'active',
        'baselines',
        'maps',
        'kits',
        'packs',
        'flags',
        'keys',
        'settings',
      ] as const;
      const tx = db.transaction(stores, 'readwrite');
      await Promise.all([...stores.map((s) => tx.objectStore(s).clear()), tx.done]);
      memoryKeyFallback = null;
      await clearServiceWorkerCaches();
    },

    async saveBaseline(d: YolDefteriV1) {
      const valid = YolDefteriV1Schema.parse(d);
      const db = await getDb();
      await db.put('baselines', valid, valid.id);
    },

    async getBaseline(id: string) {
      const db = await getDb();
      const raw = await db.get('baselines', id);
      if (!raw) return null;
      const parsed = YolDefteriV1Schema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    },

    async saveMap(m: CurriculumMap) {
      const valid = CurriculumMapSchema.parse(m);
      const db = await getDb();
      await db.put('maps', valid, mapKey(valid.grade, valid.subject));
    },

    async getMap(grade: number, subject: Subject) {
      const db = await getDb();
      const raw = await db.get('maps', mapKey(grade, subject));
      if (!raw) return null;
      const parsed = CurriculumMapSchema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    },

    async saveKit(k: DiagKit) {
      const valid = DiagKitSchema.parse(k);
      const db = await getDb();
      await db.put('kits', valid, valid.kitId);
    },

    async getKits() {
      const db = await getDb();
      const all = await db.getAll('kits');
      return all
        .map((x) => DiagKitSchema.safeParse(x))
        .filter((r) => r.success)
        .map((r) => r.data)
        .sort((a, b) => b.generatedAt - a.generatedAt);
    },

    async savePack(p: TaskPack) {
      const valid = TaskPackSchema.parse(p);
      const db = await getDb();
      await db.put('packs', valid, valid.packId);
    },

    async getPacks() {
      const db = await getDb();
      const all = await db.getAll('packs');
      return all
        .map((x) => TaskPackSchema.safeParse(x))
        .filter((r) => r.success)
        .map((r) => r.data)
        .sort((a, b) => b.generatedAt - a.generatedAt);
    },

    async flagItem(itemId: string) {
      const db = await getDb();
      await db.put('flags', { itemId, flaggedAt: Math.floor(Date.now() / 1000) }, itemId);
    },

    async isFlagged(itemId: string) {
      const db = await getDb();
      const row = await db.get('flags', itemId);
      return row !== undefined;
    },

    async getSigningKey() {
      const db = await getDb();
      const existing = await db.get('keys', SIGNING_KEY);
      if (existing) return existing;
      if (memoryKeyFallback) return memoryKeyFallback;

      const generated = await generateSigningKey();
      try {
        await db.put('keys', generated, SIGNING_KEY);
      } catch {
        // Test ortamında (fake-indexeddb/jsdom) CryptoKey structuredClone desteklenmeyebilir.
        memoryKeyFallback = generated;
      }
      return generated;
    },

    async getSettings() {
      const db = await getDb();
      const raw = await db.get('settings', SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return {
        consent: Boolean(raw.consent),
        aiEnabled: Boolean(raw.aiEnabled),
        role: raw.role === 'sender' || raw.role === 'receiver' ? raw.role : 'student',
      };
    },

    async saveSettings(s: Settings) {
      const db = await getDb();
      await db.put('settings', { ...s }, SETTINGS_KEY);
    },
  };
}

export const defaultRepo: Repo = createRepo();
