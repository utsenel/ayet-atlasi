# Arapça anlam grafı ve kalıcı inceleme geçmişi

## İki ayrı kalıcı veri

`data/ontology.json`, Arapça korpustan oluşturulan ve kaynak deposunda sürümlenen
anlam grafıdır. Uygulama açılırken veya bir soru sorulurken yeniden çıkarılmaz.
Kavramlar, anlam iddiaları, sözcük adayları ve ayet ilişkileri bu dosyadan okunur.
Türkçe meal, bu grafın çıkarım girdisi değildir.

Üretim Worker'ı kişisel incelemeleri, Sites'ın `DB` bağlamasıyla sağladığı ayrı
bir **D1 veritabanına** yazar. `oai-authenticated-user-id` platform kimliğiyle
kullanıcıyı belirler. Her kayıt akışı `(kullanıcı, ontoloji sürümü)` çiftine aittir. Böylece
aynı hesapla farklı cihazdan açılan uygulama aynı kişisel inceleme geçmişini
okuyabilir. Tarayıcıdaki başarılı bir yazma tek başına bulut kaydı sayılmaz;
arayüzün API'nin başarı yanıtını beklemesi gerekir.

İnceleme, özgün Arapça metni veya ortak ontoloji dosyasını değiştirmez:

| İşlem | Etki |
| --- | --- |
| `accept` | Kişisel incelemede kabul; bilimsel onay veya kaynak atfına dönüşüm yok |
| `reject` | Kişisel görünümde anlam kaydını ve ona dayanan türetilmiş bağlantıları devre dışı bırakma |
| `flag` | Gerekçeli düzeltme önerisi; temel anlam iddiası korunur |
| `reset` | Önceki kararı temizleyen yeni olay; eski olaylar silinmez |
| `propose` | Bir ayete, Arapça kanıtına bağlı yeni kişisel anlam taslağı ekleme |

Yeni öneride özne, yüklem, nesne, olumlama/olumsuzlama, söz edimi, bağlam ayetleri
ve Arapça pasaj bulunur. Arapça pasajın metin ve UTF-16 başlangıç/bitiş konumu
kanonik ayetle bire bir eşleşmelidir. `user_draft`, kullanıcı kabul ettikten
sonra da ortak kaynak anotasyonu veya tefsir hükmü sayılmaz. Sözcük adayı doğrudan
anlam iddiasına yükseltilemez; ayrı bir `propose` kaydı gerekir.

## API sözleşmesi

`worker/ontology-api.mjs` aşağıdaki yolları işler. Diğer yolları varlık
sunucusuna bırakır. Üretim kodu eksik kullanıcı kimliğini reddeder; yerel
geliştirme kimliği yalnız geliştirme sunucusu tarafından eklenir.

| Yol | Sonuç |
| --- | --- |
| `GET /api/ontology/status` | Aktif sürüm, kişisel inceleme revizyonu, erişilebilir eski sürümler |
| `GET /api/ontology/reviews` | Aktif ontoloji için kullanıcının eklemeli olay günlüğü |
| `GET /api/ontology/reviews?snapshotId=…` | Aynı kullanıcının eski sürüm geçmişi; `historical: true` |
| `POST /api/ontology/reviews` | Beklenen revizyonla tek bir yeni olay ekleme |

POST gövdesi:

```json
{
  "snapshotId": "derlenmiş-ontolojinin-kimliği",
  "arabicSourceHash": "64-karakterlik-sha256",
  "expectedRevision": 0,
  "event": {
    "id": "review-tekil-kimlik",
    "claimId": "mevcut-anlam-kimliği",
    "action": "flag",
    "reason": "Bağlam veya anlam rolünü yeniden inceleme gerekçesi.",
    "createdAt": "2026-12-10T12:00:00.000Z",
    "actor": "local-user"
  }
}
```

Yanıt, domain motorunun `validateReviewLog` / `appendReview` yordamlarıyla aynı
`schemaVersion`, `snapshotId`, `arabicSourceHash`, `revision`, `events` yapısını
kullanır. Başarılı yanıtta `storage: "d1"` bulunur. Aktörün kullanıcıya ait
olması veritabanının `owner_id` alanıyla uygulanır; payload'daki aktör etiketi
daima kişisel incelemeyi ifade eder.

## Yazma güvenceleri

- Bütün değişiklikler aynı kökenli `application/json` POST gerektirir. Eksik
  kimlik `401`, farklı/eksik Origin `403`, yanlış gövde veya enum `422` döndürür.
