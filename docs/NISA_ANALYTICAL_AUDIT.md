# Nisâ 87–94: analitik örneklem denetimi

## Kapsam

`data/nisa-analytical.json`, sekiz ayetin özgün Arapça metni üzerinde hazırlanmış editoryal bir dil ve kapsam incelemesidir. Veri **8 ayet notu, 36 ibare, 18 analitik ilişki ve 12 yorum sınırı** içerir. Anlam bağlantılarının yerine geçmez; anlam grafındaki iddiaları denetlenebilir dil gözlemleriyle birlikte okumayı sağlar.

Kaynak, uygulamanın `data/corpus.json` içindeki Tanzil Arapça metnidir. Türkçe açıklamalar özgün editoryal çözümlemedir. Bu dosyaya Diyanet'in bir ayet çiftini açıkça ilişkilendirdiğine dair doğrulanmamış atıf, uzman onayı veya otomatik hüküm üretimi eklenmemiştir.

## Mevcut kapsamdan farkı

İncelemenin başlangıcında V5 anlam grafında 4:87–93 için sınırlanmış anlam önermesi bulunmuyordu. 4:94 için iki önerme ve Hucurât 49:6 ile iki editoryal ilişki vardı. V4 analitik verisinde bu sekiz ayetin tamamının morfoloji kaydı bulunmasına karşın, örnekleme dokunan 33 ilişki esas olarak dilsel adaylardı:

- 29 eylem ve özne sınıfı karşılaştırması;
- 2 zamir göndergesi;
- 2 söylem bağlamı ilişkisi.

Bu sayılar yeni anlam paketleri eklenmeden önceki başlangıç envanteridir. Yeni örneklem toplam anlam kapsamının güncel sayımı olarak kullanılmamalıdır.

## İlişki seçimi

İlişkiler ortak kelime sayısına göre seçilmedi. Her ilişki şu sorulara cevap verir:

1. Karşılaştırılan sınırlı ibareler hangileri?
2. Söylem, şart, istisna, kasıt veya gönderge açısından hangi yapı gözleniyor?
3. İki ibare birlikte okununca hangi hata önleniyor veya hangi ayrım görünür oluyor?
4. İki bağlam hangi bakımdan farklı?
5. Bu karşılaştırmadan hangi sonuç çıkarılamaz?

İlişki nesnelerindeki `bridgeTr`, `contributionTr`, `differenceTr` ve `scopeTr` alanları bu ayrımları korur. `type` gözlemin türüdür; mantıksal içerme veya fıkhî hüküm değildir. `status:analytical_comparison` ve `expertReviewed:false` bu yüzden korunur.

## Çözümlenen belirgin kapsam sorunları

### 4:89–90: ayet sınırı istisnayı kesmez

4:90'ın başlangıcındaki istisna önceki hitabın ilgili kapsamına bağlanır. Aynı ayetin iki istisna tanımı “veya” ile ayrılır. Bu iki grubu, aynı kişide birlikte bulunması zorunlu tek şart haline getirmek yanlış olur.

4:90'ın ortasındaki varsayımsal cümle gerçekleşmiş olay veya savaş emri değildir. Sonundaki uzaklaşma, savaşmama ve barış sunma şartı, bunları izleyen yol/yetki verilmemesi sonucuyla birlikte okunur.

### 4:91: olumsuzluğun cümle kapsamı

Eski fiil çerçevelerinde ilk fiil olumsuz işaretlenirken sonraki koordineli fiiller işaretsiz kalıyordu. Bu, yalnız sözcük kartlarıyla bakıldığında tam şartın yanlış okunmasına neden olabilir. Örneklem, üç fiili içeren olumsuz şartı özgün metinde tek kapsam ibaresi olarak saklar.

Bu ibareye otomatik Boolean dönüşüm uygulanmaz. 4:90'ın koşulları ile 4:91'in koşullarından genel bir karar motoru üretilmez. “Diğerleri” ifadesinin açtığı grup ayrımı ayrıca gösterilir.

### 4:92: istisna, hak sahipleri ve alternatifler

Başlangıçtaki hata ayrımı öldürmeye izin veren bir önerme değildir. Hata bir olay niteliğidir. Diyetin bağışı ise farklı bir istisnadır ve kendi yükümlülük dalına bağlanır; bütün ayetin yükümlülüklerini kaldırmaz.

