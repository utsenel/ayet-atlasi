# Bakara 1–74: ilk editoryal anlam ve analiz incelemesi

İnceleme tarihi: 10 Aralık 2026. Bu paket bir tefsir heyetinin onaylanmış çalışması veya tamamlanmış tefsir değildir. İlk kapsam incelemesi, seçilen yargıların özgün Arapça dayanaklarını, söz sahibini ve geçerlilik sınırlarını denetler. Yorumların doğruluğu için bağımsız uzman incelemesi hâlâ gereklidir.

## Teslim edilen kapsam

| Katman | Miktar | Açıklama |
|---|---:|---|
| Ayet incelemesi | 74 | Bakara 2:1–74 için ayrı inceleme notu ve gerçek önerme kimlikleri |
| Bu aralıkta yeni önerme | 203 | Ayrı yargı, olumsuzluk, söz, emir, şart, maksat veya sonuç |
| Dış ayetlerde yeni önerme | 19 | Gerekçeli karşılaştırmaların ikinci uçları |
| Yeniden kullanılan önerme | 1 | `nar-2-2-guidance-text`; kitabın takvâ sahiplerine rehberliği tekrar üretilmedi |
| Anlam ilişkisi | 73 | Her ilişkide köprü, okuma katkısı, fark ve kapsam açıklaması |
| Analitik karşılaştırma | 25 | İki özgün Arapça ibare ile konuşmacı, olumsuzluk, şart, zamir ve anlatım incelemesi |
| Araştırma ailesi | 7 | Rehberlik, iç/dış tutarlılık, yaratılış, Âdem, ahit, kurtuluş, işaretler |
| Olumsuz karşılaştırma | 7 | Yüzey benzerliğinden çıkarılmaması gereken sonuçlar |
| Analitik kapsam notu | 7 | Grup kapsamı, mecaz, söz sahibi, şart ve kıssa sırası sınırları |
| Birincil kaynak kontrolü | 21 | 35 Bakara ayeti ile üç dış ayete ilişkin sınırlı kontrol kayıtları |

222 yeni önermenin hepsi bu anlam paketi içindedir. 74 ayetin tamamında ilk kapsam kontrolü `reviewed`, uzman onayı `false` durumundadır. Buradaki `reviewed`, yorum ihtilâfının çözüldüğünü veya bütün mümkün tefsir çıkarımlarının modellendiğini söylemez. Örneğin 2:1’de bilinmeyen anlamın bilinmeyen bırakılması, 2:54’te tartışmalı ibarenin kesin bir icra biçimine çevrilmemesi bilinçli model kararlarıdır.

## Yöntem ve önemli düzeltmeler

İnceleme `data/corpus.json` içindeki 74 ayetin Arapçasını ve mevcut Türkçe çevirisini okuyarak yapıldı. Türkçe önerme cümleleri editoryal özetlerdir. Türkçe mealden otomatik kavram benzerliği üretimi kullanılmadı. Bütün `patternAr` alanları özgün ayetin birebir alt dizileridir. Normalizasyon yalnız dayanağın yerini bulmak içindir; özgün Arapça değiştirilmedi.

Aynı ayetteki farklı yargılar, özellikle farklı kutupluluk ve söz sahibinde olduklarında ayrıldı. 2:8’de grubun iman beyanı ile ilahî anlatıcının değerlendirmesi; 2:14’te kamusal beyan, özel bağlılık ve alay iddiası; 2:20’de aydınlıkta yürüme, karanlıkta durma, varsayımsal duyuların giderilmesi ve genel kudret; 2:28’de ilk hayat, ölüm, diriltme ve dönüş birbirinden bağımsız kayıtlardır. 2:60’da vurma buyruğu, pınarların çıkması, su yerlerinin bilinmesi, yararlanma izni ve fesat yasağı da ayrıdır.

Olumsuz yüklem iki kez olumsuzlanmadı. Örneğin 2:62’de güvenceyi modelleyen kayıtta korku/üzüntü yüklemi olumsuzdur. 2:9’daki hasr ise kendini aldatmaya ilişkin olumlu yargı ve istisna olarak tutulur. Kimliği ayette belirtilmeyen uyarıcıların sözleri doğrudan ilahî söyleyen kimliğine atanmadı. Allah aktör kimliği ana sözlükteki `allah` ile uyumludur. Âdem’e isim öğretiminde öğretilen nesne ve öğrenen alıcı, Mûsâ’ya kitap verilmesinde verilen nesne ve alıcı ayrıldı.

