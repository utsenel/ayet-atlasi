# V5 — Anlamdan bağ kurma yöntemi

Kullanıcı değerlendirmesi: V4’te aynı fiil, kavram veya rol çevresinde oluşan ilişkiler, ayetin kurduğu anlamı yeterince açıklamıyordu. V5’in çalışma birimi bir kelime veya ayetin genel konusu değil, **Arapça bir ibareye bağlı sınırlı önerme** oldu. İlişki de iki önermenin birlikte okunmasının somut kazancını açıklayan ayrı bir kayıt olarak kuruldu.

Bu dosya uygulamanın editoryal yöntemini açıklar. Bağımsız ilahiyat uzmanı veya ilmî kurul onayı verilmiş değildir. Dil verileri, kaynakta açık bulunan ayet atıfları ve uygulamanın editoryal yorumu ayrı statülerde korunur.

## 1. Bir ayetin içinde birden çok yargı olabilir

Bir ayeti tek anahtar kelimeye veya tek özne–yüklem–nesne satırına sıkıştırmak anlamı kaybettirir. Örneğin Bakara 185’te ramazan, oruç, hastalık/yolculuk, kolaylık ve şükür farklı yargılardır. V5 bunları yalnız ilgili ibarenin kapsamıyla kaydeder.

Her önerme şunları içerir:

- Ayet kimliği, değiştirilmemiş Arapça ibare ve UTF-16 konumu.
- Türkçe anlam cümlesi; özne, yüklem, ilgili varlık ve söyleyen.
- Olumlama/olumsuzlama ve emir, yasak, haber, soru, aktarılan söz gibi yargı biçimi.
- Varsa şart, istisna/sınır, maksat ve sonuç; her birinin ayrıca Arapça dayanağı.
- Başka bir ayetten çözümlenen bağlamın açık kimliği.
- İfadenin ne söylediği kadar hangi genellemeyi taşımadığı.

**Örneğin kurban:** Hac 37’de et ve kanın Allah’a ulaşmaması ile takvânın ulaşması ayrı önermelerdir. Olumsuz ve olumlu içerik tek `positive` kayıtta birleştirilmez. Aynı ilke oruçta kolaylık/zorluk ve tüketimde yeme–içme/israf ayrımlarına uygulanır.

Özne/nesne etiketleri ayetin gramer çözümlemesinin yerine geçen kesin i‘rab iddiaları değildir. Pasajdan belirlenen katılımcı `editorial_context` olarak işaretlenir. Bilinmeyen kişi kimliği, bir kıssadaki adlandırılmamış oğul veya belirlenmemiş tarih tahminle doldurulmaz.

## 2. İlişkinin dört zorunlu açıklaması

| Alan | Cevapladığı soru |
| --- | --- |
| Gerekçe | İki önerme arasında hangi anlam bağı var? |
| Birlikte okuma kazancı | İkinci ayet, ilkini incelerken neyi görünür kılıyor? |
| Fark | Söyleyen, eylem, muhatap, şart veya anlatı rolü nasıl farklı? |
| Kapsam | Bu okumadan hangi ilave hüküm kendiliğinden çıkmaz? |

Aynı konu başlığı, aynı fiil veya ortak özne otomatik bağ oluşturmaz. “İkisi de ibadetle ilgili” gibi bir gerekçe yeterli değildir. İnceleme ailesi yalnız araştırma sorusunu düzenler; ontolojik üst sınıftan bütün üyelere teolojik veya hukukî sonuç yayılmaz.

İlişki türleri farklı okuma işlevlerini ayırır: açıklama, ayrıntılandırma, şartla okuma, örnek, dayanak, tamamlayıcı yön, karşıtlık, kıssanın sonraki açıklaması, araç–amaç, metinde kurulmuş sebep–sonuç, ilke–uygulama ve yeniden ifade. Bu etiketler editoryal sınıflardır; `specified_by` teknik anlamda tahsis hükmü, `conditioned_by` de tek başına bir usul kararı değildir.

