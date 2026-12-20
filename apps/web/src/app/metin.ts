// İlmek — tüm Türkçe arayüz metinleri tek dosyada (KR-2: yalnızca Türkçe, i18n yok).
import type {
  AiMode,
  ApiErrorCode,
  FormatPref,
  ReviewStatus,
  Subject,
  TopicState,
} from '@ilmek/shared';

export const APP_AD = 'İlmek';
export const APP_ALT_BASLIK = 'Yol Defteri';

export const NAV_METIN = {
  ogrenci: 'Öğrenci',
  ogretmen: 'Öğretmen',
  ayarlar: 'Ayarlar',
  anaSayfa: 'Ana Ekran',
} as const;

export const CEVRIM_METIN = {
  cevrimici: 'Çevrimiçi',
  cevrimdisi: 'Çevrimdışı',
  cevrimdisiAciklama:
    'İnternet bağlantısı yok. Cihazdaki hazır teşhis ve görevleri çevrimdışı oynayabilirsin.',
} as const;

export const AI_MOD_METIN: Record<AiMode, string> = {
  live: 'YZ: Canlı',
  mock: 'YZ: Test Modu',
  off: 'YZ: Kapalı',
};

export const DURUM_METIN: Record<TopicState, string> = {
  mastered: 'Kazanıldı',
  in_progress: 'Devam Ediyor',
  needs_support: 'Destek Gerekli',
  not_measured: 'Henüz ölçülmedi',
};

export const INCELEME_METIN: Record<ReviewStatus, string> = {
  auto_verified: 'Otomatik doğrulandı',
  adult_approved: 'Yetişkin onaylı',
};

export const DERS_AD: Record<Subject, string> = {
  matematik: 'Matematik',
  turkce: 'Türkçe',
  fen: 'Fen Bilimleri',
};

export const ANLATIM_TERCIH_METIN: Record<FormatPref, { baslik: string; aciklama: string }> = {
  visual: {
    baslik: 'Resim ve şema ile',
    aciklama: 'Görsel ipuçları ve kısa şemalarla anlatım',
  },
  example: {
    baslik: 'Çözümlü örnekle',
    aciklama: 'Önce çözülmüş bir örnek görerek öğrenme',
  },
  steps: {
    baslik: 'Adım adım',
    aciklama: 'Kısa ve sıralı adımlarla ilerleme',
  },
};

export const RIZA_METIN = {
  baslik: 'Gizlilik ve Yapay Zekâ İzni',
  zorunluMetin:
    'Yol Defteri bu cihazda tutulur. Yapay zekâ özelliğini açarsanız kimliğinizi içermeyen sınırlı bilgi içerik üretmek için geçici olarak işlenir.',
  ayrintilar: [
    'Rumuzun, notların ve defter kimliğin sunucuya asla gönderilmez.',
    'Hesap, şifre veya merkezi öğrenci kaydı yoktur.',
    'Yapay zekâ varsayılan olarak kapalıdır; istediğin zaman Ayarlar ekranından kapatabilirsin.',
  ],
  onayEtiketi: 'Bilgilendirmeyi okudum, anladım.',
  yzAcEtiketi: 'Yapay zekâ ile kişiselleştirilmiş konu ve görev üretimini aç',
  yzKapaliNot:
    'Yapay zekâ kapalıyken sunucuya içerik isteği gönderilmez. Kurulumda konu haritası almak için izin vermen gerekir.',
} as const;

export const ILMEK_YOLU_METIN = {
  kaydirIpucu: 'Aşağı kaydır, İlmek’in yolunu gör',
  sahneBaslik: 'İlmek Yolu',
  duraklar: [
    {
      baslik: 'Yola çıkarken',
      metin: 'Şehir değişse de öğrendiklerin bu cihazda seninle kalır.',
    },
    {
      baslik: 'İnternetsiz çalışırken',
      metin: 'İnternet yokken de 5 dakikalık görevlerle kaldığın yerden devam edersin.',
    },
    {
      baslik: 'Yeni sınıfta ilk gün',
      metin: 'Yol Defterin sayesinde yeni öğretmenin, neler öğrendiğini ilk gün görebilir.',
    },
  ],
  sonCagri: 'Hazırsan ilk ilmeği birlikte atalım!',
  sonDugme: 'Hadi Başlayalım',
} as const;

