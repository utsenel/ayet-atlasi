# Analitik graf yöntemi

Bu çalışma analitik grafın yayımlanan kayıtlarını, bir bağlantının hangi açıklamalarla kabul edilebileceğini ve sonraki editoryal denetimin nasıl yürütüleceğini tanımlar. İnceleme birimi, ayet içindeki **Arapça ibare ve bağlı olduğu cümle ya da pasajdır**. Aynı ayetteki iki ibare arasında da ilişki kurulabilir.

## Mevcut veri

Sayım, anlam verisi sürümü `2026.12.10.5-fed19fc1402efe97` ile kullanılan kayıtlara aittir. Ayet ve sûre sayıları herhangi bir bağlantının ucunda yer alan benzersiz referansları gösterir. Bu sayılar tamamlanmış analitik inceleme kapsamı olarak kullanılmaz.

| Kayıt türü | Kayıt | Ayet | Sûre | Sayımın kapsamı |
| --- | ---: | ---: | ---: | --- |
| Editoryal yapı karşılaştırması | 674 | 1.121 | 31 | 67 ayet içi, 70 sûreler arası bağlantı. 327 ayette ayrıca yapı notu var. |
| Dil anotasyonu | 6.869 | 4.574 | 111 | 2.374 kaynaklı zamir–gönderge kaydı, 4.147 fiil–rol ve 348 söylem bağlamı adayı. |

Kur’an grafının Analitik katmanı editoryal karşılaştırmaları çizer. Ayet içi ilişkiler ayet grafında ayrı gösterilir. Ayet grafındaki **Dil verilerini de göster** seçeneği kaynak anotasyonlarını ve kural adaylarını ekler. Sûre düzeyindeki sayımlar ilgili sûrenin dokunduğu kayıtları içerir. Sûreler arası bir kayıt iki sûreye de dokunduğu için genel toplam kayıt kimliğine göre tekilleştirilir.

Mevcut 674 editoryal kayıtta 213 farklı tür kodu bulunuyor. Bunlar farklı düzeylerde ayrıntı taşıyor. Karşılaştırılabilir bir denetim yapabilmek için aşağıdaki gruplar bir sınıflandırma önerisi olarak kullanılabilir. Mevcut tür ve kayıt kimlikleri korunur.

| Önerilen grup | İnceleme sorusu |
| --- | --- |
| Şart, sonuç ve istisna | Kayıt hangi koşula bağlanıyor? İstisna hangi cümleyi veya dalı etkiliyor? |
| Söyleyen, muhatap ve alıntı | Söz kime ait? Alıntı veya yasaklanan söz nerede başlıyor ve bitiyor? |
| Zamir ve gönderge | Zamir hangi varlığa dönüyor? Önceki ayet veya alternatif gönderge hesaba katıldı mı? |
| Fiil, rol ve olumsuzluk | Eylemi kim yapıyor, kim etkileniyor? Çatı, kasıt, kip veya olumsuzluğun kapsamı değişiyor mu? |
| Söylem ve bağlam | Tekrar, karşıtlık veya ayetler arası devamlılık pasajda neyi görünür kılıyor? |

## Bir bağlantının hazırlanması

1. **İbareyi sınırla.** İki uçta da ayet kimliğini ve özgün Arapça ibareyi kaydet. Arama için normalizasyon uygulanabilir. Görünen dayanak, Tanzil Uthmani metninden alınır. İbare tekrarlanıyorsa ilgili geçiş numarasını belirt.
2. **Yakın bağlamı oku.** Önceki ve sonraki ayetleri kontrol et. Şartın, istisnanın veya alıntının kapsamı ayet sınırını aşıyorsa ilgili ucu kayda ekle. Söyleyen, muhatap ve gönderge için metinde açık olan bilgiyi bağlamdan çözümlenen bilgiden ayır.
3. **Okuma kazancını yaz.** Ortak yapı `bridgeTr`, karşılaştırmanın görünür kıldığı ayrım `contributionTr`, bağlam farkı `differenceTr` ve çıkarım sınırı `scopeTr` alanlarına yazılır. Ortak kök veya benzer çekim tek başına editoryal bağlantı kurmaya yetmez.
4. **Dayanak türünü kaydet.** Editoryal gözlem, kaynak anotasyonu ve kural adayı kendi durumuyla saklanır. Kur’an Yolu gibi bir kaynağa atıf veriliyorsa kaynakta gerçekten belirtilen kapsam yazılır. Kaynak bağlantısı, kaynakta ilgili ayet çiftinin kurulduğu iddiasını kendiliğinden taşımaz.
5. **Belirsizliği koru.** Gönderge, alıntı sınırı veya şart kapsamı için birden fazla okuma ayakta kalıyorsa bunları açıkça kaydet. Editoryal bağlantı, anlamsal denkliğe, hükme ya da otomatik çıkarıma yükseltilmez.

