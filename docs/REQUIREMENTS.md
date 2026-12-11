# V5 — Anlam bağlantılarını güçlendirme

| Kimlik | Gereksinim | Uygulanan çözüm / sınır |
| --- | --- | --- |
| V5-01 | Ayetin anlamından ayetler arası bağ | İki sınırlı önerme, gerekçe, okuma kazancı, fark ve kapsam. Veri kapsamı ölçülür; tüm Kur’an’ın derin çözümlemesi bitmiş değildir. |
| V5-02 | Asıl Arapça dayanak | Değiştirilmemiş ibare ve UTF-16 konumu; mealden bağımsız snapshot. Her nitelik ayrıca dayanaklıdır. |
| V5-03 | Tefsir yaklaşımı | İlke/uygulama, açıklama, şart, örnek, amaç ve kıssa açıklaması ayrı tipler; kaynak atfı ve editoryal model ayrı statüler. |
| V5-04 | Zayıf bağı eleme | Ortak kelime/fiil/özne kenar oluşturmaz; negatif değerlendirme örnekleri, aynı önerme ile rota birleştirme ve karşılaştırmalı inceleme. |
| V5-05 | Kullanıcı dostu Türkçe sunum | Ne söylüyor, birlikte ne açıklıyor, Arapça dayanak, anlam rotaları ve dürüst kapsam ekranı. |
| V5-06 | Sürekli geliştirme | Sürümlü seedler, deterministik derleme, ilişki kimlikli kişisel inceleme notu, RDF; bağımsız uzman yayın kurulu kurulmuş değildir. |

Aşağıdaki kayıtlar önceki sürümlerin tarihsel kapsamıdır.

---

# Gereksinimler ve gerçek kapsam

**İterasyon:** v4 · **Tarih:** 10 Aralık 2026

## V4 güncel durum — önceki kayıtların üzerindeki kapsam

| Kimlik | Gereksinim | Durum / gerçek kapsam |
| --- | --- | --- |
| V4-01 | Bütün Kur’an’ı Arapça analizden geçir | Hazır: 6.236 ayet, 77.429 kelime, 19.356 fiil çerçevesi, 1.530 isim–sıfat incelemesi. Tam tefsir tamamlandı anlamına gelmez. |
| V4-02 | Tefsir ve analitik bağları ayır | Hazır: 67 kaynak ilişki kaydı, 59 çift; kaynak dili, yorum farkı, Arapça kanıt. Otomatik usul/nesih hükmü yok. |
| V4-03 | Anlamlı ve anlaşılır ilişkiler | Hazır: gerekçe + somut bağlam farkı + iki uçtaki Arapça; ana haritada genel fiil/topluluk eşleşmelerini baskılayan kalite eşiği. |
| V4-04 | Anlaşılır mobil okuma | Hazır: Oku, harita, konu arama, 114 sûre kapsamı; ileri araçlar ayrı erişilebilir. |
| V4-05 | Sürümlü bilgi grafı | Hazır: 15.854 ilişki kaydı, 14.303 çift. JSON ve V4 RDF. İncelemeler korunmuş V3 snapshot kimliğiyle sürer. |
| V4-06 | Bütün ayetlerde tamamlanmış anlam ontolojisi | Kısmi: dil/yapı tüm ayetlerde; ayrıntılı anlam önerme taslakları 799 ayette. Bağımsız uzman onaylı tam tefsir yok. |
| V4-07 | Kaynak güvenilirliği | Kaynak dosyaları ve hashler korunur; Arapça konumlar yeniden doğrulanır; 4 bilinen tartışmalı kaynak anotasyonu graph join’den çıkarılır. Kaynaklarda bilinmeyen başka hatalar bulunabilir. |
| V4-08 | Soruya ilişkili ayetlerle araştırma | Kısmi: Türkçe soru→Arapça kaynaklı kavramlar→ayetler; kaynak derleme. Üretici cevap modeli bağlı değil. |
| V4-09 | Harici GraphDB ve tam hadis/tefsir külliyatı | Bekliyor: mevcut RDF taşınabilir; çalışan harici GraphDB, tam Kütüb-i Sitte ve tam tefsir metinleri yok. |

