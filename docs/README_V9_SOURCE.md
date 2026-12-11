# Âyet Atlası — V7 graf üzerinden keşif

[Ayet grafını aç](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/sureler.html) · [Sûreler arası graf](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/) · [Nisâ örneklemi](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/nisa-orneklem.html)

Özgün Arapça Kur’an’dan sınırlı anlam önermeleri ve gerekçeli ayet bağlantıları; sunum Türkçedir. Her bağ iki önermenin birlikte okuma kazancını, farkını, şartını ve istisnasını taşır. Ortak kelime, kök veya konu kendiliğinden anlam ilişkisi üretmez.

## Graf üzerinden okuma

Ana sayfa sûreler arası haritadır. Bir sûre çizgisi yalnız mevcut ayet ilişkilerinin toplamından doğar; yeni anlam benzerliği üretilmez. Çizgi seçilince ayet çiftleri, ilişki türü ve gerekçesi açılır. Her ayetin Arapçası ve Türkçe meali graf üzerinde okunabilir; okuma penceresinden diğer ayete veya o ayetin tam grafına geçilir. Ayet grafında ziyaret yolu ve geri dönüş korunur. Önceki hadis, kaynak ve çalışma araçları `/arastirma.html` adresinde erişilebilir.

`domain/surah-network.mjs` gerçek anlam/analitik kayıtlarını sûre çiftlerinde toplar; her ilişkinin yönü, kapsamı, Arapça kanıtı ve kaynağı alt kayıtta korunur. `data/surah-network.json` indirilebilir. Kaynak URL’si tek başına tefsir atfı olarak sayılmaz.

## 114 sûrede ilerleme

Her sûre seçilebilir. Güncel gerçek sayımlar `data/surah-progress.json` içindedir. `npm run progress:surahs` sıradaki işi ve açık kapsam notlarını gösterir.

- Anlam grafı: iki sınırlı önerme ve gerekçeli bağlantı.
- Analitik graf: şart, istisna, söyleyen, zamir, kasıt ve ifade karşılaştırması.
- Dil verilerini de göster: V4 kaynak/kural anotasyonları; anlam onayı değildir.
- Ayetin anlam birimleri: Arapça dayanak, söyleyen, katılımcı, yüklem, ilgili varlık ve kapsam.
- İlerleme: tek önerme bulunması, ayetin ilk incelemesi ve bağımsız uzman onayı ayrı sayılır. Açık kapsamlar bitmiş sayılmaz.

## Kalıcı veri ve kullanım

Kaynak paketler `data/meaning-seeds/`, `data/analytical-seeds/`, `data/surah-reviews/` altında korunur. Derleyici Arapça konumlarını ve kaynak uçlarını doğrular. Her sûre için JSON ve bütün mevcut editoryal graf için RDF indirilebilir. RDF bulunması, üretimde haricî GraphDB bağlandığı anlamına gelmez. Serbest cevap üreten bir LLM API servisi bağlı değildir.

Sûreler arası geçiş hedef sûrenin güncel grafını yükler. Mobilde dört, geniş ekranda altı komşu gösterilir. Açılan veriler çevrimdışı önbelleğe alınabilir; ana sayfa bütün büyük dil veri setini ilk açılışta indirmez. Mevcut kişisel D1 inceleme notları korunur; kişisel not merkezi grafı kendiliğinden değiştirmez.

## Devam ve doğrulama

[Çalışma ve devam sözleşmesi](docs/SURAH_PROGRAM.md), [V5 veri sözleşmesi](docs/MEANING_CONTRACT_V5.md), [anlam yöntemi](docs/MEANING_METHOD_V5.md), [Fâtiha kaynak incelemesi](docs/SURAH_001_RESEARCH.md), [Nisâ raporu](docs/NISA_87_94_STUDY.md).

Sırayla `npm test`, `npm run build`, `npm run validate:worker` çalıştırılır. Arapça kaynak hash’i ve V3/V4 sürüm çizgisi korunur. Yeni kaynak paketleri gerekçeli bağlar ve yanlış çıkarım karşı örnekleriyle sınanır. Önce incelenmemiş ayetler, ardından açık kapsam notları ele alınır.

Önceki sürümün sayımları [V5 arşivinde](docs/README_V5_ARCHIVE.md) tarihsel kayıt olarak saklıdır. Güncel kapsamın kaynağı ilerleme manifestidir.
