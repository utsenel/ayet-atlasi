# Âyet Atlası

**v3 — Arapça asıl metne dayalı, ayet ayet anlam ontolojisi. Türkçe arayüz.**

Ana ekran artık **Anlam grafı**. Ayet → anlam kaydı → özne / yüklem / nesne yapısı, Arapça kanıtı ve iki ayet arasındaki bağlantının gerekçesi birlikte incelenir. Ana graf sürümlü bir dosyadır; her açılışta veya aramada yeniden çıkarılmaz. Kişisel incelemeler ve yeni anlam önerileri, hesap kimliğiyle ayrı D1 günlüğünde saklanır.

## Gerçek veri kapsamı

| Kapsam | v3 |
| --- | ---: |
| Değişmeden korunan Arapça ayet | 6.236 |
| Kısmi anlam taslağı bulunan ayet | **799 (%12,81)** |
| Yapılandırılmış anlam kaydı | **1.058** |
| Editoryal taslak / dil kuralı adayı | 496 / 562 |
| Kavram / yüklem | 471 / 160 |
| Sözcük tespiti var, anlam kaydı yok | 3.937 ayet |
| Henüz anlam veya sözcük tespiti yok | 1.500 ayet |
| Kalıcı ayet bağlantısı | 8.917 |
| Anlam yapısı / bağlam karşılaştırması | 2.514 / 6.403 |
| Tamamlanmış ve ilmî onaylı sayılan ayet | **0** |

Snapshot: `2026.12.10.3-409b75e79bbb746f`. Bir ayette bir veya birkaç anlam kaydı bulunması, ayetin bütün anlamının çözüldüğü anlamına gelmez. Bir çift ayet birden fazla anlam kaydıyla bağlanabilir; ilişki sayısı bağımsız tefsir bulgusu sayısı değildir. Taslaklar bu geliştirme sırasında hazırlandı; uzman kurul incelemesi veya Diyanet tarafından yayımlanmış bir ontoloji değildir.

## Uygulamada bulunanlar

- **Ayet anlamı:** Arapça kanıtı işaretle; özne, yüklem, nesne, olumsuzluk, kip ve bağlamı aç; ilişkili ayetin iki anlam kaydını karşılaştır.
- **Kavramlar:** Türkçe veya Arapça kavram ara; o kavramın anlam rolü aldığı ayetlere geç.
- **Kapsam:** 114 sûrenin her ayetinde anlam taslağı, yalnız sözcük tespiti ve bekleyen durumu gör.
- **İyileştirmeler:** Gerekçeli kabul, ret, düzeltme önerisi, karar sıfırlama ve yeni yapılandırılmış anlam önerisi. Geçmiş eklemeli tutulur; önceki olay silinmez.
- **Taşınabilirlik:** JSON, JSON-LD, RDF/Turtle; RDFS/OWL sözlüğü ve SHACL kuralları. Eski sürümdeki kişisel incelemeler indirilebilir.

Türkçe meal ontoloji çıkarımına girmez. Kök/sözcük benzerliği tek başına semantik ayet bağlantısı üretmez. Bağlamı veya konuşmacısı farklı önermeler aynı önerme olarak birleştirilmez. Üretici LLM veya kendiliğinden süren tam Kur’an anotasyon işi bağlı değildir.

Önceki **Tefsir bağları, Kur’an okuyucu, Araştır, Analiz, Çalışmalarım ve Kaynaklar** korunur. Tefsir/hadis katmanında 115 ilişki, 14 Diyanet belgesine dayalı 48 atıf ve 13 hadis kaynak özeti bulunur. Soru ekranı hâlen önceki kaynak derleme motorunu kullanır; yeni anlam ontolojisiyle serbest üretici cevap entegrasyonu tamamlanmış sayılmaz. [Önceki kapsam](docs/README_V2_ARCHIVE.md).

## Mimari

```mermaid
flowchart TD
  A["Arapça asıl metin"] --> B["Kanıta bağlı anlam kayıtları"]
  B --> C["Sürümlü bilgi grafı"]
  C --> U["Türkçe mobil arayüz"]
  C --> R["RDF ve ontoloji şeması"]
  U --> I["Gerekçeli kişisel inceleme"]
  I --> D["Hesaba bağlı D1 günlüğü"]
  D --> U
```

