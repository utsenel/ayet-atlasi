# Ayet–hadis grafı: Sahîh-i Buhârî ile başlangıç

Tarih: 2026-12-23. Durum: **onay bekliyor**, uygulama başlamadı.

## 1. Amaç

Okur bir ayeti açtığında, o ayeti alıntılayan, açıklayan, iniş bağlamını anlatan veya uygulamasını gösteren Buhârî hadislerini görsün. Her hadiste özgün Arapça metin ve Türkçe anlam, her bağda da dayanak bulunsun.

**Hedef dışı:** hüküm veya fetva üretmek, sıhhat değerlendirmesi yapmak, diğer beş kitap (bu tasarım onlara açık bırakır), Buhârî'nin tamamını tek seferde çevirmek.

**Olursa başarısız sayılacak şeyler:** kaynağı belirsiz bir çeviriyi yayımlamak; yalnız konusu benzeyen hadisi "ayetin tefsiri" gibi göstermek; sahabe sözünü Hz. Peygamber'e nispet etmek; bir adayın iz bırakmadan kaybolması.

## 2. Kaynak hakkında ölçülenler

Kaynak: `fawazahmed0/hadith-api`, commit `df57907be35291c91ad6a6691180e22ca9920784`, `ara-bukhari` ve `tur-bukhari`.

