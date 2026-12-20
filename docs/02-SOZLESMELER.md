# 02: TEKNİK SÖZLEŞMELER (v4)

Bu dosya kişiler arası bağlayıcı arayüzlerin ilk halidir. M1 sonrası kaynak, `packages/shared` kodudur. Sözleşme değişikliği yalnızca K1'in onayıyla yapılır. Değişen alanlar PR açıklamasında "SÖZLEŞME DEĞİŞİKLİĞİ" başlığıyla duyurulur.

## 1. YolDefteriV1 (K-01) — `packages/shared/src/defter/schema.ts`

```ts
export type TopicState = 'mastered' | 'in_progress' | 'needs_support' | 'not_measured';
export type TopicSource = 'diagnosis' | 'task' | 'teacher' | 'ai_draft';
export type Phase = 'before' | 'road' | 'return';
export type FormatPref = 'visual' | 'example' | 'steps';
export type Subject = 'matematik' | 'turkce' | 'fen'; // açık olanlar ENABLED_SUBJECTS ile belirlenir

export interface TopicEntry {
  id: string;            // konu haritası id'si (ör. "m5-kesirler-toplama"), max 40 karakter
  title: string;         // max 60 karakter, serbest metin DEĞİL: haritadan gelir
  subject: Subject;
  state: TopicState;
  confidence: number;    // 0..1
  evidenceCount: number; // 0..255
  source: TopicSource;
  at: number;            // epoch saniye
}

export interface TaskLogEntry { taskId: string; topicId: string; result: 'ok' | 'partial' | 'retry'; at: number; }

export type NoteTag = 'gorsel_iyi' | 'sesli_iyi' | 'kisa_gorev' | 'tekrar_gerek' | 'cekingen' | 'hizli_ilerler' | 'ek_sure';

export interface HandoffSummary {
  lines: [string, string];       // her biri ≤140 karakter
  status: 'none' | 'draft' | 'approved';
  origin: 'ai' | 'template' | 'teacher_edit';
  approvedAt?: number;
}

export interface YolDefteriV1 {
  v: 1;
  id: string;                     // 12+ karakter rastgele (crypto), ad İÇERMEZ
  alias: string;                  // rumuz, max 20 karakter, sunucuya GİTMEZ
  grade: number;                  // 1..8
  subjects: Subject[];            // en az 1
  prefs: { format: FormatPref; tts: boolean; extraTime: boolean };
  topics: TopicEntry[];           // en çok 60
  tasks: { total: number; recent: TaskLogEntry[] }; // recent en çok 8
  trip: { phase: Phase; leftAt?: number; returnedAt?: number; routeCodes: string[] }; // routeCodes: il plaka kodu
  handoff: HandoffSummary;
  noteTags: NoteTag[];
  note?: string;                  // ≤120 karakter, varsayılan QR'a girmez, ASLA sunucuya gitmez
  rev: number;                    // her değişiklikte +1
  parentRev: number;
  updatedAt: number;
  sig?: { alg: 'ES256'; kid: string; value: string; signedAt: number; demo: true; pk: string }; // hackathonda demo: true; pk = kompakt açık anahtar "x.y"
}
```

Kurallar: Zod şeması tek kaynaktır, tüm uzunluk/aralık sınırları şemada zorlanır. `strict()` kullanılır. Alan eklemek için sürüm yükselt (`v: 2`), yeni alan sessizce eklenmez.

## 2. Codec (K-02) — `packages/shared/src/codec/`

```ts
export type VerifyStatus = 'signed_valid' | 'unsigned' | 'draft_unapproved' | 'signature_invalid';
export interface EncodeOptions { includeNote?: boolean; maxChars?: number /* varsayılan 900 */; }
export interface EncodeResult { code: string /* "ILM1:" ile başlar */; length: number; truncated: boolean; }

export function encodeDefter(d: YolDefteriV1, opt?: EncodeOptions): EncodeResult;
export type DecodeResult =
  | { ok: true; defter: YolDefteriV1; status: VerifyStatus }
  | { ok: false; error: 'BAD_PREFIX' | 'BAD_CHECKSUM' | 'BAD_FORMAT' | 'BAD_SCHEMA' | 'TOO_LONG' };
export function decodeDefter(code: string): Promise<DecodeResult>;   // imza doğrulaması async (WebCrypto)

export function signDefter(d: YolDefteriV1, key: CryptoKeyPair, kid: string): Promise<YolDefteriV1>;
```

