# Kur’an’ın tamamı için sûre sırasıyla anlam incelemesi

## Hedef ve yürürlükteki kullanıcı talimatı

Nisâ 87–94 örneğinde kullanılan yöntemi bütün Kur’an’a, sûre sûre ve ayet ayet uygula. Özgün Arapça girdiyi koru; Türkçe sun. Her ayetten bir veya birden çok sınırlı anlam önermesi çıkar. Şartı, istisnayı, konuşmacıyı, olumsuzluğu, maksadı ve sonucu kendi Arapça dayanağıyla sakla. Ayetler arası anlam ilişkisi ile dil/yapı incelemesini ayrı tut. Gerekçeli bağları mevcut uygulamaya ekle; kaynaklı incelemeyi ve ilerlemeyi kullanıcı uygulamada görsün.

Çalışma mevcut Âyet Atlası Site'ında sürer: `replace-with-your-site-project-id`. Sahibi kullanıcıdır. Mevcut özel erişim korunur. Uygulama adresi: https://ayet-atlasi-ugur.suredegu16384.chatgpt.site . Yeni Site açılmaz. Nodus ve diğer projeler bu çalışmanın dışındadır.

## Ölçüm ve tamamlanma

- **Dil envanteri:** 114 sûre / 6.236 ayet, mevcut V4 dil ve gönderge verisi. Bu veri anlam incelemesinin bittiği anlamına gelmez.
- **Anlam önermesi bulunan ayet:** En az bir gerçek V5 önermesi var; tüm ayet incelenmiş sayılmaz.
- **İlk editoryal inceleme:** Ayetin tamamı özgün Arapça üzerinden okunmuş ve incelenen önermeleri, sınırları, kontrol notu açıkça kaydedilmiş. `clauseCoverage: partial` ise eksik model/kapsam kaydı vardır.
- **İlk inceleme hazır sûre:** Sûrenin her ayeti ilk turdan geçmiş, hiçbir ayette açık model/kapsam eksiği kalmamıştır. Bu statü bütün olası yorumların tüketildiğini veya bağımsız uzman onayını ifade etmez.
- **Bağımsız uzman onayı:** Ayrı süreçtir; bu çalışma hiçbir kayıt için varmış gibi göstermez.

Metindeki yorum ihtilafı başlı başına veri hatası değildir. Alternatifler ve sınırları kaydedilmişse ilk editoryal geçiş mümkün olabilir. Eksik kalan Arapça kapsam, konuşmacı, uzun ayetin modellenmemiş hükmü veya henüz kontrol edilememiş gerekli kaynak açık nottur. Sırf göstergeyi yükseltmek için `partial` silinmez.

## Dosyalar

- `data/meaning-seeds/surah-NNN[-part].json`: V5 sözleşmesine uygun önermeler, gerekçeli ilişkiler, olumsuz karşı örnekler. `docs/MEANING_CONTRACT_V5.md` ve `docs/MEANING_METHOD_V5.md` bağlayıcı veri sözleşmesidir.
- `data/analytical-seeds/surah-NNN[-part].json`: Nisâ analitik sözleşmesiyle iki uçlu yapısal karşılaştırmalar. `metadata`, `verseNotes`, `relations`, `guardrails`. Her bağda iki tam Arapça ibare, gerekçe, katkı, fark ve kapsam var. `guardrails` nesneleri `titleTr`, `detailTr`, `verseIds` taşır.
- `data/surah-reviews/surah-NNN[-part].json`: Gerçek çalışma kaydı. Her ayetin `propositionIds`, `clauseCoverage`, `reviewNoteTr`, `unresolvedTr` alanları bulunur. Kaynak kontrolü yalnız gerçekten okunmuş sayfa ve ayet kapsamına yazılır.
- `docs/SURAH_NNN_RESEARCH.md` veya bölüm araştırma notları: kontrol edilen birincil kaynaklar, bağların gerekçesi, yorum ayrılıkları ve kalan iş.
- `scripts/build-surah-studies.mjs`: Kaynak paketlerden 114 sûre dosyası, ilerleme manifesti ve RDF üretir. Derlenmiş çıktılar elle düzenlenmez.
- `data/surah-progress.json`: Güncel gerçek sayımlar ve sıradaki çalışma. `npm run progress:surahs` okunabilir özet verir.
- `app/index.html`, `app/surah-network.mjs`: ana keşif ekranı ve gerçek ayet ilişkilerinden türetilen sûre haritası. `app/verse-reader.mjs` iki graf ekranında ortak meal okuma penceresidir.
- `domain/surah-network.mjs`, `data/surah-network.json`: kaynaklı ayet kayıtlarının sûre bazında saydam toplulaştırması. Sûreleri bütünüyle eş anlamlı yapmaz; ilişki yönü ve kapsamı ayet kaydında kalır.
- `app/sureler.html`: 114 sûre gezgini, anlam ve analitik graflar, kapsam notları, JSON/RDF indirme.
- `domain/surah-transport.mjs`: Yayında sûre dosyaları ortak Arapça korpusa ve anlam snapshot'ına kimlikle başvurur. Tarayıcı tam belgeyi kayıpsız geri kurar; sürüm veya kayıt uyuşmazlığında karışık graf göstermez. Kaynaktaki `data/surah-studies` tam belgeler içerir, uygulamadaki JSON indirme de tam belge verir. Dil anotasyonları ayrı ve isteğe bağlı yüklenir.
- `work/surah-NNN`: Henüz etkin veri paketine alınmamış çalışma taslakları. Yeni tur öncesinde bu dizini de kontrol et; gerçek kapsamı ve eksikleri devral. Taslağın varlığı incelemenin tamamlandığı anlamına gelmez. Hazır paketi doğruladıktan sonra etkin üç veri dizinine ve araştırma belgesine taşı; aynı ayeti iki manifestte kaydetme.

