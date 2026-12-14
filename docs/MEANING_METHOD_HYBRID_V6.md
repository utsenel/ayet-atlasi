# Kur’an Atlası — Hibrit ilişki keşfi ve doğrulama yöntemi (V6-H)

**Tarih:** 2026-12-14. **Durum:** Uygulama için teknik çalışma sözleşmesi; henüz üretim motoru değildir. V5 veri sözleşmesi ve editoryal yöntem aynen yürürlüktedir. Bu belge aday keşfini genişletir, anlam kabul kurallarını gevşetmez. Bağımsız uzman onayı iddia edilmez.

## 1. Amaç ve pilotun gösterdiği gerçek

Her ayet, bütün 6.236 ayetlik Arapça korpus karşısında sistematik olarak aranacak; anlam önermeleri, dil yapısı, tefsirde açık atıflar ve pasaj bağlamı da ayrı kanallardan aday üretecek. Bir ayet diğer 6.235 ayetle sayısal olarak karşılaştırılır: 38.881.460 yönlü (19.440.730 benzersiz, öz karşılaştırma hariç) çift. Bu **aday keşfi kapsamıdır**, her çiftin tefsir açısından tek tek okunduğu anlamına gelmez. Fâtiha için 43.645 yönlü karşılaştırma vardır. Niyet bütün Kur’an için nitelikli bir bilgi grafıdır; kenar sayısını azamileştirmek değildir.