Kodlama: kısa anahtarlı dizi/obje → JSON → `lz-string` `compressToEncodedURIComponent` → `ILM1:` + CRC32 (8 hex) + `.` + gövde. Sınır aşılırsa sıralı kırpma: önce `tasks.recent`, sonra `kazanılan` konular sayaca döner, sonra not, en son `devam eden`. Destek gereken konular asla kırpılmaz. İmza açık anahtarı `sig.pk` alanında taşınır (kompakt JWK `x.y`, base64url, 43+1+43 karakter); `decode` imzayı bununla doğrular. `kid` anahtar parmak izidir: SHA-256(`pk`) ilk 12 bayt, base64url (`keyIdFromPublicKey`); `signDefter` uyuşmayan `kid` ile hata verir. İmza kapsamı YALNIZCA öğretmenin mühürlediği devir bloğudur: kanonik JSON `{ v, id, grade, subjects, handoff: { lines, status, origin, approvedAt }, noteTags }`. Görev/teşhis ilerlemesi (`topics`, `tasks`), not, rota ve tercihler imza dışındadır; bu yüzden çocuk yolda çalışırken imza geçerli kalır, blokta tek karakter değişimi `signature_invalid` olur.
`applyTaskResult`, `applyDiagnosis` ve `bump` devir bloğuna ve `sig`'e dokunmaz. Öğretmen özeti veya etiketleri değiştirirse `reviseHandoff` özeti `draft` yapar ve eski imzayı düşürür. `DecodeResult` (ok) ayrıca `hasPostSignProgress: boolean` taşır (imzadan sonra gerçek öğrenci aktivitesi: `tasks.recent` içinde `at > sig.signedAt` ya da kaynağı `task`/`diagnosis` olup `at > sig.signedAt` olan konu; boş `bump()` yanlış uyarı üretmez).

Kırpma ayrıntıları (M1): ölçülmemiş konular, geçmişten sonra ve kazanılanlardan önce düşer; her grupta en eski `at` önce gider. Kırpılan konular sayaçta tutulmaz, `truncated: true` döner. Hedefe sığmayıp 1800'e sığan kod hedefi aşarak döner; 1800'e de sığmazsa `encodeDefter` `Error('TOO_LONG')` fırlatır. Kırpılan alanlar imza dışında olduğundan kırpma imzayı bozmaz; devir özeti ve etiketler kırpılmaz.

Doğrulama durumu: imza geçerli → `signed_valid` (özet taslaksa `draft_unapproved`); imza geçersiz → `signature_invalid`; imza yok + özet `approved` → `signature_invalid` (elle değiştirilmiş onay); imza yok + `draft` → `draft_unapproved`; aksi halde `unsigned`. Ek yardımcılar: `verifyDefter(d)`, `generateSigningKey()` (çıkarılamaz anahtar + kid), `keyIdFromPublicKey(pk)`.

## 3. Birleştirme ve fark (K-05) — `packages/shared/src/merge/`

```ts
export function bump(d: YolDefteriV1, now?: number): YolDefteriV1;            // rev+1, parentRev=eski rev, updatedAt; devir bloğuna/imzaya dokunmaz
export function mergeDefter(a: YolDefteriV1, b: YolDefteriV1): YolDefteriV1;   // aynı id zorunlu
export interface DiffResult { tasksDone: number; improved: {topicId:string; title:string; from:TopicState; to:TopicState}[]; worsened: {...}[]; newTags: NoteTag[]; summaryChanged: boolean; }
export function diffDefter(baseline: YolDefteriV1, current: YolDefteriV1): DiffResult;
```

Konu çakışma önceliği: kaynak (`teacher` > `task` > `diagnosis` > `ai_draft`), eşitse `evidenceCount`, sonra `at`. Etiket, rota ve ders listeleri birleşir; `tasks.total` büyük olan, `recent` birleşip son 8; özet `approved` > `draft` > `none`; diğer alanlar `updatedAt`'i yeni olandan. Sonuç `rev = max+1`; birleşik devir bloğu seçilen özetin imzaladığı blokla aynıysa imza korunur, değilse düşer ve özet `draft`a iner. `diffDefter`'de `not_measured` olan ya da baseline'da olmayan konular iyileşen/kötüleşen sayılmaz.

## 4. Teşhis ve görev mantığı (B-02/B-04 mantığı) — `packages/shared/src/diagnosis/`

