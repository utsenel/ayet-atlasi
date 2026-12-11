# Âyet Atlası araştırma API’si

Bu servis isteğe bağlıdır. Yayımlanan mobil web uygulaması tarayıcıdaki graf motoruyla çalışır; bu Python süreci yayımlanan Site içinde çalışıyor gibi gösterilmez.

## Çalıştırma

Proje kökünden:

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/python -m backend.ingest
.venv/bin/uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Gereksinim sürümleri geliştirme ortamında bulunan ve test edilen FastAPI 0.141.1, uvicorn 0.52.1 ve Pydantic 2.13.4 sürümleridir. Otomatik aktarım, veri tabanı boşken `data/corpus.json` ve `data/relations.json` dosyaları varsa yapılır. Sonraki veri değişiklikleri için aktarım CLI’sini tekrar çalıştırın. SQLite aktarımı tek işlem içinde eski projeksiyonun yerini alır; kaynak dosyaları değiştirilmez.

```bash
docker compose -f backend/compose.yml up --build
```

Docker portu yalnız `127.0.0.1:8000` üzerinde açılır. Docker imajı bu teslimatta derlenip çalıştırılmadı; Python/API testleri yerel ortamda çalıştırıldı. İnternete açılacak kurulumda TLS ve erişim kontrolünü kurun; `AYAT_API_TOKEN` ve izinli `AYAT_CORS_ORIGINS` değerlerini ayarlayın. Anahtarlar kaynak koduna veya mobil pakete konulmaz. Yerel API’nin geçerli CORS listesi yalnız iki localhost kökenidir.

## API

| Yol | İşlev |
| --- | --- |
| `GET /health` | SQLite sayıları, aktarım durumu ve GraphDB yapılandırma bilgisi |
| `GET /health?check_graphdb=true` | Yapılandırılmış GraphDB’ye gerçek `ASK` isteği; erişim sonucunu bildirir |
| `GET /api/research/search?q=adalet` | Kayıtlı metinlerde arama |
| `GET /api/graph/neighbors/6:82` | Kaynaklı komşular; `mode=verses`, `hadith` veya `all` |
| `GET /api/graph/path?from_id=6:82&to_id=31:13` | Sınırlı derinlikte ilişki yolu |
| `GET /api/graph/stats` | Kayıt ve ilişki sayıları |
| `POST /api/graph/query` | `neighbors`, `path`, `search`, `stats` işlemlerinden biri |
| `GET /docs` | OpenAPI tabanlı etkileşimli belge |

Örnek yapısal sorgu:

```json
{
  "operation": "neighbors",
  "node_id": "6:82",
  "mode": "all",
  "include_candidates": false,
  "limit": 40,
  "storage": "sqlite"
}
```

GET işlemlerinde uzak motor için `storage_name=graphdb`; POST gövdesinde `storage=graphdb` kullanılır. Ham SPARQL veya SQL kabul edilmez. Aday bağlantılar varsayılan olarak dışarıda tutulur. Yol araması ilişkileri keşif amacıyla iki yönlü yürür; bulunan yol dinî hüküm veya çıkarım değildir. Dönen kenarlar özgün yön ve kaynak bilgilerini korur. Bulunamayan yol kapsam/derinlik sınırlarıyla bildirilir.

## Gerçek GraphDB bağlantısı

Bu paket GraphDB kurmaz, lisans edinmez veya bir uzak servise otomatik bağlanmış sayılmaz. Kendi lisansınıza uygun çalışan bir GraphDB ve önceden oluşturulmuş repository gerekir.

