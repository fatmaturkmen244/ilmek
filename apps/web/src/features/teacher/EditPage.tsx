import { useEffect, useState } from 'react';
import {
  LIMITS,
  NOTE_TAGS,
  verifyDefter,
  type NoteTag,
  type TopicEntry,
  type TopicState,
  type VerifyStatus,
} from '@ilmek/shared';
import { API_HATA_METIN } from '../../app/metin';
import { BigButton, ConfirmDialog } from '../../ui';
import { AiClientError, useAiClient, useDefter, useRepo, useSettings } from '../../store';
import { QrDisplay, VerifyBanner } from '../qr';
import { CompetencyMap } from './CompetencyMap';
import { useTeacherAccess } from './unlock';
import {
  approveAndSign,
  lineProblem,
  saveSummaryDraft,
  setNote,
  setTags,
  setTopicState,
  templateSummary,
  toSummaryRequest,
} from './handoff';
import { NOTE_TAG_TEXT } from './labels';

const MEASURED: TopicState[] = ['needs_support', 'in_progress', 'mastered'];

/**
 * E-02 düzeltme/etiket/not, E-03 YZ devir özeti, E-04 onay ve imza. Not YZ'ye hiç gitmez.
 */
export function EditPage() {
  const { defter, hydrated, update } = useDefter();
  const repo = useRepo();
  const { settings } = useSettings();
  const { canSign } = useTeacherAccess();
  const ai = useAiClient();

  const [lines, setLines] = useState<[string, string]>(['', '']);
  const [noteText, setNoteText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmEdit, setConfirmEdit] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [verify, setVerify] = useState<VerifyStatus | null>(null);

  // Kayıtlı özet/not dışarıdan değişince (oluştur, kaydet, onay) alanları eşitle; yazarken ezme.
  const syncKey = defter
    ? `${defter.id}|${defter.handoff.status}|${defter.handoff.lines.join('\n')}|${defter.note ?? ''}`
    : '';
  const [prevKey, setPrevKey] = useState('');
  if (syncKey !== prevKey) {
    setPrevKey(syncKey);
    if (defter) {
      setLines([defter.handoff.lines[0], defter.handoff.lines[1]]);
      setNoteText(defter.note ?? '');
    }
  }

  useEffect(() => {
    if (!defter) return;
    let live = true;
    void verifyDefter(defter).then((v) => live && setVerify(v));
    return () => {
      live = false;
    };
  }, [defter]);

  if (!hydrated) return <p className="p-4 text-lg">Yükleniyor…</p>;
  if (!defter) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <h1 className="text-3xl font-bold">Defteri düzenle ve onayla</h1>
        <p className="mt-3 text-lg">Bu cihazda Yol Defteri yok.</p>
      </main>
    );
  }

  const h = defter.handoff;
  const aiAvailable = settings.consent && settings.aiEnabled;
  const approved = h.status === 'approved';
  const problem = lineProblem(lines);

  const generate = async () => {
    setBusy(true);
    setMsg(null);
    try {
      let result: [string, string];
      let origin: 'ai' | 'template' = 'template';
      if (aiAvailable) {
        try {
          const res = await ai.fetchHandoffSummary(toSummaryRequest(defter));
          result = res.lines;
          origin = 'ai';
        } catch (e) {
          setMsg(
            `${e instanceof AiClientError ? e.message : API_HATA_METIN.AI_UNAVAILABLE} Şablon özet kullanıldı.`,
          );
          result = templateSummary(defter);
        }
      } else {
        result = templateSummary(defter);
      }
      setLines(result);
      await update((d) => saveSummaryDraft(d, result, origin));
    } finally {
      setBusy(false);
    }
  };

  const saveEditedLines = async () => {
    await update((d) => saveSummaryDraft(d, lines, 'teacher_edit'));
    setConfirmEdit(false);
  };

  const approve = async () => {
    // Savunma katmanı: imza yalnızca açık öğretmen cihazında; öğrenci cihazında anahtar hiç üretilmez.
    if (!canSign) {
      setMsg('Onay için öğretmen cihazında kilidi açın.');
      return;
    }
    setBusy(true);
    try {
      const key = await repo.getSigningKey();
      const base = saveSummaryDraft(defter, lines, defterOrigin(), undefined);
      const signed = await approveAndSign(base, key);
      await update(() => signed);
      setMsg('Onaylandı ve imzalandı.');
    } catch {
      setMsg('Onaylanamadı. Satırları kontrol edin.');
    } finally {
      setBusy(false);
    }
  };

  // Satırlar elle değiştiyse kaynak teacher_edit, değişmediyse mevcut köken korunur.
  const defterOrigin = () =>
    lines[0] === h.lines[0] && lines[1] === h.lines[1] ? h.origin : ('teacher_edit' as const);

  const changeState = (t: TopicEntry, s: TopicState) =>
    void update((d) => setTopicState(d, t.id, s));
  const toggleTag = (tag: NoteTag) =>
    void update((d) =>
      setTags(
        d,
        d.noteTags.includes(tag) ? d.noteTags.filter((x) => x !== tag) : [...d.noteTags, tag],
      ),
    );

  return (
    <main className="mx-auto max-w-2xl space-y-8 p-4">
      <h1 className="text-3xl font-bold">Defteri düzenle ve onayla</h1>

      <CompetencyMap
        defter={defter}
        renderAction={(t) => (
          <label className="flex items-center gap-2 text-base">
            <span className="sr-only">{t.title} için durum</span>
            <select
              data-testid={`topic-state-${t.id}`}
              data-state={t.state}
              aria-label={`${t.title} için durum`}
              value={MEASURED.includes(t.state) ? t.state : ''}
              onChange={(e) => changeState(t, e.target.value as TopicState)}
              className="min-h-[48px] rounded-lg border-2 border-slate-500 px-2 text-base"
            >
              {!MEASURED.includes(t.state) && <option value="">Henüz ölçülmedi</option>}
              <option value="needs_support">Destek gerekli</option>
              <option value="in_progress">Devam ediyor</option>
              <option value="mastered">Kazanıldı</option>
            </select>
          </label>
        )}
      />

      <section aria-label="Öğrenme ipuçları" className="space-y-3">
        <h2 className="text-2xl font-bold">Öğrenme ipuçları</h2>
        {NOTE_TAGS.map((tag) => (
          <label key={tag} className="flex min-h-[48px] items-center gap-3 text-lg">
            <input
              type="checkbox"
              className="h-6 w-6"
              checked={defter.noteTags.includes(tag)}
              onChange={() => toggleTag(tag)}
            />
            {NOTE_TAG_TEXT[tag]}
          </label>
        ))}
        {approved && (
          <p className="text-base text-amber-900">
            İpucunu değiştirirseniz onay kalkar, yeniden onaylamanız gerekir.
          </p>
        )}
      </section>

      <section aria-label="Not" className="space-y-2">
        <h2 className="text-2xl font-bold">Not (isteğe bağlı)</h2>
        <p className="text-base text-amber-900">
          QR&apos;ı gören notu okuyabilir; kimlik veya aile bilgisi yazmayın. Not yapay zekâya
          gönderilmez.
        </p>
        <textarea
          aria-label="Öğretmen notu"
          value={noteText}
          maxLength={LIMITS.noteMax}
          onChange={(e) => setNoteText(e.target.value)}
          rows={2}
          className="w-full rounded-lg border-2 border-slate-500 p-3 text-lg"
        />
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-700">
            {noteText.length}/{LIMITS.noteMax}
          </span>
          <BigButton variant="secondary" onClick={() => void update((d) => setNote(d, noteText))}>
            Notu kaydet
          </BigButton>
        </div>
      </section>

      <section aria-label="Devir özeti" className="space-y-3">
        <h2 className="text-2xl font-bold">Devir özeti</h2>
        <SummaryBadge status={h.status} origin={h.origin} />
        <BigButton data-testid="handoff-generate" onClick={() => void generate()} disabled={busy}>
          {aiAvailable ? 'Özet taslağı oluştur' : 'Şablondan özet oluştur'}
        </BigButton>
        {!aiAvailable && (
          <p className="text-base text-slate-700">
            Yapay zekâ kapalı veya izin verilmemiş, kural tabanlı şablon kullanılır.
          </p>
        )}
        {([0, 1] as const).map((i) => (
          <div key={i}>
            <label className="block text-lg font-semibold" htmlFor={`satir-${i}`}>
              {i + 1}. satır
            </label>
            <textarea
              id={`satir-${i}`}
              data-testid={`handoff-line-${i + 1}`}
              value={lines[i]}
              rows={2}
              onChange={(e) => {
                const next: [string, string] = [lines[0], lines[1]];
                next[i] = e.target.value;
                setLines(next);
              }}
              className="w-full rounded-lg border-2 border-slate-500 p-3 text-lg"
            />
            <span
              className={`text-sm ${lines[i].length > LIMITS.handoffLineMax ? 'font-bold text-red-800' : 'text-slate-700'}`}
            >
              {lines[i].length}/{LIMITS.handoffLineMax}
            </span>
          </div>
        ))}
        {problem && lines.some((l) => l !== '') && (
          <p role="alert" className="text-base font-semibold text-red-800">
            {problem}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <BigButton
            variant="secondary"
            disabled={!!problem || busy}
            onClick={() => (approved ? setConfirmEdit(true) : void saveEditedLines())}
          >
            Taslağı kaydet
          </BigButton>
          <BigButton
            data-testid="handoff-approve-sign"
            disabled={!!problem || busy || approved}
            onClick={() => void approve()}
          >
            Onayla ve imzala
          </BigButton>
        </div>
        {msg && (
          <p role="status" className="text-lg font-semibold">
            {msg}
          </p>
        )}
      </section>

      {approved && (
        <section aria-label="QR" className="space-y-3">
          {verify && <VerifyBanner status={verify} />}
          <BigButton variant="secondary" onClick={() => setShowQr((v) => !v)}>
            {showQr ? 'QR kodunu gizle' : 'QR kodunu göster'}
          </BigButton>
          {showQr && <QrDisplay defter={defter} />}
        </section>
      )}

      <ConfirmDialog
        open={confirmEdit}
        title="Onay kalkacak"
        description="Onaylı özeti değiştirirseniz imza düşer ve özet yeniden onay bekler. Devam edilsin mi?"
        confirmLabel="Evet, düzenle"
        onConfirm={() => void saveEditedLines()}
        onCancel={() => setConfirmEdit(false)}
      />
    </main>
  );
}

function SummaryBadge({
  status,
  origin,
}: {
  status: 'none' | 'draft' | 'approved';
  origin: 'ai' | 'template' | 'teacher_edit';
}) {
  if (status === 'none')
    return (
      <p data-testid="handoff-status" data-status="none" className="text-lg text-slate-700">
        Henüz özet yok.
      </p>
    );
  if (status === 'approved') {
    return (
      <p
        data-testid="handoff-status"
        data-status="approved"
        className="rounded-lg border-2 border-green-700 bg-green-50 p-3 text-lg font-bold text-green-950"
      >
        ✓ Öğretmen onaylı
      </p>
    );
  }
  const label =
    origin === 'ai'
      ? 'YZ taslağı, onay bekliyor'
      : origin === 'template'
        ? 'Şablon taslağı, onay bekliyor'
        : 'Düzenlenmiş taslak, onay bekliyor';
  return (
    <p
      data-testid="handoff-status"
      data-status="draft"
      className="rounded-lg border-2 border-amber-600 bg-amber-50 p-3 text-lg font-bold text-amber-950"
    >
      ! {label}
    </p>
  );
}
