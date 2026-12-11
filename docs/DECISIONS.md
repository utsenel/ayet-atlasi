# V5 — Yürürlükteki kararlar

1. Ana grafın birimi, Arapça ibareye bağlı sınırlı önerme ve iki önermeyi bağlayan gerekçeli ilişkidir. Aynı fiil, özne, kök veya aile yeni anlam kenarı üretmez.
2. Varsayılan okuma V5 anlam bağları ve açık tefsir atıflarıdır. V3/V4 otomatik dil karşılaştırmaları açık filtrelerle incelenir.
3. Her anlam bağlantısı gerekçe, birlikte okuma kazancı, somut fark ve kapsam taşır. Şart/istisna/amaç/sonuç ayrı Arapça kanıtlarla korunur.
4. Olumlu ve olumsuz yargılar ayrı önerme olabilir; art ardalık nedenselliğe, tematik aile ontolojik içerilmeye çevrilmez.
5. Kaynak URL’si tek başına doğrulama değildir. Aynı ayet çiftini açıkça ilişkilendiren denetlenmiş kaynak kaydı gerekir; biçimsel sınıflandırma editoryal kalır.
6. İki adımlı rotada ortadaki aynı önerme korunur; yeni geçişli kenar veya dinî hüküm çıkarılmaz.
7. 6.236 ayetin envanteri, derin anlamı çalışılan ayet sayısı ve ilmî inceleme durumu ayrı gösterilir.
8. V5 sürümlü JSON/RDF kendi snapshot’ına sahiptir. V3 ve D1 incelemeleri korunur; V5 inceleme notları mevcut cihaz defterinde ilişki/sürüm/ayet kimlikleriyle tutulur.
9. Harici GraphDB ve üretici dil modeli olmadan mevcut uygulama çalışmaya devam eder. Anlam grafı RDF olarak ayrı veya birleşik indirilebilir.

Aşağıdaki kararlar tarihsel kayıttır. V5 için [yöntem](MEANING_METHOD_V5.md), [veri sözleşmesi](MEANING_CONTRACT_V5.md) ve güncel README esas alınır.

---

# V4 — Güncel tasarım kararları

1. Çıkarım girdisi asıl Arapçadır. Meal yalnız okuma ve metin aramasına hizmet eder. Türkçe etiketler özgün sözlük/anotasyonun yerine geçmez.
2. Kaynaklı tefsir, yapılandırılmış anlam taslağı, morfolojik araştırma ve okuma bağlamı ayrı bilgi türleridir. Ortak kök otomatik anlam eşitliği olmaz.
3. Kaynak araştırma anotasyonu hatasız varsayılmaz: bilinen tartışmalı kayıtlar kaynak sorunu olarak korunup ilişki üretiminden ayrılır. Ham dosya değişmez.
4. Bütün ayetler analiz edilir; boş rollere tahminî kişi/varlık yazılmaz. Şartın ayette bulunması ile fiile kapsamı ayrı tutulur.
5. Ana ekranda az ve açıklanabilir ilişki öne çıkarılır. Genel fiil/genel özne ortaklığı ile kart sayısı doldurulmaz; ayrıntılı inceleme filtresinde kayıtlar korunur.
6. V4 JSON ve RDF sürümlüdür. Kanıt/rol/olumsuzluk/kip/durum ayrı düğümlere yazılır; ham RDF üçlüleriyle kesin dinî çıkarım yapılmaz.
7. V3 ontoloji snapshot kimliği ve D1 incelemeleri korunur. V4 indeksleri aynı girdi nesneleriyle önbelleğe alınır, kişisel inceleme değişince görünüm güncellenir.
8. Büyük statik veri derlemede gzip yapılır. Worker istekte yalnız ilgili varlığı çözer; bütün atlası API için parse etmez. Gzip istemeyen istemciye streaming açılım yapılır.
9. Ana kullanım okuma odaklıdır. Türkçe gerekçe/fark, görünür Arapça ve meal, mobil gezinme ve araştırma araçlarına erişim birlikte korunur.

Aşağıdaki kararlar önceki iterasyonların kaydıdır; güncel kapsam için yukarıdaki kararlar ve README esas alınır.

---

# Tasarım kararları

**İterasyon:** v3 · **Tarih:** 10 Aralık 2026

## V3: yürürlükteki anlam ontolojisi kararları

