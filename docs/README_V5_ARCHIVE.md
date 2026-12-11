# Âyet Atlası

## Nisâ 87–94 örneklemi (V5.2)

Anlam ve analitik grafları birlikte incelemek için [Nisâ 87–94](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/nisa-orneklem.html) sayfasını aç. 8 ayette 25 anlam önermesi, 35 anlam bağı ve 18 yapı bağı; 27 dış ayet. Gerekçe, Arapça dayanağı, şart/istisna, fark ve kaynaklar her bağda açılır. JSON ve RDF indirilebilir. Ayrıntı: [örneklem incelemesi](docs/NISA_87_94_STUDY.md).


**V5 — Ayetin yargısından ayetler arası anlam ilişkisine.**

[Uygulamayı aç](https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/)

Bir ayeti Arapça aslı ve Türkçe mealiyle oku. **Ne söylüyor?** alanında seçili anlam önermelerini, **Bu ayetle birlikte oku** kartlarında iki önerme arasındaki gerekçeyi ve birlikte okuma kazancını incele. Her bağlantının Arapça dayanağı, farkı ve kapsamı açılabilir. **Anlam rotaları**, bir araştırma sorusunu gerçekten kayıtlı önermeler ve ilişkiler üzerinden izler.

## Açılış: graf üzerinden keşif

V5.1 arayüzü doğrudan bağlantı haritasıyla açılır. Başlangıç sorularından veya **Ayet seç** düğmesinden bir ayet seçilir. Düğüme dokunmak kısa bir önizleme açar; **Bu ayetten devam et** grafın merkezini değiştirir. **Gerekçe ve Arapça dayanak** önceki ayrıntılı, kaynaklı incelemeyi açar. Keşif geçmişi önceki merkeze dönmeyi sağlar; bu gezinme izi yeni semantik ilişki sayılmaz.

Mobilde okunabilir dört komşu, geniş ekranda en fazla altı komşu birlikte gösterilir. Kalan kayıtlar **Diğer bağlar** ile açılır. Yakınlaştırma, ortalama ve geniş görünüm araçları bulunur. Ayet, kaynak ve anlam verisi değişmemiştir; V5 snapshot kimliği korunur.

## Güncel gerçek kapsam

| Ölçü | V5 |
| --- | ---: |
| Korunan Arapça analiz envanteri | **6.236 ayet / 114 sûre** |
| Ayrıntılı anlamı çalışılan ayet | **292** |
| Kanonik, sınırlı anlam önermesi | **353** |
| Gerekçeli anlam ilişki kaydı | **243** |
| Farklı ayet çifti | 231 |
| Araştırma ailesi | **38** |
| Ayrı Arapça dayanaklı şart / istisna / maksat / sonuç | 109 / 20 / 27 / 20 |
| Zayıf çıkarımı sınayan karşı örnek | **40** |
| Yeni anlam modelinde denetlenmiş ayet çifti atfı | 6 |
| Yeni modelde editoryal ilişki | 237 |
| Açık editoryal kanonik hizalama | 1 |
| Tamamlanmış ve bağımsız ilmî onaylı ayet | **0** |

Yeni anlam snapshot’ı: `2026.12.10.5-b0cdec3bf987a0e6`. Arapça kaynak hash’i: `ec9057e1788618c66ba28918f62900365aceee0bb1b01c802086961612beeba2`.

**6.236 ayetin dil analizi ile 292 ayetin seçili anlam çalışması farklı kapsamlardır.** Hiçbir ayetin bütün anlamları çözüldü sayılmaz. 290 ayette bu yeni katmanda en az bir ilişki bulunur; ilişkisiz önermeler sırf graf dolsun diye zayıf kenarlarla bağlanmaz. Önceki V3’ün 799 ayetteki 1.058 rol taslağı ve V4’ün 6.869 dil/bağlam ilişkisi ayrı katmanlarda korunur. Diyanet dayanaklı önceki 67 ilişki kaydı da korunur; bunlar V5’teki 6 atıfla toplanıp bağımsız kanıt sayısı olarak sunulmaz.

