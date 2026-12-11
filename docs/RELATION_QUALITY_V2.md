# Ayet ilişkilerinin faydası — ikinci sürüm kalite incelemesi

**Tarih:** 10 Aralık 2026  
**İncelenen başlangıç:** `7282c5af6b748519012ce711571bfba4425c57d4`  
**Kapsam:** Yerel Kur’an korpusu, kayıtlı ilişki seçkisi, graf motoru ve arayüz. Bu belge ilişki üretiminin araştırma faydasını değerlendirir; dinî hüküm veya genel ilmî doğruluk puanı vermez.

## 1. Kullanıcı geri bildiriminin somut nedeni

İlk sürümde kaynaklı ilişkiler öne alınsa da sonraki sıralama doğrudan sayısal sözcük puanına bakıyordu. Editoryal olarak seçilmiş konu ilişkilerinin puanı sıfırdı. Böylece otomatik adaylar altı komşulu mobil haritayı doldurup daha anlamlı seçilmiş ilişkileri görünmez kılıyordu.

Ayrıca Türkçe ve Arapça sözcükler tek torbada toplanıyordu. Aynı hitap iki dilde bulunduğunda iki bağımsız içerik işareti gibi ağırlık kazanabiliyordu. Yaygın hitaplar, bağlaçlar, cümle kapanışları ve sıfat kalıpları ayetin araştırılan konusunun önüne geçiyordu.

### Aynı altı komşu sınırında gözlenen örnekler

| Merkez | İlk sürümdeki sorun | Motorun ikinci turunda gözlenen değişim |
| --- | --- | --- |
| En‘âm 6:82 | Lokman 31:13 yanında genel iman hitapları beş yeri dolduruyordu. | Kaynaklı 31:13 korunuyor; zayıf genel hitap adayları temizlendi. |
| Hucurât 49:6 | 17:36 görünmüyor; 8:27, 61:2 gibi ortak hitaplı ayetler geliyordu. | Bilgiye dayanma açısından seçilmiş 17:36 görünür. |
| İnşirâh 94:5 | 94:6 görünmüyor; “elbette/vardır” ortaklığı 9:63 ve 79:26’yı getiriyordu. | 94:6, konu ve ifade tekrarı kayıtlarıyla önde. |
| Nisâ 4:135 | 5:8 ve 16:90 yerine genel hitap ve ayet kapanışları geliyordu. | Şahitlik ve adalet için seçilmiş 5:8 ve 16:90 önde. |
| Bakara 2:183 | Oruç pasajındaki 2:185 yerine ortak yükümlülük formülü baskındı. | 2:185 görünür; ortak formül bir hüküm eşitliği diye sunulmuyor. |
| Bakara 2:45 | Aynı yardım isteme ifadesini taşıyan 2:153 görünmüyordu. | 2:153 konu ve ortak ifade kaydıyla korunuyor. |
| Zümer 39:53 | 4:110 görünmüyor; genel bağışlama kapanışları baskındı. | 4:110 ve belirgin ümit ifadesini paylaşan 12:87 önde. |
| Bakara 2:261 | 57:18 görünmüyor; “dilediğine/verir/bilendir” ortaklığı baskındı. | 57:18 ve infak pasajından 2:262 görünür. |

Bu tablo, **Diyanet verisi birleştirilmeden önceki çekirdek motor ön ölçümüdür**. Sekiz örnekteki iyileşme bütün korpus için ölçülmüş doğruluk oranı değildir. Son yayın kabulü, yeni kaynak verisi birleştirildikten sonra tekrar yapılmalıdır.

## 2. Birbirini tamamlayan iki inceleme biçimi

### Tefsirden gelen ilişkiler

Bir müfessirin gerçekten kurduğu bağı, o esere ve pasajına atfetmek gerekir.