Aşağıdaki V2/V3 tabloları önceki teslimlerin tarihsel kapsamıdır. V4 kaynak ithali ve bütün ayetlere dil analizi için yukarıdaki tablo ve güncel README esas alınır.

Kullanıcının önceliği önce Kur’an ayetlerini birbirine bağlamak, sonra ayet–hadis ilişkilerini açmak ve aynı veriyi tefsir dahil farklı incelemelerde kullanmaktır. Güncel ana ekran doğrudan Arapça anlam ontolojisidir. Aşağıdaki v2 özellikleri korunur; v3 gereksinimleri ayrıca izlenir. Tam bir tefsir külliyatı, eksiksiz Kütüb-i Sitte veya bütün ilişkileri ilmî incelemeden geçmiş bir bilgi tabanı değildir.

**Durumlar:** “Hazır” mevcut uygulamada çalışır; “Kısmi” gereksinimin açıkça belirtilen bölümünü karşılar; “Haricî kurulum” kaynak kodu hazır olsa da ayrı servis gerektirir; “Bekliyor” bu sürümde bulunmaz.

| Kimlik | Gereksinim | Durum | Karşılanan kapsam / sınır |
| --- | --- | --- | --- |
| F01 | Kur’an’ın tamamını kaynağıyla okumak | Hazır | 114 sure, 6.236 ayet; Arapça ve bir Türkçe meal. Sure, ayet, bağlam ve kaynak sürümü görünür. |
| F02 | Ayet–ayet grafı birinci katman olsun | Hazır | Başlangıç anlam katmanında 8.917 kanıta bağlı karşılaştırma; ayrı tefsir katmanında 90 kayıtlı ayet–ayet kenarı; kaynaklı tefsir atfı, analitik keşif, komşu ve yol incelemesi vardır. |
| F03 | Ayet–hadis grafı ayrı açılabilsin | Hazır / veri kısmi | İkinci katman ve birleşik görünüm vardır. Altı Kütüb-i Sitte kitabından 13 kaynak kaydı, 25 bağlantı bulunur. Tam hadis metinleri alınmadı. |
| F04 | Otomatik eşleştirme yapılsın | Kısmi | Anlam grafında yalnız Arapça cümle kalıpları ve yapılandırılmış anotasyonlardan, özne/nesne/kip/kutupluluk/bağlam ayrımlarıyla kalıcı ilişkiler çıkarılır. Önceki tefsir katmanında kaynak atıfları önce sıralanır. Ortak ifade, ayırt edici sözcük ve yakın bağlam ayrı aday türleridir. Kök çözümlemesi, embedding ve LLM ilişki çıkarımı bekliyor. |
| F05 | Sorulara ayet ilişkileriyle cevap verilsin | Kısmi | Metin araması ve kaynaklı graf ilişkilerinden derlenmiş sonuçlar gösterilir. Varsayılan cevap derlemesi aday ilişkileri dışarıda tutar. Serbest üretici LLM bağlı değildir. |
| F06 | “Neden bağlantılı?” sorusu açıklansın | Hazır | Kenarda gerekçe, kaynak, yön, kaynak/hedef pasajı, atıf kapsamı ve doğrulama yöntemi tutulur. Kaynak atfı, tema, ifade ve bağlam farklı kanıt türleri olarak gösterilir. |
| F07 | Tefsir ve farklı analizler yapılabilsin | Kısmi | Ayete bağlı tefsir notu, kaynak pasajı ve kişisel yorum ayrı alanlardadır. 2–4 ayet karşılaştırma, kelime sıklığı, CSV ve graf istatistiği vardır. Kök analizi ve gelişmiş ontolojik çıkarım bekliyor. |
| F08 | Kur’an Yolu, Elmalılı ve Ali Küçük kullanılabilsin | Kısmi | Diyanet’in 14 resmî belgesinden 48 açık atıf, özgün kısa gerekçelerle aktarıldı. Kaynakların indekslenmiş metinleri denetlendi; tam tefsir korpusu alınmadı. Elmalılı/Ali Küçük için kaynak bağlantısı ve çalışma notu vardır. |
| F09 | Araştırmacı kendi incelemesini sürdürebilsin | Hazır | Yer imi, not oluşturma/düzenleme/silme, kişisel ilişki, yedek dışa/içe aktarımı bulunur. Anlam incelemeleri hesap kimliğiyle sunucuda saklanır. Eski defter notları cihazda kalır; ekip rolleri bekliyor. |
| F10 | Ontoloji başka araçlarda incelenebilsin | Hazır | Anlam kayıtları ve atıflı ilişkiler ayrı motorlardan RDF/Turtle, JSON-LD ve JSON olarak çıkarılır. Anlam dışa aktarımı ilgili Arapça kanıtları içerir; RDFS/OWL ve SHACL dosyaları vardır. |
| F11 | GraphDB’de kalıcı sorgulama olsun | Haricî kurulum | RDF4J HTTP bağlayıcısı, sürümlü named graph aktarımı ve sınırlandırılmış sorgu API’si hazırdır. Çalışan haricî GraphDB bağlantısı kurulmadı; tarayıcı otomatik olarak API’ye bağlı değildir. |
| F12 | Mobil kullanılabilsin | Hazır / dağıtım kısmi | Duyarlı PWA, ana ekrana ekleme ve desteklenen tarayıcıda çevrimdışı okuma vardır. Native iOS/Android mağaza paketi yoktur. |
| F13 | Editör/uzman onayı bulunsun | Kişisel hazır / uzman bekliyor | Kişisel anlam kabul/ret, düzeltme ve öneri akışı hazırdır. Bağımsız uzman rolleri, hakem atama ve ortak yayın yönetişimi yoktur. |
| F14 | Kaynaklar güncel ve izlenebilir olsun | Kısmi | Sürüm, künye, edinim tarihi, hash ve koşullar saklanır. Otomatik kaynak güncelleme işi yoktur; son sürüm denetiminin tamamlanmadığı işaretlenir. |
| F15 | İlişkiler somut bir araştırmaya yöneltsin | Hazır | 10 editoryal okuma rehberi ve 48 gerekçeli adım, bağlam okuma ve karşılaştırmayı destekler. Rehber sırası kendiliğinden kaynak atfı veya yeni graf kenarı üretmez. |

