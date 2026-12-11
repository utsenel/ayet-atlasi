# V5 doğrulama — 10 Aralık 2026

## Doğrulanan kaynak sürümleri

| Katman | Kimlik |
| --- | --- |
| Yeni anlam grafı | `2026.12.10.5-b0cdec3bf987a0e6` |
| Korunan Arapça dil atlası | `2026.12.10.4-65563deee98719f2` |
| Korunan kişisel inceleme ontolojisi | `2026.12.10.3-409b75e79bbb746f` |
| Özgün Arapça SHA-256 | `ec9057e1788618c66ba28918f62900365aceee0bb1b01c802086961612beeba2` |

6.236 ayet ve 114 sûre envanteri korunur. V5'te 292 ayetin seçili anlamları, 353 kanonik sınırlı önerme ve 243 gerekçeli ilişkiyle çalışıldı. 290 ayette yeni ilişki, 231 farklı ayet çifti ve 38 araştırma ailesi bulunur. Bu sayılar bütün ayetlerin bütün anlamlarının veya bağımsız ilmî incelemenin tamamlandığını göstermez. Tam ilmî onaylı ayet sayısı sıfırdır.

## Otomatik kontroller

**Son kaynaklar üzerinde `npm test`: 129 / 129 geçti.** Mevcut 106 testin yanında 23 yeni anlam motoru, gerçek veri ve derleyici testi vardır. Kritik davranışlar:

- Aynı kök, fiil, özne veya araştırma ailesi kendi başına yeni anlam kenarı üretmez.
- Her ilişki iki sınırlı önerme, gerekçe, okuma kazancı, somut fark ve kapsam taşır.
- Bütün Arapça kanıtlar değişmemiş ayetteki kesin UTF-16 konumlarıyla doğrulanır. Tekrarlanan ibare, kelime sınırı ve yanlış örnek seçimi denetlenir.
- Şart, istisna, maksat ve sonuç ayrı Arapça dayanaklarla korunur. Çift olumsuzluk ve aktarılan bir kişinin sözünün doğrudan ilâhî buyruk sayılması sınanır.
- Türkçe meal değişmesi Arapça kaynaklı grafı değiştirmez. Tekrarlı derleme aynı içerik hash'ini üretir.
- Kaynak URL'si editoryal ilişkiyi tefsir kaynağının kurulmuş ilişkisine yükseltmez. Altı atıf mevcut V4 belge, kaynak ve tam ayet çiftiyle eşleşir.
- İki adımlı rota aynı ara önerme ve aile üzerinde ilerler; aynı ayetin başka cümlesine atlamaz, geçişli bir hüküm veya uçlar arasında yeni kenar üretmez.
- Dolu ancak yalnız genel soru sözcüklerinden oluşan sorgu, boş keşif sorgusu gibi sonuç üretmez.
- Yalnız açık 53:40 hizalaması iki kaydın kimliğini paylaşır. Önceki kayıt, kapsam ve gerekçe korunur; farklı kutupluluk, konuşmacı veya niteleyiciler sessizce birleştirilemez.
- V3'ün kişisel kabul/ret günlüğü V5 önermelerine uygulanmaz. Kimlik, D1 kayıt tutarlılığı, depolama hatası, yedekleme ve önceki kaynak katmanları testleri korunur.

**`npm run build` ve `npm run validate:worker`: geçti.** Derleme aynı üç snapshot'ı yeniden üretti. Derlenmiş Worker kontrolü statik modülleri, tam 6.236 ayet atlasını, yeni anlam grafının gzip açılımının kaynak dosyayla birebir eşitliğini, kimlik kontrolünü, yerel SQLite D1 okuma/yazmasını ve bilinmeyen yolları denetledi.

40 karşı örnek veri kaydı, olası yanlış akıl yürütmelerin editoryal değerlendirme kümesidir; bağımsız kör uzman değerlendirmesi veya yüzde doğruluk puanı değildir. Gelecekte ayrı ve yeterli gerekçeli bir ilişkinin kurulmasını kalıcı olarak yasaklamaz.

## İçerik denetimi

Üç paket ayrı hazırlanıp çapraz okundu. [Somut düzeltme kaydı](SEMANTIC_REVIEW_V5.md), yanlış cümleye bağlanan kanıt, kaybolan şart, yanlış yüklem/nesne, çift olumsuzluk ve yorum ayrılıkları üzerindeki değişiklikleri listeler. Bu çalışma yapay zekâ ile editoryal kontroldür; bağımsız tefsir âlimi onayı diye sunulmaz.