## Her çalışma turu

1. Sites skill ile mevcut Site metadata ve yazma erişimini al. Kaynak helper ile güncel uzak kaynağı aç. Önceki oturum dizinine güvenme; temiz checkout açılabilir. Kimlik bilgilerini dosyaya veya çıktıya yazma.
2. Bu dosyayı, V5 sözleşmesini ve `data/surah-progress.json` dosyasını oku. Kullanıcının daha yeni düzeltme/STOP talimatı varsa uygula.
3. Sûre sırasındaki henüz incelenmemiş ayetleri seç. Uzun sûrede 20–60 ayetlik bir pasaj grubu, kısa sûrelerde birden fazla tam sûre çalışılabilir. Numaradan çok gerçek cümle ve pasaj sınırı önemlidir. İncelenmiş ayetleri tekrar üretme. Örneklem ve mevcut başka paketlerdeki kanonik önermeleri gerçekten aynıysa yeniden kullan.
4. Özgün Arapça metnin tamamını oku. Uzun ayetlerin birden fazla hükmünü ayır. Modern Türkçe meal yalnız anlam kontrolü/sunum içindir; grafın kökeni Arapça ibarelerdir.
   Açık varlıklar için `docs/ENTITY_IDS_V6.md` ve mevcut kayıtların kanonik kimliklerini kullan. Önermenin rol düğümüyle rolün işaret ettiği varlığı ayır; belirsiz muhatapları otomatik birleştirme.
5. Diyanet Kur’an Yolu birincil tefsirlerini arayıp incele. İndekslenmiş kaynak okunmuşsa bunu doğru etiketle; canlı portal kabuğu tam metin kontrolü değildir. Gerekli yorum ayrımlarını koru; kaynakta olmayan ilişkiyi Diyanet'e atfetme. Tefsirin tam metnini çoğaltma.
6. Her anlam bağının iki önerme ucunu, birlikte okuma kazancını ve somut farkını yaz. Sırf kök/kelime/konu/embedding ortaklığıyla anlam kenarı üretme. Bağ yoksa uydurma; açıkça eksik bırak. Analitik yapı benzerliğini anlam veya hukukî eşitliğe yükseltme.
   Açıklama, destek, şart, uygulama ve sebep türlerini ikinci editoryal gözle yön/kapsam açısından kontrol et. Özellikle genel ilke→uygulama ile yargı→gerekçe yönleri ve başka gruptan şart/istisna taşınması denetlenir. Derleyicinin geçmesi anlam doğruluğunu tek başına kanıtlamaz.
7. İnceleme manifestine yalnız gerçekten çalışılan ayetleri ekle. Manifestler ayet bazında çakışamaz; aynı aralığı iyileştirirken mevcut manifest güncellenir. Kapsam eksiği `partial`, `unresolvedTr` içinde somut ifade edilir. Bağımsız uzman onayı false kalır.
8. Arapça ibareleri derleyicide doğrula. Yeni söz edimi türü kullanıldıysa `domain/meaning.mjs` Türkçe etiketi ekle. Yeni ilişki türünü mevcut sözleşmeye keyfî ekleme.
9. `npm test`, `npm run build`, `npm run validate:worker` sırasıyla çalıştır; bağımlı adımları önceki tamamlanmadan başlatma. Hata varsa gider, testleri gevşetme. Eski Arapça hash ve V3/V4 sürüm çizgisi korunur.
10. Sites kaynak helper üzerinden yeni kaynak ve derlenmiş snapshot'ı kaydet, mevcut özel kitleye yayımla. Kimlik, Git erişimi veya yayın engelini aşmaya çalışma. Yayın başarısı doğrulanmadan kullanıcıya yeni sürüm yayında deme.
11. Kısa Türkçe sonuç: bu turdaki sûre/aralık, gerçek toplam ilerleme, açık kapsamlar, sonraki sûre. Boş bir tur için yapılmış iş uydurma.

