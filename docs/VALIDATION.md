# Doğrulama kaydı

**Tarih:** 10 Aralık 2026 · **İterasyon:** v2

Bu kayıt kaynak projenin ve görülen arayüz davranışlarının doğrulamasıdır. Özel Site yayınının tamamlandığı veya haricî GraphDB’nin çalıştırıldığı anlamına gelmez.

## Otomatik ve veri kontrolleri

| Kontrol | Sonuç | Kapsam |
| --- | --- | --- |
| Graf motoru ve ilişki testleri | 26 test geçti | Arama, kanıt aileleri, gürültü azaltma, katman/mercek filtreleri, yol, pasaj kapsamı ve RDF |
| Çalışma alanı kalıcılığı | 8 test geçti | Atomik kayıt, kota hatasında eski verinin korunması, bozuk yedekler, aday statüsü ve kaynak URL sınırı |
| Python backend testleri | 17 test geçti | SQLite kalıcılığı, API, aday/kaynak sınırı, pasaj kapsamı, RDF/HTTP kodlama |
| Gerçek korpusun SQLite aktarımı | Geçti | Geçici dizinde 6.236 ayet, 13 hadis kaydı, 115 ilişki |
| İlişki durumları | Korundu | 52 `source_attributed`, 63 `candidate`; 90 ayet–ayet ve 25 ayet–hadis |
| Kayıpsız ilişki aktarımı | Geçti | SQLite’tan ve RDF `aa:payload` içinden geri okunan 115 kayıt kaynak JSON ile aynı |
| Pasaj kapsamı | Korundu | API’de `32:24 → 7:138` temsilinin hedefi `7:138–171`; 25 pasaj atfı |
| Rehber verisi | Sayıldı | 10 editoryal rota ve 48 gerekçeli adım |
| GraphDB aktarım serileştirmesi | Taklit HTTP ile geçti | 45 istek; 48 Diyanet kaydında kaynak/pasaj/doğrulama alanları korunuyor |
| GraphDB sağlık durumu | Doğru sınır bildirimi | Yapılandırma yokken `configured=false`, `reachable=null`, `checked=false` |

Kaynaklar: [motor testleri](../tests/engine.test.mjs), [v2 ilişki testleri](../tests/relations-v2.test.mjs), [backend testleri](../tests/backend_test.py), [backend ayrıntılı doğrulaması](../backend/VALIDATION.md). Çalışma alanı testleri: [workspace.test.mjs](../tests/workspace.test.mjs). Bu kaydın son çalıştırmasında toplam **51 test** geçti (34 JavaScript + 17 Python).

## Önceki iterasyonun arayüz kontrolleri

Önceki iterasyon canlı tarayıcıda uygulama ekibi tarafından kontrol edildi. Aşağıdaki kayıtlar v2 mercekleri ve okuma rotaları için yeni bir tarayıcı testi iddiası içermez:

- **375 px mobil genişlik:** yatay taşma görülmedi; okunabilir graf düğümleri ve hadis düğümünden detay bölümüne geçiş doğrulandı.
- **Kaynaklı ilişki yolu:** ayet yolu ve kaynak dayanağı açıldı.
- **Araştırma notu:** hem masaüstünde hem mobil görünümde oluşturma/kaydetme ve sayfa yenilemesinden sonra görünme doğrulandı. Tek kayıt dosyasıyla atomik saklama uygulandı.
- **Karşılaştırma:** mobilde En‘âm 82 ve Lokman 13 metinleri, ortak sözcük ve kaynaklı ilişki gösterildi.
- **Dışa aktarım:** canlı arayüzden Turtle seçilip dosya indirildi; RDF biçimi motor testlerinde doğrulandı.
- **Not formu düzeltmesi:** `id` adlı form alanının `form.id` özelliğini gölgelemesi giderildi; form kimliği `getAttribute('id')` ile okunuyor.
- **Hadis değerlendirmeleri:** varsa `grades[]` bilgisi, değerlendirici ve kaynak bağlantısıyla gösteriliyor; tüm hadisler için yeni bir sıhhat değerlendirmesi yapılmıyor.

Kod incelemesinde ayrıca soru derlemesinin adayları varsayılan olarak dışarıda tuttuğu, kişisel ilişkilerin aday kaldığı, hadis özetlerinin tercümeden ayrıldığı, kaynak metinlerinin HTML kaçışından geçirildiği ve dış bağlantıların HTTP/HTTPS ile sınırlı olduğu görüldü.