```ts
export interface DiagItem { itemId: string; topicId: string; level: 'medium' | 'easy'; stem: string; passage?: string; options: [string,string,string]; correctIndex: 0|1|2; explainShort: string; verification: ItemVerification; }
export interface DiagKit { kitId: string; grade: number; subject: Subject; items: DiagItem[]; reviewStatus: ReviewStatus; generatedAt: number; }
export interface DiagAnswer { itemId: string; chosen: 0|1|2; }
export function planNextItem(kit: DiagKit, answers: DiagAnswer[]): DiagItem | null;   // medium → (yanlışsa) easy akışı
export function scoreKit(kit: DiagKit, answers: DiagAnswer[]): { topicId: string; state: TopicState; confidence: number }[];
export function applyDiagnosis(d: YolDefteriV1, res: ReturnType<typeof scoreKit>, now?: number): YolDefteriV1;
export function applyTaskResult(d: YolDefteriV1, taskId: string, topicId: string, result: 'ok'|'partial'|'retry', now?: number): YolDefteriV1;
```

Puanlama: medium doğru → mastered (0.65); medium yanlış + easy doğru → in_progress (0.55); ikisi yanlış → needs_support (0.55); tek yanıt eksikse not_measured. Tek yanlış asla tek başına needs_support yapmaz. Görev sonucu: ok → durum bir adım iyileşir (needs_support→in_progress→mastered, ardışık 2 ok şartı mastered için); partial → değişmez, güven +0.05; retry → en kötü durum korunur. (M1 ayrıntısı: ok güven +0.1; not_measured + ok → in_progress; retry durumu ve güveni değiştirmez. Her iki fonksiyon rev artırmaz, çağıran `bump()` eder. Defterde olmayan konu eklenmez, başlık yalnızca haritadan gelir.)

## 5. Ortak YZ içerik tipleri — `packages/shared/src/api/`

```ts
export type ReviewStatus = 'auto_verified' | 'adult_approved';
export interface ItemVerification { checks: ('schema'|'recompute'|'solver'|'passage'|'safety'|'readability')[]; solverAgrees: boolean; }
export interface TaskStep { kind: 'explain'|'example'|'practice'; text: string; passage?: string; }
export interface MiniCheck { stem: string; options: [string,string,string]; correctIndex: 0|1|2; explainShort: string; }
export interface MicroTask { taskId: string; topicId: string; minutes: 5|7; title: string; steps: TaskStep[] /*2-3*/; check: MiniCheck; verification: ItemVerification; }
export interface TaskPack { packId: string; grade: number; subject: Subject; phase: Phase; tasks: MicroTask[] /*3-5*/; reviewStatus: ReviewStatus; generatedAt: number; }
export interface CurriculumTopic { id: string; title: string; order: number; prereq: string[]; }
export interface CurriculumMap { mapId: string; grade: number; subject: Subject; alignment: 'unverified'; topics: CurriculumTopic[] /*8-20*/; generatedAt: number; }
export type AiMode = 'live' | 'mock' | 'off';
export type ApiErrorCode = 'AI_OFF'|'AI_UNAVAILABLE'|'VERIFICATION_FAILED'|'BAD_REQUEST'|'NO_CONSENT'|'RATE_LIMITED';
export interface ApiError { error: { code: ApiErrorCode; retryable: boolean; message: string } }
```

## 6. HTTP API (sunucu: K1 çatı, K2 içerik) — hepsi `strict` zod, JSON, ≤16KB gövde

Her `/api/ai/*` ve `/api/curriculum/*` isteği `X-Ilmek-Consent: 1` başlığı taşır, yoksa `NO_CONSENT` (403).

| Uç nokta | İstek | Yanıt |
|---|---|---|
| `GET /api/health` | - | `{ ok: true, aiMode: AiMode, version: string }` |
| `POST /api/curriculum/map` | `{ grade:1..8, subject }` | `CurriculumMap` |
| `POST /api/ai/diagnostic-kit` | `{ grade, subject, topics:[{id,title}] (1..6), prefs:{format} }` | `DiagKit` |
| `POST /api/ai/task-pack` | `{ grade, subject, phase, daysAway?:int, topics:[{id,title,state,confidence}] (1..12), prefs:{format,extraTime}, recent:[{topicId,result}] (≤8) }` | `TaskPack` |
| `POST /api/ai/handoff-summary` | `{ grade, subjects, strengths:string[] (≤3, ≤60 kr), support:string[] (≤2), prefs:{format}, phase, tags: NoteTag[] }` | `{ lines:[string,string], mode: AiMode }` |

