# V7 · Graf üzerinden okuma ve sûreler arası keşif

Tarih: 10 Aralık 2026. Paket: `0.7.0`. Bu belge yayın paketinin kaynak notudur; yayının gerçek sonucu Sites dağıtım kaydıyla doğrulanır.

## Kullanıcıya görünen değişiklik

- Ana sayfa gerçek ayet ilişkilerinden türetilen sûre haritasıyla açılır. Seçilen sûrenin komşuları, çizginin içindeki ayet çiftleri ve ilişki gerekçesi birlikte görülebilir.
- Her çizgi iki sûrenin tamamı hakkında genel bir hüküm değildir. Kullanıcı dayanak olan ayetlere, ilişki türüne, yöne ve ayrımlara iner.
- Graf düğümünden özgün Arapça ve tam Türkçe meal açılır. Kullanıcı diğer uçtaki ayeti okuyabilir, mushaf sırasıyla önceki/sonraki ayete geçebilir ve o ayetin bağlantılarını açabilir.
- Seçili ilişki URL içinde korunur; sayfalama ilişkiyi görünür tutar. Graf içinde geri dönüş ve gezilen ayet izi vardır. Okuma penceresi kapanınca klavye odağı grafa döner.
- Telefon ekranında daha kısa giriş, dört komşulu graf ve alttan açılan okuma penceresi kullanılır. Yazı boyutu ayarlanabilir.
- Anlam ve analitik katmanları ayrıdır. Mevcut araştırma, hadis, tefsir, kişisel not ve dışa aktarma araçları `/arastirma.html` yolunda korunur.

## Veri snapshot'ı

Anlam sürümü: `2026.12.10.5-c4422152ae5944b9`.

| Ölçüm | Sayı |
|---|---:|
| Korpustaki sûre / ayet | 114 / 6.236 |
| İlk editoryal inceleme kaydı bulunan ayet | 789 |
| İncelenenler içinde açık kapsam notu | 15 |
| Henüz ilk inceleme kaydı bulunmayan ayet | 5.447 |
| En az bir anlam önermesi bulunan ayet | 1.050 |
| Sınırlı anlam önermesi | 2.572 |
| Gerekçeli anlam ilişkisi | 1.006 |
| Editoryal analitik ilişki | 221 |
| Ayrı dil envanteri ilişkisi | 6.869 |
| Kaynak kontrol kaydı bulunan ayet | 249 |
| Bağımsız uzman tarafından onaylanmış ayet | 0 |

Fâtiha 7, Bakara 286, Âl-i İmrân 200, Nisâ 176, Mâide 120 ayette ilk tur yapıldı. Bakara'da 10, Âl-i İmrân'da 5 açık kapsam kaydı korunur. Üç sûre ilk tur bakımından hazırdır; ayet başına ilk okuma, bütün yorumların tüketildiği anlamına gelmez. Nisâ 4:166'nın iki önermesi modellenmiştir; dış ayete yeterince dar bir bağ seçilemediği için bağ uydurulmamıştır.

Sûre ağı 114 düğüm ve 121 sûre çifti içerir; 61 sûrenin başka sûreyle en az bir kayıtlı bağı vardır. Sûreler arasında 280 anlam + 32 analitik ilişki bulunur; iki katman birlikte 268 farklı ayet çiftine dayanır. Sûre içi ve aynı ayetin içindeki ilişkiler bu sayılara katılmaz. Sûre çizgisinin toplulaştırılmış yönsüz görünümü, alttaki ayet ilişkisinin yönünü kaldırmaz.

Anlam ilişkilerinin 9'u açık tefsir atfıyla kayıtlıdır; diğer 997 ilişki gerekçeli editoryal incelemedir. Bir ayet için Diyanet açıklamasının okunması, o ayetin bütün graf bağlarının Diyanet tarafından kurulduğu anlamına gelmez.

## İçerik ve kalite kararları

Âl-i İmrân, Nisâ ve Mâide paketleri etkin veriye alındı. Şart, istisna, alıntı konuşmacı, olumsuzluk ve amaç/sonuç ayrımları Arapça dayanaklarıyla saklanır. Kanonik varlık kimlikleri ve bağlamdan çözülen roller ayrı tutulur.

İkinci editoryal kontrolde özellikle açıklama ve destek yönleri, genel ilke/uygulama kapsamı ve başka gruptan şart aktarma riski incelendi. Yalnız birlikte okunabilen bazı çiftlerin sebep, şart veya uygulama etiketi düzeltildi. Derleyici başarısı tek başına tefsir doğruluğu sayılmadı.

Özgün Arapça hash değişmedi: `ec9057e1788618c66ba28918f62900365aceee0bb1b01c802086961612beeba2`. V3/V4 dil snapshot'ları korunur. Okuyucudaki meal Ali Özek ve heyet / QuranEnc kaynağıyla, Arapça Tanzil Uthmani kaynağıyla gösterilir. Diyanet, kaydı bulunan tefsir incelemelerinin kaynağıdır.

## Doğrulama

154 teknik test geçti. Sûre ağının gerçek ilişki kayıtlarından üretilmesi, katman ve yönlerin korunması, çift/ilişki sayımlarının ayrılması, yinelenen kayıtların reddi ve kaynak atfının doğruluğu test kapsamındadır. Son kod değişikliklerinden sonra `npm test`, `npm run build` ve `npm run validate:worker` sırayla başarıyla tamamlandı. Derlenen Worker 12.628.824 bayt, gzip boyutu 9.458.601 bayt ve paket 161 varlık içeriyor.

Yerel önizlemede masaüstü sûre haritası → ayet meali → karşı ayet → o ayetin grafı akışı denendi. Seçili ilişkiyi taşıyan doğrudan URL, ikinci bağlantı sayfasındaki düğümü görünür getirdi. 390 px telefon görünümünde sûre haritası, ayet çifti kartı ve tam meal penceresi incelendi. Son odak düzeltmesinden sonra Enfâl 67 düğümünden açılan pencere Escape ile kapatıldı; odak aynı düğüme döndü ve seçili bağ URL'de korundu. Mobilde kısaltılan girişten sonra grafın ilk ekrandaki konumu tekrar görüntülendi.

Bu sürüm GraphDB'ye gerçek bir yükleme veya bağımsız RDF parser denetimi yapıldığı iddiasını taşımaz. RDF/JSON dışa aktarımı ve uygulamanın veri sözleşmeleri doğrulanır. Canlı özel Site'da oturumsuz tarayıcı giriş sayfası gösterdiği için, uygulama görünümü yerel önizlemede; yayım başarısı ise native dağıtım sonucuyla doğrulanır.

## Devam noktası

`data/surah-progress.json` sıradaki ayeti En‘âm 6:1 olarak gösterir. `work/surah-006/` altında 1–55, 56–110 ve 111–165 araştırma dosyaları hazırdır. Bu üç dosya 36 dar ilişki önerisi içerir; bunlardan biri mevcut bağın yeniden kullanım notudur. Arapça ibareler korpusla kontrol edilmiştir. Erişilemeyen ayrıntılı tefsirler ve gönderge/konuşmacı açıkları belgelidir.

Bu hazırlıklar inceleme sayacına eklenmez. Sonraki tur adayları ayet ayet önerme, analitik bağ ve gerçek review kayıtlarına dönüştürür; aynı kaynak ve graf sürümüne ekler. Mevcut `Kur’an · Sûre incelemeleri` zamanlanmış görevi, etkileşimli yayın tamamlandıktan sonra yeniden etkinleştirilir. Ayrı bir devam görevi oluşturulmaz.