Diyanet kaynak araştırması ve ilişki kalite kabul ölçütleri: [DIYANET_RESEARCH_V2.md](DIYANET_RESEARCH_V2.md), [RELATION_QUALITY_V2.md](RELATION_QUALITY_V2.md).

## V2 tarayıcı doğrulaması

10 Aralık 2026 tarihinde, son v2 build'i yönetilen önizlemede canlı Chrome ile kontrol edildi:

- **Kaynak önceliği:** En‘âm 82 → Lokman 13 tek çizgiyle, iki ayrı kaynak kaydı korunarak gösterildi. Kaynak penceresinde Diyanet bölüm bağlantısı, künye ve atıf kapsamı açıldı.
- **Anlamlı öneri:** Hucurât 6 → İsrâ 36 editoryal konu ilişkisi olarak, somut gerekçesiyle gösterildi; tefsir yazarına mal edilmedi.
- **İfade ayrımı:** Analitik keşif / ortak ifadeler seçilince İnşirâh 5–6 için gerçek Arapça ortak ifade gösterildi. Karşılaştırmada Türkçe meal ve Arapça örüntü ayrı kaldı.
- **Hadis katmanı:** En‘âm 82 → Buhârî 4776 kaynaklı atfı açıldı. Hadis katmanında ayet metni analiz filtreleri gösterilmedi.
- **Pasaj kapsamı:** Secde 24 → A‘râf 138 temsil kaydının hedefi kartta 138–171 olarak gösterildi; “Bölümü oku” ile 34 ayetin tamamı açıldı. 34 ayrı kenar üretilmedi.
- **Okuma rotaları:** “Tüm rotalar” içinde 10 rota erişilebilir. Hz. Mûsâ sahnesi rotasında beş gerekçeli adım, karşılaştırma ve Diyanet bağlantıları açıldı.
- **Çalışma kaydı:** Rotadan not oluşturuldu; başlık, beş ayet ve editoryal kaynak bilgisi kaydedildi. Sayfa yenilemesi sonrasında not korundu.
- **Araştırma:** Editoryal genişletmeyle 2:45 sorgusunda kaynaklı 2:153 → 2:45 Diyanet atfı temsilci olarak korundu; konu adayı onun yerine geçmedi. Sabır rotası sonuçlara eşlendi.
- **Mobil:** 375 px iframe (kaydırma çubuğu sonrası 360 px içerik) içinde ana ekran, graf, gerekçe kartı ve modal görsel olarak kontrol edildi. HTML içerik genişliği 360 px; yatay taşma görülmedi.
- **Düzeltmeler:** Önizlemedeki geçici eksik render fonksiyonu giderildi ve sayfa yeniden açıldı. Genişletme seçeneğinin henüz gönderilmemiş soru metnini silmesi düzeltildi; 49:6 yazıp seçeneği açınca sorgunun korunması ve sonucun gelmesi yeniden doğrulandı. Tam kayıtlı graf dışa aktarımında daha önce görüntülenen otomatik adayların önbellekten eklenmesi kapatıldı.

Bu kontroller gerçek telefon donanımı, bütün mobil tarayıcılar veya tüm Kur’an üzerinde anlamsal doğruluk testi değildir. [İlişki kalite kaydı](RELATION_QUALITY_V2.md), 15 sınırlı kabul örneğini ve seçilmiş 8 örnekte komşu görünürlüğünün 1/8’den 8/8’e değişimini ayrı raporlar.

## Açık sınırlar

Gerçek GraphDB sunucusu, Docker imajı, native mağaza paketi, çok kullanıcılı yük ve tüm mobil tarayıcılarda çevrimdışı davranış bu kayıtla doğrulanmış değildir. Ayrı Python API, yayımlanan statik PWA içinde çalışmaz. Kaynakların son sürüm kontrolü tamamlanmadığından kaynak verisindeki `latestChecked: false` korunur.

## Yeniden çalıştırma

```bash
npm test
python3 -m pip install -r backend/requirements-dev.txt
python3 -m unittest discover -s tests -p 'backend_test.py' -v
npm run build
```

Bu komutlar ağ bağlantısı veya servis kurulumu gerektiren haricî GraphDB uçtan uca testini kapsamaz. Test bağımlılıkları ilk kez kurulacaksa paket deposuna erişim gerekir.