İstekte `alias`, `note`, `id`(defter), tarih, rota ASLA yoktur. `title`/`strengths`/`support` alanları yalnızca harf, rakam, boşluk ve `.,-()/:%` içerir (regex, K1'in şema yardımcısı `safeTitle`).

Sunucu çevre değişkenleri (`.env.example`, K1): `PORT`, `AI_MODE=live|mock|off`, `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_VERIFIER_MODEL`, `ENABLED_SUBJECTS=matematik,turkce`, `CACHE_DIR`, `RATE_LIMIT_PER_MIN`. `.env` repoya girmez.

## 7. LlmClient — `apps/api/src/ai/llm/` (K2)

```ts
export interface LlmClient {
  generateJson<T>(args: { system: string; user: string; schemaName: string; zod: z.ZodType<T>; temperature?: number; maxTokens?: number }): Promise<T>;
}
```

Adaptörler `mock` (yalnızca test/geliştirme) ve gerçek sağlayıcı. `AI_MODE=mock` iken arayüzde "TEST MODU" rozeti görünür (health `aiMode:'mock'`).

## 8. Yerel depo (K3) — `apps/web/src/store/` — K4 yalnızca bu arayüzü kullanır

```ts
export interface Repo {
  getActive(): Promise<YolDefteriV1 | null>;
  saveActive(d: YolDefteriV1): Promise<void>;          // rev kontrolü store içinde değil, çağıran bump() eder
  clearAll(): Promise<void>;
  saveBaseline(d: YolDefteriV1): Promise<void>;
  getBaseline(id: string): Promise<YolDefteriV1 | null>;
  saveMap(m: CurriculumMap): Promise<void>; getMap(grade:number, subject:Subject): Promise<CurriculumMap | null>;
  saveKit(k: DiagKit): Promise<void>; getKits(): Promise<DiagKit[]>;
  savePack(p: TaskPack): Promise<void>; getPacks(): Promise<TaskPack[]>;
  flagItem(itemId: string): Promise<void>; isFlagged(itemId: string): Promise<boolean>;
  getSigningKey(): Promise<{ pair: CryptoKeyPair; kid: string }>;   // yoksa üretir, çıkarılamaz anahtar
  getSettings(): Promise<Settings>; saveSettings(s: Settings): Promise<void>;
}
export interface Settings { consent: boolean; aiEnabled: boolean; role: 'student' | 'sender' | 'receiver'; }
export function useRepo(): Repo; export function useDefter(): { defter: YolDefteriV1|null; update(fn:(d:YolDefteriV1)=>YolDefteriV1): Promise<void> };
```

## 9. Paylaşılan arayüz bileşenleri

K3 sahibi (`apps/web/src/ui/` ve `features/player/`), K4 kullanır: `AppShell, TopNav, StatusBadge, ReviewBadge, AiModeBadge, OfflineBanner, TopicRow, BigButton, ProgressDots, ConfirmDialog, Toast, PrivacyNote, DiagnosisPlayer({kit, onDone(answers)}), TaskPlayer({task, onDone(result)}), useAiClient()` (`/api` çağrıları, rıza başlığı, hata eşleme, `online` kontrolü).

K4 sahibi (`apps/web/src/features/qr/` ve `features/teacher/`), K3 kullanır: `<DefterImportDialog onImported(d, status)>` (kamera/görsel/yapıştır), `<QrDisplay defter>`, `<VerifyBanner status>`.

Rotalar: `/` (rol seçici; cihaz seçilen rolü yerelde hatırlar ve o bölüme yönlendirir, K3), `/ogrenci` (kurulum veya ana ekran) ve `/ogrenci/*` (K3; dönüş akışı `/ogrenci/donus`, sayfası K4'ün `ReturnPage`'i), `/ogretmen/*` (K4; eski `/ogretmen/donus` → `/ogrenci/donus`), `/ayarlar` (K3, ortak). Her bölümün üst çubuğu yalnızca kendi sekmesini gösterir; diğer panele bağlantı yoktur, rol Ayarlar'dan değiştirilir. Rota tanımları `apps/web/src/routes.tsx` K3'tedir, K4 `features/teacher/routes.tsx` dışa aktarır, K3 bağlar.

## 10. Testler ve kalite kapısı

`pnpm check` = `typecheck` + `lint` + `test` (vitest) + `build`. `pnpm e2e` = Playwright (K1). PR'da `pnpm check` yeşil olmadan birleştirme yok. Kapsam: shared ≥%80, diğerleri anlamlı birim testi.