- İstek en fazla 32 KiB, bir sürümdeki kişisel günlük en fazla 10.000 olaydır.
  Sınır aşılırsa geçmiş sessizce kesilmez veya silinmez.
- Beklenen revizyon güncel değilse `409 revision_conflict` döner. Eski pencere
  yeni cihazın kararını ezemez.
- Aynı olay kimliği ve aynı içerikle tekrar gönderme ikinci olay oluşturmaz.
  Aynı kimliğin farklı içerikle kullanılması `409 event_id_conflict` olur.
- Stream oluşturma, koşullu olay ekleme ve revizyon artırma tek D1 `batch`
  işlemindedir. Bir SQL adımı hata verirse bütün yazma geri alınır. Hiçbir
  istekte migration veya ham istemci SQL'i çalıştırılmaz.
- Sürüm veya Arapça kaynak özeti uyuşmazsa yeni kayıt reddedilir. Eski olaylar
  başka ontolojiye kendiliğinden uygulanmaz. Yapılandırılmış ontoloji içeriğinin
  `ontologyHash` özeti snapshot kimliğine dahildir; ortak grafın anlam içeriği
  değiştiğinde yeni inceleme akışı açılır. Önceki akış sunucuda korunur.
- D1 bağlantısı veya işlem başarısızsa `503` döner. Başarısız bulut kaydı
  başarılıymış gibi gösterilmez; SQL, kullanıcı kimliği ve stack trace dışarı
  verilmez.

## Yerel çalıştırma ve doğrulama

`scripts/local-d1.mjs`, Node 24'ün `node:sqlite` modülüyle aynı küçük D1 API'sini
uygular. Geliştirme başlangıcında `drizzle/` migration'larını dosya sırasıyla
uygular ve hashlerini saklar. Daha önce uygulanmış dosya değişirse durur. Bu
adaptör üretim Worker paketine dahil edilmez.

```js
const db = createLocalD1({
  path: 'backend/.runtime/reviews.sqlite3',
  migrationDir: 'drizzle'
});
```

```bash
node --test tests/ontology-api.test.mjs
```

10 Aralık 2026'da **13 test geçti**: kimlik ve köken sınırı, kişisel durumun
kaynak durumuna dönüşmemesi, aynı isteğin tekrar gönderilmesi, eşzamanlı revizyon
çatışması, yazma ortasında geri alma, kullanıcı izolasyonu, eski sürüm geçmişi,
Arapça dayanaklı yeni öneri, geçersiz anlam rolleri ve yeniden açılan dosyada
kalıcılık. Bunlar gerçek yerel SQLite işlemleridir; canlı barındırılan D1
doğrulaması, uygulamanın yayın ve oturum kontrolünden ayrı değerlendirilir.

Yerel geliştirmede kullanılan `local-preview-researcher` kimliği yalnız
`scripts/dev.mjs` tarafından eklenir. Bu kimlik üretim paketine konmaz. Yerel
geliştirme veritabanında başarılı yazma veya yeniden yükleme, bulut D1'e yazılmış
sayılmaz. Üretim kontrolü; Sites'ın gerçek kullanıcı kimliği ve `DB` bağlamasıyla
API'den alınan yanıt üzerinden ayrıca yapılır. Bu belgedeki test sonuçları
kendiliğinden canlı ortam doğrulaması iddiası taşımaz.

## RDF şeması ve yapısal doğrulama

`data/ontology-schema.ttl`, dışa aktarımın RDFS/OWL sözlüğüdür.
`data/ontology-shapes.ttl`, aynı sözleşmenin SHACL Core ve SHACL-SPARQL
kısıtlarını içerir. Her iki dosya da domain motorunun Turtle ve JSON-LD
alanlarıyla eşleşir. Kaynak isim alanı:

```text
https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/ontology/
```

Sınıflar `Verse`, SKOS `Concept`, `Predicate`, `SemanticClaim`,
`LexicalCandidate`, `SemanticRelation`, `Snapshot` ve `PersonalReview`'dır.
Bir anlam kaydının özne/yüklem/nesnesi reification ile kayıt üzerinde tutulur.
Bu tanımlama, açıklanan ifadeyi doğrudan olgusal üçlü olarak ileri sürmez.
Olumsuzluk, şart, emir veya aktarılan söz bu nedenle olumlu olguya dönüşmez.
Çözülmemiş özne ve nesne rolleri RDF'de atlanır; uydurma rol düğümü eklenmez.