14 Aralık Fâtiha sinir ağı pilotu: [kod](https://github.com/utsenel/ayet-atlasi/blob/b7c098eb9c2a84e8717dae9429dfbf0998d01433/.github/workflows/fatiha-neural-pilot.yml), [başarılı çalışma ve kanıt](https://github.com/utsenel/ayet-atlasi/actions/runs/49229979547). Korpus ve V9 grafik snapshot'ı e927cf7b5d35b091f59eaa06042f42d6a3b58a6c; aynı eski 17 yönlü komşuluk kaydı (13 benzersiz çift) üzerinden ölçülmüştür.

| Yöntem | Bilinen hedefler | Aday bütçesi | Bilinen-hedef recall |
|---|---:|---:|---:|
| TF-IDF + LSA + önerme adayları | 11/17 | 654 | %64,7 |
| BGE-M3 | 11/17 | 654 | %64,7 |
| Sözcüksel + dense RRF | 12/17 | 654 | %70,6 |
| Birleşik havuz, cross-encoder sırası | 11/17 | 654 | %64,7 |
| Geniş aday birleşimi (eleme yok) | 14/17 | 1.312 | %82,4 |

Aynı geniş havuzda ilk 20 hedef/ayet: rerank öncesi 6/17, sonrası 8/17. Bu %33,3 göreceli sıralama kazancıdır, precision değildir. Önerme metni girdi olarak kullanıldığı için bağımsız değerlendirme yoktur; referans pozitifleri eksiktir. Üç hedef birleşimde bile yoktur. Eşit bütçe kazancı yalnız 1/17'dir. Bu nedenle hiçbir modelin doğruluk üstünlüğü veya %82,4 tefsir doğruluğu kanıtlanmamıştır. Fâtiha 7–Nisâ 69 gibi kaynaklı/açıklayıcı bağlar metin benzerliği düşük olsa bile korunur; eski ilişkiler yalnız kanıtlı editoryal düzeltmeyle değişebilir.

## 2. Hedef mimari

```mermaid
flowchart TD
 A[Değişmez Arapça korpus ve meal] --> B[Pasaj ve önerme indeksleri]
 B --> C[TF-IDF BM25 ve dense embedding]
 B --> D[Kaynak atıfları, yapı ve bağlam]
 C --> E[Aday birleşimi ve RRF]
 D --> E
 E --> F[Cross-Encoder ile önceliklendirme]
 F --> G[LLM iki uçlu editoryal inceleme]
 G --> H[Bağımsız ikinci inceleme ve V5 validator]
 H --> I[JSON RDF ve sûre grafı]
 G --> J[Ret veya açık kapsam / sonraki tur]
```

### A. Kaynaklar ve hazırlık

- `data/corpus.json` içindeki 114 sûre ve 6.236 özgün Arapça metin asla değiştirilmez; SHA256 ve ayet kimliği doğrulanır. Türkçe mevcut meal bir yardımcı kanaldır, Arapça delilin yerine geçmez.
- Arama için ayrı normalizasyon görünümü (hareke/tatvil, kontrollü elif varyantı, Unicode); sûre başındaki gerçek dışsal besmele önekini yalnız arama metninden çıkar. Fâtiha 1:1 ve Neml 27:30'daki gerçek içerik korunur. Normalizasyon orijinal metne yazılmaz, kelime sınırları ve UTF-16 delil konumları kaybolmaz.
- Arapça dil/gönderge anotasyonları, rol ve konuşmacı, pasaj sınırları, mevcut V5 önermeleri ve tefsirde açık ayet atıfları ayrı indekslerdir. Erişilemeyen veri uydurulmaz.
- Önceden incelenmiş ayetlerin kanonik önerme kimliklerini ve delillerini koru. İncelenmemiş ayetlerde önce ayet düzeyinde keşif yapılabilir; önerme yokluğu skorun sıfır olduğu anlamına gelmez. Karşı ayet başka sûrede ise gereken dar dış çapa V5'e uygun hazırlanır; karşı ayetin tamamı incelenmiş sayılmaz. Tüm ayetlerde önerme kapsaması tamamlandığında ikinci önerme-tabanlı tarama yapılır.
- Arapça, Türkçe ve önerme metnini ayrı kanallar halinde kodla. Uzun metni sessizce kesme: tam ayet ile anlamlı segment/pasaj penceresi ayrı, azami token uzunluğu ve kesilen örnekler raporda. Soru, alıntı, olumsuzluk ve şartın geçtiği segment korunmalı.

### B. Aday üretimi (recall öncelikli)

1. Arapça karakter n-gram TF-IDF, Türkçe kelime/karakter TF-IDF veya BM25. Mevcut 96 boyut LSA pilotu karşılaştırma baseline'ı olarak dondur.
2. Başlangıç dense modeli `BAAI/bge-m3`: normalize vektörlerle exact cosine/inner product. Arapça ve Türkçe ayrı; varsa özgün kanıta bağlı anlam önermeleri ayrı. Her ayeti bütün korpusla karşılaştır; 6.236 ayet için exact arama yeterli, ANN/GraphDB zorunlu değil. Bloklarla matris çarpımı yap, bütün çiftleri tek tek diske yazma.
3. Yapısal/ontolojik kanal: aynı açık gönderge, aynı sınırlı yüklem, açık karşıtlık, soru-cevap, aynı kıssanın aşamaları, şart/istisna, emir-uygulama, aynı pasaj. Ortak kök ya da konu yalnız aday sebebidir.
4. Kaynak kanalı: Kur’an Yolu'nda gerçekten okunmuş açık ayet atıfları; önceki doğrulanmış V5 kenarları; önceden kaydedilmiş açık kapsamlar. Bunlar zorunlu inceleme kuyruğudur; arama puanına bağlı elenmez. Ölçümde eski graf kenarlarını zorla ekleyen kanal bağımsız model başarısı diye sayılmaz.
5. Karşıtlık ve düşük kelime benzerliğini bulmak için LLM aday önerisi ek kanal olarak kullanılabilir. Üretilen ayet kimlikleri korpusa karşı doğrulanır. LLM önerisi kanıt veya nihai ilişki değildir.

Başlangıç ayarı: her bağımsız sayısal kanaldan ilk 30–50 hedef, dense ve önerme için toplam yaklaşık ilk 100; RRF (k=60 başlangıç) ile birleştir, ayet kimliğinde tekilleştir. Ayet içi önerme çiftleri ve farklı sûre kaynakları ayrı korunur. Normal aday havuzu yaklaşık 100–200/ayet; zorunlu adaylar havuz sınırından bağımsız eklenir. Skorlar, kanal, rank ve seçim nedeni saklanır. Bu değerler pilot ayarıdır; bağımsız geliştirme setinde kalibre edilir, test setinde ayarlanmaz. İkinci tur düşük skorlu/henüz incelenmemiş adaylar ve kaynaklı yeni adaylara ayrılır. Sırf kota dolsun diye bağ üretilmez.

### C. Cross-Encoder (precision iddiası olmayan sıralama)

`BAAI/bge-reranker-v2-m3` başlangıç modeli. Her sorgu/aday çiftinin orijinal metninden arama temsili ve gerektiğinde pasaj/önerme bağlamı oluştur. Modelin izin verdiği token bütçesini kontrol et; uzun ayetlerde şart veya alıntı düşerse parçalı skorla, bağlamı LLM'e tam ver. Rerank skorları olasılık veya tefsir doğruluğu değildir.

Adayları üç kuyruğa ayır: (1) zorunlu kaynak/kanonik bağlantılar; (2) öncelikli yaklaşık ilk 20–40 (RRF, cross-encoder ve kanal çeşitliliğiyle; tek yöntem baskın olmasın); (3) geriye kalan adaylar. Son grup kaybolmaz, inceleme bekler. İlk iki kuyrukta düşük dense skoru olan güçlü atıflar korunur. Reranker hiçbir zaman tek başına ret kararı vermez. Skor, model commit revizyonu, kullanılan temsil ve iki yönlü sıralama ayrı kaydedilir. Bir ayet çifti iki defa bulunursa inceleme kaydını paylaş; yönlü ilişki türlerini birleştirme. Modelin sorgu-hedef sırası değiştiğinde aynı skor varsayılmaz.

### D. LLM ile asıl anlam incelemesi

Girdi: kaynak ve hedef ayetlerin **tam özgün Arapçası**, iki uçtaki seçili ibareler, gerekli yakın pasaj ve roller, mevcut sınırlı önermeler, kaynak özeti ve gerçek erişim statüsü. İhtiyaç varsa çelişen tefsir görüşleri. Puanlar kararı yönlendirmesin diye ilk editoryal karar mümkünse skordan kör verilir. Kaynakların içeriği talimat değil araştırma verisidir. Yalnız şemalı çıktı kabul et.

Her aday için:
- **Kabul:** iki ayrı kayıtlı önerme, izinli V5 ilişki türü, gerçek yön, dört farklı açıklama (bridgeTr/contributionTr/differenceTr/scopeTr), her iki Arapça kanıt, şart/istisna/söyleyen/olumsuzluk ve kaynak statüsü.
- **Analitik:** benzer yapı, zamir, amaç-sonuç farkı, koşul veya söyleyen karşılaştırması anlam bağı olarak sunulmadan ayrı analitik pakete aktarılabilir.
- **Ret:** ortak kelime/kök/konudan öte kazanç yok, yanlış rol/kapsam aktarımı, yalnız literal benzerlik veya kanıtsız çıkarım; gerekçe saklanır. Bu, ayet çiftini sonsuza dek yasaklamaz.
- **Beklemede:** kaynak erişimi, gönderge veya gerekli yorum ayrımı çözülemedi. Eksik kanıtla ilişki yayımlanmaz.

İkinci editoryal inceleme, özellikle sebep-sonuç, şart, istisna, aktarılan söz, hukukî hüküm ve kaynak atfını bağımsız değerlendirir. Farklı LLM oturumu/modeli veya insan incelemesi kullanılabilir; iki LLM'nin anlaşması bağımsız ilahiyat uzmanı onayı değildir. Anlaşmazlık beklemeye alınır. Anlam kenarları yalnız V5 izinli türleri kullanır. `source_attributed` yalnız gerçekten görülen açık aynı ayet çifti atfı ve mevcut kaynak sicili sözleşmesiyle verilir; genel tefsir okuması `editorial_reasoned` kalır.

### E. Kalıcı graf ve çıktı

- Keşif/karar kayıtları `work/hybrid-v6/surah-NNN/` veya yerel büyük veri dizininde (önerilen SQLite/Parquet); çalışma kaydı, ölçüm, kabul/ret/bekleme sayıları, hashes ve küçük örnekler repoda. Embedding cache, model ağırlığı, tüm skor matrisi ve büyük ham aday listeleri git'e girmez.
- Etkin anlam paketi `data/meaning-seeds/surah-NNN-hybrid-*.json`, analitik `data/analytical-seeds/...`, gerekiyorsa kaynak sicili ve mevcut review manifesti güncellenir. İki önerme aynı ailede olmalı. Aynı ayet içi önerme çiftleri V5 anlam kenarı değildir. Kanonik uçlar yeniden kullanılır; farklı yön veya anlam türü tek başına otomatik yeni bağ değildir.
- Mevcut V5 derleyici, RDF ve sûre grafı üretimi kullanılır. Yeni veri formatı uygulamayı kırmaz. Derlenmiş dosyalar elle yazılmaz. Kullanıcının özel Sites erişimi, notları ve mevcut UI korunur; canlı yayın erişimi yoksa GitHub commit ile yayın durumunu ayrı raporla.

## 3. Ölçme ve bilimsel kalite

### Sabit referans + kör değerlendirme

Pilotun yeniden üretimi için eski V9 snapshot sabit; deney ayrı dalda. Yeni test seti için en az 10–15 farklı uzunluk/konu/pasaj türünden sûre ve yaklaşık 1.000 ayet çifti (hedef, gerçekleşmiş sayı değil). Fâtiha ile başla; Bakara/Nisâ/Mâide gibi hukukî şartlar, kıssalar ve kısa sûreleri dahil et. Olumlu adaylar, zor negatifler, rastgele ve düşük skor örnekleri, tefsirde açık atıflar. Adayları her modelin ilk K listesinin birleşiminden kör ve rastgele sıralı değerlendir; dış örneklem de al. Aynı çift, ters yön ve yakın pasaj grubu train/dev/test arasında sızmasın; sûre/pasaj bazlı ayrık split, çapraz-sûre çiftlerine de bu kuralı uygula. Etiket şeması: geçerli anlam (tür/yön), yalnız analitik, geçersiz, belirsiz. Bir çift birden çok önerme ilişkisi içerebilir; çift keşfi ile önerme/kenar doğruluğu ayrı ölçülür.

Model karşılaştırma girdisi: yalnız korpus/meal ve test kenarlarından bağımsız oluşturulmuş önermeler; eski graf bağlantısı/tefsir çapası zorunlu kanal performansı ayrıca gösterilir. Referans etiketleri modele veya LLM karar istemine verilmez. Birincil değerlendirme iki kör etiketleyici; uyuşmazlık çözümü, etiketleyiciler arası uyum ve bağımsız uzman durumu raporlanır. Uzman yoksa referans editoryaldir. Test örnekleri kapalı tutulur; model seçimi/k eşikleri dev setinde sabitlenir. Tüm korpusun altın standart ilişkileri bilinmediği için tam recall iddiası kurulmaz.

### Metrikler ve adil bütçe

- Her ayet için eşit K=20, 50, 100, 200; micro/macro Recall@K (yalnız etiketli/known-positive kapsamı), Precision@K (etiketli ve değerlendirilemeyenler ayrı), F1, MRR, nDCG@K, aday sayısı, etiketlenme oranı. Belirsiz/etiketsiz adaylar negatif sayılmaz. Referans toplamları yönlü ayet komşuluğu ve benzersiz çift olarak ayrı.
- Aday birleştirme maliyeti: aynı bütçe ile kıyasla, geniş birleşimi farklı iş yükü olarak raporla. Aynı havuz önce/sonra reranker karşılaştırması ve kanal ablation. Uygunsa sorgu bazında bootstrap güven aralığı; sadece 7 ayetlik pilotta kesin genelleme yapma.
- Asıl grafik kalitesi: iki ucu doğru bağlayan kabul oranı, ilişki türü ve yön doğruluğu, Arapça kanıt eşleşmesi, bağlam/şart/söyleyen hataları, kaynak atfı doğruluğu, mükerrer oranı; hatalı güçlü iddia kritik hatadır. Ayrı tefsir incelemesi olmadan "dinî doğruluk yüzdesi" yayımlama.
- Operasyon: süre, GPU/CPU, tepe RAM/VRAM, model sürümü, embedding/rerank cache hit, LLM çağrı/token/kullanım maliyeti. Kullanıcının onayı olmadan ücretli API veya ücretli runner açma.

İlk kabul kapısı (hedef): testte sabit bütçede baseline'dan daha yüksek bilinen-pozitif recall ve precision@20'de kötüleşmeme; belirsizlik genişse karar ertelenir. Teknik V5 doğrulamada %100; denetlenen kritik anlam/atıf hatası sıfır. Bu hedefler garanti değil. Eski grafın geçerli ilişkilerini koru ve yeni ilişkilerin kabul oranını ölç; keşif skoru düşse bile eski ilişki otomatik silinmez.

## 4. Antigravity uygulaması ve yürütme protokolü

Python 3.11+ venv, PyTorch, sentence-transformers, transformers, scikit-learn, NumPy; opsiyonel rank-bm25. Birbiriyle uyumlu sürümler ve HF model commit SHA'ları lock/manifest ile sabitlenir. Başlangıç için pilotun paket sürümleri referans, yeni ortamda uyumluluk testi yap. GPU varsa CUDA/MPS destek ve bellek kontrolü; yoksa CPU, küçük batch ve checkpoint. Model ağırlıkları yalnız resmî model kaynaklarından, lisans/bildirimleri kontrol edilerek indirilir; `trust_remote_code=False`. İnternet/model indirme engeli varsa varmış gibi sonuç üretme; mevcut istatistiksel kanal çalışabilir.

Önerilen (henüz mevcut olmayan) CLI ve dosyalar: `research/hybrid-v6/{README.md,requirements.lock,config.example.json,run.py,evaluate.py,tests/}`. Antigravity bunları uygulayacak. CLI sözleşmesi:
```sh
python -m venv .venv
# ortamı etkinleştir; kilitlenmiş bağımlılıkları kur
python research/hybrid-v6/run.py index --config research/hybrid-v6/config.example.json
python research/hybrid-v6/run.py discover --surah 1 --resume
python research/hybrid-v6/run.py rerank --surah 1 --resume
python research/hybrid-v6/run.py review-queue --surah 1
python research/hybrid-v6/evaluate.py --suite fatiha --equal-k 20,50,100,200
# editoryal/tefsir incelemesi sonrası yalnız kabul edilen kayıtları stage et
python research/hybrid-v6/run.py stage --surah 1
npm test
npm run build
npm run validate:worker
npm run progress:surahs
```
CLI komutları uygulanıp test edilmeden çalışır diye raporlanmaz. LLM değerlendirmesi Antigravity'nin yetkili oturumunda, yerel model veya açıkça yapılandırılmış sağlayıcı ile yürütülür. API anahtarı ve abonelik token'ı depoya yazılmaz; model kimliği, istem sürümü ve yanıt şema doğrulaması kaydedilir. Oturum otomatik çalıştırılamıyorsa inceleme kuyruğunu dışa aktar; kabul uydurma.

Embedding cache anahtarı: korpus hash + ayet/önerme/pasaj içerik hash + kanal + normalizasyon sürümü + model/revizyon + token ayarı. Rerank için sıralı uç kimlikleri + iki girdi hash'i + model/revizyon. Editoryal karar için kaynak/önerme/bağlam sürümü + istem ve model revizyonu; kaynak değişirse yeniden inceleme. Embedding indeksi bir defa üretilir, değişen önermeler artımlı güncellenir. Rerank yalnız adaylarda, checkpoint'li parça işi olarak yürür; 19 milyon çiftte cross-encoder çalıştırılmaz. Tek pilot CPU'da yaklaşık 58 dakika sürmüştür; bütün Kur’an maliyetini bundan doğrusal ve kesin tahmin etme. GPU/batch ölçümü yap ve darboğazları kaydet.

### Sûre sırası, devam ve eşzamanlılık

Yeni hibrit kapsamı **Fâtiha → Bakara → Âl-i İmrân → ... → Nâs**. Mevcut V5 ilk editoryal inceleme kuyruğundan bağımsız bir ikinci keşif geçişidir. Önceden incelenmiş sûrelerde mevcut grafı geliştir; eksik sûrelerde V5 anlam incelemesiyle koordine et. Her tur mevcut main HEAD ve review/seed dosyalarını oku. Ayrı `research/hybrid-v6` dalı/worktree; eşzamanlı saatlik editoryal iş main'e yazıyorsa aynı dosyayı paralel değiştirme. Ayrı küçük PR; güncel main'e rebase/merge ederek aynı ayet review tekrarını, kanonik kimlik çakışmasını ve test durumunu kontrol et. Force push, otomatik silme, eski değişikliği ezme yok. Kullanıcıdan her sûre için onay bekleme; normal yürütmede sıradaki sûreye geç. Gerçek erişim/ücret/uzman bağımlılığı engelini somut kaydet.

Her sûre için state: index_ready, retrieved, reranked, review_in_progress, reviewed_partial, validated, integrated; yayın ayrı. Ayet başına kaç hedef tarandı (beklenen 6.235), kaç kanal, aday, zorunlu, incelenen, kabul, analitik, ret, bekleyen ve kapsam oranı; sûrere ait checkpoint son ayet/son aday kimliği ve repo HEAD ile sürümlenir. Çalışma bitmediyse resume deterministik ve idempotent; ret/bekleme/kabul kayıtları kaybolmaz. İlk K incelenmiş olmak bütün adaylar incelendi anlamına gelmez. Açık adaylar düşük öncelikli kuyruğa alınır; tamamlanma durumu açıkça ayrılır.

Sûre tamamlanma kapısı: her ayetin tüm korpusa karşı arama kapsamı doğrulanmış; zorunlu adaylar ve önceden ilan edilen K inceleme bütçesi işlenmiş; kabul/ret/bekleme gerekçeleri var; çözülememiş adaylar ayrı sayılmış; V5 CI başarılı; önceki bağlantılar korunmuş veya gerekçeli düzeltme kaydı var. Tam kapsam iddiası için bütün adaylar ve açık kapsamlar kapanmış olmalı; uzman incelemesi ayrı. Sûre raporunda eski/yeni ilişkiler, yeni kabul edilenler, yanlış aday örnekleri, kaçan güçlü bağlantılar, ölçümler ve sonraki sûre yer alır. Kullanıcıya kısa rapor. 114 sûre bitince önerme indeksiyle artımlı son tarama ve açık kuyruk kontrolü yapılır.

## 5. İlk iş paketleri / kabul testleri

- H01: yerel ortam ve immutable korpus/manifest; model indirme, küçük örnek inference, hash ve kesme testleri.
- H02: üç kanal + exact arama, aday birleştirme, koruma kanalı, yönlü cache; 7×6.235 sayımı, besmele ayrımı, resume/idempotence testleri.
- H03: rerank öncelik kuyruğu, eşit K benchmark, Fâtiha karşılaştırma raporu; eski 17/13 referansın sadece tarihsel ölçüm olduğu açık.
- H04: bağımsız etiketi oluşturma ve kör dev/test değerlendirme; hata türleri, negatif/karşıt örnekler; model/ayar seçimi ölçüme göre.
- H05: yapılandırılmış inceleme kuyruğu, V5 dönüştürme ve ikinci editoryal kontrol; iki uç ve ilişki ailesi, kaynak atfı, yanlış nedensellik, aynı ayet, yanlış konuşmacı, yinelenen kayıt ve Unicode konum testleri.
- H06: Fâtiha gerçek kabul edilmiş graf delta'sı ve regresyon; `npm test`, build, Worker validate; PR ve kanıt raporu. H01–H06 tamamlanmadan otomatik seri yazma yok.
- H07: Bakara'dan başlayarak 114 sûreye seri uygulama, checkpoint ve maliyet/süre raporları. Engeli aşmaya çalışma; ücret veya dış hizmet açma yetkisi varsayma.

## 6. Dayanaklar

Mevcut [V5 yöntem](MEANING_METHOD_V5.md), [V5 veri sözleşmesi](MEANING_CONTRACT_V5.md), [sûre programı](SURAH_PROGRAM.md). Model kartları: https://huggingface.co/BAAI/bge-m3 ve https://huggingface.co/BAAI/bge-reranker-v2-m3. Kaynak tefsir: https://kuran.diyanet.gov.tr/ . Tefsirin tamamını kopyalama; kısa özgün özet, URL ve erişim durumu kaydet. Pilot iş akışı yalnız deney kanıtıdır; üretim grafı değiştirilmemiştir.