## Bağlantı nasıl güçlendi?

| Örnek | Okuma işlevi |
| --- | --- |
| Hucurât 6 — İsrâ 36 | Haberi duymak ile ona dayanacak bilgiye sahip olmayı ayırır. |
| Hucurât 6 — Nûr 15 | Araştırma ile bilgisizce dilden dile aktarmayı karşılaştırır. |
| Hucurât 6 — Hucurât 12 | Doğrulamayı peşin suçlama veya sınırsız mahremiyet araştırmasına dönüştürmez. |
| En‘âm 82 — Lokman 13 | Kaynakta aktarılan açıklamayla bu pasajdaki zulüm/şirk bağını görünür kılar. |
| Yûsuf 4 — Yûsuf 100 | Rüyayı, kişinin açık geriye göndergesiyle gerçekleşme sahnesine bağlar. |
| Kehf 71 — Kehf 79 | Gemiye verilen zararı, sonradan açıklanan el koyma tehdidiyle birlikte inceler. |
| Bakara 184 — Bakara 185 | Sayılı günler ile ramazan düzenlemesini ayrıntılandırma bağıyla okur. |

Her kenarda dört ayrı açıklama zorunludur: **gerekçe, birlikte okuma kazancı, somut fark, kapsam**. Ortak kelime/kök/özne veya aynı konu otomatik kenar oluşturmaz. Olumsuzluk, aktarılan kişinin sözü, şart ve istisna kaybolmaz. Olumlu dil yapısı ahlâkî onay anlamına gelmez.

İki adımlı rota aynı ara önermeyi kullanır; aynı ayetin başka bir cümlesine atlamaz. Yolun uçları arasında yeni hüküm veya kenar üretmez. Aynı çiftin farklı gerekçeleri ayrı açılır. Kanonik hizalama otomatik metin benzerliği değildir: eski kayıt, kapsamı ve gerekçesiyle korunur; RDF’de `owl:sameAs` yapılmaz.

## Kullanım

- **Oku ve keşfet:** Asıl metin, Türkçe meal, sınırlı önermeler ve gerekçeli ilişki kartları.
- **Bağlantı haritası:** Ayetleri anlam ilişkileriyle gör; kutu/çizgi üzerinden gerekçeyi aç.
- **Anlam rotaları:** Haber, adalet, ibadet, sorumluluk, diriliş ve kıssalar gibi araştırma soruları.
- **Kavramlar:** Arapça dil analizinden kavram keşfi; tek başına anlam ilişkisi değildir.
- **Bütün sûreler:** Derin anlamı çalışılan ayet ile yalnız dil analizi bulunan ayeti ayırt et.

Varsayılan kartlar anlam modeli ve açık tefsir atıflarıdır. Dil analizi ve okuma bağlamı filtreleri ayrıntılı araştırmaya açıktır. Anlam ilişkisine not eklemek, ilişki/sürüm/ayet kimliklerini mevcut **Çalışmalarım** defterine taşır. Bu defter cihazda saklanır, yedeklenebilir; not ana grafı kendiliğinden değiştirmez.

V3 kullanıcı incelemelerinin D1 kimliği `2026.12.10.3-409b75e79bbb746f` olarak korunur. Yeni V5 kayıtlarına eski kabul/ret kararları otomatik uygulanmaz.

## Kaynaklar ve sınırlar

