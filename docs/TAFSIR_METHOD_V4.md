# V4: Ayeti bağlamıyla okuyan araştırma grafı

## Temel karar

Grafın işi, iki ayette benzer kelimeler bulmaktan önce **birlikte okumanın ne
kazandırdığını ve nerede durması gerektiğini göstermek**. Bir ilişki şu dört
soruya cevap vermelidir: Hangi ifade inceleniyor? Diğer ayet hangi yönden
yardımcı oluyor? Bağlamlar nerede ayrılıyor? Bu bağın dayanağı kim veya hangi
metin?

Tüm Kur’an’ın analiz envanterine alınması ile bütün ayetlerin tefsirinin
tamamlanması ayrı şeylerdir. QAC kelime/fiil çözümlemesi veya Qurana zamir
anotasyonu, belirli dil bulgularıdır. Bir ayette fiil çerçevesi bulunması o
ayetin bütün anlamını, muhatabını, hükmünü ve tefsir ihtilaflarını çözmez.

## Dört bilgi düzeyi

| Düzey | Ne içerir? | Ne iddia etmez? |
| --- | --- | --- |
| Asıl metin | Değişmez Arapça ayet, sûre/ayet kimliği, kaynak özeti | Türkçe etiketin Arapça metnin yerini aldığı |
| Dil bulgusu | Kelime, kök, lemma, biçimbilim, işaretli fiil ve kaynaklı zamir göndergesi | Bütün anlamın çözüldüğü veya her kökün aynı anlamı taşıdığı |
| Anlam incelemesi | Yapılandırılmış kısmi taslak, açık roller, bilinmeyenler, koşullar | Dil adayının doğrulanmış tefsir olduğu |
| Kaynaklı tefsir bağlantısı | Belirli bir eserin açık ayet/pasaj başvurusu ve kısa özgün açıklama | Bütün müfessirlerin aynı görüşte olduğu veya uygulamanın fetva verdiği |

Türkçe meal okuma yardımıdır. Bir anlam kenarı üretmek için Türkçe mealde
ortak sözcük aranıp bu sonuç Arapça kaynaklı tefsir diye sunulmaz. Arapça arama
için kullanılan normalizasyon da asıl metni ve UTF-16 kanıt konumlarını
değiştirmez.

## İlişki türlerinin kullanımı

| İnceleme türü | Gerekli dayanak | Kaçınılan çıkarım |
| --- | --- | --- |
| Ayeti ayetle açıklama | Kaynakta açık başvuru veya açık metinsel açıklama | Her ortak kelimeyi açıklama sayma |
| Kapsam ve kayıt | İlgili sıfat, şart, muhatap ve bağlamın gösterilmesi | Otomatik umum-husus veya mutlak-mukayyed hükmü |
| İstisnanın kapsamı | İstisnanın önceki ifadeyle bağının ve yorum farkının kaydı | İstisnayı bütün önceki hükümlere tek biçimde uygulama |
| Bağlam farkı | Aynı ifadenin farklı işlevlerini açıklayan kaynak | Kök veya lemma ortaklığını eşanlamlılık sayma |
| Kıssa ve anlatı | Aynı kişi, olay çevresi, sahne veya kaynakça gösterilmiş pasaj | Bir kişinin bütün olaylarını tek olay sayma |
| Amaç ve sonuç | Amaç ifadesi veya anlatıda sonradan yapılan açıklama | Önceki-sonraki her ayeti nedensellik sayma |
| İlke ve örnek | Kaynağın bir örneği veya uygulama alanını göstermesi | Bir bağlamın hukukî ayrıntısını başka bağlama taşıma |
| Açık kaynak atfı | Eser, ayet/pasaj aralığı, URL ve gerekçe | Atfı anlam eşitliği veya dinî hüküm kabulü sayma |

Bu türler okuma rehberinin editoryal etiketleridir. `formalUsulClaim:false`
ve `automaticLegalInference:false`, etiketlerin kendiliğinden bağlayıcı bir
usul veya fıkıh hükmüne dönüşmesini önler. Nesih gibi ayrıca uzman görüşü,
kronoloji ve delil değerlendirmesi gerektiren sonuçlar otomatik üretilmez.

## Mevcut yaklaşımın tefsir yönünden eleştirisi