## Aynı emrin iki farklı şartı

Nisâ 94 ile Hucurât 6 için yayımlanan `na-verification-triggers` kaydı iyi bir denetim örneği. Her iki ayette de araştırma emri bir şartı izliyor. Nisâ 94’te bağlam seferde karşılaşılan kişi, Hucurât 6’da belirli nitelikteki bir kaynaktan gelen haber. Kayıt, ortak yapıyı iki Arapça dayanakla gösterirken her ayetin şartını kendi bağlamında tutuyor.

Karşı örnek denetimi için Nisâ 92 ve 93 birlikte okunabilir. Aynı kökten gelen fiile rağmen hata ve kasıt ayrımıyla sonuç türü değişiyor. Yûsuf 4–5’teki QurAna kaydı ise başka bir kategoriye ait. Yûsuf 5’teki zamiri Yûsuf 4’teki göndergeyle eşleştiriyor. Bu bir kaynak anotasyonu ve analitik karşılaştırmanın yerini tutmuyor.

## Doğrulama ve sonraki pilot

Derleme Arapça kaynak özetinin veri kümeleri arasında aynı olmasını, editoryal kayıt kimliklerinin benzersizliğini, iki uca ait ibarelerin korpusta bulunmasını ve editoryal açıklama alanlarının dolu olmasını denetler. Aynı normalize ibare birden çok yerde geçiyorsa konum zorunludur. Dil kayıtlarındaki Arapça metin, ayetteki UTF-16 başlangıç ve bitiş konumlarından yeniden okunarak karşılaştırılır. Teknik doğrulama ile yorumun bağımsız uzman incelemesi ayrı raporlanır.

Bu çalışma sırasında yayımlanan 674 editoryal kayıt ve 6.869 dil kaydındaki 15.086 ibare ucu korpustan yeniden okundu. Hepsi özgün metindeki yerleriyle eşleşti.

Sonraki inceleme için önerilen pilot 60 kayıt. İlk 30 kayıt yukarıdaki beş editoryal gruptan altışar örnek içerir. Kalan 30 kayıt zamir–gönderge, fiil–rol ve söylem bağlamından onar örnek içerir. Seçime ayet içi ve sûreler arası ilişkiler, tekrar eden ibareler ve önceki ayete bağlanan kapsam örnekleri dâhil edilir. Her kayıt iki kişi tarafından bağımsız olarak dayanak, kapsam, tür ve okuma kazancı bakımından değerlendirilir. Sonuçlar `uygun`, `düzeltme gerekli` veya `belirsiz` olarak kaydedilir. Anlaşmazlıklar gerekçesiyle saklanır. Pilot henüz yürütülmediği için örneklemden çıkarılmış bir doğruluk oranı yoktur.

Yapısal kontrolleri tekrarlamak için `node --test tests/nisa-study.test.mjs tests/semantic-atlas-data.test.mjs` çalıştırılabilir. Yayımlanan sûre belgeleri ve bağlantı katmanları `npm run build -- --pages` ile yeniden üretilir.

- [Nisâ 87–94 analitik örneklem denetimi](NISA_ANALYTICAL_AUDIT.md)
- [Tanzil Uthmani metni](https://tanzil.net/)
- [Quranic Arabic Corpus](https://corpus.quran.com/)
- [QurAna araştırma anotasyonu](https://aclanthology.org/L12-1011/)
