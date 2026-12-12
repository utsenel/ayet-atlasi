# Âyet Atlası — Android ve Google Play yayın yol haritası

Durum: plan / uygulanmadı. Tarih: 12 Aralık 2026. İncelenen main: 49cd9f32438f358a0455431f85335fd6c0475fd3.
Bu belge, sûre incelemelerinin veri sözleşmesini ve sırasını değiştirmez. Nodus, HostHatch ve özel Sites/D1 kullanıcı verileri kapsam dışıdır. Yayın kararı proje sahibine aittir; hazırlıkta ara teknik onay gerekmez.

## Ürün kararı
- Âyet Atlası — Kur’an’ın Anlam Haritası. Türkçe ilk sürüm, ücretsiz, reklamsız, hesapsız, çevrimdışı temel keşif. İsim/marka uygunluğu yayın öncesi kontrol edilecek.
- Ana ekran gerçek ayet ilişkilerinden üretilen sûre grafı. Ayet grafı, Arapça + kaynak adı ve sürümüyle meal, ilişki gerekçesi, şart/istisna/kapsam, kaynağa erişim, geri dönüş, arama, yerel favori/not ve hata bildirim yolu. Analitik/dil ilişkileri ayrı filtre. Kullanıcı notları merkezi grafı değiştirmez.
- Yapay zekâ destekli editoryal hazırlık açıkça belirtilir; kesin tefsir/fetva, Diyanet'in resmî uygulaması veya bağımsız uzman onayı iddia edilmez. İhtilaflı ve partial kayıtlar görünür. İlk geçiş bitmesi tek başına yayın hazır demek değildir.

## Mimarî
Tercih: mevcut JS/CSS/HTML'yi Capacitor Android kabuğunda paketlemek, yalnız URL açan bir WebView/TWA yerine yerel varlıklarla çalışmak. TWA ancak bağımsız kamu web yayını kurulursa alternatif. Flutter/React Native yeniden yazımı gereksiz. Android 8+ başlangıç uyumluluk hedefi, target/compile SDK en az 36 (12 Aralık 2026 şartı; gönderimde tekrar kontrol), uyumlu sabitlenmiş Capacitor/Gradle/JDK sürümleri.
1. scripts/build.mjs içindeki doğrulanmış statik asset üretimini ortak fonksiyona ayır; Worker derleme ve doğrulamasını koru. Ayrı build:mobile çıktısı oluştur; mevcut dist Worker'ı statik kopyaları sildiğinden onu doğrudan webDir seçme. Tüm izinli veri ve kaynak bildirimlerini paketle, özel D1 verisi, kimlik, araştırma taslağı, upstream ham dosyaları ve gereksiz tekrarları dışarıda tut. Lisans durumu açık olan katmanları sessizce paketleme.
2. Android WebView yerel origin üzerinde kök yolları, modül importları, JSON fetch ve graf gezintisini test et; Android'de service worker'a bağımlı olma. Web PWA davranışı ayrı kalır. Araştırma ekranının sunucu API çağrılarını envanterle; yerel SQLite/IndexedDB adaptörü veya ilk sürümde açıkça devre dışı özellikler. Not dışa aktarma/silme, uygulama güncellemesinde migration. D1 notlarını otomatik aktarma.
3. Android geri tuşu graf geçmişini takip eder; pinch/zoom, RTL ve harekeli Arapça, erişilebilirlik, koyu tema, yazı boyutu, güvenli alan ve düşük bellek performansı. Harici kaynak linkleri sistem tarayıcısına; gereksiz izin/SDK/telemetri yok. Hata bildirimi kullanıcı tarafından açıkça gönderilir, not/okuma geçmişi otomatik eklenmez.
4. İlk sürümde içerik AAB içinde sürümlü ve çevrimdışı; güncelleme Play üzerinden. Sonraki aşamada yalnız imzalı veri manifesti ve hash doğrulanmış, şema uyumlu, atomik geçiş/rollback destekli veri paketleri düşünülebilir; uzaktan JS/çalıştırılabilir kod güncellemesi yok. Public internet servisi zorunlu değil; gizlilik/destek için kamu HTTPS sayfası gerekli. Veri boyutu, indirme ve açılış zamanı gerçek cihazda ölçülecek.

