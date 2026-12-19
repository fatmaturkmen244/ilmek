import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { CONSENT_HEADER, type CurriculumMap } from '@ilmek/shared';
import { AiClientError, createRepo, useAiClient, useAppStore } from './index';

function makeValidMap(): CurriculumMap {
  return {
    mapId: 'map-3-mat',
    grade: 3,
    subject: 'matematik',
    alignment: 'unverified',
    generatedAt: 1700000000,
    topics: Array.from({ length: 8 }, (_, i) => ({
      id: `m3-k${i + 1}`,
      title: `Konu ${i + 1}`,
      order: i + 1,
      prereq: [],
    })),
  };
}

describe('useAiClient gizlilik ve hata eşleme', () => {
  beforeEach(() => {
    useAppStore.getState().setRepo(createRepo(`ai-client-test-${Math.random()}`));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rıza kapalıyken HİÇ fetch çağrısı yapmaz ve NO_CONSENT döner', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    useAppStore.getState().setSettings({ consent: false, aiEnabled: false, role: 'student' });

    const { result } = renderHook(() => useAiClient());
    await expect(
      result.current.fetchCurriculumMap({ grade: 3, subject: 'matematik' }),
    ).rejects.toMatchObject({ code: 'NO_CONSENT' });

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rıza açık ama YZ kapalıyken HİÇ fetch çağrısı yapmaz ve AI_OFF döner', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    useAppStore.getState().setSettings({ consent: true, aiEnabled: false, role: 'student' });

    const { result } = renderHook(() => useAiClient());
    await expect(
      result.current.fetchCurriculumMap({ grade: 3, subject: 'matematik' }),
    ).rejects.toMatchObject({ code: 'AI_OFF' });

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rıza ve YZ açıkken X-Ilmek-Consent: 1 başlığıyla istek atar ve yanıtı doğrular', async () => {
    const validMap = makeValidMap();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(validMap), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    useAppStore.getState().setSettings({ consent: true, aiEnabled: true, role: 'student' });

    const { result } = renderHook(() => useAiClient());
    const map = await result.current.fetchCurriculumMap({ grade: 3, subject: 'matematik' });

    expect(map.mapId).toBe('map-3-mat');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe('/api/curriculum/map');
    expect((init?.headers as Record<string, string>)[CONSENT_HEADER]).toBe('1');
    expect(init?.body).toBe(JSON.stringify({ grade: 3, subject: 'matematik' }));
  });

  it('sunucu ApiError yanıtını AiClientError olarak eşler', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 'VERIFICATION_FAILED', retryable: true, message: 'Doğrulama başarısız' },
        }),
        { status: 502, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    useAppStore.getState().setSettings({ consent: true, aiEnabled: true, role: 'student' });

    const { result } = renderHook(() => useAiClient());
    await expect(
      result.current.fetchCurriculumMap({ grade: 3, subject: 'matematik' }),
    ).rejects.toBeInstanceOf(AiClientError);
  });

  it('strict şema gereği yasak alan (alias/note/id) içeren isteği ağa çıkmadan reddeder', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    useAppStore.getState().setSettings({ consent: true, aiEnabled: true, role: 'student' });

    const { result } = renderHook(() => useAiClient());
    const badPayload = { grade: 3, subject: 'matematik', alias: 'Gizli' } as unknown as {
      grade: number;
      subject: 'matematik';
    };
    await expect(result.current.fetchCurriculumMap(badPayload)).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