| İlişki | Gösterilecek bilgi | Kaçınılacak genelleme |
| --- | --- | --- |
| Açık ayet atfı | Atıf yapan ayet/pasaj, hedef ayet/pasaj, müellif/eser, URL ve konum | Her atfı “bu ayeti açıklar” diye adlandırmak |
| Ayetle açıklama | Kaynağın hangi ifade için diğer ayete başvurduğu | Açıklamayı kelimenin bütün kullanımlarına yaymak |
| Aynı tefsir pasajı | Pasajın kapsadığı ayet aralığı | Aralıktaki her ayeti her hedef ayete bağlamak |
| Görüş veya yorum | Yorumu söyleyen kaynak ve görüş kapsamı | Kaynağa ait yorumu bütün yorum geleneklerinin ortak hükmü saymak |

Örneğin Diyanet’te 5:8 tefsirinin 4:58 ve 16:90’a açık atıfları bir kaynak kaydı oluşturabilir. Buna karşılık 49:6 ile 17:36’nın konu bakımından birlikte okunabilmesi, bu çiftin Diyanet tarafından açıkça bağlandığını göstermeye yetmez.

**Yön:** Bir tefsir sayfasının başka bir ayete atfı yönlüdür. Graf keşif için iki yönde gezilebilir; atfın özgün yönü kanıt kaydında korunmalıdır.

### Analitik ilişkiler

Analitik bir ilişkinin faydası, karşılaştırılan özelliği açıkça söylemesinden gelir.

| Tür | Örnek inceleme | Statü |
| --- | --- | --- |
| Konu karşılaştırması | 4:135 ile 5:8’de yakınlık ve düşmanlığın adalete etkisi | Gerekçeli editoryal öneri |
| İfade ortaklığı | 2:45 ile 2:153’te yardım isteme ifadesi | Metin üzerinde gözlem; tefsir atfı değildir |
| İfade tekrarı | 55:13’ün sûre içindeki tekrarları | Tekrar grubu; ayrı anlam delilleri toplamı değildir |
| Yakın bağlam | 2:184’ün öncesi ve sonrası | Metin sırasına ait yapısal bilgi |
| Karşılaştırmalı anlatım | 2:264 ve 2:265’teki iki benzetme | Farklılıkları gösteren editoryal karşılaştırma |
| Kıssa paraleli | 20:10, 27:7 ve 28:29’daki ateşin görülmesi | Sahne ayrıntılarıyla gerekçelenmiş okuma önerisi |
| Sözcük örtüşmesi | Ayırt edici sözcüklerin ortak bulunması | Kullanıcının ayrıca açtığı keşif adayı |

Aynı kişi adının geçmesi, aynı kıssa sahnesini kanıtlamaz. Aynı kelimenin geçmesi, aynı anlamı veya hükmü kanıtlamaz. Bir grafik yolunun bulunması da yolun başı ve sonu için yeni bir tefsir sonucu üretmez.

## 3. Sıralama ve gösterim için kabul kuralları

1. Kaynaklı atıflar ve somut gerekçeli editoryal karşılaştırmalar, otomatik sözcük adaylarının altında kaybolmaz.
2. Az sayıda açıklanabilir bağlantı yeterlidir. Harita sırf dolu görünsün diye düşük nitelikli adaylarla tamamlanmaz.
3. Genel hitap, bağlaç, ayet kapanışı veya gök/yer gibi çok yaygın bir ikili tek başına güçlü analitik bağlantı sayılmaz.
4. Türkçe ve Arapça eşleşmeler ayrı kanıt yüzeyleridir; aynı işaret iki bağımsız anlam delili gibi toplanmaz.
5. Kaynak dosyasındaki besmele ön ekleri yapay ayet benzerliği üretmez.
6. Tefsir ve analitik görünüm açıkça ayrılır. Kaynak türü, ilişki türü ve yorum statüsü birbirine karıştırılmaz.
7. Aynı ayet çiftinde birden fazla kayıt tutulabilir. Graf bir çift için tek çizgi çizebilir; ayrıntıda bütün kaynak ve analiz kayıtları görünür.
8. Çizgi seçilmeden de kısa gerekçe okunabilir olmalıdır. Yalnız sûre/ayet numaralarının çevresinde eşit uzaklıklı bir halka yeterli açıklama sağlamaz.
9. Bağlantı sayısı ile komşu ayet sayısı ayrı adlandırılır. Çok kenar bulunması ayetin önem sırası veya ilmî doğruluk puanı değildir.
10. Tekrarlar bir grup halinde incelenebilir. Aynı Arapça ifadenin tekrarları, mealdeki küçük yazım farkları yüzünden rastgele sıraya sokulmaz.