## V3 anlam ontolojisi gereksinimleri

| Kimlik | Gereksinim | Durum | Kanıt / kapsam |
| --- | --- | --- | --- |
| O01 | Graph yalnız Arapça asıldan çıkarılsın | Hazır | Meal tamamen kaldırılarak aynı snapshot üretildi; exact UTF-16 kanıt ve SHA-256 doğrulaması var. |
| O02 | Ayet ayet anlam modellenebilsin | Mekanizma hazır / veri kısmi | 6.236 ayet envanteri, 799 ayette 1.058 anlam taslağı. Hiçbir ayet tamamen çözüldü sayılmıyor. |
| O03 | Anlam rollerinden kalıcı ayet bağı çıkarılsın | Hazır / kapsam kısmi | 8.917 önceden derlenmiş karşılaştırma; sözcük değinisi tek başına kenar oluşturmaz. |
| O04 | Olumsuzluk, emir, şart ve söz bağlamı korunsun | Hazır / dil çözümlemesi kısmi | Tipli kip, kutupluluk, söyleyen/muhatap ve bağlam; çözülmemiş rol null tutulur. |
| O05 | Uygulamada kanıt ve kapsam görülsün | Hazır | Arapça pasaj işareti, roller, iki anlam dayanağı, kavram listesi ve bütün ayetlerde kapsam durumu. |
| O06 | Sürekli iyileştirme kalıcı olsun | Hazır / kişisel kapsam | D1 eklemeli inceleme günlüğü, yeni yapılandırılmış öneri, ret ve sıfırlama; sunucu cevabı sonrası başarı. |
| O07 | Sürüm değişince eski kayıtlar korunsun | Hazır | İçerik hash'li snapshot, ayrı kişisel akış, önceki sürümü indirme. Otomatik anotasyon taşıması yok. |
| O08 | Tam Kur’an anlam çözümlemesi sağlansın | **Tamamlanmadı** | 799 ayette yalnız seçili ifadeler; 3.937 ayette yalnız değini, 1.500 ayet inceleme bekliyor. |
| O09 | Ontoloji GraphDB'ye taşınabilsin | Dosya hazır / canlı servis yok | RDF/Turtle/JSON-LD, RDFS/OWL ve SHACL. Uzak GraphDB ve üretici LLM bağlı değil. |

