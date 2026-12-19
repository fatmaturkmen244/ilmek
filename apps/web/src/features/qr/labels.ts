// K4: QR akışının Türkçe metinleri. Tek yer, düz Türkçe (i18n yok, KR-2).
import type { DecodeError, VerifyStatus } from '@ilmek/shared';

export const DECODE_ERROR_TEXT: Record<DecodeError, string> = {
  BAD_PREFIX: 'Bu bir İlmek kodu gibi görünmüyor. Kod "ILM1:" ile başlamalı.',
  BAD_CHECKSUM: 'Kod bozulmuş görünüyor. Kodu yeniden okutun veya baştan kopyalayın.',
  BAD_FORMAT: 'Kod okunamadı. Eksik veya yarım kopyalanmış olabilir.',
  BAD_SCHEMA: 'Kod okundu ama içindeki bilgi geçerli değil.',
  TOO_LONG: 'Kod çok uzun, İlmek kodu olamaz.',
};

export interface VerifyView {
  tone: 'ok' | 'neutral' | 'warn' | 'danger';
  icon: string;
  title: string;
  detail: string;
}

export const VERIFY_TEXT: Record<VerifyStatus, VerifyView> = {
  signed_valid: {
    tone: 'ok',
    icon: '✓',
    title: 'Öğretmen onaylı, imza geçerli',
    detail:
      'Devir özeti onaydan sonra değişmemiş. Not: bu hackathon demo imzasıdır, kimlik doğrulamaz.',
  },
  unsigned: {
    tone: 'neutral',
    icon: 'ℹ',
    title: 'İmzasız',
    detail: 'Bu defterde öğretmen onayı yok. Bilgileri doğrulanmış saymayın.',
  },
  draft_unapproved: {
    tone: 'warn',
    icon: '!',
    title: 'YZ taslağı, onaysız',
    detail: 'Devir özeti yapay zekâ taslağıdır ve bir öğretmen onaylamamıştır.',
  },
  signature_invalid: {
    tone: 'danger',
    icon: '✕',
    title: 'İmza geçersiz',
    detail: 'İçerik değiştirilmiş olabilir. Özete güvenmeyin, öğrenciyle yeniden değerlendirin.',
  },
};

export const POST_SIGN_PROGRESS_TEXT =
  'Onaydan sonra öğrenci yeni görevler tamamlamış. Güncel ilerleme imzasızdır ve öğrencinin cihazından gelir.';

export const CAMERA_ERROR_TEXT = {
  insecure:
    'Kamera yalnızca güvenli bağlantıda (https) çalışır. Görsel yükleyin veya kodu yapıştırın.',
  denied: 'Kamera izni verilmedi. Tarayıcı ayarlarından izin verin ya da görsel yükleyin.',
  missing: 'Bu cihazda kamera bulunamadı. Görsel yükleyin veya kodu yapıştırın.',
  generic: 'Kamera açılamadı. Görsel yükleyin veya kodu yapıştırın.',
} as const;

export const IMAGE_NO_QR_TEXT =
  'Görselde QR kodu bulunamadı. Daha net ve yakın bir görsel deneyin.';
