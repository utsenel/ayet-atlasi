# Sûreler arası çalışma kaydı

Plan: [2026-12-23 ayet grafı iyileştirme](../../docs/superpowers/plans/2026-12-23-ayet-grafi-iyilestirme.md). Bu dizin aday listelerini, kararları ve ölçümleri tutar; derlenen graf buradan üretilmez.

- `lists/`: yalnız kapsaması izlenen çift listeleri. Bir çiftin listede olması bağ gerekçesi değildir.
- `queues/`: karara bağlanması gereken adaylar. `decisions/`: kararlar. `follow-ups.md`: inceleme sırasında görülen, henüz kuyruğa alınmamış adaylar.
- `candidates/`: aday listeleri, sıraları ve paket planı. Karar verilirken açılmaz; yalnız paketleme ve ölçüm için okunur.
- `briefs/`: okuyuculara verilen kurallar. `blind/`: sûre adı ve numara gösterilmeden yapılan ikinci okuma. `bias/`: her paketin yanlılık ölçümü. `calibration/`: ikinci aday listesinin nasıl seçildiği.
- `corrections/`: değiştirilen mevcut bağların eski hâli, yeni hâli ve gerekçesi. Doğrulayıcı yeni hâlin grafla aynı olduğunu denetler. Aynı bağ sonra yeniden düzeltilirse ikinci kayıt ilkinin bıraktığı metinden başlar; dosyalar ad sırasıyla okunur.
- `samples/`: ilk örneklem ve `complemented_by` denetimi.
- `full-audit/`: graftaki bütün bağların iki okumalı denetimi, kararları ve silme önerileri.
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

`npm run validate:decisions` ve `npm test` şu durumlarda hata verir: kararsız aday, iki kez karara bağlanan çift, kuyrukta olmayan karar, grafta bulunmayan veya başka çifti bağlayan ilişki kimliği, ret edildiği hâlde grafta bağlı çift, kısa ya da başka çiftle aynı gerekçe, eksik ikinci kontrol. Kuyrukta `secondCheck: "accepted"` yazıyorsa ikinci kontrol yalnız kabul ve analitik kayıtlarda zorunludur.

Kabul edilen bağların metni `data/meaning-seeds/cross-surah-*.json` paketlerindedir. Önermeler kendi sûre paketinde kalır; ortak aile yoksa önermenin yalnız `familyIds` listesine ekleme yapılır. Kaynak kaydı bulunan çiftte bağ, ancak kaynağın andığı konuyla aynı şeyi söylüyorsa `source_attributed` olur; başka bir yargı kuruyorsa kaynak URL'si taşısa da `editorial_reasoned` kalır.

## Pilot: 100 çift (2026-12-23)

Adaylar `research/hybrid-v6/export_cross_surah.py` ile üretildi. Sûreler arası anlam bağı olmayan 3.156 ayet tarandı, 13.764 tekil aday çift çıktı. 100 çift, 1.–5. sıraların her birinden 20 tane olmak üzere tohumlu kurayla seçildi; iyi görünen adaylar elle seçilmedi. BGE-M3 bu ortamda indirilemedi, yalnız sözcüksel ve yapısal kanallar kullanıldı.

| Aday sırası | kabul | analitik | ret | beklemede |
|---|---:|---:|---:|---:|
| 1 | 8 | 3 | 6 | 3 |
| 2 | 6 | 1 | 13 | 0 |
| 3 | 2 | 2 | 15 | 1 |
| 4 | 7 | 0 | 13 | 0 |
| 5 | 7 | 1 | 11 | 1 |
| Toplam | 30 | 7 | 58 | 5 |

Sıra yükseldikçe kabul oranı düzenli biçimde artmıyor; ilk beş sıradan her biri incelemeye değer görünüyor. Yirmişer çiftlik gruplar kesin sonuç için küçüktür.

İkinci kontrol 100 çiftin 2'sinde ilk karara katılmadı ve bu çiftler beklemede kaldı. 35 çiftte ifade düzeltmesi istedi; bunların ikisinde bağın zayıf olduğu belirtildiği için çift beklemeye alındı, kalanların metni düzeltildi.

## Bütün Kur'an taraması (2026-12-23'te başladı)

6.236 ayetin hepsi sorgu olarak kullanıldı; daha önce kararı verilmemiş ve grafta bağlı olmayan **23.689** sûreler arası çift çıktı (`candidates/tum-kuran.tsv`). 13.600'ü sûreler arası bağı olmayan 3.116 ayetten, 10.089'u zaten bağı olan ayetlerden gelir. Çekiliş yoktur: listedeki her çift okunup karara bağlanır. 22 ayet için (kesik harfler, çok kısa ayetler) aday çıkmadı.

