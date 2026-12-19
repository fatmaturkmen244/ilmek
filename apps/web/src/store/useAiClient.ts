// 02 Bölüm 6 & 9: useAiClient — /api çağrıları, rıza başlığı, strict zod doğrulama, offline kontrolü.
import { useCallback } from 'react';
import {
  ApiErrorSchema,
  CONSENT_HEADER,
  CurriculumMapRequestSchema,
  CurriculumMapSchema,
  DiagKitSchema,
  DiagnosticKitRequestSchema,
  HandoffSummaryRequestSchema,
  HandoffSummaryResponseSchema,
  HealthResponseSchema,
  TaskPackRequestSchema,
  TaskPackSchema,
  type ApiError,
  type ApiErrorCode,
  type CurriculumMap,
  type CurriculumMapRequest,
  type DiagKit,
  type DiagnosticKitRequest,
  type HandoffSummaryRequest,
  type HandoffSummaryResponse,
  type HealthResponse,
  type TaskPack,
  type TaskPackRequest,
} from '@ilmek/shared';
import { API_HATA_METIN } from '../app/metin';
import { useAppStore } from './hooks';

export class AiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly retryable: boolean;

  constructor(code: ApiErrorCode, retryable: boolean, message?: string) {
    super(message ?? API_HATA_METIN[code]);
    this.name = 'AiClientError';
    this.code = code;
    this.retryable = retryable;
  }

  toApiError(): ApiError {
    return {
      error: {
        code: this.code,
        retryable: this.retryable,
        message: this.message,
      },
    };
  }
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function mapStatusToError(status: number, body: unknown): AiClientError {
  const parsed = ApiErrorSchema.safeParse(body);
  if (parsed.success) {
    const { code, retryable } = parsed.data.error;
    return new AiClientError(code, retryable, API_HATA_METIN[code]);
  }
  if (status === 403) return new AiClientError('NO_CONSENT', false);
  if (status === 429) return new AiClientError('RATE_LIMITED', true);
  if (status === 400) return new AiClientError('BAD_REQUEST', false);
  return new AiClientError('AI_UNAVAILABLE', true);
}

interface SafeParseSchema<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false };
}

async function postAuthorized<Req, Res>(
  path: string,
  reqSchema: SafeParseSchema<Req>,
  resSchema: SafeParseSchema<Res>,
  payload: Req,
): Promise<Res> {
  const { settings } = useAppStore.getState();

  // KR-5: Rıza yoksa veya YZ kapalıysa HİÇ ağ isteği atma.
  if (!settings.consent) {
    throw new AiClientError('NO_CONSENT', false);
  }
  if (!settings.aiEnabled) {
    throw new AiClientError('AI_OFF', false);
  }
  if (!isOnline()) {
    throw new AiClientError('AI_UNAVAILABLE', true);
  }

  // Strict zod doğrulaması: alias, note, defter id gibi yasak alanlar asla geçemez.
  const validated = reqSchema.safeParse(payload);
  if (!validated.success) {
    throw new AiClientError('BAD_REQUEST', false);
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [CONSENT_HEADER]: '1',
      },
      body: JSON.stringify(validated.data),
    });
  } catch {
    throw new AiClientError('AI_UNAVAILABLE', true);
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    // Boş veya JSON olmayan hata gövdesi için null kalır.
  }

  if (!response.ok) {
    throw mapStatusToError(response.status, json);
  }

  const parsedRes = resSchema.safeParse(json);
  if (!parsedRes.success) {
    throw new AiClientError('VERIFICATION_FAILED', true);
  }
  return parsedRes.data;
}

export interface AiClient {
  checkHealth: () => Promise<HealthResponse | null>;
  fetchCurriculumMap: (req: CurriculumMapRequest) => Promise<CurriculumMap>;
  fetchDiagnosticKit: (req: DiagnosticKitRequest) => Promise<DiagKit>;
  fetchTaskPack: (req: TaskPackRequest) => Promise<TaskPack>;
  fetchHandoffSummary: (req: HandoffSummaryRequest) => Promise<HandoffSummaryResponse>;
}

export function useAiClient(): AiClient {
  const setServerAiMode = useAppStore((s) => s.setServerAiMode);

  const checkHealth = useCallback(async (): Promise<HealthResponse | null> => {
    if (!isOnline()) return null;
    try {
      const res = await fetch('/api/health', { method: 'GET' });
      if (!res.ok) return null;
      const json: unknown = await res.json();
      const parsed = HealthResponseSchema.safeParse(json);
      if (!parsed.success) return null;
      setServerAiMode(parsed.data.aiMode);
      return parsed.data;
    } catch {
      return null;
    }
  }, [setServerAiMode]);

  const fetchCurriculumMap = useCallback(
    (req: CurriculumMapRequest) =>
      postAuthorized('/api/curriculum/map', CurriculumMapRequestSchema, CurriculumMapSchema, req),
    [],
  );

  const fetchDiagnosticKit = useCallback(
    (req: DiagnosticKitRequest) =>
      postAuthorized('/api/ai/diagnostic-kit', DiagnosticKitRequestSchema, DiagKitSchema, req),
    [],
  );

  const fetchTaskPack = useCallback(
    (req: TaskPackRequest) =>
      postAuthorized('/api/ai/task-pack', TaskPackRequestSchema, TaskPackSchema, req),
    [],
  );

  const fetchHandoffSummary = useCallback(
    (req: HandoffSummaryRequest) =>
      postAuthorized(
        '/api/ai/handoff-summary',
        HandoffSummaryRequestSchema,
        HandoffSummaryResponseSchema,
        req,
      ),
    [],
  );

  return {
    checkHealth,
    fetchCurriculumMap,
    fetchDiagnosticKit,
    fetchTaskPack,
    fetchHandoffSummary,
  };
}