Bu iş, her turda insan tarafından yazılabilir kaynak paketleri, veri doğrulamasını ve sürümlü uygulama yayımını değiştiren çok aşamalı editoryal geliştirmedir. Derlenmiş veriyi tarayıcıda yerel değiştirip kaydetmek kalıcı güncelleme sayılmaz. Yetkili Site kaynak yazma ve yayın yolu kullanılır; üretim D1 kişisel not tablosuna anlam grafı yüklenmez.

Derleme gerçek Worker boyutunu raporlar; büyümeyi izle. Veri kopyalarını çoğaltma ve eski Arapça/dil verisini sırf paket boyutu için eksiltme. Yayın sınırları zamana ve platforma bağlıdır; eski limit varsayımıyla karar verme. 10 Aralık 2026'da Cloudflare'ın [resmî sınırlar sayfası](https://developers.cloudflare.com/workers/platform/limits/) 64 MiB sıkıştırılmamış Worker boyutu ve 128 MB isolate belleği bildiriyordu. Sites'ın somut yayın sonucu ve varsa daha dar sözleşmesi ayrıca geçerlidir.

## Kuyruk ve kapanış

Bu çalışma için Site'a bağlı saatlik devam görevi 10 Aralık 2026'da kaydedildi: `replace-with-your-automation-id`, başlık **Kur’an · Sûre incelemeleri**, saat dilimi **Europe/Istanbul**, ilk planlanan tur **10 Aralık 2026 23:35**, ardından her saat. Kaydetme anında görev etkin ve henüz çalışmamıştı. Sonraki turlar güncel görev durumunu araçtan kontrol eder; bu satır tarihsel kayıttır. Aynı işi yapan ikinci görev oluşturulmaz.

Önce sûre sırasındaki hiç incelenmemiş ayetler işlenir; daha sonra kaydedilmiş açık kapsam notlarına dönülür. Bir yorum ihtilafı tüm sonraki sûreleri kilitlemez. Bütün 114 sûrenin ilk incelemesi hazır olduğunda, 6.236 ayetin kayıtlarını ve karşı örnekleri genel kontrolden geçir. İlgili zamanlanmış görevi desteklenen görev aracıyla durdur ve kullanıcıya sonuç ver. Kendi kendine sonsuz tekrar veya ilgisiz iş üretme. Bütün kalan açık kayıtlar insan uzman veya erişilemeyen kaynak gerektiriyorsa bunu somutlaştır, tekrar tekrar aynı önerme üretme; ilgili çalışmayı bekleyen durumda tut ve görevi durdurarak gerçek engeli bildir.

Takvim görevinin kaydedilmiş olması bir inceleme turunun çalıştığını kanıtlamaz. Sadece gerçek commit, derleme/test sonucu, kaynak kayıtları ve yayın sonucu işin yapıldığına delildir.

## Graf deneyimi için yürürlükteki ek talimat

Kullanıcı grafı ürünün ana özelliği olarak belirledi. Ana sayfada sûreler arası haritayı; ayet ekranında anlam ve analitik ayrımını koru. Graf düğümünden meal kolay açılır; kullanıcı doğrudan karşı ayeti okuyup o ayetin grafına geçebilir. Her sûre çizgisi gerçek ayet ilişkilerine açılmalıdır. Sırf görsel doluluk için kenar, genel konu eşitliği veya otomatik tefsir üretme.

Yeni sûre eklenen her tur `build-surah-studies` ile sûre haritasını da yeniden üretir. İntra-sûre ve aynı-ayet kayıtları sûreler arası çizgi adedine karıştırılmaz. Ekrandaki ilişki adedi ile farklı ayet çifti adedi ayrı sayılır. `/arastirma.html` mevcut hadis, kaynak, not ve eski araştırma araçlarını korur; sadece ana keşif ekranı değişmiştir.

Aktif kullanıcı turuyla zamanlanmış geliştirme aynı kaynağı eşzamanlı değiştirmemelidir. Bu turda saatlik görev etkileşimli UI ve veri değişiklikleri boyunca geçici duraklatıldı; doğrulanmış kaynak/yayın kaydından sonra aynı görev yeniden etkinleştirilir. Kaynak helper taze uzak HEAD ile çatışma kontrolü yapar; başka tur değişikliği ezilmez.