## İş paketleri (önerilen sıra)
MOB-01: Kaynak/lisans envanteri, ürün adı ve dağıtım kapsamı. Her bağımlılık ve veri dosyası için sahibi, sürüm, lisans, yeniden dağıtım koşulu, türev kaynak yükümlülüğü, onay kanıtı; eksikse yayın kapalı.
MOB-02: Ortak statik asset builder + mobile build + snapshot bütünlük testleri; mevcut Worker CI regresyonu yok.
MOB-03: Capacitor/Android kabuğu, yerel depolama, gezinme/RTL/erişilebilirlik, uçak modu, cihaz testleri.
MOB-04: Debug APK (sahibinin telefonunda deneme), imzalı AAB üretimi; uygulama kimliği örneği com.ayetatlasi.app (sahiplik/benzersizlik kesinleştirilmeden kalıcı kayıt yok), versionCode monoton, Play App Signing. Upload anahtarı yalnız sahibinin güvenli alanında; repo veya loglarda değil.
MOB-05: İçerik kalite kapısı: 114 sûre/6236 ayet envanteri, ilk inceleme ve açık kapsam kuyruğunun tamamı; kalan uzman gereksinimleri dürüstçe kayıtlı. Yüksek riskli yorumlar (hukukî hükümler, savaş, inanç, cinsiyet, ihtilaf) bağımsız ilahiyat/tefsir incelemesine sunulur; çözülmemiş ciddi hatalar yayın engeli. Arapça kaynak hash, doğru meal atfı, ilişki yönü/iki uç ve kaynaklı/editoryal etiketleri kontrol edilir. Uzman onayı yalnız gerçekleştiği kayıtlar için.
MOB-06: Play Console, mağaza metinleri ve gerçek ekran görüntüleri, ikon 512x512, feature graphic 1024x500 (güncel gereklilikler tekrar kontrol), içerik derecelendirme, hedef kitle, reklam beyanı, Data safety ve açık HTTPS gizlilik politikası; uygulama içinde lisanslar/yöntem/sürüm/destek.
MOB-07: Internal test, ardından gerekiyorsa kapalı test. Yeni kişisel hesaplarda 12 gerçek katılımcı kesintisiz en az 14 gün, geri bildirim ve düzeltmeler, üretim erişimi başvurusu. Hesap sahibi kayıt/kimlik doğrulama, 25 USD tek seferlik ücret, sözleşme ve son gönderimi kendisi yapar. Üretim kabulü garanti değildir.
MOB-08: v1.0 yayın, aşamalı dağıtım (güncellemelerde), sürüm notları, hataları izleme, geri alma planı. Üretim yayınından önce sahibinin açık yetkisi ve içerik/lisans kapıları gereklidir.

## CI ve sürüm kapıları
PR/main: npm test -> npm run build -> npm run validate:worker -> mobile build ve snapshot doğrulama -> Android lint/unit ve cihaz smoke; ayrı job, salt okunur yetki. Android paketleme işi ontoloji turlarını bloklamadan planlanır; imzalı dağıtım yalnız yetkili release job/tag, GitHub environment koruması, sabitlenmiş bağımlılıklar. Debug APK ve AAB ayrıdır; AAB Play'e, APK cihaz denemesine. Android 16 hedefi, native .so varsa 16 KB uyumu ve bundletool kontrolleri; güncel politika tekrar doğrulanır.
- Başlangıç hedefleri: uçak modunda tüm izinli korpus ve graf; 6.236 ayet/114 sûre tutarlı; 0 bozuk ilişki ucu; 0 kritik güvenlik/işlev hatası; 0 yanlış uzman onayı; grafik, meal, arama, yerel not ve geri tuşu fiziksel cihazlarda sınanmış.
- Otomatik main yayını mağazaya yapılmaz. İçerik ve kod sürümleri ayrı, yayın commit/tag ve veri hash'i belgelenir.

## Lisans ve gizlilik — en önemli erken engel
data/NOTICE.txt, data/NOTICE-v4.txt, data/semantic-sources/NOTICE.txt ve data/README.md incelendi. Tanzil Uthmani 1.1 metnini değiştirmeden ve telif bildirimi/link ile koru. QuranEnc Ali Özek ve heyet (turkish_shahin) sürüm/çevirmen/yayıncı/atıf ve güncellik şartlarını doğrula; kaynak dipnot/transkript bilgisi dahil yeniden dağıtım kapsamını denetle. risan/quran-json CC BY-SA 4.0 ayna katkısı, QAC/QurAna/QuranAnalysis GPL ve türev veri koşulları, hadis özetleri ve fontlar ayrı incelenecek. GPL yükümlülükleri ile Play dağıtım koşullarının uyumu incelenmeden ilgili katman paketlenmez; gerekirse izinli alternatif veya ayrı dağıtım planı. Diyanet Kur’an Yolu tam metni kopyalanmaz; özgün özet ve kaynak linki. Açık GitHub deposu bütün hakların verildiği anlamına gelmez. Özgün kodun yayın lisansı da sahibi tarafından belirlenmeli.
Okuma geçmişi, kişisel notlar ve dini ilgi verileri cihazda kalır; dış servise otomatik gönderilmez. Privacy policy ve Data safety gerçek uygulama/SDK/ağ davranışı test edilince doldurulur. Üçüncü taraf linkleri, Android yedekleme ve silme davranışı açıkça belirtilir. “Veri toplanmıyor” henüz doğrulanmış bir beyan değildir.

## Resmî kaynaklar (12 Aralık 2026 kontrolü)
- Play hesap: https://support.google.com/googleplay/android-developer/answer/6112435
- Kapalı test: https://support.google.com/googleplay/android-developer/answer/14151465
- API hedefi: https://support.google.com/googleplay/android-developer/answer/11926878
- AAB: https://developer.android.com/guide/app-bundle
- 16 KB: https://developer.android.com/guide/practices/page-sizes
- Veri/gizlilik: https://support.google.com/googleplay/android-developer/answer/10144311 ve https://support.google.com/googleplay/android-developer/answer/10787469
- İşlev: https://support.google.com/googleplay/android-developer/answer/9898783
- Capacitor: https://capacitorjs.com/docs/android
- Tanzil: https://tanzil.net/docs/Text_License
- QuranEnc: https://quranenc.com/en/home/api/ (şartların indekslenmiş çok dilli metni okundu; belirli meal sürümü ve tam dağıtım koşulları henüz kesinleştirilmedi)

## Durum
Sadece yol haritası eklendi; Android kodu, APK/AAB, mağaza hesabı, canlı yayın veya gizlilik beyanı hazırlanmış/doğrulanmış değildir. Ontoloji otomasyonu mevcut sözleşmeyle sürer. Mobil geliştirme ayrı iş paketi olarak ele alınır; eşzamanlı main yazımlarında yeni HEAD kontrol edilir. 
