# Âyet Atlası — V7 graf üzerinden keşif

[Ayet grafı](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/sureler.html) · [Sûreler arası graf](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/) · [Nisâ örneklemi](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/nisa-orneklem.html)

Bu bağlantılar mevcut barındırılan uygulamaya gider ve onun erişim ayarlarına tabidir. Kaynak kodu aşağıdaki adımlarla bağımsız olarak yerel çalıştırabilirsiniz.

Özgün Arapça Kur’an’dan sınırlı anlam önermeleri ve gerekçeli ayet bağlantıları; sunum Türkçedir. Her bağ iki önermenin birlikte okuma kazancını, farkını, şartını ve istisnasını taşır. Ortak kelime, kök veya konu kendiliğinden anlam ilişkisi üretmez.

## Hızlı başlangıç · Node.js 24

Node.js **24 veya üstü** gerekir. JavaScript uygulaması Node'un yerleşik modüllerini kullanır; üçüncü taraf npm paketi kurulumu gerekmez. Depo klasöründe şu komutları sırayla çalıştırın:

```sh
node --version
npm test
npm run build
npm run validate:worker
npm run dev
```

Son komut çalışırken [http://127.0.0.1:3000](http://127.0.0.1:3000) adresini açın. İlk test/derleme dil atlasını kaynaklardan üretir. `dist/` ve yerel SQLite veritabanı yeniden üretilebilir dosyalardır; depoya eklenmez. Uygulama veya veri değiştikten sonra `npm run build` komutunu yeniden çalıştırın; önizleme güncel Worker'ı alır.

`npm run dev` yalnız geliştirme içindir: yerel bir deneme kimliği kullanır ve varsayılan olarak `127.0.0.1` adresini dinler. `PORT` ve `HOST` ortam değişkenleriyle adres değiştirilebilir; bu sunucu bir üretim giriş sistemi sağlamaz. İsteğe bağlı Python/GraphDB servisi için ayrı [backend kurulumu](backend/README.md) vardır; ana graf arayüzünü çalıştırmak için gerekli değildir.

### Yayın yapılandırması

`.openai/hosting.json` içindeki `replace-with-your-site-project-id` bir **yer tutucudur**. Yerel derleme ve Worker doğrulaması bu örnekle çalışır. Bir Sites hedefinde yayın yapacaksanız kendi yetkili proje kimliğinizi ve `DB` adlı D1 bağlamanızı yapılandırın; gerçek anahtarları veya kişisel veritabanlarını depoya koymayın. Farklı barındırma ortamlarında Worker, veri bağlaması ve güvenilir kimlik doğrulama katmanı ayrıca uyarlanmalıdır. Bu depo otomatik yayın veya GitHub Pages kurulumu içermez.

`package.json` içindeki `private: true`, yanlışlıkla npm paket yayımını engeller; GitHub deposunun görünürlüğünü belirlemez.

## Graf üzerinden okuma

Ana sayfa sûreler arası haritadır. Bir sûre çizgisi yalnız mevcut ayet ilişkilerinin toplamından doğar; yeni anlam benzerliği üretilmez. Çizgi seçilince ayet çiftleri, ilişki türü ve gerekçesi açılır. Her ayetin Arapçası ve Türkçe meali graf üzerinde okunabilir; okuma penceresinden diğer ayete veya o ayetin tam grafına geçilir. Ayet grafında ziyaret yolu ve geri dönüş korunur. Önceki hadis, kaynak ve çalışma araçları `/arastirma.html` adresinde erişilebilir.

`domain/surah-network.mjs` gerçek anlam/analitik kayıtlarını sûre çiftlerinde toplar; her ilişkinin yönü, kapsamı, Arapça kanıtı ve kaynağı alt kayıtta korunur. `data/surah-network.json` indirilebilir. Kaynak URL’si tek başına tefsir atfı olarak sayılmaz.

## 114 sûrede ilerleme

Her sûre seçilebilir. Güncel gerçek sayımlar `data/surah-progress.json` içindedir. `npm run progress:surahs` sıradaki işi ve açık kapsam notlarını gösterir.

Bu kaynak snapshot'ının kapsamı:

| Ölçüm | Sayı |
|---|---:|
| Arapça metin envanteri | 114 sûre / 6.236 ayet |
| İlk editoryal inceleme kaydı | 6.236 ayet |
| Bu kayıtlar içinde açık kapsam | 0 ayet |
| Henüz ilk inceleme kaydı bulunmayan | 0 ayet |
| Sınırlı anlam önermesi | 10.936 |
| Gerekçeli anlam ilişkisi | 19.680 |
| Editoryal analitik ilişki | 1.290 |
| Bağlantılı sûre çifti | 2.699 |
| Bağımsız uzman onayı | 0 ayet |

114 sûrenin bütün ayetleri ilk editoryal turdan geçti; açık kapsam kaydı yoktur. İlk tur, bağların tamam veya hatasız olduğu anlamına gelmez. Sûreler arası adayların kararları, düzeltilen bağlar ve ölçümler [`work/cross-surah/`](work/cross-surah/README.md) içinde tutulur; bu çalışma sürüyor. Tablodaki sayılar `data/surah-progress.json` ve `data/surah-network.json` ile aynı olmak zorundadır, `npm test` bunu denetler.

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

Sırayla `npm test`, `npm run build`, `npm run validate:worker` çalıştırılır. Arapça kaynak hash’i ve V3/V4 sürüm çizgisi korunur. Yeni kaynak paketleri gerekçeli bağlar ve yanlış çıkarım karşı örnekleriyle sınanır. İlk tur tamamlandığı için sıradaki iş sûreler arası adayların tek tek karara bağlanmasıdır. `npm run audit:graph` grafı ölçer, `npm run validate:decisions` karar defterini denetler.

Bu public kaynak paketi 27 Aralık 2026'da Node.js **24.24.0** ile doğrulandı: **171 test geçti**, derleme ve derlenmiş Worker kontrolü başarıyla tamamlandı. Bu sonuç veri ve yazılım sözleşmelerini doğrular; bağımsız tefsir uzmanı onayı değildir.

Önceki sürümün sayımları [V5 arşivinde](docs/README_V5_ARCHIVE.md) tarihsel kayıt olarak saklıdır. Güncel kapsamın kaynağı ilerleme manifestidir.

## Kaynaklar ve kullanım koşulları

Arapça metin Tanzil Uthmani; gösterilen Türkçe meal Ali Özek ve heyet / QuranEnc kaynağındandır. Diyanet Kur'an Yolu, kaydı bulunan tefsir incelemelerinde kullanılır. Diyanet'in tam tefsir kitabı bu depoda çoğaltılmaz. Quranic Arabic Corpus, QurAna ve QuranAnalysis araştırma anotasyonları ayrı kaynak ve kullanım koşulları taşır.

- [Metin ve meal bildirimi](data/NOTICE.txt)
- [Dil ve gönderge kaynak bildirimleri](data/NOTICE-v4.txt)
- [Ham araştırma kaynaklarının bildirimleri](data/semantic-sources/NOTICE.txt)
- [Veri kaynaklarının açıklaması](data/README.md)

Kaynakların atıf, metni değiştirmeme ve ilgili lisans koşullarını koruyun. Bu dosyalar bütün proje için tek bir lisans beyanı değildir. Özgün uygulama kodu için bu kaynak kopyasına ayrıca bir yazılım lisansı eklenmemiştir; deponun herkese açık olması bütün bileşenlere yeni bir kullanım lisansı vermez.