export const KURULUM_METIN = {
  karsilamaBaslik: 'İlmek’e Hoş Geldin',
  karsilamaAciklama:
    'Yol Defteri, nerede olursan ol öğrendiklerini seninle taşır. Kısa sorular ve 5 dakikalık görevlerle kendi hızında ilerleyebilirsin.',
  baslaDugme: 'Kuruluma Başla',
  geriDugme: 'Geri',
  devamDugme: 'Devam Et',
  rumuzBaslik: 'Sana nasıl hitap edelim?',
  rumuzUyari: 'Gerçek adını veya soyadını yazma. En fazla 20 karakterlik bir rumuz seç.',
  rumuzEtiket: 'Rumuz',
  rumuzOrnek: 'Örn. Yıldız, Deniz',
  rumuzHataBos: 'Lütfen bir rumuz yaz.',
  rumuzHataUzun: 'Rumuz en fazla 20 karakter olabilir.',
  sinifBaslik: 'Kaçıncı sınıftasın?',
  sinifAciklama: 'Sınıfına uygun konuları hazırlamak için seç.',
  dersBaslik: 'Hangi derslerle başlayalım?',
  dersAciklama: 'En az bir ders seçebilirsin.',
  tercihBaslik: 'Nasıl öğrenmek sana daha kolay gelir?',
  tercihAnlatimBaslik: 'Anlatım biçimi',
  tercihSesli: 'Sorular ve adımlar sesli okunsun',
  tercihEkSure: 'Düşünmek için ek süre isterim',
  haritaBaslik: 'Konu haritan hazırlanıyor',
  haritaHazirlaniyor: 'Seçtiğin dersler için konu listesi alınıyor...',
  haritaUyarisi: 'YZ ürettiği konu listesi, MEB kazanımlarıyla uyumu doğrulanmamıştır.',
  haritaHazirBaslik: 'Yol Defterin Hazır!',
  haritaHazirAciklama: 'Şimdi kısa bir keşifle hangi konularda güçlü olduğunu görelim.',
  teshiseBasla: 'Teşhise Başla',
  anaEkranaGit: 'Ana Ekrana Geç',
  internetGerekliBaslik: 'Hazırlık için internet gerekli',
  internetGerekliAciklama: 'Hazırlık için internet gerekli, bağlanınca devam edelim.',
  tekrarDene: 'Tekrar Dene',
  yzKapaliUyari: 'Konu haritası oluşturmak için bir önceki adımda yapay zekâ iznini açman gerekir.',
} as const;

export const TESHIS_METIN = {
  baslik: 'Kısa Keşif (Teşhis)',
  hazirKitAciklama: 'Cihazında hazır keşif kiti var. İnternetsiz de hemen oynayabilirsin.',
  kitOlusturDugme: 'Keşif Kiti Hazırla',
  oynamayaBasla: 'Keşfe Başla',
  soruMetinBaslik: 'Kısa Metin',
  dinle: 'Dinle',
  dur: 'Durdur',
  tamamlandiBaslik: 'Harika! Şimdi birlikte güçlendirelim',
  tamamlandiAciklama:
    'Yanıtların Yol Defterine kaydedildi. Sana uygun kısa görevlerle devam edebilirsin.',
  anaEkranaDon: 'Ana Ekrana Dön',
  gorevlereGit: 'Görevlere Geç',
  konuYok: 'Henüz konu haritan yok. Önce kurulumu tamamla.',
  kitHazirlaniyor: 'Sana özel sorular hazırlanıyor ve doğrulanıyor...',
  cevrimdisiKitYok:
    'Şu an internet yok ve cihazda hazır keşif kiti bulunmuyor. İnternete bağlanınca hazırlayabilirsin.',
  yzKapaliKitYok:
    'Yapay zekâ kapalı olduğu için yeni keşif kiti üretilemiyor. Ayarlar ekranından açabilirsin.',
} as const;

export const GOREV_METIN = {
  baslik: 'Mikro Görevler',
  oneriNotu: 'Günde 1–2 kısa görev (5–7 dakika) yeterlidir. Kendi hızında ilerle.',
  paketHazirla: 'Yeni Görev Paketi Hazırla',
  paketHazirlaniyor: 'Sana uygun kısa görevler hazırlanıyor ve doğrulanıyor...',
  hazirPaketYok:
    'Cihazda henüz görev paketi yok. Çevrimiçiyken "Yeni Görev Paketi Hazırla" düğmesine dokun.',
  cevrimdisiPaketYok:
    'İnternet yok ve cihazda bekleyen görev paketi bulunmuyor. Bağlanınca yeni paket hazırlayabilirsin.',
  yzKapaliPaketYok:
    'Yapay zekâ kapalı olduğu için yeni görev paketi üretilemiyor. Ayarlar ekranından açabilirsin.',
  adimEtiketi: {
    explain: 'Anlatım',
    example: 'Örnek',
    practice: 'Alıştırma',
  },
  miniKontrolBaslik: 'Mini Kontrol',
  sonrakiAdim: 'Sonraki Adım',
  oncekiAdim: 'Önceki',
  kontroleGec: 'Mini Kontrole Geç',
  tebrikBaslik: 'Tebrikler! Görevi tamamladın',
  tebrikAciklama: 'İlerlemen Yol Defterine kaydedildi.',
  tekrarDeneNot: 'Güzel deneme! Kısa açıklamaya göz atıp ilerlemeye devam edebilirsin.',
  hataBildir: 'Hata bildir',
  hataBildirOnayBaslik: 'Bu görevi gizlemek istiyor musun?',
  hataBildirOnayAciklama:
    'Hatalı olduğunu düşündüğün bu görev cihazından gizlenir ve bir daha gösterilmez.',
  hataBildirildi: 'Görev işaretlendi ve listeden gizlendi.',
  goreveBasla: 'Başla',
  tamamlandiRozet: 'Tamamlandı',
  dakika: 'dk',
} as const;

