# En‘âm 111–165 · kaynak ve ilişki araştırması checkpoint’i

Tarih: 10 Aralık 2026. Girdi: `data/corpus.json` içindeki değişmemiş Tanzil Arapçası. Aralığın Arapça metni ve korpustaki Türkçe yardımcı meal okundu. Bu dosya araştırma hazırlığıdır: önerme paketi, ayet inceleme manifesti veya tamamlanma statüsü değildir; uygulamanın inceleme sayımlarına eklenmez. Aşağıdaki bağlantılar henüz grafa alınmış ya da uzman tarafından onaylanmış değildir.

## Gerçekten erişilen birincil kaynaklar

Erişim biçimi bütün satırlarda **Diyanet sayfasının arama dizininde dönen birincil metni** (`indexed_primary_page_checked`). Canlı sayfanın eksiksiz arşivlendiği iddia edilmez. Yalnız aşağıda belirtilen açıklamalar kontrol edildi; aynı URL’de bulunabilecek başka ayetler otomatik kaynak kontrolü kazanmaz.

| Kod | Sayfa | Bu turda görülen açıklama ve sınır |
|---|---|---|
| S1 | [En‘âm 111](https://kuran.diyanet.gov.tr/tefsir/En%27%C3%A2m-suresi/900/111-ayet-tefsiri) | İstenen olağanüstü olayların imanı zorunlu kılmadığı; ilâhî iradeden insan sorumluluğunu kaldıran sonuç çıkarılmaması. Kur’an Yolu cilt 2, s. 455–456. Araştırma ref’i: `turn452392387search1`. |
| S2 | [En‘âm 111 sayfa görünümü; 112–113 açıklaması da döndü](https://kuran.diyanet.gov.tr/kuran?ayet=111&mode=tefsir&sure=6) | İnsan/cin şeytanları, aldatıcı söz ve peygambere yöneltilen teselli/uyarı hakkında dönen açıklama. 112–113 için cilt 2, s. 457–458 bilgisi görüldü. Sayfadaki 114–117’nin tam açıklaması kontrol edilmiş sayılmadı. Ref: `turn452392387search2`. |
| S3 | [En‘âm 131–132](https://kuran.diyanet.gov.tr/tefsir/En%27%C3%A2m-suresi/920/131-132-ayet-tefsiri) | Önceden bildirim, habersizlik ve toplumların helâki; kişilerin yaptıklarına göre dereceleri. Ref: `turn575728000search2`. |
| S4 | [En‘âm 145](https://kuran.diyanet.gov.tr/tefsir/En%27%C3%A2m-suresi/934/145-ayet-tefsiri) | Haram yiyecekler ve zaruret için **Bakara 2:173 ile Mâide 5:3’e açık başvuru** var. Cilt 2, s. 481. Ref: `turn575728000search1`. |
| S5 | [En‘âm 151 sayfa görünümündeki 147, 149–150 açıklamaları](https://kuran.diyanet.gov.tr/kuran?ayet=151&mode=tefsir&sure=6) | 149’da kesin delil; 150’de Allah’a nispet edilen yasak için kanıt talebi ve asılsız şahitliğe katılmama. 148’in tam tefsiri bu çıktıda yoktu; kontrol edilmiş sayılmadı. 149–150 için cilt 2, s. 484 bilgisi görüldü. Ref: `turn148971830search1`. |
| S6 | [En‘âm 151–153](https://kuran.diyanet.gov.tr/tefsir/En%27%C3%A2m-suresi/940/151-153-ayet-tefsiri) | Emir/yasak dizisinin ayrı yükümlülükleri; 152’de sözde adaletin geniş kapsamı; 153’ün önceki buyrukları toplayan işlevi. Çocuk öldürme açıklaması 6:137,140’a açık başvurur. Ref: `turn148971830search0`. |
| S7 | [En‘âm 161–165](https://kuran.diyanet.gov.tr/tefsir/En%27%C3%A2m-suresi/950/161-165-ayet-tefsiri) | Nüsük için ibadet/kurban anlamları; 163’te dönemsel ilk teslimiyet; kişisel sorumluluk; 165’te verilen farklı imkânların sınama amacı. Cilt 2, s. 496–497. Ref: `turn900003901search0`. |
| S8 | [Fâtır 18](https://kuran.diyanet.gov.tr/tefsir/F%C3%A2t%C4%B1r-suresi/3678/18-ayet-tefsiri) | Başkasının günahını yüklenmeme ilkesi ile yükünü yakınına taşıtma talebinin karşılıksız kalması ayrı açıklanır. Cilt 4, s. 459–460. Ref: `turn900003901search1`. |

118–121, 125, 128, 143–144, 146, 148 ve 158’in ayrıntılı Diyanet tefsirleri bu kısa turda yeterli metinle edinilmedi. Aşağıdaki Arapça gözlemler bunlar için kaynak kontrolünün tamamlandığı anlamına gelmez. Tam seed çalışmasında bu boşluklar kapatılmalı.

## Dar bağlantı adayları

Her adayda ilişki türü **editoryal öneridir**. Kaynak açıkça ayet çiftini ilişkilendirdiğinde dahi sicil, tam iki uç ve önerme kapsamı doğrulanmadan `source_attributed` verilmez. Arapça ibareler korpustan aynen alınmıştır; henüz UTF-16 kanıt nesnesi üretilmemiştir.

### A1 · 6:111 ile 6:109 — mucize talebindeki söz ve karşı bildirim

- Arapça 6:111: `مَّا كَانُوا۟ لِيُؤْمِنُوٓا۟ إِلَّآ أَن يَشَآءَ ٱللَّهُ`
- Arapça 6:109: `لَئِن جَآءَتْهُمْ ءَايَةٌ لَّيُؤْمِنُنَّ بِهَا`
- Aday: `contrasted_with`; 109’da aktarılmış yemin içindeki iman vaadi, 111’de karşı-olgusal olağanüstü olaylar içinde değerlendiriliyor.
- Sınır: 109’un insan sözü ilâhî garanti değildir. 111’in melek/ölü/her şey öncülleri ve Allah’ın dilemesi istisnası aynı önermenin bağlamında kalmalı. S1 irade/sorumluluk ayrımını destekler; ayet çifti burada editoryal karşılaştırmadır.

### A2 · 6:112 → 6:121 — aldatıcı telkinin belirli tartışma örneği

- Arapça 6:112: `يُوحِى بَعْضُهُمْ إِلَىٰ بَعْضٍ زُخْرُفَ ٱلْقَوْلِ غُرُورًا`
- Arapça 6:121: `وَإِنَّ ٱلشَّيَٰطِينَ لَيُوحُونَ إِلَىٰٓ أَوْلِيَآئِهِمْ لِيُجَٰدِلُوكُمْ`
- Aday: `illustrated_by`; genel aldatıcı söz alışverişi, yiyecek tartışmasındaki telkin ve tartışma amacıyla somutlaştırılabilir.
- Sınır: Aynı kök tek gerekçe değildir; telkin eden, muhatap ve amaç rolleri birlikte karşılaştırılır. İki ayetteki kişilerin özdeşliği kurulmaz. Şeytan telkini ilâhî vahiy sayılmaz. S2 yalnız ilk pasajı destekler; 121’in tefsir ve tartışma kapsamı ayrıca araştırılmalı.

### A3 · 6:119 → 6:145 — zaruret istisnasının sınırları

- Arapça 6:119: `إِلَّا مَا ٱضْطُرِرْتُمْ إِلَيْهِ`
- Arapça 6:145: `فَمَنِ ٱضْطُرَّ غَيْرَ بَاغٍ وَلَا عَادٍ`
- Aday: `specified_by`; yasak açıklamasındaki zaruret istisnası, haksızlığa sapmama ve sınırı aşmama kayıtlarıyla ayrıntılanır.
- Sınır: Zaruret sıradan arzuya indirgenmez. İstisna hem bağımsız önermede hem yasak önermesinin facet’inde korunmalı. S4 kontrol edildi; 119’un kapsamı için ek kaynak gerekli.

### A4 · 2:173 → 6:145 — kan yasağının nitelenmesi

- Arapça 2:173: `حَرَّمَ عَلَيْكُمُ ٱلْمَيْتَةَ وَٱلدَّمَ`
- Arapça 6:145: `إِلَّآ أَن يَكُونَ مَيْتَةً أَوْ دَمًا مَّسْفُوحًا`
- Aday: `specified_by`; 145’te kanın akıtılmış oluşu açık niteleme olarak eklenir. Bu bağ bütün yasak listelerinin tam eşitliği değildir.
- Sınır: İki ayetin zaruret hükümleri koparılmaz; 145’teki vahiy ve yiyecek bağlamı diğer bütün hukuk alanlarına yayılmaz. **S4 bu ayet çiftine doğrudan başvurur.** Önce mevcut 2:173 kanonik önermeleri denetlenmeli; aynı dış uç çoğaltılmamalı.

### A5 · 6:131 ile 17:15 — bildirimden önce sorumlu tutma sınırı

- Arapça 6:131: `أَن لَّمْ يَكُن رَّبُّكَ مُهْلِكَ ٱلْقُرَىٰ بِظُلْمٍ وَأَهْلُهَا غَٰفِلُونَ`
- Arapça 17:15: `وَمَا كُنَّا مُعَذِّبِينَ حَتَّىٰ نَبْعَثَ رَسُولًا`
- Aday: `complemented_by`; habersiz halkın helâki ile elçi gönderilmeden azap etmeme farklı ifadelerle karşılaştırılır.
- Sınır: Toplumun helâki, her bireysel sıkıntı veya her doğal afetle eşitlenmez. 6:131’deki `بِظُلْمٍ` bağlantısı ayrıca işlenmeli; 130’daki uyarı bağlamı atlanmamalı. S3 ilk pasajı açıklıyor; 17:15 kaynak karşılaştırması henüz yapılmadı.

### A6 · 6:137 ile 6:151 — çocuk öldürmenin hoş gösterilmesi ve yasak

- Arapça 6:137: `زَيَّنَ لِكَثِيرٍ مِّنَ ٱلْمُشْرِكِينَ قَتْلَ أَوْلَٰدِهِمْ شُرَكَآؤُهُمْ`
- Arapça 6:151: `وَلَا تَقْتُلُوٓا۟ أَوْلَٰدَكُم مِّنْ إِمْلَٰقٍ`
- Aday: `contrasted_with`; hoş gösterilen öldürme eylemi ile bildirilen yasak karşı karşıya gelir. S6 çocuk öldürme açıklamasında 137 ve 140’a açıkça başvurur.
- Sınır: 137’nin hoş gösterme öznesi `شُرَكَآؤُهُمْ`; Allah değildir. 137’nin bütün olaylarına 151’in yoksulluk gerekçesi atanmamalı. `لِكَثِيرٍ` nicelik sınırı ve 151’in rızık açıklaması ayrı korunmalı; bu adaydan güncel tıbbî/hukukî karar üretilmez.

### A7 · 6:138 → 6:150 — uydurma yasak iddiasına kanıt talebi

- Arapça 6:138: `وَقَالُوا۟ هَٰذِهِۦٓ أَنْعَٰمٌ وَحَرْثٌ حِجْرٌ`
- Arapça 6:150: `قُلْ هَلُمَّ شُهَدَآءَكُمُ ٱلَّذِينَ يَشْهَدُونَ أَنَّ ٱللَّهَ حَرَّمَ هَٰذَا`
- Aday: `narrative_resolved_by`; aktarılan yasak iddiaları, Allah’a nispet için delil talebiyle sorgulanır. S5 bu bağlamı açıklar.
- Sınır: 138’deki sözler ilâhî yasaklar değildir. 150’de “şahit getir” ifadesi her getirilen şahidi kabul şartı oluşturmaz; devamındaki `فَإِن شَهِدُوا۟ فَلَا تَشْهَدْ مَعَهُمْ` ayrı ve görünür kalmalı.

### A8 · 4:160 → 6:146 — belirli topluluğa bildirilen yasakların ayrıntısı

- Arapça 4:160: `فَبِظُلْمٍ مِّنَ ٱلَّذِينَ هَادُوا۟ حَرَّمْنَا عَلَيْهِمْ طَيِّبَٰتٍ أُحِلَّتْ لَهُمْ`
- Arapça 6:146: `وَعَلَى ٱلَّذِينَ هَادُوا۟ حَرَّمْنَا كُلَّ ذِى ظُفُرٍ`
- Aday: `specified_by`; iyi yiyeceklerin yasaklanması bildirimi belirli bir hayvan sınıfıyla ayrıntılanır.
- Sınır: Muhatap topluluk açık tutulur; 145’in genel yiyecek çerçevesine tarihsel yasak otomatik taşınmaz. Aynı ayetteki yağ yasağı ayrı önerme ve sırt/bağırsak/kemiğe karışan yağ istisnaları gerektirir. `ذِى ظُفُرٍ` için taksonomi tahmin edilmemeli. Bu çiftin birincil tefsir karşılaştırması henüz yapılmadı.

### A9 · 6:148 ile 6:149 — aynı karşı-olgusal kalıp, farklı konuşmacı ve sonuç

- Arapça 6:148: `لَوْ شَآءَ ٱللَّهُ مَآ أَشْرَكْنَا`
- Arapça 6:149: `فَلَوْ شَآءَ لَهَدَىٰكُمْ أَجْمَعِينَ`
- Aday: `contrasted_with`; ayrıca analitik bir alıntı/cevap karşılaştırması. İlk söz müşriklere atfedilir; ikincisi “de ki” ile bildirilecek cevaptır. Sonuç yüklemleri de ortak koşmama ile herkesi doğruya yöneltme olarak farklıdır.
- Sınır: İrade ifadesi üzerinden şirk veya uydurma yasağa ilâhî onay çıkarılmaz; iki cümle eşdeğer yapılmaz. S1 sorumluluk ayrımını, S5 149’daki delil bildirimini destekler. 148’in tam tefsiri ayrıca okunmalı.

### A10 · 6:151 ile 17:31 — yoksulluk kaydı ve rızık cümlesinin yönü

- Arapça 6:151: `وَلَا تَقْتُلُوٓا۟ أَوْلَٰدَكُم مِّنْ إِمْلَٰقٍ`
- Arapça 17:31: `وَلَا تَقْتُلُوٓا۟ أَوْلَٰدَكُمْ خَشْيَةَ إِمْلَٰقٍ`
- Aday: `complemented_by`; aynı yasağın gerekçe ifadeleri ve sonraki rızık zamirleri analitik olarak karşılaştırılır: 151’de muhataplar–çocuklar; 17:31’de çocuklar–muhataplar sıralaması.
- Sınır: `مِنْ إِمْلَاقٍ` ile `خَشْيَةَ إِمْلَاقٍ` arasındaki biçim farkı korunur; bundan tek başına kesin sosyal durum sınıflaması veya ayrı hukukî izin üretilmez. S6 ilk pasajı açıklar; ikinci ayetin tefsiri henüz karşılaştırılmadı.

### A11 · 6:152 → 4:135 — sözde adaletin tanıklık alanı

- Arapça 6:152: `وَإِذَا قُلْتُمْ فَٱعْدِلُوا۟ وَلَوْ كَانَ ذَا قُرْبَىٰ`
- Arapça 4:135: `كُونُوا۟ قَوَّٰمِينَ بِٱلْقِسْطِ شُهَدَآءَ لِلَّهِ وَلَوْ عَلَىٰٓ أَنفُسِكُمْ أَوِ ٱلْوَٰلِدَيْنِ وَٱلْأَقْرَبِينَ`
- Aday: `principle_applied_by`; genel sözde adalet buyruğu, tanıklık ve kişinin/ailesinin aleyhine olma durumunda somutlaşır. S6 sözde adaletin geniş kapsamını açıklar.
- Sınır: 4:135’e bütün 6:152 hükümleri aktarılmaz; ölçü-tartı ve yetim malı ayrı kalır. Yön genel söz ilkesi → tanıklık uygulamasıdır. `eth-4-135-witness` gibi mevcut kanonik uç yeniden kullanılmalı; bu turda çift için kaynak atfı kurulmadı.

### A12 · 6:164 → 35:18 — başkasının yükünü taşımama ve yakınından yardım isteme

- Arapça 6:164: `وَلَا تَزِرُ وَازِرَةٌ وِزْرَ أُخْرَىٰ`
- Arapça 35:18: `وَإِن تَدْعُ مُثْقَلَةٌ إِلَىٰ حِمْلِهَا لَا يُحْمَلْ مِنْهُ شَىْءٌ وَلَوْ كَانَ ذَا قُرْبَىٰٓ`
- Aday: `specified_by`; kişisel sorumluluk ilkesi, yükü ağır gelenin yakınından taşıma yardımı istemesi halinde de korunur. Hedef olarak aynı cümleyi yinelemek yerine ikinci ayetin eklediği belirli durum seçilir. S7 ve S8 iki tarafın anlam sınırını destekler; bu çiftin açık kaynak atfı varmış gibi sunulmaz.
- Sınır: Günah/sorumluluk yükü ile fiziksel yardım, dayanışma veya tazminat aynılaştırılmaz. Başkasını saptıran kişinin kendi fiilinden doğan sorumluluğu ayrı sorudur; 16:25/29:13 karşılaştırması kaynaklı yeni inceleme olmadan otomatik çözülmez.

## Seed çalışmasına devredilecek kritik sınırlar

- **111–117:** 111’de üç karşı-olgusal olay, olumsuz iman sonucu ve irade istisnası ayrılmalı. 112’nin düşmanlık/telkin anlatısı emir değildir. 113’te amaç bildiren üç lâmın kime/hangi fiile bağlandığı ayrıca incelenmeli. 114’te peygamberin birinci şahıs sorusu ile ilâhî hitap ayrılmalı. 115’in doğruluk/adalet ve sözün değiştirilemezliği tek boş “vahiy” etiketi yapılmamalı. 116’daki zan eleştirisi bütün dönemlerin çoğunluk kararlarına kategorik hüküm olarak taşınmamalı.
- **118–125:** Allah’ın adı, yemek izni/yasağı ve zaruret farklı kayıtlar. 121’in son şartı yerel tartışma bağlamını taşır; her tür itaat tekfir gerekçesine çevrilmez. Besmelenin unutulması/kasten terk edilmesi gibi ihtilaflar henüz araştırılmadı. 122’deki ölüm/dirilik ve ışık/karanlık temsilini biyolojik ölüm olayı gibi modelleme. 123’te `لِيَمْكُرُوا۟` kapsamı ve hilenin kendilerine dönmesi; 124’te insanların elçilik talebi ile Allah’ın cevap/uyarısı; 125’te irade, göğsün açılması/daralması ve benzetme ayrı tutulmalı.
- **126–135:** 127’de `بِمَا كَانُوا۟ يَعْمَلُونَ` velâyet bildirimine bağlanır; yalnız “yol” kelimesi bu sonucu doğuran fiil sayılmaz. 128’de toplama anlatısı, cinlere hitap, insan dostların itirafı, ilâhî cevap ve `إِلَّا مَا شَآءَ ٱللَّهُ` ayrılmalı; istisnadan kesin süre hesaplanmamalı. 130’da elçi sorusu, insan/cin sözü ve anlatıcının dünya hayatı değerlendirmesi karışmamalı. 133’teki değiştirme şartlıdır; 134 vaat ve engelleyememe, 135 ise tehdit/hesaplaşma bağlamıdır; kötülük yapma izni değildir.
- **136–150:** 136,138,139 ve148’de alıntı/iddaa sınırları hayati. 139’daki ölü doğma şartı insan uydurması düzenlemenin içinde, Allah’ın koyduğu ruhsat değildir. 141’de ürünün yetişmesi, hasat günündeki hak ve israf yasağı ayrı; hakkın oranı Arapçadan uydurulmaz. 143–144’ün soru alternatifleri kabul edilmiş haram sınıfları değildir. 145’in zaruret istisnası ve146’nın muhatabı/yağ istisnaları taşınırken kaybolmamalı. 150’de şahitlik iddiası ile geçerli delil birbirine eşitlenmemeli.
- **151–160:** 151 ve152 tek önerme olamaz. Şirk, ana-baba, çocuklar, açık/gizli kötülük, can, yetim malı, ölçü, güç sınırı, söz ve ahit ayrı birimlerdir. `إِلَّا بِٱلْحَقِّ` özel kişiye ceza yetkisi vermez. Yetim malında ahsen istisnası ve rüşd son sınırı korunmalı. 153’ün yol ifadesi önceki buyrukları kapsar. 154’te `عَلَى ٱلَّذِىٓ أَحْسَنَ` yorumu açık; 156–157 gelecekte öne sürülebilecek mazeret alıntılarıdır. 158’de bazı işaretlerin gelişi, önceki iman ve hayır kazanma ayrımları tek “geç tövbe” etiketine sıkıştırılmamalı. 159’u belirli modern gruplara eşleme. 160’ta iyilik için on kat ve kötülük için denklik iki farklı karşılık hükmüdür.
- **161–165:** Peygambere söylenmesi emredilen birinci şahıs sözleri Allah’ın kendi ibadetini bildirmesi gibi okunmamalı. S7’ye göre nüsük=ibadet/kurban iki okuması korunmalı; “ilk müslüman” bütün tarihte ilk insan anlamına sabitlenmemeli. 164’te rab aramama, kişisel kazanım, başkasının yükü ve dönüş ayrı. 165’te imkân/derece farklılığı sınama amacına bağlıdır; ahlâkî üstünlük veya sınırsız egemenlik ruhsatı değildir.

## Sonraki somut adım

Önce eksik birincil açıklamaları edin; sonra mevcut kanonik önermeleri tara. Özellikle 2:173, 4:135, 4:160 ve 6:164 gibi daha önce dış uç olarak işlenmiş olabilecek ayetleri çoğaltma. Her adayın iki sınırlı önermesini yazdıktan sonra tür/yön denetimi yap; genel ilke→uygulama ile yargı→gerekçe yönlerini ayır. Bağın öncülü yalnız isimlendirme, ahit alma veya yemin söyleme ise onu fiilin gerçekleşmesi ya da yeterli sebep gibi türleme. Bu notlardan otomatik seed veya tamamlanma manifesti üretme.