Anlam ilişkileri yalnız iki kayıtlı önermeye dayanır. Örneğin 2:7–4:155 mühürlemenin sorumluluk boyutunu; 2:23–10:38 farklı itiraz koşullarında meydan okumayı; 2:34–18:50 istisna ile tür üyeliğini; 2:48–20:109 şefaat olumsuzlaması ile izin koşulunu; 2:62–5:69 aynı şartlı güvenceyi karşılaştırır. Bu rotalar otomatik mantıksal ispat veya fetva üretmez.

## Birincil kaynak kontrolleri

Aşağıdaki kontroller Diyanet Kur’an Yolu’nun arama dizininde dönen birincil sayfa metinleri üzerinden yapıldı. Doğrudan `open` denemeleri bazı sayfalarda yalnız sayfa kabuğunu döndürdü. Bu nedenle bütün kaynak kayıtları dürüstçe `indexed_primary_page_checked` olarak işaretlendi; canlı sayfanın tamamının okunduğu iddia edilmedi. Portal URL’sindeki ayet, dönen gövdenin kapsamı ile aynı olmayabiliyor. Manifestte gerçekten incelenen ayetler ayrıca belirtilmiştir.

| Kontrol edilen kapsam | Birincil URL | Kontrolün sınırı |
|---|---|---|
| 2:1 | https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/8/1-5-ayet-tefsiri | Ayrık harflerin yorum çeşitliliği; URL’deki 1–5 aralığının tamamı tefsir kontrolü sayılmadı |
| 2:2–5 | https://kuran.diyanet.gov.tr/kuran?ayet=1&mode=kuran-meal&sure=2 | Metin ve meal karşılaştırması |
| 2:6 | https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/13/6-ayet-tefsiri | Küfür kavramı açıklaması |
| 2:7 | https://kuran.diyanet.gov.tr/tefsir/bakara-suresi/14/7-ayet-tefsiri | Mühürleme, tercih ve açık 4:155 atfı |
| 2:8 | https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/15/8-ayet-tefsiri | Beyan ve iç inanç ayrımı |
| 2:14–16 | https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/21/14-16-ayet-tefsiri | Şeytanlar ve karşılık anlamındaki istihza |
| 2:17–20 | https://kuran.diyanet.gov.tr/kuran?ayet=17&mode=tefsir&sure=2 | İki temsil ve yorum çeşitliliği |
| 2:23 | https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/30/23-ayet-tefsiri | Meydan okuma ve karşılaştırma atıfları |
| 10:38 | https://kuran.diyanet.gov.tr/tefsir/Y%C3%BBnus-suresi/1402/38-ayet-tefsiri | 2:23–24’e açık atıf |
| 2:26–27 | https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-25/diyanet-vakfi-meali-4 | Misal, fâsıklar ve bağlı nitelemeler |
| 2:30 | https://kuran.diyanet.gov.tr/tefsir/sure/2/ayet/30?kaynak=1 | Halife ve meleklerin sorusu |
| 2:31–34 | https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-30/diyanet-isleri-baskanligi-meali-1 | 31–33 öğretim açıklaması ve 34 metni/meali |
| 2:34 | https://kuran.diyanet.gov.tr/tefsir/maide-suresi/41/41-ayeti-tefsiri | **URL/gövde uyumsuzluğu:** sonuç başlığı ve gövdesi Bakara 34; 18:50 ve istisna tartışması burada görüldü |
| 7:23 | https://kuran.diyanet.gov.tr/kuran?ayet=23&mode=tefsir&sure=7 | Çiftin tövbe duası |
| 2:45–46, 48 | https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-38/diyanet-vakfi-meali-4 | Huşû ve şefaat; açık 20:109 atfı |
| 2:51–54 | https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-49/diyanet-isleri-baskanligi-meali-1 | Buzağı, öz zulüm, af ve tartışmalı tövbe ibaresi |
| 2:62 | https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BBresi-2/ayet-62/kuran-yolu-meali-5 | Şartlar ve farklı tefsir kapsamları |
| 5:69 | https://kuran.diyanet.gov.tr/tefsir/M%C3%A2ide-suresi/738/69-ayet-tefsiri | Açık 2:62 atfı |
| 2:65–66 | https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/72/65-66-ayet-tefsiri | Fiziksel/temsilî dönüşüm yorumlarının ayrılığı |
| 2:67 | https://kuran.diyanet.gov.tr/kuran?ayet=67&mode=tefsir&sure=2 | Kesme emri ve alay sorusu; tüm kıssa ayrı ayrı tefsir kontrolü sayılmadı |
| 2:74 | https://kuran.diyanet.gov.tr/tefsir/bakara-suresi/81/74-ayet-tefsiri | Taş benzetmesinin ahlâkî işlevi |