## 4. Kabul örnekleri

[relation-quality-v2.json](../tests/fixtures/relation-quality-v2.json) dosyasında **15 araştırma örneği** bulunur. Her örnek merkez ayeti, inceleme merceğini, görünmesi beklenen ilişkileri ve kaçınılacak yanlış baskınlığı belirtir.

Örnekler yalnız olumlu eşleşme aramaz; kaynak atfı olmadan tefsir rozeti vermeme, besmeleden sahte bağlantı üretmeme ve bağlamı açıklama hükmüne dönüştürmeme gibi olumsuz kontroller de içerir. Dosya bir kabul fikstürüdür; bütün satırların otomatik olarak geçtiğini iddia etmez.

## 5. Kullanıcıya araştırma yönü veren rehberler

[research-paths-v2.json](../data/research-paths-v2.json) dosyasında **10 editoryal rehber, 48 okuma adımı** vardır. Her rehberde bir araştırma sorusu, kısa amaç, seçilen ayetler ve her adımın gerekçesi bulunur. Bütün ayet kimlikleri yerel korpusta doğrulandı.

- Zulüm ifadesini bağlamıyla inceleme
- Oruç pasajını bütün olarak okuma
- Haberi duymaktan aktarmaya
- Adaletin farklı sınanmaları
- İnfakın miktarı ve niteliği
- Sabır ve namazdan imtihan pasajına
- Bağışlanma ümidi ve dönüş
- Duanın hitabı ve üslubu
- Kolaylık ifadesinin sûre içindeki yeri
- Bir kıssa sahnesinin üç anlatımı

Rehberdeki sıranın kendisi kaynak iddiası değildir. Ardışık adımlar otomatik graf kenarına dönüşmez. Yakın bağlamı okuma ve iki adımı karşılaştırma eylemleri, rehberi statik bir öneri listesinden araştırma aracına dönüştürür.

## 6. Kanonik veriyle son kontrol

İkinci ölçüm, yeni kayıtları bellekte eklemek yerine doğrudan yayıma hazırlanmış **115 ilişkili kanonik veri** üzerinde yapıldı: 52 kaynak atıflı, 63 inceleme adayı; bunların 48'i Diyanet kaydıdır.

- **15/15** fikstürün otomatik sınanabilen komşu, sıra, filtre, statü ve metin bütünlüğü koşulları geçti. UI gruplama ve ilmî onay bu sayının kapsamında değildir.
- Uygulamanın **otomatik metin ilişkileri kapalı** varsayılanında ilk sekiz çekirdek örnek ayrıca ölçüldü. Ölçüt, önceden seçilmiş kaynak/editoryal eşlerin ilk altı komşu içinde bulunmasıydı.
- Kaydedilmiş v1 sonuçlarında bu koşulu **1/8**, yeni varsayılanda **8/8** örnek karşılıyor. **7 örnek iyileşti, 1 örnekte mevcut başarı korundu; gerileme yok.** Bu küçük kabul kümesinin sonucu, bütün korpusun doğruluk oranı diye sunulmaz.
- 6:82, 3:102, 2:184, 49:6, 94:5, 2:264 ve 20:10 varsayılan odakları ayrıca kaydedildi. Aralık temsilcisi olan 2:184 kaydında 2:183–184 kaynak kapsamı; 3:102–64:16 kaydında Kur’an Yolu'nun yorum tercihi açıklaması korunuyor.

Tekrarlanabilir ayrıntılar, kullanılan dosyaların SHA-256 özetleri ve bütün sonuçlar: [quality-v2-results.json](quality-v2-results.json).

## 7. Doğrulamanın sınırı

Bu sürüm için anlamlı kalite kazanımı: gerekçesi görünür bağlantılar, açık kaynak atıfları, daha az genel sözcük gürültüsü ve belirli sorulara yön veren inceleme yollarıdır. Bütün Kur’an için tamamlanmış ontoloji, kök çözümleyici, evrensel tefsir ilişkisi ağı veya uzman onayı tamamlanmış korpus iddiası yapılmaz.

