import { useCallback, useEffect, useRef, useState } from 'react';
import { decodeDefter, type VerifyStatus, type YolDefteriV1 } from '@ilmek/shared';
import { BigButton } from '../../ui';
import { CAMERA_ERROR_TEXT, DECODE_ERROR_TEXT, IMAGE_NO_QR_TEXT } from './labels';
import { fileToRawImage, readQrText } from './qrImage';

export interface ImportInfo {
  /** İmzadan sonra ilerleme işlendi mi (decodeDefter sonucu). */
  hasPostSignProgress: boolean;
}

export interface DefterImportDialogProps {
  onImported: (d: YolDefteriV1, status: VerifyStatus, info: ImportInfo) => void;
  onClose?: () => void;
}

type Tab = 'camera' | 'image' | 'paste';

/**
 * A-03: defter okuma. 3 giriş yolu: kamera, görsel yükleme, kod yapıştırma.
 * Okuma sırasında hiçbir ağ isteği yapılmaz.
 */
export function DefterImportDialog({ onImported, onClose }: DefterImportDialogProps) {
  const [tab, setTab] = useState<Tab>('paste');
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [pasted, setPasted] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCode = useCallback(
    async (text: string): Promise<boolean> => {
      const res = await decodeDefter(text);
      if (!res.ok) {
        setError(DECODE_ERROR_TEXT[res.error]);
        setErrorCode(res.error);
        return false;
      }
      setError(null);
      setErrorCode(null);
      onImported(res.defter, res.status, { hasPostSignProgress: res.hasPostSignProgress });
      return true;
    },
    [onImported],
  );

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const raw = await fileToRawImage(file);
      const text = readQrText(raw);
      if (!text) {
        setError(IMAGE_NO_QR_TEXT);
        setErrorCode('NO_QR');
      } else await handleCode(text);
    } catch {
      setError(IMAGE_NO_QR_TEXT);
      setErrorCode('NO_QR');
    } finally {
      setBusy(false);
    }
  };

  const tabs: [Tab, string][] = [
    ['camera', 'Kamera'],
    ['image', 'Görsel'],
    ['paste', 'Kod yapıştır'],
  ];

  return (
    <div
      role="dialog"
      data-testid="qr-import-dialog"
      aria-label="Yol Defteri oku"
      className="space-y-4"
    >
      <div role="tablist" className="grid grid-cols-3 gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            data-testid={`qr-import-tab-${key}`}
            aria-selected={tab === key}
            className={`min-h-[52px] rounded-lg border-2 border-blue-800 text-lg font-semibold ${tab === key ? 'bg-blue-800 text-white' : 'bg-white text-blue-900'}`}
            onClick={() => {
              setTab(key);
              setError(null);
              setErrorCode(null);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'camera' && (
        <CameraScanner
          onText={handleCode}
          onError={(m) => {
            setError(m);
            setErrorCode(m ? 'CAMERA' : null);
          }}
        />
      )}

      {tab === 'image' && (
        <label className="block space-y-2 text-lg">
          <span>QR kodunun fotoğrafını veya ekran görüntüsünü seçin</span>
          <input
            type="file"
            data-testid="qr-import-file"
            accept="image/*"
            disabled={busy}
            className="block min-h-[52px] w-full text-base"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </label>
      )}

      {tab === 'paste' && (
        <div className="space-y-3">
          <label className="block text-lg" htmlFor="ilmek-kod">
            Kodu buraya yapıştırın
          </label>
          <textarea
            id="ilmek-kod"
            data-testid="qr-import-paste"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={4}
            spellCheck={false}
            className="w-full rounded-lg border-2 border-slate-500 p-3 font-mono text-base"
            placeholder="ILM1:..."
          />
          <BigButton
            data-testid="qr-import-submit"
            onClick={() => void handleCode(pasted)}
            disabled={pasted.trim() === ''}
          >
            Defteri oku
          </BigButton>
        </div>
      )}

      {error && (
        <p
          role="alert"
          data-testid="qr-import-error"
          data-error={errorCode ?? undefined}
          className="rounded-lg border-2 border-red-700 bg-red-50 p-3 text-lg"
        >
          {error}
        </p>
      )}
      {onClose && (
        <BigButton variant="secondary" onClick={onClose}>
          Vazgeç
        </BigButton>
      )}
    </div>
  );
}

function CameraScanner({
  onText,
  onError,
}: {
  onText: (t: string) => Promise<boolean>;
  onError: (m: string | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let raf = 0;
    const canvas = document.createElement('canvas');

    const stop = () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };

    const loop = () => {
      const v = videoRef.current;
      if (stopped || !v) return;
      if (v.readyState >= 2 && v.videoWidth > 0) {
        const scale = Math.min(1, 800 / v.videoWidth);
        canvas.width = Math.round(v.videoWidth * scale);
        canvas.height = Math.round(v.videoHeight * scale);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const px = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const text = readQrText({ data: px.data, width: px.width, height: px.height });
          if (text) {
            void onText(text).then((ok) => {
              if (ok) stop();
              else raf = requestAnimationFrame(loop);
            });
            return;
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };

    void (async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        onError(CAMERA_ERROR_TEXT.insecure);
        setStarted(false);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play();
        }
        onError(null);
        raf = requestAnimationFrame(loop);
      } catch (e) {
        const name = e instanceof DOMException ? e.name : '';
        onError(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? CAMERA_ERROR_TEXT.denied
            : name === 'NotFoundError' || name === 'OverconstrainedError'
              ? CAMERA_ERROR_TEXT.missing
              : CAMERA_ERROR_TEXT.generic,
        );
        setStarted(false);
      }
    })();

    return stop;
  }, [started, onText, onError]);

  return (
    <div className="space-y-3">
      {started ? (
        <video
          ref={videoRef}
          playsInline
          muted
          className="aspect-square w-full max-w-sm rounded-lg bg-black object-cover"
          aria-label="Kamera görüntüsü"
        />
      ) : (
        <BigButton onClick={() => setStarted(true)}>Kamerayı aç</BigButton>
      )}
      {started && <p className="text-base">QR kodunu kameraya doğru tutun.</p>}
    </div>
  );
}
