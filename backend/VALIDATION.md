# Backend doğrulaması

**Tarih:** 10 Aralık 2026 · **İterasyon:** v2

**Kapsam:** Gerçek korpusun geçici SQLite’a aktarımı, FastAPI yanıtları, kapsam bilgisinin kayıpsız korunması ve GraphDB aktarımının HTTP taklidiyle kontrolü.

## Gerçek veri sonucu

| Kontrol | Sonuç |
| --- | --- |
| Ayet | 6.236 |
| Hadis kaynak kaydı | 13 |
| Kayıtlı ilişki | 115 |
| Kaynağa atfedilen ilişki | 52 |
| İnceleme adayı | 63 |
| Ayet–ayet ilişkisi | 90 |
| Ayet–hadis ilişkisi | 25 |
| Diyanet atfı / kaynak belgesi | 48 / 14 |
| Pasaj kapsamında atıf (`passage_anchor`) | 25 |
| Okuma rehberi / adım | 10 / 48; kaynak JSON’dan sayıldı |

Aktarım SHA-256 kimliği: `557e28eda4d9ddf5e3ea425d57138b9aeba3c85e3020d54e6d199eade18a8084`.

Denemeler `TemporaryDirectory` içinde yapıldı. Proje deposuna SQLite ikili dosyası yazılmadı. Kaynak JSON dosyaları değiştirilmedi.

## API ve ilişki denetimi

- Veri tabanı yeniden açıldığında **115 ilişkinin JSON içeriği kaynak kaydıyla bire bir aynı** döndü. Kaynak ve hedef aralığı, gerekçe, doğrulama, aile ve analiz alanları kaybolmadı.
- `GET /api/graph/neighbors/32:24?mode=verses&limit=100` HTTP 200 döndü. `32:24 → 7:138` temsil düğümünün hedef kapsamı **7:138–171** olarak korundu; 138. ayete daraltılmadı.
- Aynı kaydın `referenceScope: passage_anchor` ve `verification: indexed_primary_page_checked` değerleri API yanıtında korundu. Bu doğrulama kaynak metne yeni bir ilmî onay eklemez.
- `/health`: `configured=false`, `reachable=null`, `checked=false`. GraphDB bağlantısı kurulmuş gibi gösterilmedi.

Testler ayrıca kaynak/adayı ayıran yolları ve kişisel/tematik bir hadis eşleşmesinin yalnız URL bulunduğu için kaynaklıya yükseltilmemesini doğrular. `verseLinks` üzerinden türetilen kayıtlarda da kapsam alanları korunur.

## GraphDB

Gerçek korpus taklit HTTP istemcisiyle SPARQL olarak serileştirildi: **52 kaynaklı ve 63 aday** durumu aynen korundu. **45 taklit aktarım isteği** üretildi; etkin sürüm işaretçisinin güncellenmesi son istekte gerçekleşti. Her ilişki RDF’deki `aa:payload` alanından tekrar okunup kaynak JSON kaydıyla karşılaştırıldı.

48 Diyanet ilişkisinin her birinde şu alanlar ayrı RDF alanı olarak bulundu: `sourceRange`, `targetRange`, `referenceScope`, `scopeNote`, `verification`, `retrievedAt`, `documentId`. Kaydın taşıdığı `family`, `analysisKind` ve `evidenceType` da aktarılır. Dizi/nesne biçimindeki kapsam değerleri JSON literal olarak kodlanır; alıntı işareti ve satır sonu içeren metin RDF yapısına dönüşmeden veri olarak kalır.

Ontoloji adları ve düğüm URI’leri tarayıcı dışa aktarımıyla aynılaştırıldı: `aa:Verse`, `aa:HadithRecord`, `aa:RelationAssertion`, `aa:subject`, `aa:object`, `aa:predicate`, `aa:status`, `prov:wasDerivedFrom`. Kaynaklı ilişkiyi doğrudan teolojik yüklem olarak yayımlama yapılmaz; ilişki iddiası ayrı kayıttır.

**Harici GraphDB sunucusu ve Docker imajı bu doğrulamada çalıştırılmadı.** HTTP taşıma, RDF kodlama ve sürüm yönetimi testleri gerçek sunucunun yerini almaz. Tarayıcı dışa aktarımı standart RDF olarak kullanılabilir; backend HTTP yanıtları için gereken `aa:payload` kayıtları JSON korpusundan CLI aktarımıyla üretilir.

## İstemci sınırı

`app/app.mjs` yalnız okunarak incelendi; bu backend doğrulamasında değiştirilmedi. Aşağıdaki genel veri sınırları korunur; v2 arayüzünün tarayıcı kontrolleri [proje doğrulamasında](../docs/VALIDATION.md) ayrıca kaydedilir.

- Araştırma cevabı `includeCandidates:false` ile derleniyor.
- Kaynaklı ilişkiler ve adaylar ayrı rozet ve çizgilerle gösteriliyor; adaylar graf görünümünde başlangıçta açık.
- Hadis özetleri “hadis tercümesi değildir” etiketiyle sunuluyor.
- Kur’an Yolu, Elmalılı ve Ali Küçük tam metinlerinin aktarılmadığı kaynaklar ekranında açık.
- Kişisel ilişkiler kayıtta ve yedekten içe aktarımda `candidate` olarak tutuluyor.
- Görüntülenen kullanıcı/kaynak metinleri HTML kaçışından geçiriliyor; dış bağlantılar HTTP/HTTPS ile sınırlanıyor.
- Notlar ve kişisel ilişkiler yerel tarayıcı deposuna yazılıyor; kaynak JSON’larına veya uzak GraphDB’ye istemciden yazma çağrısı yok.
- Ayarlarda harici LLM ve çalışan GraphDB bağlantısının bulunmadığı açıkça belirtiliyor.

## Test komutu

```bash
python3 -m unittest discover -s tests -p 'backend_test.py' -v
```

**17 test geçti.** İkinci iterasyonda eklenen üç regresyon kontrolü: kapsam bilgisinin SQLite kapanıp açıldıktan sonra korunması; eksik hadis kenarı türetilirken kapsamın ve aday statüsünün korunması; RDF alanları ve JSON yükünün kayıpsız geri okunması.

Starlette’in `httpx` test istemcisi için verdiği kullanımdan kaldırma bildirimi testleri etkilemedi; çalışma zamanı API hatası değildir.
