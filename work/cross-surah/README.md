# Sûreler arası çalışma kaydı

Plan: [2026-12-23 ayet grafı iyileştirme](../../docs/superpowers/plans/2026-12-23-ayet-grafi-iyilestirme.md). Bu dizin aday listelerini, kararları ve ölçümleri tutar; derlenen graf buradan üretilmez.

- `lists/`: yalnız kapsaması izlenen çift listeleri. Bir çiftin listede olması bağ gerekçesi değildir.
- `queues/`: karara bağlanması gereken adaylar. `decisions/`: kararlar. `follow-ups.md`: inceleme sırasında görülen, henüz kuyruğa alınmamış adaylar.
- `corrections/`: değiştirilen mevcut bağların eski hâli, yeni hâli ve gerekçesi. Doğrulayıcı yeni hâlin grafla aynı olduğunu denetler.
- `samples/`: mevcut bağlardan alınan örneklem denetimi.
- `audits/`: `npm run audit:graph -- --out <dosya>` çıktıları.

## Plan ölçümüyle fark (2026-12-23, `fed19fc1402efe97`)

Önerme, bağ, sûreler arası bağ, bağsız ayet, `complemented_by` ve `source_attributed` sayıları planla aynıdır. Kaynaklı tekil çift planda 61 / 38 eksik, bu ölçümde **62 / 40 eksiktir**. Eksik sayılan iki fazla çift 20:9–28:29 ve 27:10–28:31'dir. İkisi de tefsir v4 sicilinde ayet aralığı olarak kayıtlı pasaj atıflarıdır (28:29 → 20:9–10 ve 28:30–32 → 27:7–12). Ölçüm her kaydın temsil ayetini sayar; plandaki sayının bunları neden dışarıda bıraktığı plandan anlaşılmıyor. İki çift `sourced-addendum-2` listesinde ayrıca karara bağlanır. 18:77–18:82 kaydı aynı sicilde dursa da `editorial_comparison` statüsünde olduğu için kaynaklı sayılmaz.

## Karar defteri

Her `queues/*.json` dosyası incelenecek çiftleri ve adayı getiren kanalları tutar; skor matrisi tutulmaz. Her çiftin kararı `decisions/*.jsonl` içinde tek satırdır:

```json
{"pair":["1:1","2:2"],"queue":"kuyruk-kimliği","channels":["ar_char_tfidf"],"decision":"kabul","reasonTr":"…","relationIds":["…"],"check":{"result":"uygun","noteTr":"…"}}
```

- `kabul`: anlam grafında kayıtlı ilişki kimliği taşır. `analitik`: yalnız analitik katmanda kayıtlı karşılaştırmadır, anlam bağı değildir.
- `ret`: iki ayet için sonsuza dek yasak değildir; bu incelemede bağ kurmaya yeten bir gerekçe bulunmadı demektir.
- `beklemede`: kaynak, gönderge veya yorum ayrımı çözülemedi ya da ikinci kontrol ilk kararla anlaşamadı (`check.result: anlasmazlik`).
- `check` ikinci editoryal kontroldür; bağımsız uzman onayı değildir.

`npm run validate:decisions` ve `npm test` şu durumlarda hata verir: kararsız aday, iki kez karara bağlanan çift, kuyrukta olmayan karar, grafta bulunmayan veya başka çifti bağlayan ilişki kimliği, ret edildiği hâlde grafta bağlı çift, kısa ya da başka çiftle aynı gerekçe, eksik ikinci kontrol.

Kabul edilen bağların metni `data/meaning-seeds/cross-surah-*.json` paketlerindedir. Önermeler kendi sûre paketinde kalır; ortak aile yoksa önermenin yalnız `familyIds` listesine ekleme yapılır. Kaynak kaydı bulunan çiftte bağ, ancak kaynağın andığı konuyla aynı şeyi söylüyorsa `source_attributed` olur; başka bir yargı kuruyorsa kaynak URL'si taşısa da `editorial_reasoned` kalır.