| Ölçüm | Sonuç |
|---|---:|
| Kayıt | 7.589 (9'unda Arapça boş) |
| Türkçesi boş kayıt | 68 |
| Türkçesine şerh, açıklama veya sayfa notu karışmış görünen | 1.717 |
| Türkçesi başka kayıtla birebir aynı (birleştirilmiş hadis) | 588 |
| Arapçası olup Türkçesinde bu sorunlardan en az biri bulunan | 2.301 (%30) |
| Arapçada `{ }` ile işaretli alıntı | 1.231 |
| Bunlardan kodla tek ayete çözülen | 931 |
| Birden çok ayete uyan / uymayan / boş | 202 / 96 / 1 |
| Tefsir bölümü (Kitap 65) | 499 hadis |

Türkçe metinde "Fethu'l-Bârî açıklaması" başlıkları geçiyor. Metin, yayımlanmış bir şerh çevirisinden alınmış görünüyor. Kaynak deposunun Unlicense beyanı çevirmenin hakkını kaldırmaz. Bu depo herkese açık ve GitHub Pages'te yayımlanıyor.

**Eşleştirmenin bağımsız kontrolü:** Türkçe metindeki "(En'âm 82)" türü atıflar ayrı bir ölçüt verdi. İki yöntemin de ayet bulduğu 362 hadisin 332'sinde (%92) en az bir ayet ortak. İncelenen 12 uyuşmazlığın bir kısmı aynı pasajın komşu ayetleri. Türkçede atıf olup metin eşleştiricisinin hiç yakalamadığı 315 hadis var; bir kısmında atıf şerhten geliyor.

Ölçümler sezgisel kurallara dayanır; uygulamada sürümlenen kodla yeniden üretilecek, sayılar küçük farklar gösterebilir.

## 3. Yaklaşımlar

| Yaklaşım | Artısı | Eksisi |
|---|---|---|
| A. Kur'an grafındaki yöntemin aynısı: benzerlik taraması, sonra LLM | Kod hazır | Metinde zaten açık olan bağı tahmin etmeye çalışır. Mevcut grafta 48 Diyanet atfının 35'i ret kaydı olmadan düşmüş |
| B. Yalnız otomatik alıntı eşleştirme | Hızlı, tekrarlanabilir | Kısa ve adıyla anılan ayetleri kaçırır; hadisin ayetle ne yaptığını söylemez |
| **C. Kaynak öncelikli hibrit (önerilen)** | Açık bağlar kodla kanıtlanır, anlam okuyarak verilir, her aday karara bağlanır | Editoryal emek ister |

## 4. Kapsam ve sıra

Aday havuzu yaklaşık **1.284 hadis**: Tefsir bölümünün tamamı, ayet alıntılayan bütün hadisler ve Türkçede ayet atfı bulunanlar.

1. **Pilot:** Tefsir bölümünden 50 hadis; açık alıntılı, alıntısız, kısa, uzun ve çok ayetli örneklerden dengeli seçim. Altyapı ve ekran bu veriyle kurulur. **Burada durulur ve kullanıcı inceler.**
2. **Tefsir bölümünün kalanı:** 449 hadis.
3. **Diğer bölümler:** yaklaşık 785 hadis.
4. **Ayrı karar:** kalan yaklaşık 6.300 hadiste konu benzerliğiyle tarama. Bu turun parçası değildir.

## 5. Türkçe metin

**Karar önerisi:** Yalnız boş olan 68 kayıt değil, kapsama giren her hadis doğrudan Arapçadan yeniden çevrilir. Böylece şerh karışması, birleşmiş kayıtlar ve telif belirsizliği birlikte çözülür, dil de tutarlı olur.

- Kaynaktaki Türkçe metin depoya **girmez**; cümleleri aktarılmaz veya uyarlanmaz. Yalnız çeviri bittikten sonra anlam sapması aramak için yerelde kullanılır.
- Sened kısaltılır: "Abdullah b. Mes'ûd anlatıyor:". Tam sened Arapça metinde kalır.
- Metin tam çevrilir, özetlenmez. Eklenen açıklama köşeli parantezle ayrılır.
- Hadiste geçen ayet parçası hadisin akışı içinde çevrilir; tam ayet ve mevcut meal yanında ayrı gösterilir, meal metni değiştirilmez.
- Belirsiz ifade kesinleştirilmez, `cevirmenNotu` alanına yazılır.
- Etiket: "Türkçesi: Âyet Atlası, yapay zekâ destekli çeviri. Uzman incelemesinden geçmedi."

Örnek, Buhârî 4776: *Abdullah b. Mes'ûd anlatıyor: "İman edip de imanlarına zulüm karıştırmayanlar" ayeti inince bu, Resûlullah'ın (s.a.v.) ashabına ağır geldi. "Hangimiz imanına zulüm karıştırmamıştır ki?" dediler. Resûlullah (s.a.v.) şöyle buyurdu: "O, bu anlamda değil. Lokmân'ın oğluna söylediğini duymuyor musun: 'Şüphesiz şirk, büyük bir zulümdür.'"*

## 6. Graf modeli

**Düğümler:** ayet (mevcut), hadis kaydı (`bukhari:4776`), rivayet kümesi.

**Rivayet kümesi:** Aynı olayın Buhârî içindeki tekrarları. Arapça metin benzerliği aday çıkarır, editoryal inceleme onaylar. İlk denemede 995 hadis 724 kümeye indi (175'i çok üyeli). Ekranda bir temsilci ve "3 rivayet daha" görünür; kayıtlar silinmez, metinleri birleştirilmez.

**Bağ:** hadis → ayet. Dayanak ile işlev ayrı alanlardır; çünkü bir ayetin alıntılanması, hadisin onu tefsir ettiği anlamına gelmez.

| Alan | Değerler |
|---|---|
| `dayanak` | `birebir_alinti`, `adiyla_anma` ("Âl-i İmrân'ın son on ayeti" gibi), `bolum_baglami`, `anlam` |
| `islev` | `tefsir_eder`, `nuzul_baglami`, `uygulamasini_gosterir`, `hukmunu_aciklar`, `okur_veya_anar`, `ayni_konu` |
| `baglayan` | `peygamber`, `sahabi`, `tabiin`, `ravi`, `buhari_tasnifi`, `editoryal` |
| `kanitAr` | hadisteki Arapça ibare ve konumu |
| `gerekceTr`, `sinirTr` | bağ ne söylüyor, ne söylemiyor |
| `durum` | `kaynakta_acik` veya `editoryal` |

`ayni_konu` ekranda ayrı ve varsayılan olarak kapalıdır. `kaynakta_acik` yalnız `birebir_alinti` ve `adiyla_anma` için kullanılabilir.

Örnek: 4776 → En'âm 82, `birebir_alinti`, `tefsir_eder`, `peygamber`. Aynı hadis → Lokmân 13, `birebir_alinti`, `okur_veya_anar`, `peygamber`; açıklamanın dayandığı ayet.

## 7. İş akışı

1. **İçe aktarma** (`scripts/import-hadith.mjs`): sabit commit'ten kapsamın Arapçasını alır, SHA-256 yazar. Arapça metin sonradan değiştirilemez. Boş Arapça kayıtlar listelenir, metin uydurulmaz.
2. **Aday bulma** (`scripts/hadith-candidates.mjs`): `{ }` alıntıları, parantez dışı 5 kelimelik eşleşmeler, Türkçedeki ayet atıfları, Tefsir bölümü sırası. Tefsir bölümünde sûreler büyük oranda sıralıdır (tek sûreye çözülen 250 hadisin 235'i); komşu hadisler bu nedenle belirsiz alıntıyı daraltmaya yarar, tek başına kanıt olmaz.
3. **Çeviri ve bağ kurma:** yaklaşık 50 hadislik paketler, `data/hadith-seeds/`. Her aday için kabul veya gerekçeli ret yazılır.
4. **Ayrı kontrol turu:** yalnız Arapça metin, ayet ve iddia görülür. Olumsuzluk, konuşan kişi, eksik cümle, bağ işlevi ve kapsam denetlenir. Anlaşmazlık `beklemede` kalır ve yayımlanmaz.
5. **Derleme** (`scripts/build-hadith.mjs`): doğrular ve sûre başına `data/hadith/surah-NNN.json` üretir.

**Derlemeyi durduran hatalar:** kararsız bırakılmış aday; Arapça metinde bulunmayan `kanitAr`; olmayan ayet; boş Türkçe; `ayni_konu` bağının `kaynakta_acik` işaretlenmesi; Arapça hash'inin değişmesi. İlk madde, Kur'an grafında 35 atfın sessizce düşmesinin tekrarını önler.

## 8. Ekran

Ayet sayfasındaki "Anlam grafı" ve "Analitik graf" yanına **"Hadisler"** eklenir.

```
[ Anlam grafı ] [ Analitik graf ] [ Hadisler · 3 ]

Açıklayan   Buhârî 4776   Hz. Peygamber açıklıyor      + 2 rivayet
  "Zulüm" burada şirk anlamındadır; Lokmân 13'e dayanır.
  [Arapça ve Türkçe metin]  [Lokmân 13'e git]
İniş bağlamı ...
Aynı konu (kapalı)
```

- Graf ve liste görünümü, klavye ve mobil kullanım mevcut kalıpla aynı.
- Ayetten hadise, hadisten bağlı diğer ayete geçilir.
- Veri yalnız sekme açılınca, ilgili sûre için yüklenir; ilk açılış ağırlaşmaz.
- Bağ yoksa: "Bu ayet için Buhârî'de incelenmiş bir bağ henüz yok."
- Eski araştırma ekranındaki 13 hadis kaydı ve kimlikleri korunur.

## 9. Kalite ölçütleri

- Kapsamdaki adayların %100'ü karara bağlanmış.
- Mevcut Buhârî bağları ve Türkçedeki ayet atıfları ayrı ayrı raporlanır: kabul, ret, beklemede.
- Pilotta kullanıcı 50 hadisi inceler. Geçme ölçütü: bağların en az %95'i doğru ve anlamı değiştiren hiçbir çeviri hatası yok. Tutmazsa kurallar düzeltilir, pilot yinelenir.
- Sonraki paketlerde rastgele %10 yeniden kontrol edilir.
- `npm test`, `npm run build`, `npm run validate:worker` geçer.
- Bağımsız uzman onayı alınmadıkça öyle sunulmaz.

## 10. Uygulayıcıya bırakılanlar

Eşleştirme eşikleri, paket sınırları, dosya içi alan sırası ve görsel ayrıntılar; mevcut stil ve test kalıbına uyulur. Kaynak bildirimi `data/NOTICE-hadith.txt` olarak eklenir.
