# Âyet Atlası — v2 tarihsel kapsam

Bu belge önceki sürümün arşividir. Güncel durum için [ana README](../README.md).

**İkinci iterasyon (v2) — Kur’an’ı ayetler arası ilişkiler üzerinden incelemek için mobil web uygulaması.** Önce ayet–ayet grafı, ardından ayrı ayet–hadis katmanı gelir. Tefsir atıfları ve analitik keşif ayrı inceleme biçimleridir; bağlantıların gerekçesi ve kapsamı görünür.

## Çalışan kapsam

| İçerik | Bu sürüm |
| --- | --- |
| Kur’an okuyucu | 114 sure, 6.236 Arapça ayet ve 6.236 Türkçe meal |
| Ayet–ayet grafı | 90 kayıtlı bağlantı: 49 kaynak atfı, 41 inceleme adayı |
| Ayet–hadis grafı | 25 kayıtlı bağlantı: 3 kaynak atfı, 22 inceleme adayı |
| Diyanet Kur’an Yolu atıfları | 14 kaynak belgesinden 48 yönlü ilişki; tefsir pasajı ve atıf kapsamı korunur |
| Hadis kayıtları | Kütüb-i Sitte’nin altı kitabından 13 numaralı kaynak kaydı ve kısa özet |
| Analitik ilişkiler | Tema, ortak ifade, ayırt edici sözcük ve yakın bağlam ayrı türlerdir; otomatik adaylar ayrıca açılır |
| Okuma rehberleri | Her adımı gerekçeli 10 editoryal rota; 48 okuma adımı |
| Araştırma | Kaynak metinlerinden soru sonucu derleme, ilişki dayanağı, yol arama, 2–4 ayet karşılaştırma |
| Analiz | Türkçe meal sözcük sıklığı, CSV indirme ve kayıtlı graf istatistikleri |
| Çalışma alanı | Ayete bağlı notlar, tefsir çalışmaları, yer imleri, kişisel ilişkiler, JSON yedekleme |
| Veri taşınabilirliği | Kaynak atıflarıyla JSON-LD, Turtle ve JSON graf çıktısı |

**115 kayıtlı ilişkinin 52’si kaynağa atfedilmiş, 63’ü inceleme adayıdır.** İlk 55 kayda 48 Diyanet atfı ve 12 gerekçeli analitik karşılaştırma eklendi. Sonradan hesaplanan sözcük adayları ve kişisel ilişkiler bu sayıya dahil değildir. Kaynağa atfedilme, ilişkinin bağımsız uzman kurulunca onaylandığı anlamına gelmez. Veri kapsamı ve kaynaklar: [veri açıklaması](../data/README.md), [korpus](../data/corpus.json), [ilişkiler](../data/relations.json).

İlk sürümdeki genel hitap ve sözcük örtüşmesinin haritayı doldurma sorunu, kaynak atıfları ve gerekçeli karşılaştırmalar öne alınarak ele alındı. **Tefsir atıfları** görünümü yalnız kaynak atıflarını; **Analitik keşif** konu, ifade ve bağlam karşılaştırmalarını açar. Her bağlantı türü kendi kanıtı ve sınırıyla sunulur. [Kalite incelemesi](RELATION_QUALITY_V2.md), [10 okuma rehberi](../data/research-paths-v2.json).

Kur’an Yolu’ndaki seçili açık ayet göndermeleri, kısa özgün gerekçeler ve kaynak bağlantılarıyla aktarıldı; tam tefsir metni alınmadı. Resmî belgelerin indekslenmiş metinleri denetlendi; bu, bütün canlı sayfaların veya son sürümün doğrulandığı iddiası değildir. Elmalılı Hamdi Yazır ve Ali Küçük eserleri başvuru bağlantıları ve kişisel çalışma alanıyla kullanılabilir. Hadis özetleri tercüme olarak gösterilmez. Soru sonuçları mevcut metin ve ilişkilerden derlenir; harici dil modeli bağlı değildir. [Diyanet araştırması ve erişim sınırı](DIYANET_RESEARCH_V2.md).

## Yerelde başlatma

Node.js 22 veya üzeri gerekir. Tarayıcı uygulamasının ayrıca indirilecek bir JavaScript çalışma zamanı paketi yoktur.

```bash
npm run build
npm run dev
```

