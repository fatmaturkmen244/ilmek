// A-04 & A-06: Gizlilik paneli, YZ aç/kapat, cihazdaki veriyi sil, K4 QR yedek/geri yükle + mergeDefter.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mergeDefter, type VerifyStatus, type YolDefteriV1 } from '@ilmek/shared';
import { clearDeviceRole, useDeviceRole } from '../../app/deviceRole';
import { AYARLAR_METIN, ROL_METIN } from '../../app/metin';
import { lockTeacher } from '../teacher/unlock';
import { DEFAULT_SETTINGS, useAppStore, useDefter, useRepo, useSettings } from '../../store';
import { BigButton, ConfirmDialog, PrivacyNote, Toast } from '../../ui';
import { DefterImportDialog, QrDisplay, VerifyBanner, type ImportInfo } from '../qr';

export function SettingsPage() {
  const navigate = useNavigate();
  const repo = useRepo();
  const { defter, replace } = useDefter();
  const { settings, save: saveSettings } = useSettings();
  const deviceRole = useDeviceRole();

  const [showQr, setShowQr] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [lastImport, setLastImport] = useState<{
    status: VerifyStatus;
    hasPostSignProgress: boolean;
  } | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'success' | 'warning' } | null>(
    null,
  );

  const handleToggleConsent = async () => {
    const nextConsent = !settings.consent;
    await saveSettings({
      ...settings,
      consent: nextConsent,
      aiEnabled: nextConsent ? settings.aiEnabled : false,
    });
  };

  const handleToggleAi = async () => {
    if (!settings.consent) return;
    await saveSettings({
      ...settings,
      aiEnabled: !settings.aiEnabled,
    });
  };

  const handleImported = async (imported: YolDefteriV1, status: VerifyStatus, info: ImportInfo) => {
    setLastImport({ status, hasPostSignProgress: info.hasPostSignProgress });
    if (defter && defter.id === imported.id) {
      const merged = mergeDefter(defter, imported);
      await replace(merged);
      setToast({ text: AYARLAR_METIN.birlestirmeBasarili, tone: 'success' });
    } else {
      await replace(imported);
      setToast({ text: AYARLAR_METIN.yuklemeBasarili, tone: 'success' });
    }
    setShowImport(false);
  };

  // Rol seçimine dönüş: öğretmen kilidi de kapanır, ana sayfa yeniden rol sorar.
  const handleChangeRole = () => {
    lockTeacher();
    clearDeviceRole();
    navigate('/');
  };

  const handleClearAll = async () => {
    setDeleteConfirmOpen(false);
    await repo.clearAll();
    useAppStore.getState().setDefter(null);
    useAppStore.getState().setSettings({ ...DEFAULT_SETTINGS });
    useAppStore.getState().setServerAiMode('off');
    lockTeacher();
    clearDeviceRole();
    setToast({ text: AYARLAR_METIN.silindiMesaj, tone: 'warning' });
    navigate('/');
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-slate-950">{AYARLAR_METIN.baslik}</h1>

      <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-5">
        <h2 className="text-lg font-extrabold text-slate-950">{AYARLAR_METIN.gizlilikBaslik}</h2>
        <PrivacyNote compact />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50 p-4">
          <div>
            <p className="text-base font-bold text-slate-900">{AYARLAR_METIN.rizaDurumu}</p>
            <p className="text-sm font-semibold text-slate-700">
              {settings.consent ? AYARLAR_METIN.rizaVerildi : AYARLAR_METIN.rizaVerilmedi}
            </p>
          </div>
          <BigButton
            variant={settings.consent ? 'secondary' : 'primary'}
            onClick={() => void handleToggleConsent()}
            data-testid="toggle-consent"
          >
            {settings.consent ? 'Rızayı Kaldır' : 'Rıza Ver'}
          </BigButton>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold text-slate-900">{AYARLAR_METIN.yzDurumu}</p>
            <p className="text-sm font-semibold text-slate-700">
              {settings.aiEnabled ? AYARLAR_METIN.yzAcik : AYARLAR_METIN.yzKapali}
            </p>
            <p className="mt-1 text-xs text-slate-600">{AYARLAR_METIN.yzKapatNot}</p>
          </div>
          <BigButton
            variant={settings.aiEnabled ? 'primary' : 'secondary'}
            disabled={!settings.consent}
            onClick={() => void handleToggleAi()}
            data-testid="toggle-ai"
          >
            {settings.aiEnabled ? 'YZ Kapat' : 'YZ Aç'}
          </BigButton>
        </div>
      </section>

      <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-5">
        <h2 className="text-lg font-extrabold text-slate-950">{AYARLAR_METIN.yedekBaslik}</h2>
        <p className="text-sm text-slate-700">{AYARLAR_METIN.yedekAciklama}</p>

        {lastImport ? (
          <VerifyBanner
            status={lastImport.status}
            hasPostSignProgress={lastImport.hasPostSignProgress}
          />
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row">
          {defter ? (
            <BigButton
              variant="secondary"
              fullWidth
              onClick={() => {
                setShowQr((v) => !v);
                setShowImport(false);
              }}
              data-testid="settings-export-qr"
            >
              {AYARLAR_METIN.defteriKaydet}
            </BigButton>
          ) : null}
          <BigButton
            variant="secondary"
            fullWidth
            onClick={() => {
              setShowImport((v) => !v);
              setShowQr(false);
            }}
            data-testid="settings-import-qr"
          >
            {AYARLAR_METIN.defteriYukle}
          </BigButton>
        </div>

        {showQr && defter ? <QrDisplay defter={defter} /> : null}
        {showImport ? (
          <DefterImportDialog
            onImported={(d, status, info) => void handleImported(d, status, info)}
            onClose={() => setShowImport(false)}
          />
        ) : null}
      </section>

      <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-5">
        <h2 className="text-lg font-extrabold text-slate-950">{ROL_METIN.ayarBaslik}</h2>
        <p className="text-sm text-slate-700" data-testid="settings-device-role">
          {deviceRole === 'ogretmen'
            ? ROL_METIN.ayarOgretmen
            : deviceRole === 'ogrenci'
              ? ROL_METIN.ayarOgrenci
              : ROL_METIN.ayarSecilmedi}
        </p>
        <BigButton
          variant="secondary"
          fullWidth
          onClick={handleChangeRole}
          data-testid="settings-change-role"
        >
          {ROL_METIN.ayarDegistir}
        </BigButton>
      </section>

      <section className="space-y-4 rounded-3xl border-2 border-red-300 bg-red-50/60 p-5">
        <h2 className="text-lg font-extrabold text-red-950">{AYARLAR_METIN.silBaslik}</h2>
        <p className="text-sm font-medium text-red-900">{AYARLAR_METIN.silAciklama}</p>
        <BigButton
          variant="danger"
          fullWidth
          onClick={() => setDeleteConfirmOpen(true)}
          data-testid="clear-all-button"
        >
          {AYARLAR_METIN.silDugme}
        </BigButton>
      </section>

      <ConfirmDialog
        open={deleteConfirmOpen}
        title={AYARLAR_METIN.silOnayBaslik}
        description={AYARLAR_METIN.silOnayAciklama}
        confirmLabel={AYARLAR_METIN.silOnayla}
        cancelLabel={AYARLAR_METIN.vazgec}
        danger
        onConfirm={() => void handleClearAll()}
        onCancel={() => setDeleteConfirmOpen(false)}
      />

      <Toast
        message={toast?.text ?? null}
        tone={toast?.tone ?? 'info'}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