2026-12-27 denetimi bu listenin dar, ilk iki paketin de baştaki sûrelere yığılmış olduğunu gösterdi. **19.450** çiftlik ikinci liste eklendi (`candidates/tum-kuran-2.tsv`); paket 03 bu iki listeden okundu (`candidates/paket-plani-eski.tsv`).

2027-01-01'den itibaren adaylar kelime benzerliğinden değil **BGE-M3 anlam vektörlerinden** gelir: her ayet tek başına vektöre çevrildi, bütün ayetlerle karşılaştırıldı ve en yakın 10 ayeti alındı. Okunacak 35.127 çift (`candidates/vektor.tsv`) 35 dengeli pakettedir (`candidates/paket-plani.tsv`, 04–38). Eski iki listenin okunmamış çiftleri kayıt olarak durur, okunmaz. Yöntem, denetim ve ölçümler: [docs/CROSS_SURAH_PROCEDURE.md](../../docs/CROSS_SURAH_PROCEDURE.md).

İlk kararda aday sırası ve skoru gösterilmez. Her kabul ve analitik kayıt bağımsız ikinci kontrolden geçer; anlaşmazlık `beklemede` kalır. İlk iki pakette ret kararları ikinci kez okunmadı (`secondCheck: "accepted"`); 3. paketten itibaren her çift ayrıca sûre adı ve ayet numarası gösterilmeden okunur, reddedilip kör okumada bağ görünen çift üçüncü kez okunur. Okumaları yapay zekâ yapar; uzman onayı değildir.

| Paket | Çift | kabul | analitik | ret | beklemede |
|---|---:|---:|---:|---:|---:|
| tum-kuran-01 | 2.489 | 833 | 68 | 1.556 | 32 |
| tum-kuran-02 | 1.238 | 474 | 34 | 722 | 8 |
| tum-kuran-03 | 1.010 | 401 | 17 | 575 | 17 |
| tum-kuran-04 | 1.002 | 493 | 16 | 481 | 12 |
| tum-kuran-05 | 1.004 | 418 | 21 | 555 | 10 |
| tum-kuran-06 | 1.004 | 485 | 21 | 480 | 18 |
| tum-kuran-07 | 1.001 | 500 | 15 | 475 | 11 |
| tum-kuran-08 | 1.003 | 444 | 15 | 524 | 20 |
| tum-kuran-09 | 1.002 | 469 | 20 | 503 | 10 |
| tum-kuran-10 | 1.001 | 469 | 19 | 489 | 24 |
| tum-kuran-11 | 1.002 | 513 | 20 | 454 | 15 |
| tum-kuran-12 | 1.001 | 509 | 33 | 442 | 17 |
| tum-kuran-13 | 1.001 | 487 | 28 | 469 | 17 |
| tum-kuran-14 | 1.002 | 466 | 24 | 487 | 25 |
| tum-kuran-15 | 1.002 | 501 | 26 | 452 | 23 |
| tum-kuran-16 | 1.005 | 519 | 23 | 446 | 17 |
| tum-kuran-17 | 1.001 | 497 | 23 | 470 | 11 |
| tum-kuran-18 | 1.003 | 444 | 31 | 514 | 14 |
| tum-kuran-19 | 1.001 | 449 | 32 | 503 | 17 |
| tum-kuran-20 | 1.003 | 488 | 33 | 461 | 21 |
| tum-kuran-21 | 1.006 | 375 | 18 | 592 | 21 |
| tum-kuran-22 | 1.003 | 402 | 21 | 563 | 17 |
| tum-kuran-23 | 1.004 | 388 | 16 | 587 | 13 |
| tum-kuran-24 | 1.006 | 382 | 18 | 592 | 14 |
| tum-kuran-25 | 1.003 | 403 | 17 | 566 | 17 |
| tum-kuran-26 | 1.006 | 380 | 13 | 591 | 22 |
| tum-kuran-27 | 1.005 | 382 | 20 | 582 | 21 |
| tum-kuran-28 | 1.007 | 395 | 22 | 572 | 18 |
| tum-kuran-29 | 1.003 | 320 | 19 | 649 | 15 |
| tum-kuran-30 | 1.006 | 365 | 24 | 599 | 18 |
| tum-kuran-31 | 1.009 | 362 | 18 | 612 | 17 |
| Bitti | 32.833 / 39.864 | 14.013 | 725 | 17.563 | 532 |