353 önermenin bütün kipleri Türkçe etiketlidir. Olumlu/olumsuz dil yapısı ahlâkî onayla karışmasın diye kutupluluk etiketleri **“Dil bakımından olumlu / olumsuz”** olarak gösterilir. Kınanan davranışın anlatımı ayrıca belirtilir.

## RDF doğrulaması

Son V5 verisi standart Python `rdflib` ile ayrıştırıldı:

| Çıktı | Üçlü | UTF-8 boyut |
| --- | ---: | ---: |
| Tam V5 anlam grafı | 23.508 | 2.027.225 bayt |
| Seçili 14 ayette V3 + V4 + V5 | 7.563 | 665.974 bayt |

Tam anlam ihracı 353 önerme, 243 ilişki, 176 kapsam niteliği, 77 olumsuz önerme, 6 denetlenmiş çift atfı, 1 editoryal hizalama ve 2 yorum farkını korur. Bütün ilişki uçları mevcut önermelere bağlıdır. Olumsuz cümle olumlu olgu üçlüsüne çevrilmez. `owl:sameAs`, otomatik uç ilişkisi veya hukukî çıkarım yoktur. Bu doğrulama RDF'nin okunabilirliğini ve veri sözleşmesini sınar; çalışan haricî GraphDB veya anlamların ilmî doğruluğunu kanıtlamaz.

## Ekran kontrolleri

Yönetilen önizlemede masaüstü ile 390 px mobil çerçeve kullanıldı. Masaüstü kaydırma çubuğu çıkarıldığında mobil içerik 375 px idi; belge genişliği ve kaydırma genişliği **375 / 375 px** olarak ölçüldü.

- “Ne söylüyor?” alanı, önerme şartları ve Arapça dayanak vurguları açıldı.
- En‘âm 82 — Lokman 13 bağlantısının gerekçesi, kaynak atfı, farkı ve kapsamı incelendi.
- Bir anlam ilişkisine not ekleme, ilişki kimliğini, sürümü ve iki ayeti mevcut deftere doğru taşıdı; deneme kişisel kaydı kaydedilmedi.
- Yûsuf ve namaz araştırmalarında aile seçimi, anlam rotaları, rota adımları ve ayrıntı penceresi çalıştı.
- Mobil okuyucu, alt gezinme, yığılmış ayrıntı kartları ve rota araması görüldü.
- Mobil doğrulama için kullanılan geçici HTML kaynak ve son dağıtım paketinden çıkarıldı.

Son derleme sonrası Hucurât 6'nın varsayılan anlam kartları **İsrâ 36, Nisâ 94, Nûr 15 ve Hucurât 12** olarak doğrulandı. “Bu çiftte 2 ayrı anlam yönü var” akışı, Hucurât 6 / Nisâ 94 için iki ayrı önerme çiftini açtı; ikinci bağın ayrıntısı iki ayetin Arapça ibarelerini doğru vurguladı. Bağlantı haritası aynı dört gerekçeli komşuyu gösterdi.

Yûsuf aramasında iki ayrı rota **12:5 → 12:4 → 12:100** ve **12:43 → 12:47 → 12:48** olarak görüldü; uzun yolun tek-adım alt kümesi tekrarlanmadı. Bütün sûreler ekranı 292 / 6.236 ayrımını, 353 önerme ve 243 ilişkiyi, her sûrenin hazırlanmış ayet kapsamını açık gösterdi.

## Paket ve yayın sınırı

Son derlemede 27 varlık bulunur. Worker 7.731.828 bayt; gzip Worker 5.784.951 bayt; gömülü varlıkların açılmış toplamı 58.614.585 bayttır. Büyük V4 JSON'u Git'e tekrar eklenmez; sabit ham girdilerden üretilir. Son dağıtım paketinde Worker'ın kullanmadığı ikinci düz kopyalar bulunmaz.

Üretim yayın sonucu Sites'ın commit/deployment kaydıyla izlenir. Mevcut sahibine özel erişim korunur. Tarayıcı testleri yönetilen önizleme içindir; üretim kimliğiyle deneme yazma veya haricî LLM/GraphDB servisi testi iddia edilmez.