```bash
export GRAPHDB_URL=http://127.0.0.1:7200
export GRAPHDB_REPOSITORY=ayet-atlasi
# Gerekiyorsa GRAPHDB_USERNAME ve GRAPHDB_PASSWORD ortam değişkenlerini ayarlayın.
python3 -m backend.ingest --storage graphdb
uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Adaptör RDF4J HTTP arayüzünde `/repositories/{repository}` sorgu ve `/repositories/{repository}/statements` güncelleme uçlarını kullanır. Kimlik doğrulama bilgisi yalnız HTTP başlığında gönderilir. Girdi kimlikleri doğrulanır ve metinler RDF literal olarak kaçırılır. Harici GraphDB sunucusu olmadan taşıma davranışı taklit HTTP testleriyle doğrulandı; gerçek GraphDB’ye uçtan uca bağlantı testi henüz yapılmadı.

Kaynak kayıtları ve kaynak atıflı ilişkiler `urn:ayat-atlasi:source:{sha256}` grafında, öneriler `urn:ayat-atlasi:working:{sha256}` grafında tutulur. Her ilişkide kaynak ve özgün kayıt JSON’u korunur. Önce sürümlü graflar yüklenir; bütün parçalar başarılı olunca metadata grafındaki etkin sürüm işaretçisi değiştirilir. Eski sürümler otomatik silinmez. Kaynak lisansının silme/güncelleme yükümlülüğü varsa ilgili eski grafları da yöneticinin temizlemesi gerekir; kalıcı sürüm geçmişi saklama hakkı anlamına gelmez.

RDF düğüm kimlikleri ve ontoloji, tarayıcıdaki Turtle/JSON-LD çıktısıyla aynıdır: `urn:ayat-atlasi:verse:{id}`, `urn:ayat-atlasi:hadith:{id}`, `urn:ayat-atlasi:assertion:{id}`; `aa:RelationAssertion` üzerinde `aa:subject`, `aa:object`, `aa:predicate`, `aa:status` ve `prov:wasDerivedFrom` alanları bulunur. HTTP API’nin kayıtları geri okuyabilmesi için sunucu ayrıca `aa:payload` saklar. Salt tarayıcı dışa aktarımı bu API’nin veri kaynağı olarak kullanılacaksa JSON korpusu CLI ile aktarılmalıdır; çıplak Turtle içe aktarmak API’nin `aa:payload` alanını oluşturmaz. Dışa aktarım standart RDF araçlarında ayrıca sorgulanabilir.

İkinci iterasyonda `family`, `analysisKind`, `evidenceType`, `sourceRange`, `targetRange`, `referenceScope`, `scopeNote`, `documentId`, `verification` ve `retrievedAt` bilgileri korunur. Bunlar JSON yüküne ek olarak RDF alanlarına çıkarılır; dizi/nesne biçimindeki kapsam bilgisi kaçırılmış JSON literal olarak saklanır. Kaynak/hedef aralıkları grafikteki temsil düğümlerine daraltılmaz. Kaydın aday veya kaynak atıflı olma durumu metadata eklenirken değiştirilmez. Bu koruma, son kaynak sürümünün veya ilmî doğruluğun doğrulandığı anlamına gelmez.

GraphDB yolu mevcut projeksiyonun en fazla 10.000 düğüm ve 20.000 ilişkisini okur. Bu sınır aşılırsa `projectionTruncated` döner; sistem bütün grafı aramış gibi sonuç vermez. Erişim sınırları varsayılan zaman aşımı ve sorgu büyüklüğü kontrolleriyle uygulanır. Ayrı bir Jena/Fuseki taşıma modu bu sürümde eklenmedi; RDF dışa aktarımı uygulamanın domain katmanındadır.

## Test

```bash
pip install -r backend/requirements-dev.txt
python3 -m unittest discover -s tests -p 'backend_test.py' -v
```

17 test SQLite kalıcılığını, tekrar aktarımı, aday/kaynaklı ilişki sınırını, hadis bağlantılarını, Türkçe aramayı, başarısız aktarımda veri korunmasını, API kısıtlarını, pasaj kapsamının kayıpsız aktarımını ve GraphDB HTTP/RDF güvenli kodlamasını sınar. Örnek metinler test verisidir; Kur’an veya hadis tercümesi diye sunulmaz.

Resmî teknik belgeler: [FastAPI](https://fastapi.tiangolo.com/tutorial/), [GraphDB](https://graphdb.ontotext.com/documentation/master/), [Python SQLite](https://docs.python.org/3/library/sqlite3.html).