## Veri kabul sınırı

| Korpus | Sayı |
| --- | ---: |
| Sure / Arapça ayet / meal kaydı | 114 / 6.236 / 6.236 |
| Hadis kaynak özeti | 13 |
| Kayıtlı ilişki | 115 |
| `source_attributed` | 52 |
| `candidate` | 63 |
| Diyanet atfı / kaynak belgesi | 48 / 14 |
| Editoryal okuma rehberi / adım | 10 / 48 |

Kaynak atfı, kaynağın belirli eşleştirmeyi içerdiğini bildirir; evrensel doğruluk veya uzman onayı iddiası değildir. Bir hadisin URL’sinin bulunması tek başına ayet bağlantısını kaynaklı yapmaz. Kişisel ilişkiler ve sözcük benzerlikleri aday kalır. Hadis kayıtlarının derecelendirmesi varsa değerlendirici ve URL ile sunulur; uygulama yeni bir sıhhat hükmü üretmez.

Veri: [corpus.json](../data/corpus.json), [relations.json](../data/relations.json), [okuma rehberleri](../data/research-paths-v2.json), [veri açıklaması](../data/README.md). Diyanet atıflarının erişim yöntemi ve pasaj sınırları: [araştırma kaydı](DIYANET_RESEARCH_V2.md).

## Teknik ve kaynak doğrulaması

- **Tekrar üretilebilirlik:** Kayıtlı upstream dosyaları, Git nesnesi ve SHA-256 manifesti üzerinden korpus yeniden üretilebilir. [Kaynak manifesti](../data/upstream-provenance.json).
- **Metin bütünlüğü:** Arapça ve meal kaynak dizgeleri korunur; arama normalizasyonu metnin yerine yazılmaz. [Kullanım bildirimi](../data/NOTICE.txt).
- **Graf güven sınırı:** Tefsir atfı, analitik yakınlık ve metin sırası ayrılır; pasaj aralığı tek ayete daraltılmaz. Dışa aktarılan ilişki ayrı bir iddia düğümüdür. [Graf motoru](../domain/engine.mjs), [kalite ölçütleri](RELATION_QUALITY_V2.md).
- **API sınırı:** Ham SQL/SPARQL veya açık HTTP veri değiştirme işlemi yoktur; aktarım CLI ile yapılır. Uzak GraphDB sağlığı kontrol edilmeden “bağlı” denmez. [Backend kılavuzu](../backend/README.md).
- **Doğrulanan:** Backend’in 17 testi; SQLite kalıcılığı, kaynak/adayı ayıran yol örnekleri, kaynak/pasaj verisinin kayıpsız korunması ve taklit GraphDB HTTP taşıması. [Sonuç kaydı](../backend/VALIDATION.md).
- **Doğrulanmayan:** Gerçek GraphDB uçtan uca bağlantısı, Docker çalıştırması, uygulama mağazası dağıtımı, her cihazda çevrimdışı çalışma ve çok kullanıcılı yük altında hizmet seviyesi.

## Sonraki tamamlayıcı işler

1. Hedef tefsir ve hadis edisyonlarının dijital metinlerini, kullanım koşullarını ve ayet/kitap-bab eşleştirmesini doğrulamak.
2. Haricî GraphDB repository kurup mevcut adaptörü gerçek sunucuda sınamak; ihtiyaç varsa PWA’yı kimlik doğrulamalı API’ye bağlamak.
3. Uzman inceleme iş akışı, kaynak güncelleme ve sürüm karşılaştırmasını eklemek.
4. İstenirse kaynak gösterme zorunluluğu olan LLM cevap katmanı, çoklu meal/tefsir karşılaştırması ve gelişmiş Arapça çözümleme eklemek.

Bu işler v3 anlam ontolojisinin üzerinde ilerler; bu belgede tamamlanmış sayılmaz.

Güncel anlam yöntemi: [SEMANTIC_ONTOLOGY_V3.md](SEMANTIC_ONTOLOGY_V3.md). Kalıcılık: [ONTOLOGY_PERSISTENCE.md](ONTOLOGY_PERSISTENCE.md).