**Sıra ile sebep ayrıdır.** Bir cümlenin sonra gelmesi, ilk cümlenin mantıksal sonucu veya nedensel etkisi olduğu anlamına gelmez. Bu incelemede Necm 40–41 bağı otomatik sebep–sonuç şeklinden tamamlayıcı hesap anlatımı biçimine çevrildi.

## 3. Tefsir atfının sınırı

Bir ilişkinin yanında Diyanet URL’si bulunması, o ilişkinin Diyanet tarafından kurulduğu anlamına gelmez. `source_attributed` statüsü için mevcut denetlenmiş belge, kaynak kimliği, aynı ayet çifti ve açık ilişkilendirme kaydı birlikte eşleşmelidir. Belgeye erişim, kaynağın biçimsel ilişki türünü onayladığı şeklinde sunulmaz.

Üç örnek:

- [En‘âm 82 tefsiri](https://kuran.diyanet.gov.tr/kuran?ayet=82&mode=tefsir&sure=6), Hz. Peygamber’in açıklamasını aktararak zulüm ifadesini [Lokmân 13](https://kuran.diyanet.gov.tr/kuran?ayet=13&mode=tefsir&sure=31) bağlamıyla okur. Bu, yalnız iki ayette aynı kelime bulunduğu için kurulmuş bir bağ değildir. En‘âm pasajındaki söyleyen değerlendirmesi ayrıca korunur.
- [Yûsuf 100 tefsiri](https://kuran.diyanet.gov.tr/tefsir/Y%C3%BBsuf-suresi/1696/100-ayet-tefsiri), 4. ayeti açıkça anar. Rüya ile gerçekleşme ilişkisi kurulurken yere kapanmanın saygı selamı veya Allah’a şükür olarak yorumlanması farkı silinmez.
- [Bakara 185 tefsiri](https://kuran.diyanet.gov.tr/tefsir/Bakara-suresi/192/185-ayet-tefsiri) önceki oruç pasajının ayrıntılarını tamamlar. “Sayılı günler” 184. ayette olduğu için önerme doğru ayete sabitlenir; pasaj referansı 183. ayetin her ifadesine çoğaltılmaz.

Diyanet’in bazı canlı adresleri bu çalışmada yalnız portal kabuğu döndürdü; indekslenmiş birincil metin ve önceki kayıtlı belge kontrolü kullanıldı. `indexed_primary_page_checked`, bugün canlı sayfanın bütün içeriğinin doğrulandığı anlamına gelmez. Kur’an Yolu’nun tam metni kopyalanmadı; özgün kısa kaynak özetleri ve bağlantılar kullanıldı.

## 4. Karşı örneklerle sınama

Zayıf ilişkileri yalnız olumlu örneklerle değerlendirmek yeterli olmaz. Her içerik paketi, yüzey benzerliğinin yanıltıcı olabileceği ayet çiftleri taşır. Örneğin:

- Mâûn 4 tek başına bütün namaz kılanları mahkûm eden bir önerme olamaz; 5–7’deki nitelemeler korunur.
- Bakara 187’deki oruç ve Meryem 26’daki konuşmama adağı, ortak kelimeden hareketle aynı uygulama yapılamaz.
- Hac 37’de kurbanın kanının Allah’a ulaşmaması ile Mâide 3’te yiyecek yasağı, aynı kan kelimesinden tek hukukî hüküm oluşturmaz.
- Aynı “araştırma” fiili, haber değerlendirme ile seferde karşılaşılan kimse hakkında karar vermenin bütün şartlarını özdeşleştirmez.

Bu örnekler **bütün zamanlar için ayet çifti yasağı değildir**. Aynı ayetler gerekçeli bir karşıtlıkla veya yeni kaynakla ilişkilendirilebilir. Yasaklanan şey, belirtilen zayıf dayanağın yeterli delil sayılmasıdır. Bu ayrım motor testlerinde de korunur.

## 5. Soru ve rota

Türkçe soru, hazırlanmış araştırma ailelerinin başlıkları ve arama terimleriyle eşleşir. Sistem kayıtlı önermeleri, kaynakları ve en çok iki bağlantılı rotaları getirir. Serbest cevap üreten bir LLM servisi bağlı değildir.

Bir rota `A → B → C` biçiminde gezilebiliyorsa:

1. Her iki bağlantı gerçekten kayıtlı olmalıdır.
2. Ortadaki **aynı önerme** her iki bağlantıya katılmalıdır. B ayetinin başka bir cümlesine sessizce sıçranmaz.
3. Ters yönden okuma, kaydın açıklamasını ters bir iddiaya dönüştürmez.
4. A ile C arasında yeni bir kenar, eşitlik, illet veya hukukî sonuç oluşturulmaz.
5. Arayüz her adımın gerekçesine ve iki Arapça dayanağına erişim verir.

Bu, kelime aramasından daha anlamlı bir araştırma yolu sağlar; kapsam dışında kalan sorular için hazırlanmış bir rota olmadığı açıkça gösterilir.

## 6. Sürekli iyileştirme ve sürüm

Kaynak paketler `data/meaning-seeds/` içinde korunur. Derleyici kaynak hash’ini, ibareleri, nitelikleri, ilişki uçlarını ve kaynak atıflarını kontrol ederek `meaning-graph.json` üretir. Aynı girdi aynı snapshot’ı verir. Türkçe mealin değiştirilmesi anlam grafının kimliğini değiştirmez; ilişkideki bir gerekçenin düzeltilmesi yeni anlam sürümü oluşturur.

V3 snapshot ve kullanıcıya ait D1 incelemeleri değişmez. V3’ün kişisel ret kaydı, V5’in farklı önermesine kendiliğinden taşınmaz. V5 bağlantısından oluşturulan inceleme notu ilişki kimliğini, anlam snapshot’ını ve iki ayet kimliğini taşır; mevcut Çalışmalarım defterinde cihazda kaydedilir ve yedeklenebilir. Not yazmak merkezi grafı veya ilmî inceleme statüsünü değiştirmez.

Yeni editoryal turda izlenecek iş sırası:

1. Belirli bir araştırma sorusu ve ayet/pasaj kapsamı seç.
2. Asıl Arapça yargıları ayır; konuşmacı, olumsuzluk ve koşulları kontrol et.
3. Gereken tefsirleri bağımsız kaynak belgeleri olarak kaydet; yorum farkını koru.
4. İki ucu, okuma kazancını ve kapsam farkını yaz; yetersiz bağı çıkar.
5. Benzer görünen yanlış örneklerle karşılaştır.
6. Derleyici, motor ve seçili içerik regresyonlarını çalıştır.
7. Değişen sürümü yayımla; eski incelemeleri yeni modele otomatik uygulama.

Sûreler arası adayların bulunması, dengeli paketlenmesi, kör okunması ve yanlılık ölçümü ayrı bir belgededir: [CROSS_SURAH_PROCEDURE.md](CROSS_SURAH_PROCEDURE.md).

Bu sürüm tüm Kur’an’ın dil analizini korur; derin anlam incelemesinin bitmiş olduğu iddiasında bulunmaz. Kaynaklar ve bağımsız uzman incelemesi arttıkça yeni önermeler ve yeni sürümler eklenebilir.

## Teknik dayanaklar

- [Quranic Arabic Corpus: kavram ontolojisi](https://corpus.quran.com/ontology.jsp): kavram ilişkileri, V5’teki önerme düzeyindeki okuma bağlarının tek başına yerine geçmez.
- [QAC bağımlılık gösterimi](https://corpus.quran.com/documentation/dependencygraph.jsp): dil yapısını anlam incelemesine veri olarak almak için başvuru.
- [W3C: N-ary Relations](https://www.w3.org/TR/swbp-n-aryRelations/): ilişkinin gerekçe, kapsam ve kaynak gibi ek niteliklerle ayrı bir kayıt olarak temsil edilmesine teknik dayanak.
- [Veri sözleşmesi](MEANING_CONTRACT_V5.md), [motor sözleşmesi](MEANING_ENGINE_V5.md), [doğrulama raporu](VALIDATION_V5.md).
