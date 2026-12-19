import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { encodeDefter, type EncodeResult, type YolDefteriV1 } from '@ilmek/shared';
import { BigButton } from '../../ui';

const SUBJECT_NAME = { matematik: 'Matematik', turkce: 'Türkçe', fen: 'Fen Bilimleri' } as const;

export interface QrDisplayProps {
  defter: YolDefteriV1;
}

type Encoded = { ok: true; res: EncodeResult } | { ok: false };

/**
 * A-02: QR üretme ve dışa aktarma. Çevrimdışı çalışır, ağ isteği yok.
 * Not varsayılan olarak QR'a girmez; öğretmen açıkça işaretlerse girer (E-02).
 */
export function QrDisplay({ defter }: QrDisplayProps) {
  const [includeNote, setIncludeNote] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [full, setFull] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const enc = useMemo<Encoded>(() => {
    try {
      return { ok: true, res: encodeDefter(defter, { includeNote }) };
    } catch {
      return { ok: false };
    }
  }, [defter, includeNote]);

  useEffect(() => {
    if (!enc.ok) return;
    let live = true;
    QRCode.toDataURL(enc.res.code, {
      errorCorrectionLevel: enc.res.length > 1000 ? 'L' : 'M',
      margin: 4,
      scale: 8,
      color: { dark: '#000000', light: '#ffffff' },
    })
      .then((u) => live && setDataUrl(u))
      .catch(() => live && setDataUrl(null));
    return () => {
      live = false;
    };
  }, [enc]);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (!enc.ok) {
    return (
      <p role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-4 text-lg">
        Defter QR koduna sığmadı. Notu kapatıp tekrar deneyin.
      </p>
    );
  }

  const { code, length, truncated } = enc.res;
  const lines = defter.handoff.status === 'none' ? [] : defter.handoff.lines.filter(Boolean);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const download = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'yol-defteri.png';
    a.click();
  };

  return (
    <section data-testid="qr-display" aria-label="Yol Defteri QR kodu" className="space-y-4">
      {defter.note && (
        <label className="flex min-h-[52px] items-center gap-3 text-lg">
          <input
            type="checkbox"
            className="h-6 w-6"
            checked={includeNote}
            onChange={(e) => setIncludeNote(e.target.checked)}
          />
          Öğretmen notunu QR koduna ekle
        </label>
      )}
      {includeNote && (
        <p className="text-base text-amber-900">
          QR&apos;ı gören notu okuyabilir. Kimlik veya aile bilgisi yazılı olmamalı.
        </p>
      )}
      {truncated && (
        <p role="status" className="rounded-lg border-2 border-amber-600 bg-amber-50 p-3 text-base">
          Kod küçük kalsın diye eski görev kayıtları ve bazı konular kodun dışında bırakıldı. Destek
          gereken konular ve devir özeti kodda duruyor.
        </p>
      )}

      <div className="no-print flex justify-center">
        {dataUrl ? (
          <img
            data-testid="qr-image"
            src={dataUrl}
            alt="Yol Defteri QR kodu"
            className={`${full ? 'fixed inset-0 z-50 h-screen w-screen bg-white object-contain p-4' : 'h-60 w-60 max-w-full'} [image-rendering:pixelated]`}
            onClick={() => full && setFull(false)}
          />
        ) : (
          <p className="h-60 w-60 text-center text-lg">QR hazırlanıyor…</p>
        )}
      </div>
      {full && (
        <div className="fixed bottom-4 left-0 right-0 z-[60] flex justify-center">
          <BigButton onClick={() => setFull(false)}>Kapat</BigButton>
        </div>
      )}

      <p className="no-print text-center text-sm text-slate-700">Kod uzunluğu: {length} karakter</p>
      <p data-testid="qr-code-text" className="sr-only">
        {code}
      </p>

      <div className="no-print grid gap-3 sm:grid-cols-2">
        <BigButton data-testid="qr-fullscreen" onClick={() => setFull(true)} disabled={!dataUrl}>
          Tam ekran göster
        </BigButton>
        <BigButton
          data-testid="qr-download"
          variant="secondary"
          onClick={download}
          disabled={!dataUrl}
        >
          PNG indir
        </BigButton>
        <BigButton data-testid="qr-copy" variant="secondary" onClick={copy}>
          {copied ? 'Kopyalandı ✓' : 'Kodu kopyala'}
        </BigButton>
        <BigButton
          data-testid="qr-print"
          variant="secondary"
          onClick={() => window.print()}
          disabled={!dataUrl}
        >
          Yazdır (kart)
        </BigButton>
      </div>

      <style>{`
        .print-card { display: none; }
        @media print {
          body * { visibility: hidden; }
          .print-card, .print-card * { visibility: visible; }
          .print-card { display: block; position: absolute; inset: 0; padding: 24mm; }
          .no-print { display: none !important; }
        }
      `}</style>
      <div className="print-card" aria-hidden="true">
        <h1 style={{ fontSize: '36pt', fontWeight: 700 }}>Yol Defteri</h1>
        {dataUrl && <img src={dataUrl} alt="" style={{ width: '110mm', height: '110mm' }} />}
        <p style={{ fontSize: '20pt', marginTop: '8mm' }}>
          {defter.grade}. sınıf · {defter.subjects.map((x) => SUBJECT_NAME[x]).join(', ')}
        </p>
        {lines.length > 0 ? (
          lines.map((l, i) => (
            <p key={i} style={{ fontSize: '20pt', marginTop: '4mm' }}>
              {l}
            </p>
          ))
        ) : (
          <p style={{ fontSize: '20pt', marginTop: '4mm' }}>Devir özeti yok.</p>
        )}
      </div>
    </section>
  );
}
