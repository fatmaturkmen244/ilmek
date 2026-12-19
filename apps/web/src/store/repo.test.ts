import { describe, expect, it } from 'vitest';
import type { CurriculumMap, DiagKit, TaskPack, YolDefteriV1 } from '@ilmek/shared';
import { createRepo } from './repo';

function makeTestDefter(): YolDefteriV1 {
  return {
    v: 1,
    id: 'abcdef1234567890',
    alias: 'Yıldız',
    grade: 4,
    subjects: ['matematik'],
    prefs: { format: 'visual', tts: true, extraTime: false },
    topics: [
      {
        id: 'm4-toplama',
        title: 'Doğal Sayılarla Toplama',
        subject: 'matematik',
        state: 'needs_support',
        confidence: 0.4,
        evidenceCount: 1,
        source: 'diagnosis',
        at: 1700000000,
      },
    ],
    tasks: { total: 0, recent: [] },
    trip: { phase: 'before', routeCodes: [] },
    handoff: { lines: ['', ''], status: 'none', origin: 'template' },
    noteTags: [],
    rev: 1,
    parentRev: 0,
    updatedAt: 1700000000,
  };
}

function makeTestMap(): CurriculumMap {
  return {
    mapId: 'map-4-mat',
    grade: 4,
    subject: 'matematik',
    alignment: 'unverified',
    generatedAt: 1700000000,
    topics: Array.from({ length: 8 }, (_, i) => ({
      id: `m4-konu-${i + 1}`,
      title: `Konu ${i + 1}`,
      order: i + 1,
      prereq: [],
    })),
  };
}

function makeTestKit(): DiagKit {
  return {
    kitId: 'kit-1',
    grade: 4,
    subject: 'matematik',
    reviewStatus: 'auto_verified',
    generatedAt: 1700000000,
    items: [
      {
        itemId: 'i1-m',
        topicId: 'm4-toplama',
        level: 'medium',
        stem: '12 + 15 kaç eder?',
        options: ['25', '27', '29'],
        correctIndex: 1,
        explainShort: '12 ile 15 toplamı 27 eder.',
        verification: { checks: ['schema', 'recompute'], solverAgrees: true },
      },
    ],
  };
}

function makeTestPack(): TaskPack {
  const mkTask = (n: number) => ({
    taskId: `task-${n}`,
    topicId: 'm4-toplama',
    minutes: 5 as const,
    title: `Görev ${n}`,
    steps: [
      { kind: 'explain' as const, text: 'Birlikleri ve onlukları ayrı toplayalım.' },
      { kind: 'example' as const, text: 'Örnek: 12 + 15 = 27.' },
    ],
    check: {
      stem: '14 + 13 kaç eder?',
      options: ['25', '27', '28'] as [string, string, string],
      correctIndex: 1 as const,
      explainShort: '14 + 13 = 27.',
    },
    verification: { checks: ['schema' as const, 'recompute' as const], solverAgrees: true },
  });
  return {
    packId: 'pack-1',
    grade: 4,
    subject: 'matematik',
    phase: 'before',
    reviewStatus: 'auto_verified',
    generatedAt: 1700000000,
    tasks: [mkTask(1), mkTask(2), mkTask(3)],
  };
}

describe('IndexedDB Repo', () => {
  it('aktif defter, baseline, harita, kit, paket, flag ve ayarları yazar, okur ve clearAll ile temizler', async () => {
    const repo = createRepo(`repo-test-${Math.random()}`);
    const d = makeTestDefter();
    const map = makeTestMap();
    const kit = makeTestKit();
    const pack = makeTestPack();

    expect(await repo.getActive()).toBeNull();
    expect(await repo.getSettings()).toEqual({ consent: false, aiEnabled: false, role: 'student' });

    await repo.saveActive(d);
    await repo.saveBaseline(d);
    await repo.saveMap(map);
    await repo.saveKit(kit);
    await repo.savePack(pack);
    await repo.flagItem('task-1');
    await repo.saveSettings({ consent: true, aiEnabled: true, role: 'student' });

    expect((await repo.getActive())?.alias).toBe('Yıldız');
    expect((await repo.getBaseline(d.id))?.id).toBe(d.id);
    expect((await repo.getMap(4, 'matematik'))?.mapId).toBe('map-4-mat');
    expect(await repo.getKits()).toHaveLength(1);
    expect(await repo.getPacks()).toHaveLength(1);
    expect(await repo.isFlagged('task-1')).toBe(true);
    expect(await repo.isFlagged('task-2')).toBe(false);
    expect((await repo.getSettings()).aiEnabled).toBe(true);

    const key1 = await repo.getSigningKey();
    const key2 = await repo.getSigningKey();
    expect(key1.kid).toBe(key2.kid);
    expect(key1.pair.privateKey.extractable).toBe(false);

    await repo.clearAll();
    expect(await repo.getActive()).toBeNull();
    expect(await repo.getBaseline(d.id)).toBeNull();
    expect(await repo.getMap(4, 'matematik')).toBeNull();
    expect(await repo.getKits()).toHaveLength(0);
    expect(await repo.getPacks()).toHaveLength(0);
    expect(await repo.isFlagged('task-1')).toBe(false);
    expect(await repo.getSettings()).toEqual({ consent: false, aiEnabled: false, role: 'student' });
  });
});