Antlaşmalı topluluk ve düşman topluluk dalları ayrı ibarelerle gösterilir. Antlaşmalı topluluk cümlesinin bütün fıkhî yorum ayrıntıları sözdiziminden kesinleştirilmez. İmkân bulunamaması halinde belirtilen oruç dalına başka ayetlerde bulunan alternatifler eklenmez.

4:92 ile 58:4'te benzer bir alternatif yükümlülük yapısı vardır. 58:4'ün devamındaki yoksul doyurma seçeneği bu nedenle 4:92'ye taşınamaz.

### 4:92–93: aynı fiil, farklı kasıt ve sonuç türü

Öldürme kökünün ortaklığı ayetleri eş hüküm yapmaz. Hata ve kasıt ayrı nitelikler; dünyevî yükümlülük ve uhrevî tehdit ayrı sonuç türleridir. Tövbe ve bağışlanma tartışması bu analitik ilişkiyle çözülmüş gibi gösterilmez.

### 4:94: şart, tekrar ve yasaklanan söz

Başlangıçtaki dil katmanında 4:94 için `conditionalPresent:false` bulunuyordu. Oysa sefer şartını açan ibare örneklemde açıkça gösterilir. Aynı kayıtta `quotationPresent:true` idi; bu alanın yanlış olduğu ileri sürülmemelidir. Eksik olan, aktarılan sözün kapsamının çözülmemiş olmasıdır.

“Sen mümin değilsin” ibaresi, ayetin karşılaşılan kişi hakkında verdiği bağımsız bir hüküm değildir. Söylenmesi yasaklanan sözün içeriğidir. Örneklem, yasaklama ibaresi ile sözün içeriği arasında aynı ayet içindeki kapsam ilişkisini kurar.

Araştırma emrinin iki geçişi ayrı ibare kayıtlarıdır. Normalizasyon sonucunda aynı görünen iki kullanım `occurrence:0` ve `occurrence:1` ile ayrılır; metindeki özgün yazımları korunur.

### 4:94, 4:101 ve 5:106: fiil ve tümleç birlikte okunur

Eski dil katmanındaki “vurmak / örnek vermek” genel kök etiketi, bu sefer/yolculuk kullanımlarını açıklamıyordu. Yeni örneklem fiili tümleciyle gösterir; genel sözlük etiketi anlam açıklaması olarak kullanılmaz. Bu düzeltme eski morfoloji veri kümesini yeniden yazmaz.

## Veri ve kanıt bütünlüğü

- Saklanan `patternAr`, `fromPatternAr` ve `toPatternAr` değerleri korpustaki özgün Arapça alt dizilerdir; modern imlaya çevrilmiş metinler değildir.
- Aynı normalize ibare bir ayette birden fazla kez bulunuyorsa geçiş numarası belirtilir.
- Aynı ayetteki iki ibare arasındaki analitik ilişkiye izin verilir. Diyet bağışı, tekrar ve yasaklanan söz kapsamı bunun örnekleridir.
- Aynı ayetteki analitik ilişkiler V5'in ayetler arası anlam ilişkisi listesine zorla eklenmez.
- Kaynak Arapça metin, V3/V4 veri kümeleri ve derlenmiş anlam grafı bu çalışma tarafından değiştirilmedi.
- Kaynağın belirli kıraati korunur; başka kıraat bu metne sessizce karıştırılmaz.

## Arayüz için kullanım

Örneklem ekranında “Anlam” ve “Dil / yapı” görünümleri ayrı seçilebilir. Bu veri kümesinin kenarları analitik görünümde kendi etiketleriyle sunulmalıdır. Kenar seçildiğinde iki Arapça ibare, gözlem, birlikte okuma kazancı, fark ve kapsam sınırı gösterilebilir.

Bir ayetin içindeki ilişkiyi ayet düğümüne çizilmiş küçük bir kendi kendine döngüyle açıklamak yerine, ayrıntı panelinde iki ibare kartı arasında göstermek daha anlaşılır olur. `verseNotes` ayetin genel açıklaması; `guardrails` ise yanlış çıkarımı önleyen bağlama özel notlar olarak kullanılabilir.

Bu veri yeni bir bağımsız uzman onayı veya tamamlanmış tefsir olarak sunulmamalıdır. Amacı, incelemenin hangi metin parçaları ve hangi kapsam ayrımları üzerine kurulduğunu açık hale getirmektir.
