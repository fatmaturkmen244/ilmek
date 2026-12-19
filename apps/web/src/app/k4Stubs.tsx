// TODO(K4): K4 apps/web/src/features/qr ve features/teacher bileşenlerini eklediğinde
// bu geçici stub'lar yerine doğrudan K4'ün bileşenleri import edilecek.
// K3 olarak K4'ün dizinlerine dokunmuyoruz (docs/01-GOREV-DAGILIMI.md).
import { useState } from 'react';
import { decodeDefter, encodeDefter, type VerifyStatus, type YolDefteriV1 } from '@ilmek/shared';
import { BigButton } from '../ui/BigButton';

export interface VerifyBannerProps {
  status: VerifyStatus;
}

const VERIFY_LABELS: Record<VerifyStatus, { text: string; classes: string }> = {
  signed_valid: {
    text: 'Öğretmen onaylı ve imzalı (onaydan sonra değişmedi).',
    classes: 'border-emerald-700 bg-emerald-50 text-emerald-950',
  },
  unsigned: {
    text: 'İmzasız Yol Defteri (öğretmen onayı yok).',
    classes: 'border-slate-500 bg-slate-100 text-slate-900',
  },
  draft_unapproved: {
    text: 'YZ taslağı — henüz öğretmen onayı yok.',
    classes: 'border-amber-700 bg-amber-100 text-amber-950',
  },
  signature_invalid: {
    text: 'Uyarı: İmza doğrulanamadı. İçerik onaydan sonra değiştirilmiş olabilir.',
    classes: 'border-red-700 bg-red-50 text-red-950',
  },
};

export function VerifyBanner({ status }: VerifyBannerProps) {
  const info = VERIFY_LABELS[status];
  return (
    <div
      role="status"
      className={`rounded-2xl border-2 px-4 py-3 text-sm font-bold ${info.classes}`}
    >
      {info.text}
    </div>
  );
}

export interface QrDisplayProps {
  defter: YolDefteriV1;
}

export function QrDisplay({ defter }: QrDisplayProps) {
  const [copied, setCopied] = useState(false);

  let encodedCode = '';
  let encodeError: string | null = null;
  try {
    encodedCode = encodeDefter(defter).code;
  } catch {
    encodeError = 'Yol Defteri kodu oluşturulamadı.';
  }

  const handleCopy = async () => {
    if (!encodedCode) return;
    try {
      await navigator.clipboard.writeText(encodedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border-2 border-slate-300 bg-white p-4">
      <p className="text-sm font-bold text-slate-900">Yol Defteri Yedek Kodu (ILM1)</p>
      {encodeError ? (
        <p className="text-sm font-semibold text-red-800">{encodeError}</p>
      ) : (
        <>
          <textarea
            readOnly
            aria-label="Yol Defteri yedek kodu"
            value={encodedCode}
            rows={4}
            className="w-full rounded-xl border-2 border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900"
          />
          <BigButton variant="secondary" fullWidth onClick={() => void handleCopy()}>
            {copied ? '✓ Kopyalandı' : 'Kodu Kopyala'}
          </BigButton>
          <p className="text-xs text-slate-600">
            Not: Tam ekran QR görseli ve yazdırma kartı K4 modülü bağlandığında burada görünecek.
          </p>
        </>
      )}
    </div>
  );
}

export interface DefterImportDialogProps {
  onImported: (d: YolDefteriV1, status: VerifyStatus) => void;
}

export function DefterImportDialog({ onImported }: DefterImportDialogProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleDecode = async () => {
    setError(null);
    if (!code.trim()) {
      setError('Lütfen ILM1: ile başlayan yedek kodunu yapıştır.');
      return;
    }
    setBusy(true);
    try {
      const res = await decodeDefter(code);
      if (!res.ok) {
        setError(`Kod okunamadı (${res.error}). Lütfen eksiksiz yapıştırdığından emin ol.`);
        return;
      }
      onImported(res.defter, res.status);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border-2 border-slate-300 bg-white p-4">
      <label htmlFor="defter-import-code" className="block text-sm font-bold text-slate-900">
        Yedek Kodu Yapıştır (ILM1:...)
      </label>
      <textarea
        id="defter-import-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={3}
        placeholder="ILM1:..."
        className="w-full rounded-xl border-2 border-slate-400 bg-white p-3 font-mono text-xs text-slate-900"
      />
      {error ? (
        <p role="alert" className="text-sm font-semibold text-red-800">
          {error}
        </p>
      ) : null}
      <BigButton variant="primary" fullWidth disabled={busy} onClick={() => void handleDecode()}>
        {busy ? 'Çözümleniyor...' : 'Defteri Geri Yükle'}
      </BigButton>
    </div>
  );
}

export function TeacherPlaceholderPage({ mode }: { mode?: 'donus' }) {
  return (
    <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-6">
      <h2 className="text-xl font-extrabold text-slate-950">
        {mode === 'donus' ? 'Öğretmen Dönüş Akışı' : 'Öğretmen Paneli'}
      </h2>
      <p className="text-base leading-relaxed text-slate-700">
        {mode === 'donus'
          ? 'Dönüş tarihin Yol Defterine kaydedildi. Öğretmen dönüş toparlama ekranı (K4) entegre edildiğinde burada açılacak.'
          : 'Öğretmen estafet paneli ve QR ekranları (K4) entegre edildiğinde bu sekmede açılacak.'}
      </p>
    </section>
  );
}