Arapça temel **Tanzil Uthmani 1.1**; Türkçe okuma meali **QuranEnc turkish_shahin 1.0.0, Ali Özek ve heyet**. Meal ilişki çıkarımının girdisi değildir. Özgün Arapça değiştirilmez. **Quranic Arabic Corpus 0.4** ve **QurAna 0.1** kaynakları, [QuranAnalysis resmî kaynakları](https://www.qurananalysis.com/info/index.php?page=resources) üzerinden sabit sürüm ve hashlerle korunur. 119 ham kaynak dosyası ve bilinen tartışmalı anotasyonların dışlama kayıtları değişmedi.

Tefsir atıfları Diyanet Kur’an Yolu’nun açık ayet/pasaj başvurularıdır; Diyanet’in yayımladığı veya onayladığı ontoloji değildir. Bazı canlı sayfalar portal kabuğu döndürdüğünden indekslenmiş birincil sayfa denetimi ile güncel canlı erişim ayrı tutulur. Bir URL, tek başına kaynak tarafından kurulmuş bir ilişki anlamına gelmez. Yapılandırılmış önerme ve biçimsel sınıflandırma editoryaldir.

Tam tefsir külliyatı, Elmalılı ve Ali Küçük’ün bütün eserleri veya tam Kütüb-i Sitte içe alınmadı. Önceki hadis katmanı 13 kaynak özeti ve 25 ilişkiyle korunur. Haricî üretici LLM ve çalışan haricî GraphDB bağlı değildir. Bu sürümde Türkçe sorular kayıtlı araştırma ailelerini/önermeleri bulur; serbest yeni tefsir üretmez.

- [Tanzil koşulları](https://tanzil.net/docs/text_license)
- [QuranEnc API ve kullanım](https://quranenc.com/en/home/api/)
- [QAC kaynak ve koşulları](https://corpus.quran.com/download/)
- [QurAna araştırması](https://aclanthology.org/L12-1011/)
- [Diyanet Kur’an platformu](https://kuran.diyanet.gov.tr/)
- [Kaynak bildirimi](data/NOTICE-v4.txt) · [Önceki kaynak bildirimi](data/NOTICE.txt)

## Geliştirme ve dışa aktarım

Node.js 24+, haricî JavaScript bağımlılığı yok.

```bash
npm run build
npm run dev
npm test
npm run validate:worker
```

`build` ve `pretest`, aynı kaynaklardan aynı graf snapshot’larını üretir. `data/meaning-seeds/` anlam önermeleri, ilişkiler, karşı örnekler ve açık hizalamaların editoryal kaynaklarıdır. `data/meaning-graph.json` derlenmiş kalıcı snapshot’tır. 39 MB V4 analiz JSON’u Git’te çoğaltılmaz; versionlanmış ham kaynaklardan deterministik üretilir.

Uygulamada yalnız anlam grafı veya birleşik katmanlar **RDF/Turtle** olarak indirilebilir. Önerme, rol, kanıt, şart, kapsam, kaynak ve inceleme durumu ayrı kaynaklar olarak temsil edilir; olumsuz önerme olumlu olgu üçlüsüne çevrilmez. GraphDB’ye aktarılabilir. Önceki JSON-LD/SHACL araçları korunur.

Worker varlıkları gzip paketler; bütün V4 atlasını API isteğinde parse etmez. Kişisel kayıt API’si korunmuş V3 verisini kullanır. Yerel önizlemede SQLite D1 ve yalnız geliştirmeye ait test kimliği bulunur; test kimliği üretime girmez.

| Yol | İşlev |
| --- | --- |
| `domain/meaning.mjs` | Önerme grafı, gerekçeli kenarlar, rota, kanıt, RDF |
| `domain/atlas.mjs` | V3/V4/V5 katmanlarının uyumlu sunumu |
| `scripts/build-meaning.mjs` | Arapça ibare, kapsam, kaynak ve hizalama doğrulaması |
| `data/meaning-seeds/` | Gerekçeli editoryal kaynak paketleri |
| `data/meaning-graph.json` | Kanonik, sürümlü anlam grafı |
| `app/atlas-ui.mjs`, `app/atlas.css` | Türkçe mobil okuma, anlam kartları ve rotalar |

[Yöntem](docs/MEANING_METHOD_V5.md) · [Somut içerik düzeltmeleri](docs/SEMANTIC_REVIEW_V5.md) · [Veri sözleşmesi](docs/MEANING_CONTRACT_V5.md) · [Motor sözleşmesi](docs/MEANING_ENGINE_V5.md) · [Doğrulama](docs/VALIDATION_V5.md) · [Gereksinimler](docs/REQUIREMENTS.md) · [V4 arşivi](docs/README_V4_ARCHIVE.md).