Üretim, Sites Worker ve `DB` D1 bağlamasını kullanır. Kişisel kayıtlar platformun kullanıcı kimliğiyle ayrılır. Tarayıcıda başka hesabın eski anotasyon önbelleği gösterilmez; sunucu başarı yanıtı alınmadan “kaydedildi” denmez.

Çalışma defterindeki eski notlar, yer imleri ve kişisel tefsir ilişkileri cihazda kalır; JSON yedekle taşınır. Anlam incelemeleri ve yeni anlam önerileri ise sunucu hesabına bağlıdır. [Kalıcılık sözleşmesi](docs/ONTOLOGY_PERSISTENCE.md).

**Çalışan harici GraphDB sunucusu bağlı değildir.** Yeni ontoloji RDF olarak içe alınabilir. `backend/` içindeki önceki FastAPI/SQLite/RDF4J bağlayıcısı kaynak atıflı v2 modeline aittir; v3 ontolojisinin canlı GraphDB servisi gibi sunulmaz.

## Çalıştırma ve doğrulama

Node.js **24 veya üzeri** gerekir. Uygulamanın indirilecek ek JavaScript bağımlılığı yoktur.

```bash
npm run build
npm run dev
npm test
npm run validate:worker
python3 -m unittest discover -s tests -p 'backend_test.py' -v
```

Yerelde `http://localhost:3000` kullanılır. `dev`, gerçek SQLite ile D1 sözleşmesini taklit eder ve yalnız yerel önizleme için test kimliği ekler. Üretim paketi bu test kimliğini içermez. `drizzle/` migration'larını Sites yayın akışı uygular; istek sırasında migration yapılmaz.

Anlam grafını yeniden üretme:

```bash
node scripts/build-ontology.mjs
```

Derleme aynı Arapça girdisi ve anotasyonla aynı içerik hash'ini üretir. Kaynak Arapça hash'i ve bütün anlam içeriği snapshot kimliğine dahildir. [Yöntem ve devam planı](docs/SEMANTIC_ONTOLOGY_V3.md), [doğrulama](docs/VALIDATION_V3.md).

## Kaynaklar

Arapça korpus **Tanzil Uthmani 1.1**; görüntülenen Türkçe meal **QuranEnc turkish_shahin 1.0.0, Ali Özek ve heyet** kaydındandır. Edinim aynası, sürüm, Git nesnesi ve hashler [kaynak manifestinde](data/upstream-provenance.json) saklanır. [Kullanım bildirimi](data/NOTICE.txt) korunmalıdır. Edinim tarihi, en güncel sürüm güvencesi değildir.

- [Tanzil metin koşulları](https://tanzil.net/docs/text_license)
- [QuranEnc API ve kullanım bilgisi](https://quranenc.com/en/home/api/)
- [Diyanet Kur’an Yolu](https://kuran.diyanet.gov.tr/)
- [Quranic Arabic Corpus ontoloji yaklaşımı](https://corpus.quran.com/ontology.jsp): mimari araştırma referansıdır; QAC veri dosyaları bu projeye ithal edilmedi.

## Proje haritası

| Yol | İşlev |
| --- | --- |
| `app/ontology-ui.mjs` | Türkçe anlam grafı, kapsam ve inceleme arayüzü |
| `domain/ontology.mjs` | Semantik graf, kişisel görünüm, RDF dışa aktarımı |
| `data/ontology.json` | Sürümlü kanonik anlam grafı |
| `data/ontology-seeds*.json` | Arapça kanıta bağlı editoryal taslaklar |
| `data/ontology-*.ttl` | RDFS/OWL sözlüğü ve SHACL doğrulama |
| `scripts/build-ontology.mjs` | Yalnız Arapça girdiden tekrar üretim |
| `worker/` ve `drizzle/` | Kimlik kontrollü kişisel kayıt API'si ve D1 tabloları |
| `tests/` | Korpus, anlam, kalıcılık ve önceki özellikler |

[Gereksinimler](docs/REQUIREMENTS.md) · [Tasarım kararları](docs/DECISIONS.md)