export const SES_METIN = {
  destekYokUyari: 'Bu cihazda Türkçe sesli okuma bulunamadı. Metni vurgulayarak takip edebilirsin.',
  dinle: 'Dinle',
  durdur: 'Durdur',
  okunuyor: 'Okunuyor...',
} as const;

export const AYARLAR_METIN = {
  baslik: 'Ayarlar ve Gizlilik',
  gizlilikBaslik: 'Gizlilik ve Yapay Zekâ',
  rizaDurumu: 'Rıza durumu',
  rizaVerildi: 'Verildi',
  rizaVerilmedi: 'Henüz verilmedi',
  yzDurumu: 'Yapay zekâ ile içerik üretimi',
  yzAcik: 'Açık',
  yzKapali: 'Kapalı',
  yzKapatNot: 'Yapay zekâyı kapattığında sunucuya hiçbir içerik isteği gönderilmez.',
  yedekBaslik: 'Yol Defteri Yedeği',
  yedekAciklama:
    'Defterini QR kod veya metin kodu olarak kaydedebilir, başka bir cihazdan geri yükleyebilirsin.',
  defteriKaydet: 'Defteri Kaydet (QR)',
  defteriYukle: 'Defteri Geri Yükle',
  birlestirmeBasarili: 'Yol Defteri mevcut kayıtla güvenli biçimde birleştirildi.',
  yuklemeBasarili: 'Yol Defteri bu cihaza yüklendi.',
  silBaslik: 'Cihazdaki Veriyi Sil',
  silAciklama:
    'Bu işlem cihazdaki Yol Defterini, indirilen paketleri, imza anahtarını ve ayarları kalıcı olarak siler.',
  silDugme: 'Cihazdaki Veriyi Sil',
  silOnayBaslik: 'Tüm yerel veriler silinsin mi?',
  silOnayAciklama:
    'Yol Defteri, çevrimdışı kitler, görev paketleri ve ayarlar bu cihazdan tamamen silinecek. Bu işlem geri alınamaz.',
  silOnayla: 'Evet, Hepsini Sil',
  vazgec: 'Vazgeç',
  silindiMesaj: 'Cihazdaki tüm veriler silindi.',
} as const;

export const ANA_EKRAN_METIN = {
  selam: (rumuz: string) => `Merhaba, ${rumuz}`,
  sinifBilgi: (sinif: number) => `${sinif}. Sınıf`,
  destekKonularBaslik: 'Birlikte Güçlendireceğimiz Konular',
  destekKonuYok:
    'Şu an öncelikli destek bekleyen konu görünmüyor. Kısa bir keşif veya görevle devam edebilirsin.',
  bugunkuGorevBaslik: 'Bugünkü Görev',
  bugunkuGorevYok: 'Hazır görev paketin yok. Çevrimiçiyken yeni paket hazırlayabilirsin.',
  kisayollarBaslik: 'Ne Yapmak İstersin?',
  teshisKisayol: 'Keşif (Teşhis)',
  paketHazirlaKisayol: 'Paket Hazırla',
  gorevlerKisayol: 'Görevlerim',
  donusBaslik: 'Okula Dönüş',
  donusAciklama: 'Dönüş yaptığında tarihini işaretle, öğretmeninle toparlama planına geç.',
  donusDugme: 'Dönüş Yaptım',
  donusTarihEtiket: 'Dönüş tarihi',
  donusOnayla: 'Kaydet ve Dönüş Akışına Geç',
  tumKonular: 'Tüm Konular',
} as const;

export const API_HATA_METIN: Record<ApiErrorCode, string> = {
  AI_OFF: 'Yapay zekâ şu an kapalı. Ayarlar ekranından açabilirsin.',
  AI_UNAVAILABLE: 'İçerik servisine şu an ulaşılamıyor. İnternetini kontrol edip tekrar dene.',
  VERIFICATION_FAILED:
    'Üretilen içerik kalite doğrulamasından geçemedi. Lütfen biraz sonra tekrar dene.',
  BAD_REQUEST: 'İstek bilgileri geçersiz görünüyor. Lütfen seçimlerini kontrol et.',
  NO_CONSENT: 'Devam etmek için gizlilik izni ve yapay zekâ onayı gerekiyor.',
  RATE_LIMITED: 'Kısa sürede çok fazla istek yapıldı. Bir dakika bekleyip tekrar dene.',
};