**Aynı yüklem ve nesne, aynı anlam değildir.** V3'teki yapısal eşleşme yararlı
bir tarama adımıdır; tek başına tefsir bağı kurmaya yetmez. Âl-i İmrân 3:7
tefsiri, Hûd 11:1 ve Zümer 39:23'teki benzer nitelemelerin bağlamlarını açıkça
ayırır. Bu nedenle 3:7 ↔ 39:23 bağlantısı özellikle **bağlam farkı** olarak
korunur. [Kur’an Yolu, Âl-i İmrân 7](https://kuran.diyanet.gov.tr/tefsir/%C3%82l-i%20%C4%B0mr%C3%A2n-suresi/300/7-ayet-tefsiri)

**Ayet numarası her zaman tamamlanmış söylem sınırı değildir.** Zamir, şart,
istisna, alıntı veya açıklama sonraki ayette devam edebilir. Örneğin Bakara
183–185 için kaynak, birbirini tamamlayan bir açıklama düzeni kurar. Bağımsız
ayet düğümleri korunurken pasaj birimi ayrıca gösterilmelidir.
[Kur’an Yolu, Bakara 185](https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/192/185-ayet-tefsiri)

**İstisnanın bulunması ile kapsamının çözülmesi ayrı işlerdir.** Nûr 4–5
bağlantısında kaynak, tövbenin tanıklığa etkisi hakkında farklı yorumları
aktarır. Graf bu farkı saklar; yalnız istisna edatına bakarak tek sonuç üretmez.
[Kur’an Yolu, Nûr 5](https://kuran.diyanet.gov.tr/tefsir/N%C3%BBr-suresi/2796/5-ayet-tefsiri)

**Aktarılan söz ve gerçeklik iddiası karıştırılmaz.** Bir kıssadaki kişinin
iddiasını, anlatıcının onayı veya Allah'a ait doğrudan bildirim haline getirmek
yanlıştır. Emir, yasak, soru, dua, şartlı vaat ve haber birbirinden ayrılır.
Olumlu-olumsuz işaretler de tek başına iki ayetin çeliştiğini göstermez; özne,
kapsam, zaman, şart ve konuşmacı ayrıca değerlendirilir.

**Çözümlenmeyen rol boş bırakılır.** Kur’an’da Allah'tan çok söz edilmesi,
her belirsiz öznenin Allah diye doldurulmasını haklı kılmaz. Zamir veri
setindeki bir gönderge de kendi kaynağı ve belirsizliğiyle gösterilir;
özgün ayetin açık isim vermesiyle aynı kanıt düzeyi değildir.

**İlişki sayısı kalite ölçüsü değildir.** Yaygın kavramlar üzerinden binlerce
kenar üretmek, okurun ayeti anlamasını kolaylaştırmayabilir. Önce açık tefsir
dayanağı; ardından pasaj bağlamı ve sınırlı sayıda açıklanabilir analiz adayı
sunulur. Başka bağlantılar gerektiğinde açılır.

## Seçili kaynaklı örnekler

`data/tafsir-insights-v4.json`, 20 okuma örneğini içerir: 19'u kaynakta bulunan
ayet/pasaj başvurusuna dayanır; duvarın amacı örneği, kaynakta ele alınan
kıssadan uygulamanın kurduğu açıkça **editoryal** bir karşılaştırmadır.
Her kayıtta eser, belge, bağlantı, kapsam, özgün kısa gerekçe ve iki asıl
Arapça okuma dayanağı bulunur. Aşağıdaki uçlar temsil ayetleridir; ayrıntılı
pasaj sınırları JSON kaydında ayrıca korunur.

| Uçlar | Okuma kazancı |
| --- | --- |
| 6:82 → 31:13 | Zulüm ifadesinin bu bağlamdaki açıklaması |
| 2:184 → 2:185 | Sayılı günlerden Ramazan ve kolaylık açıklamasına |
| 3:102 → 64:16 | Bağlamları koruyarak okuma; otomatik nesih üretmeme |
| 5:8 → 4:58 | Şahitlik ve hüküm verme alanlarında adalet |
| 2:197 → 2:237 | Takvânın bağışlama ve feragat örneği |
| 63:10 → 23:99–100 | İyiliği erteleme ve geri dönüş isteği |
| 50:12 → 10:71–74 | Nûh kavmi anışından anlatı bağlamına |
| 50:14 → 26:176–177 | Eyke halkı anışından anlatı bağlamına |
| 3:7 → 39:23 | Aynı kelimenin farklı anlam işlevlerini ayırma |
| 3:7 → 11:1 | Kitabın bütününe ilişkin niteleme ile yerel ayrımı ayırma |
| 4:129 → 4:3 | Adaletin konu ve koşullarını birlikte okuma |
| 4:43 → 5:6 | Temizlenme hükümlerinde koşullar ve yorum farkı |
| 12:100 → 12:4 | Kıssanın sonunun başlangıçtaki rüyaya dönmesi |
| 28:29 → 20:9–10 | Aynı ateş sahnesinin iki anlatımı |
| 28:30–32 → 27:7–12 | Görev, mucize ve güvence bağlamı |
| 24:4 → 24:5 | İstisna kapsamındaki yorum farkını görünür tutma |
| 5:1 → 5:3 | Önceden işaret edilen sınırlamanın açıklanması |
| 5:3 → 6:145 | İfadenin diğer ayette taşıdığı açık kayıt |
| 18:77 → 18:82 | Duvarın onarılması ile açıklanan amaç; editoryal karşılaştırma |
| 3:159 → 42:38 | Olay bağlamındaki danışma ile toplumun danışma niteliği |

Önceki 48 Diyanet atfı da korunur. Bunların kaynak statüsü değiştirilmez;
yeniden kullanılmaları, her birinin bu tur yeniden tarandığı anlamına gelmez.
26 belgenin 17'si bu tur indekslenmiş resmî kaynak metninden denetlenmiştir.
`recheckedInV4` ve `verificationOrigin`, eski denetim ile yeni araştırmayı
ayırır.

## Bütün Kur’an için kapsam

Diyanet'in [tefsir kataloğu](https://kuran.diyanet.gov.tr/tefsir), 114 sûreyi
listeler. Sûre sayfalarında tefsir birimleri ayet aralıklarıyla verilir;
[Bakara](https://kuran.diyanet.gov.tr/tefsir/sure/2?kaynak=1),
[En‘âm](https://kuran.diyanet.gov.tr/tefsir/sure/6?kaynak=1),
[Kehf](https://kuran.diyanet.gov.tr/tefsir/sure/18?kaynak=1),
[Nûr](https://kuran.diyanet.gov.tr/tefsir/sure/24?kaynak=1),
[Neml](https://kuran.diyanet.gov.tr/tefsir/sure/27) ve
[Kasas](https://kuran.diyanet.gov.tr/tefsir/sure/28) örnekleri bu tur denetlendi.
Bu, tüm Kur’an için kaynak erişim yoludur; 114 sûrenin bütün tefsir birimlerinin
yerel veriye aktarıldığı iddiası değildir.

Tam korpus analizi, her ayeti eksiksiz envantere almak; kullanılabilen dil
anotasyonlarını, pasaj bağlamını ve çözümlenmeyen noktaları görünür kılmaktır.
Fiilsiz ayet veya yalnız dil bulgusu bulunan ayet başarısızlık diye gizlenmez.
Kısmi editoryal anlam kayıtları ve seçili tefsir başvuruları bu geniş envantere
ayrı kanıt düzeyi olarak eklenir.

## Kanıt ve kaynak doğrulaması

1. Kaynak ve hedef ayetler mevcut Arapça korpusta bulunmalıdır. Pasaj aralığının
   bütün kimlikleri geçerli, temsil ayeti de bu aralık içinde olmalıdır.
2. Arapça dayanak metni orijinal ayetin UTF-16 aralığıyla birebir eşleşmelidir.
   Bu dosyadaki tam ayet dayanakları `reading_anchor` olarak işaretlidir;
   tüm ayet tek anlam üçlüsü ilan edilmez.
3. Kaynaklı statü için eser ve belge kimliği, URL, kontrol düzeyi ve açık
   başvuru dayanağı birlikte bulunmalıdır. Eksik kaynak, yalnız bir URL
   eklenerek doğrulanmış sayılmaz.
4. `sourceSupportsRelation:false` kayıtları, resmî kaynak bağlantısı
   görünse dahi editoryal analiz katmanında kalır.
5. Pasaj başvurusu bütün kaynak-hedef ayet çiftlerine açılmaz. Örneğin
   28:30–32 ile 27:7–12 arasında 18 ayrı tefsir hükmü üretilmez.
6. Bir yorumun kaynakta bulunması ile bütün müfessirlerce kabul edilmesi
   ayrılır. Görüş farkı varsa `interpretiveDisagreement` kaydında tutulur.

Bu tur bazı doğrudan sayfa açılışları yalnız Diyanet portal kabuğunu döndürdü.
Bu nedenle denetim seviyesi `indexed_primary_page_checked` olarak kaydedilir;
canlı sayfanın tamamının okunup güncellendiği söylenmez. Tefsir uzun metni veya
doğrudan alıntısı uygulamaya taşınmaz. Künye, URL ve kısa özgün açıklama
kullanılır. Tam eserlerin yeniden yayım hakkı doğrulanmış sayılmaz.

QAC, Qurana veya başka dil kaynakları eklendiğinde yazar, kaynak sürümü,
edinim adresi, özgün lisans ve türetilmiş dosyanın lisans koşulları kendi
bildirimlerinde korunmalıdır. Bir veri setinin lisansı, Diyanet tefsirine veya
Tanzil Arapça metnine kendiliğinden uygulanmaz.

## Kaynak anotasyonlarını eleştirel kullanma

Kaynak dosyasıyla birebir eşleşmek, anotasyonun dil bakımından doğru olduğunu
kanıtlamaz. V4 denetiminde bir QAC fiil çözümlemesi ve üç QurAna zamir
göndergesi için somut uyuşmazlık kaydı açıldı. Bunlar
`data/semantic-source-issues.json` içinde kaynak adresi ve gerekçesiyle
korunur; ham dosyalar değiştirilmez. Tartışmalı kayıtlardan yeni rol veya
ayet bağlantısı üretilmez, kullanıcıya inceleme notu gösterilir.

Örneğin [Bakara 2:186, kelime 11'in QAC sayfası](https://corpus.quran.com/wordmorphology.jsp?location=(2:186:11)),
fiili ikil emir diye etiketlerken aynı sayfadaki düzeltme yorumu üçüncü tekil
tamamlanmış fiil çözümlemesini önerir. Uygulama birini kesin doğru ilan ederek
ham kaynağın üzerine yazmaz. Tartışmalı çekim için kip ve roller çözümsüz
bırakılır. Yûsuf 12:37'deki üç gönderge uyuşmazlığının asıl kayıtları ise
[sabit sürümlü QurAna XML dosyasında](https://github.com/karimouda/qurananalysis/blob/0911a9fc213eb1ba2681a95394be67c1ed116e56/data/quran-pron/pronxml-12.xml)
izlenebilir.

Ayrıca bir özne ekinin nesneye dönüşmesi önlenmelidir. `يُؤْمِنُونَ`
biçimindeki çoğul özne eki, `رَزَقْنَٰهُمْ` içindeki ayrı özne ve nesne ekleri,
ikil çekimler, edilgen çatı ve olumsuzluğun kendi cümlesindeki kapsamı ayrı
kontrol edilir. Bu kontroller, bütün Kur’an'ın tefsirini onaylayan bir test
yerine geçmez; somut dil hatalarının yeniden üretilmesini engeller.

`tests/atlas-scholarly.test.mjs`, aynı kelimeyi eş anlam saymama, yorum farkını
koruma, pasaj atfını bütün ayet çiftlerine açmama, kişisel/analitik incelemeyi
kaynaklı tefsire yükseltmeme ve tartışmalı kaynak kaydını bağ üretiminden
ayırma sınırlarını gerçek veri üzerinde denetler.

## Kullanıcıya sunum

Varsayılan görünüm bir ayetin Arapçası ve kısa okuma sorusuyla başlar.
Önerilen ilişkinin hemen yanında **neden birlikte okunacağı**, **hangi
bağlam farkının korunduğu** ve **hangi kaynağın ne söylediği** yer alır.
Kullanıcı iki ayetin Arapça dayanağını ve pasajlarını birlikte açabilir.

`reasonTr` ve `differenceTr`, karşılaştırılan ayetlerin somut içeriğini söyler;
genel yöntem sınırlamaları `scopeNoteTr` alanında tutulur. Örneğin 3:7 ile
39:23 kartında, anlamın açıklığı/yoruma açıklığı ile kitabın iç uyumu arasındaki
ayrım doğrudan görünür. Yorum ihtilafı varsa ayrıca kendi kısa açıklamasıyla
sunulur.

“Tefsir dayanağı”, “Anlam ve dil incelemesi” ve “Birlikte okuma” katmanları
ayrı adlandırılır. QAC fiil bulgusu, morfoloji kaydı veya zamir eşleştirmesi
“ayet çözüldü” sayacı oluşturmaz. Arka planda RDF/OWL/SHACL bulunması da tek
başına ilmî doğrulama anlamına gelmez.