[http://localhost:3000](http://localhost:3000) adresini açın. `build` yalnız üretilen `dist/` klasörünü yeniler. `dev` geliştirme sunucusudur; üretim yayını için kullanılmaz. Depodaki Sites yapılandırması `dist/` çıktısını kullanır; bu belge bir yayın adresi veya tamamlanmış dağıtım iddiası içermez.

Telefon tarayıcısında **Ana ekrana ekle** seçeneğiyle kullanılabilir. Service worker desteği ve ilk indirme sonrasında çevrimdışı okuma mümkündür; cihaz/tarayıcı desteğine bağlıdır. App Store/Google Play paketi hazırlanmadı. Notlar bu tarayıcıda saklanır; cihazlar arasında otomatik eşitleme bulunmaz. **Çalışmalarımı yedekle** ile dışa aktarılabilir.

## Mimari

```mermaid
flowchart TD
  P["Mobil web uygulaması"] --> E["Tarayıcı graf motoru"]
  E --> C["Ayet ve ilişki korpusu"]
  E --> R["RDF / JSON-LD çıktısı"]
  P --> N["Cihazdaki araştırma notları"]
  A["İsteğe bağlı Python API"] --> S["Kalıcı SQLite"]
  A --> G["Haricî GraphDB repository"]
```

PWA tarayıcı motoruyla çalışır. Ayrı **FastAPI + SQLite** servisi ve gerçek RDF4J HTTP üzerinden **GraphDB bağlayıcısı** kaynak projede bulunur; PWA bunlara otomatik bağlanmaz. GraphDB kurulumu, repository, erişim bilgisi ve uygun lisans kullanıcı ortamında sağlanmalıdır. Çalışan GraphDB bağlantısı bu teslimatta doğrulanmadı. Başlatma, API yolları ve çevre değişkenleri: [backend/README.md](../backend/README.md).

## Doğrulama ve veri üretimi

```bash
npm test
python3 -m pip install -r backend/requirements-dev.txt
python3 -m unittest discover -s tests -p 'backend_test.py' -v
```

Motor testleri arama, ilişki durumları, yollar, soruya kaynak derleme ve dışa aktarımı kapsar. Backend’de **17 test**; kaynak/hedef aralığını, doğrulama bilgisini ve ilişki türünü SQLite ile RDF boyunca koruyan regresyon kontrollerini de içerir. HTTP taklidiyle yapılan GraphDB kontrolleri canlı sunucu testi yerine geçmez: [backend/VALIDATION.md](../backend/VALIDATION.md).

Kaydedilmiş kaynak verisinden tekrar üretim ağ bağlantısı gerektirmez:

```bash
python3 scripts/import-data.py
node scripts/build-relations.mjs
```

İlişki üretimi [relations-base.json](../data/relations-base.json), [diyanet-relations-v2.json](../data/diyanet-relations-v2.json) ve [analytic-relations-v2.json](../data/analytic-relations-v2.json) kayıtlarını birleştirir; [research-paths-v2.json](../data/research-paths-v2.json) adımlarını da doğrular. Başlangıç 55 kaydı üreten eski Python betiği tek başına v2 ilişki paketini üretmez.

## Kaynaklar ve kullanım koşulları

Arapça metin **Tanzil Uthmani 1.1**, Türkçe meal **QuranEnc `turkish_shahin` 1.0.0, Ali Özek ve heyet** kaydından gelir. Edinim [risan/quran-json](https://github.com/risan/quran-json) aynası üzerinden yapılmıştır. Kaynak, ayna, sürüm, Git nesnesi ve SHA-256 ayrı kaydedilir: [upstream-provenance.json](../data/upstream-provenance.json). Asıl metinler korunur; arama normalizasyonu ayrı alanda yapılır.

10 Aralık 2026 edinim tarihidir; en güncel kaynak sürümünün doğrulandığı anlamına gelmez. `latestChecked: false` durumu korunur. Sonraki yayınlar öncesinde sürüm denetimi yapılmalıdır.

- [Tanzil metin koşulları](https://tanzil.net/docs/text_license) ve [güncellemeler](https://tanzil.net/updates/).
- [QuranEnc kullanım koşulları](https://quranenc.com/en/home/api/) ve [Türkçe meal künyesi](https://quranenc.com/en/browse/turkish_shahin/).
- Örnek açık ayet bağlantısı: [Diyanet, Hadislerle İslâm, 6/496](https://hadislerleislam.diyanet.gov.tr/sayfa.php?CILT=6&SAYFA=496), [Buhârî 4776](https://sunnah.com/bukhari:4776).
- Dağıtımda [NOTICE.txt](../data/NOTICE.txt) ve kaynak atıfları korunmalıdır. Aynanın paket lisansı, asıl metinlerin ayrı koşullarını ortadan kaldırmaz.

## Proje haritası

| Dizin | İşlev |
| --- | --- |
| `app/` | Türkçe arayüz, PWA ve yerel araştırma alanı |
| `domain/` | Bağımsız graf, arama ve RDF motoru |
| `data/` | Korpus, ilişkiler, kaynak sürümleri ve bildirimler |
| `backend/` | İsteğe bağlı API, SQLite ve GraphDB aktarımı |
| `scripts/` | Veri doğrulama, üretim ve yerel geliştirme |
| `tests/` | Motor ve backend testleri |

[Gereksinimler ve tamamlanma sınırları](REQUIREMENTS.md) · [Tasarım kararları](DECISIONS.md)