Bu bölüm, aşağıdaki tarihsel v2 kararlarının ana ekran, kalıcılık ve dışa aktarım hükümlerini günceller.

1. Ana ekran **Anlam grafı**. Ayetler doğrudan sözcük benzerliğiyle bağlanmaz; reified anlam kayıtları, tipli roller ve Arapça kanıt üzerinden incelenir.
2. Çıkarım girdisi yalnız özgün Arapça metindir. Türkçe, kavram/iddia etiketleri ve okuma sunumudur. Mealden ilişki çıkarılmaz.
3. Anlam taslakları ve dil kuralı adayları, sözcük değinilerinden ayrı tutulur. Kanıtsız/çözülmemiş roller doldurulmaz. Olumsuz veya şartlı ifade olumlu kesin olguya dönüştürülmez.
4. İlişkiler derlemede kalıcı olarak yazılır. Yalnız bağlamı uyumlu tipli önermeler anlam yapısı karşılaştırmasıdır; konuşmacı/koşul farklıysa bağlam karşılaştırması olarak kalır. Açık editoryal köprülerin iki Arapça kanıtı ve gerekçesi bulunur.
5. Ontoloji ve Arapça kaynak hash'leri sürümü belirler. Aynı anlam kaydı her açılışta yeniden icat edilmez. Değişen snapshot'a eski kararlar otomatik uygulanmaz.
6. Hosted Worker, platform kullanıcı kimliğiyle kişisel D1 akışını kullanır. Tekrar gönderme idempotent, revizyon çatışması görünür, başarısız kayıt başarı sayılmaz. Cihaz önbelleği hesap kimliği olmadan yüklenmez.
7. Kullanıcının kabulü ilmî onay değildir; ret kişisel anlam kenarlarını kapatır, kaynak metni değiştirmez. Yeni anlam önerisi kişisel taslak ve eklemeli geçmiş olarak saklanır.
8. **799 ayette 1.058 taslak**, 6.236 ayetin tamamının yorumlanması değildir. Kapsam ekranı eksikliği doğrudan gösterir; hiçbir ayet için tamamlandı etiketi üretilmez.
9. RDFS/OWL sözlüğü, SHACL kısıtları, RDF/Turtle/JSON-LD çıktısı vardır. D1 bir GraphDB hizmeti olarak adlandırılmaz. Çalışan uzak GraphDB veya üretici LLM yoktur.

[Yöntem](SEMANTIC_ONTOLOGY_V3.md) · [Kalıcılık sözleşmesi](ONTOLOGY_PERSISTENCE.md).

## Tarihsel v2 kararları

Aşağıdaki bölümler tefsir/hadis araştırma katmanının nedenlerini korur. V3 anlam incelemeleri için yukarıdaki kararlar geçerlidir.

## 1. Ayet–ayet grafı önce gelir

Uygulama ayetler arası katmanda açılır; ayet–hadis ve birleşik katman ayrı seçilir. Tefsirden gelen açık atıflarla analitik karşılaştırmalar ayrı inceleme biçimleridir. Ayet, hadis kaydı, kaynak ve ilişki iddiası ayrı varlıklardır. Böylece aynı korpus tefsir notları, karşılaştırma, kelime analizi ve sonraki araştırma araçlarında kullanılabilir.

## 2. Çalışan ilk istemci PWA’dır

Native uygulama yerine mobil ve masaüstü tarayıcıda çalışan PWA oluşturuldu. Arayüz ve motor ES modülleridir; ek JavaScript çalışma zamanı bağımlılığı yoktur. Bu karar hızlı, incelenebilir bir uygulama ve taşınabilir kaynak proje sağlar. Ana ekrana ekleme tarayıcı desteğine bağlıdır; mağaza paketi ve native dağıtım bu teslimatta yoktur.

## 3. Tarayıcı motoru ve sunucu ayrı çalışır

PWA veriyi yerel JSON korpusundan okur. İsteğe bağlı FastAPI servisi kalıcı SQLite kullanır; ayrıca gerçek GraphDB için RDF4J HTTP adaptörü bulunur. Haricî servis olmadan araştırma alanı çalışır. PWA’nın API’ye bağlanması, kimlik doğrulama ve uzak barındırma ayrı entegrasyondur.