Kaynak URL’si eklemek ilişkiye uzman onayı veya `source_attributed` durumu vermez. Bu paketin 73 ilişkisinin tamamı `editorial_reasoned` kaldı. Beş bağlantıya kaynağın açıkça neyi karşılaştırdığına dair kısa özgün not eklendi; uzun tefsir metni kopyalanmadı. Elmalılı veya Ali Küçük kaynakları bu pakette incelendi diye gösterilmedi. Hadis bağlantısı eklenmedi.

## Açık yorum alanları ve yanlış bağ örnekleri

- 2:1 harflerinden gizli isim, tarih veya kesin önerme türetilmedi.
- 2:30’daki halife, tek bir modern siyasî yetki modeli olarak kodlanmadı.
- 2:34’ün istisnasından İblîs’in melek olduğu sonucu çıkarılmadı; 18:50 ayrı metinsel veri olarak karşılaştırıldı.
- 2:37’nin kelimeleri ile 7:23’ün duası birlikte incelenebilir; tam ve münhasır içerik özdeşliği iddia edilmedi.
- 2:54’teki tarihî ibarenin yorum ihtilâfı saklanmadı ve günümüze yönelik zarar talimatı üretilmedi.
- 2:62’nin topluluk listesi iman ve salih amel şartlarından koparılmadı; ihtilâflı kurtuluş yorumları otomatik sonuca dönüştürülmedi.
- 2:65’teki belirli tarihî alt grup günümüzde bir halkın, inancın veya soyun tamamıyla eşitlenmedi.
- 2:70’te aranan sığırı bulma bağlamındaki hidayet, 2:2’de kitabın rehberliğiyle aynı anlam diye birleştirilmedi.
- 2:72–73’te anlatı sırası ile olay zamanı ayrıldı; öldürülen kişi, katil veya kullanılan uzuv için isim uydurulmadı.

Analitik paket, aynı harflerin veya dil kalıplarının görülmesinin anlam eşitliği olmadığını doğrudan gösterir. İki Arapça dayanağın yan yana gelmesi bir inceleme sorusu sağlar; tefsir sonucunu tek başına doğrulamaz.

## Doğrulama

`compileMeaning` ve `compileSurahStudies`, diğer mevcut paketlerle birlikte yalnız bellek içinde çalıştırıldı; ortak derlenmiş veri dosyaları yazılmadı. Bütün önerme/nitelik ve analitik ibareleri özgün ayet üzerinde eşleşti. İlişki uçları, aile üyelikleri, inceleme önerme kimlikleri ve kaynak durumları geçti. 74 ayrı inceleme kaydının her birinde gerçek kanonik önerme kimliği bulunuyor.

Son kontrolde Arapça kaynak hash’i: `ec9057e1788618c66ba28918f62900365aceee0bb1b01c802086961612beeba2`.

Bu ilk paket kaynak kapsamını, editoryal inceleme kapsamını ve uzman onayını ayrı tutar. Yeni tefsir karşılaştırmaları, uzman itirazları ve daha ince önerme ayrımları aynı ayet kimlikleri üzerinden sonraki sürümlerde eklenebilir.

Açık Mûsâ referentlerinin rol kimliği `moses` altında tutarlılaştırıldı; Arapça ibare ve önerme kimlikleri korunmuştur. Bu bir ortak kelime veya belirsiz zamir birleştirme kuralı değildir.

- `s002a-051-forty.patient`: `musa` → `moses`
- `s002a-060-water-request.actor`: `musa` → `moses`
- `s002a-061-exchange-question.actor`: `musa` → `moses`
- `s002a-067-refuge.actor`: `musa` → `moses`
- `s002a-060-strike-command.actor`: `musa` → `moses`