SHACL aşağıdaki somut yapı kusurlarını yakalar:

- Eksik veya yanlış sınıflı ayet, kavram, yüklem ve anlam dayanakları.
- Eksik/yanlış Arapça dil etiketi; tam sayı olmayan, negatif veya ters UTF-16
  başlangıç/bitiş konumları.
- Kaynak statüsünün kişisel kabul statüsüyle birleştirilmesi; kişisel önerinin
  ortak kaynak taslağına yükseltilmesi.
- Sözcük tespitinin bir ayet ilişkisinde anlam iddiası olarak kullanılması.
- İlişkinin iki uç ayetten birinde anlam dayanağı bulunmaması veya üçüncü bir
  ayetin anlam kaydını dayanak göstermesi.
- Kontrollü anlam yükleminin doğrudan olgusal RDF üçlüsü olarak kullanılması.

RDF ayet envanteri bütün Arapça metni tekrar etmez. Bu nedenle SHACL,
`arabicEvidence` metninin kaynak ayette belirtilen konumda birebir bulunduğunu
tek başına doğrulayamaz. Korpusun SHA-256 özeti ve exact UTF-16 alt dizge eşitliği
`verifyOntologyCorpus` / `validateArabicEvidence` ve yazma API'sinde denetlenir.
Bağlam ve öneri nesneleri bu RDF sürümünde JSON dizeleridir; yapıları domain
motorunda doğrulanır. Şema doğrulaması bir tefsir yorumunun ilmî doğruluğunu veya
ayet anlamının tamamlandığını onaylamaz.

10 Aralık 2026 doğrulaması, dondurulmuş
`2026.12.10.3-409b75e79bbb746f` sürümüne bağlıdır. Kaynak ontoloji özeti:

```text
409b75e79bbb746f9f1917493a2b73bbf02c4613a8a3a95b2a4e9ed28b890d0c
```

| Kontrol | Sonuç ve kapsam |
| --- | --- |
| Turtle ayrıştırma | Şema, SHACL ve gerçek dışa aktarım başarıyla okundu |
| Gerçek RDF kapsamı | 231.911 üçlü; 6.236 ayet, 1.058 anlam kaydı, 8.917 ilişki |
| SHACL Core | Son sürümün bütün üçlüleri güncel şekillerle geçti |
| SHACL-SPARQL | Son sürümün bütün çapraz kayıt kontrolleri geçti |
| Turtle / JSON-LD eşdeğerliği | Kaynak ve kişisel öneri içeren sentetik örnekte geçti |
| Meta-SHACL ve olumsuz örnekler | Şekiller geçerli; yedi bozuk-kayıt örneği reddedildi |

Tam koşuda eski söz edimi listesine eklenmesi gereken dört kaynak değeri
(`reported_belief`, `conditional_warning`, `challenge`, `reported_question`)
saptandı. Liste güncellendi ve son grafın **bütün Core kısıtları** yeniden
çalıştırılarak doğrulandı. Çapraz SPARQL kısıtları değişmedi ve aynı son grafik
üzerindeki tam koşuda bulgu vermedi. Doğrulayıcıların geçmesi, 6.236 ayetin
tamamının anlam çözümlemesinin tamamlandığı anlamına gelmez: bu sürümde 799
ayette kısmi anlam taslağı vardır.

`pyshacl` kurulu bir doğrulama ortamındaki kullanım:

```bash
python -m pyshacl -s data/ontology-shapes.ttl -e data/ontology-schema.ttl exported-ontology.ttl
```

Bu düzenek yeni bir harici GraphDB kurmaz. Anlam ontolojisinin kalıcı ana verisi
sürümlü dosyadır; D1 kişisel inceleme günlüğüdür. Ontoloji RDF/Turtle/JSON-LD
olarak dışa aktarılıp şema ile birlikte bir GraphDB deposuna alınabilir. Canlı
GraphDB işletimi, SPARQL servisi veya sunucu taraflı LLM bu değişiklikle
etkinleştirilmiş sayılmaz.

Teknik dayanaklar: [Cloudflare D1 batch ve oturum API'si](https://developers.cloudflare.com/d1/worker-api/d1-database/),
[D1 sorgu ve koşullu güncellemeler](https://developers.cloudflare.com/d1/best-practices/query-d1/),
[W3C RDF Schema](https://www.w3.org/TR/rdf-schema/),
[W3C SHACL](https://www.w3.org/TR/shacl/).