GraphDB için repository, erişim ve lisans sağlanmalıdır; pakete sunucu ikilisi veya varsayılan lisans dahil edilmedi. Canlı sunucu bağlantısı yapılmış gibi gösterilmez. Kaynaklar ve atıflı ilişkiler `urn:ayat-atlasi:source:{sha256}`, adaylar `urn:ayat-atlasi:working:{sha256}` named graph’larında tutulur. Başarılı aktarım sonunda etkin sürüm işaretçisi güncellenir. Teknik ayrıntılar: [backend/README.md](../backend/README.md); [GraphDB lisans belgesi](https://graphdb.ontotext.com/documentation/master/licensing.html).

## 4. Asıl metin, ayna ve sürüm ayrı kaydedilir

Arapça için Tanzil Uthmani 1.1, Türkçe için QuranEnc `turkish_shahin` 1.0.0 kullanıldı. Snapshot [risan/quran-json](https://github.com/risan/quran-json) aynasından alındı; özgün sağlayıcı, ayna, Git nesnesi ve SHA-256 ayrı tutuldu. Metin dizgeleri değiştirilmez; arama için türetilmiş normalizasyon kullanılır.

Edinim tarihi güncel sürüm güvencesi değildir. QuranEnc son sürüm denetimi tamamlanmadığından `latestChecked: false` korunur. Sürüm güncelleme mekanizması sonraki iştir. Kaynaklar: [manifest](../data/upstream-provenance.json), [Tanzil koşulları](https://tanzil.net/docs/text_license), [QuranEnc koşulları](https://quranenc.com/en/home/api/).

## 5. İlişki, incelenebilir bir iddia olarak saklanır

RDF modelinde `aa:RelationAssertion`, `subject`, `object`, `predicate`, `status`, kaynak konumu ve `prov:wasDerivedFrom` içerir. Böylece ilişki, kaynaksız doğrudan bir teolojik hükme dönüştürülmez. `source_attributed` kaynağın açık eşleştirmesini; `candidate` inceleme önerisini belirtir. Yeni uzman onayı üretilmez.

İkinci iterasyon **52 kaynak atfı + 63 aday** içerir. İlk 55 kayda Diyanet Kur’an Yolu’ndan 48 yönlü atıf ve 12 analitik karşılaştırma eklendi. Ayet–ayet örneği **6:82 → 31:13**, [Diyanet Hadislerle İslâm 6/496](https://hadislerleislam.diyanet.gov.tr/sayfa.php?CILT=6&SAYFA=496) ve [Buhârî 4776](https://sunnah.com/bukhari:4776) ile ilişkilendirilmiştir. Aynı ayet çifti için ayrı kaynak kayıtları korunur; bunlar bağımsız sonuç veya ayet önem puanı sayılmaz. Tüm kanıt kayıtları [relations.json](../data/relations.json) içindedir.

`sourceRange` ve `targetRange` kaynak/hedef pasajını; `from` ve `to` temsil düğümlerini belirtir. `referenceScope`, `scopeNote`, `verification` ve `retrievedAt` atfın sınırını ve denetim yolunu saklar. Kaynak geniş bir pasajı öneriyorsa aralık her ayete çoğaltılmaz. Bu alanlar SQLite JSON kaydında ve sorgulanabilir RDF alanlarında korunur. [Diyanet pasaj örnekleri](DIYANET_RESEARCH_V2.md).

## 6. Otomatik bağlantılar aday kalır

İlk sürümde genel hitap ve sözcükler seçilmiş konu bağlarını görünmez kılabiliyordu. İkinci turda kaynak atıfları ve gerekçeli editoryal ilişkiler önce sıralanır; otomatik sözcük adayları ayrıca açılır. Türkçe ve Arapça örtüşme ayrı incelenir; ortak ifade, sözcük benzerliği ve yakın bağlam ayrı etiketlenir. `family`, `evidenceType` ve `analysisKind` kanıt türünü açıklar, dinî doğruluk olasılığı bildirmez.

Yakınlık skoru anlam eşitliği, nesh, illet veya hüküm göstermez. Arayüzde adaylar ayrı çizgi ve rozet taşır. Soru sonucu derlemesinde varsayılan olarak yalnız kaynak atıflı ilişkiler kullanılır; kişisel ilişkiler yedekten alındığında da adaydır. [Örnekler ve kabul ölçütleri](RELATION_QUALITY_V2.md).

## 7. Tam hadis ve tefsir metinleri için edinim ayrı iştir

13 hadis kaydı, kaynak numarası/URL ve uygulamaya ait kısa Türkçe özet içerir. Özet tercüme olarak sunulmaz; tam Arapça ve tercüme alanları boş bırakılmıştır. Varsa derece bilgisi değerlendiriciye ve belirtilen kayda atfedilir. Bu seçim tam bir Kütüb-i Sitte külliyatı edinildiği iddiasını önler. [Hadis veri alanları](../data/README.md), [Sunnah.com hakkında](https://sunnah.com/about).

Kur’an Yolu’nun 14 resmî belgesindeki açık ayet göndermeleri, özgün kısa özet ve URL ile aktarıldı. Denetim yöntemi `indexed_primary_page_checked`: indekslenmiş birincil metin okundu, bazı canlı adresler portal kabuğu döndürdü. Bütün canlı sayfanın veya güncel sürümün denetlendiği söylenmez. Bu veri Diyanet’in yayımladığı bir ontoloji değildir; uygulamanın kapsamı belirtilmiş atıf seçkisidir.

Kur’an Yolu, Elmalılı ve Ali Küçük için ayete bağlı çalışma notu sağlanır. Tam metin aktarımı, edisyon ve kullanım hakkı doğrulamasına bırakılır. Başvurular: [Kur’an Yolu](https://kuran.diyanet.gov.tr/), [Hak Dini Kur’an Dili, YEK](https://ekitap.yek.gov.tr/urun/hak-dini-kur-an-dili--1-cilt-_743.aspx?CatId=279), [Besâiru’l-Kur’ân yayıncı künyesi](https://bekakitap.com/besairul-kuran-tefsiri-12-cilt-takim-termo-deri).

## 8. İlk cevap katmanı kaynak derlemesidir

Arama ve kayıtlı graf ilişkileri, ayet metni ve kaynaklarıyla sonuç üretir. Harici LLM çağrısı, model anahtarı veya otomatik fetva üretimi eklenmedi. Daha sonra üretici cevap katmanı kurulursa kaynak numarası doğrulaması, adayların ayrılması ve yetersiz kanıtta sonuç üretmeme davranışı ayrıca sınanmalıdır.

## 9. Araştırmacı verisi bu cihazda kalır

Notlar, yer imleri ve kişisel ilişkiler tarayıcının yerel deposunda saklanır. JSON yedeği dışa/içe aktarılır. Hesap açma, uzak eşitleme, ekip rolleri ve uzman onay kuyruğu bu sürümün parçası değildir. Kullanıcının notu, alıntıladığı pasaj ve kaynak künyesi ayrı alanlardadır.

## 10. Dışa aktarımda atıf ve durum korunur

Arayüz JSON-LD, Turtle ve JSON çıktısına kimlikleri, ilişkileri ve kaynak dayanaklarını ekler; tam kaynak metinlerini eklemez. Asıl veri paketi dağıtılırken [NOTICE.txt](../data/NOTICE.txt) ve her kaynağın koşulları korunur. Aynanın paket lisansı bütün metinler için tek bir izin olarak yorumlanmaz. GraphDB’de eski sürümleri saklamak da kaynakların silme/güncelleme yükümlülüklerini ortadan kaldırmaz.

## 11. Okuma rotası bir hüküm zinciri değildir

10 editoryal rehberde 48 adım, her adımın gerekçesi ve bir araştırma sorusu bulunur. Rotalar yakın bağlamı, ortak ifadeleri ve farklı anlatımları incelemeye yöneltir. Rehber sırası kendiliğinden graf kenarı, nüzul sırası veya kaynak müellifine atfedilmiş sonuç üretmez. [Rehber verisi](../data/research-paths-v2.json).

## 12. İlişki paketi bileşenlerden yeniden üretilir

İlk 55 kayıt `relations-base.json` olarak korunur. `build-relations.mjs`, bu tabanı 48 Diyanet ve 12 analitik kayıtla birleştirir; düğüm kimliklerini, kaynak dayanaklarını ve rota adımlarını doğrular. Sonuç `relations.json` dosyasıdır. Yeni bir kaynağı eklemek temel metinleri veya eski atıfları sessizce değiştirmeyi gerektirmez.

Uygulanan ve bekleyen kapsam: [REQUIREMENTS.md](REQUIREMENTS.md). Denenen backend davranışı ve canlı GraphDB sınırı: [VALIDATION.md](../backend/VALIDATION.md).
