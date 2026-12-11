# V5 — Ayet önermesinden ayetler arası anlam ilişkisine

Bu sürümün hedefi morfolojik benzerlikten ayrı, bir ayetin diğer ayeti okurken ne kazandırdığını somut önermelerle göstermek. Kaynaklar asıl Arapçadır, sunum Türkçedir. V3 `ontology.json` ve kişisel inceleme sürümü değişmez.

## Editoryal giriş paketi

Her `data/meaning-seeds/*.json` dosyası aşağıdaki alanları içerir:

```json
{
 "metadata":{"id":"ethics","method":"arabic_proposition_reading","status":"editorial_semantic_draft"},
 "families":[{"id":"verified_knowledge","titleTr":"Haberi ve bilgiyi doğrulama","questionTr":"Bir habere dayanarak davranmadan önce ne incelenmeli?","summaryTr":"...","searchTermsTr":["bilgi","haber","doğrulama"],"mainVerseIds":["49:6","17:36"]}],
 "propositions":[{
   "id":"eth-49-6-verify","verseId":"49:6","familyIds":["verified_knowledge"],
   "statementTr":"Fâsık bir haber getirirse muhatapların araştırması istenir.",
   "patternAr":"إن جاءكم فاسق بنبإ فتبينوا",
   "actor":{"id":"believers","labelTr":"İman eden muhataplar","resolution":"explicit_address"},
   "predicate":{"id":"verify_report","labelTr":"Haberin doğruluğunu araştırma"},
   "patient":{"id":"report_from_fasiq","labelTr":"Fâsıktan gelen haber"},
   "polarity":"positive","modality":"conditional_command",
   "speaker":{"id":"divine_address","labelTr":"İlâhî hitap"},
   "conditions":[{"labelTr":"Fâsığın haber getirmesi","verseId":"49:6","patternAr":"إن جاءكم فاسق بنبإ"}],
   "exceptions":[],"purposes":[{"labelTr":"Bilgisizlikle bir topluluğa zarar vermekten kaçınma","verseId":"49:6","patternAr":"أن تصيبوا قوما بجهالة"}],
   "consequences":[],"contextVerseIds":[],
   "scopeTr":"Emir belirli haber getirme koşuluna bağlıdır; bütün haberleri veya her haber vereni aynı niteleme altında toplamaz.",
   "interpretationNotesTr":[],"sourceUrls":[]
 }],
 "relations":[{
   "id":"eth-verify-to-knowledge","from":"eth-49-6-verify","to":"eth-17-36-follow",
   "type":"complemented_by","familyId":"verified_knowledge",
   "bridgeTr":"Habere dayanarak davranma, bilgisi olmayanın peşinden gitmeme ilkesiyle birlikte incelenir.",
   "contributionTr":"İlk ayet haber karşısında araştırmayı, ikinci ayet bilgi temeli olmadan izlememeyi öne çıkarır.",
   "differenceTr":"49:6 belirli haber getiren ve zarar riski; 17:36 bilgiye dayalı davranma ve insanın sorumluluğu.",
   "scopeTr":"Buradan her bilgi edinme biçimi için tek bir fıkhî ispat standardı türetilmez.",
   "evidenceStatus":"editorial_reasoned",
   "sourceUrls":[],"sourceSummaryTr":""
 }],
 "negativePairs":[{"fromVerse":"49:6","toVerse":"3:103","reasonTr":"Sırf aynı muhatap ve olmak fiili anlam köprüsü oluşturmaz."}]
}
```

- `patternAr` ve nitelik kalıpları, gerçek ayetin anlam taşıyan Arapça ibaresidir; derleyici özgün UTF-16 aralığını çıkarır ve belirsiz/eşleşmeyen ibareyi reddeder. Normalizasyon yalnız konum bulmaya yarar; saklanan kanıt özgün Arapçadır.
- Bir önerme bir yargıdır. Bir uzun ayetin bütün anlamını tek etikete sıkıştırma. Olumsuzluk, şart, istisna, maksat, aktarılan kişinin sözü ve bağlam sınırı ayrı alanlardır.
- `actor` ve `patient` yalnız ilgili önermenin rolüdür. Pasajdan çözümlenen aktör açıkça `editorial_context` olarak belirtilir; bilinmeyen kimlik doldurulmaz.
- Rolün `id` alanı bir kavram/varlık kimliğidir; önermenin kimliği değildir. Açıkça aynı referent için mevcut kanonik kimlik yeniden kullanılır (örneğin `allah`). Aynı Allah rolüne her önermede yeni `*_actor` kimliği verilmez. Buna karşılık genel muhatap, farklı alıntı konuşmacısı veya belirsiz zamir sırf Türkçe etiketi benzediği için özdeşleştirilmez. Seçilen Arapça ibarede referent zamir veya örtük özne ile bulunuyorsa çözümleme bağlamı ayrıca kaydedilir.
- Her ilişki iki kayıtlı önermeyi bağlar. `bridgeTr`, iki ayetin gerçekten kurduğu yargılar arasında ilişkiyi; `contributionTr`, birlikte okumanın kazancını; `differenceTr`, somut farkı açıklar. Genel uyarı metni bunların yerine geçmez.
- Sonraki sûrede tam incelemeye alınan bir ayetin önceki pakette dış çapası varsa önce bu kanonik önerme denetlenir. Aynı sınırlı yargı, konuşmacı, kutupluluk ve kapsam taşınıyorsa mevcut kimlik kullanılır; sırf sûre paketi değişti diye kopya önerme oluşturulmaz. Arapça ibarenin aynı olması tek başına yeterli değildir. Ortak uçlarla kurulan ilişkiler için iki önermede de tanımlı araştırma ailesi bulunmalıdır; henüz etkinleşmemiş gelecekteki bir aileye kontrolsüz başvuru eklenmez.
- Aynı konu, kök, fiil veya özne tek başına yeni anlam bağı değildir. Ontoloji kavram üst sınıfları tematik olabileceğinden bunlardan otomatik mantıksal içerme türetilmez.
- `evidenceStatus:editorial_reasoned` varsayılandır. `source_attributed` yalnız kaynağın bu ayet çiftini açıkça ilişkilendirdiği denetlenmiş atıf siciliyle ayrıca doğrulanır. Sicil, tarihsel dosya adı `data/tafsir-insights-v4.json` olan aynı şemada büyür; yeni kayıt için gerçekten okunmuş birincil kaynak, belge kimliği, açık ayet çifti, kısa özgün özet, künye, kontrol yöntemi ve tarihi gerekir. Dosyanın metadata sürümü/sayımları güncellenir; eski denetim kayıtları korunur. Bir kaynak URL'si eklemek veya genel tefsir kontrolü yapmak, yeni bir ilişkiyi kendiliğinden kaynak onaylı yapmaz.
- Kaynak özetleri özgün, kısa olmalı; tam tefsir pasajları kopyalanmaz. Metinsel ilişki ve editoryal yorum uzman kurul onayı gibi sunulmaz.

## İlişki türleri

`explained_by` açıklığa kavuşturulur; `specified_by` kapsamı ayrıntılandırılır; `conditioned_by` şartıyla birlikte okunur; `illustrated_by` örneğiyle somutlaşır; `supported_by` gerekçesiyle desteklenir; `complemented_by` tamamlayıcı yönüyle okunur; `contrasted_with` karşıt tutum veya bağlamla ayrılır; `narrative_resolved_by` anlatının sonraki açıklamasıyla anlam kazanır; `means_to_goal` araç–amaç; `cause_to_consequence` metnin kurduğu sebep–sonuç; `principle_applied_by` genel ilkenin belirli uygulaması; `reformulated_by` başka bir açık ifadeyle yeniden ele alınır.

İlişki yönü kaynak önermeden hedef önermeyedir. Ters gezinme mümkündür; etiket ve önermelerin yönü ters çevrilerek yeni bir iddia uydurulmaz. Çok adımlı rota bir inceleme yoludur, otomatik mantıksal sonuç veya fetva değildir.

## Derlenmiş veri ve motor

Root `scripts/build-meaning.mjs` yazar. Çıktı `data/meaning-graph.json`: `metadata`, `families`, `propositions`, `relations`, `verseIndex`, `negativePairs`.

- Önermeler giriş alanlarını korur; `evidence:{verseId,text,start,end,offsetUnit:'utf16',language:'ar'}` ve şart/istisna/amaç/sonuç kanıtları eklenir.
- İlişkiler `fromPropositionId`, `toPropositionId`, `fromVerseId`, `toVerseId`, özgün `from`, `to`, iki uçtaki kanıtlar ve `status:'editorial_semantic_draft'` içerir. Kaynak atfı doğrulanırsa statü ayrıca ayrılır.
- `verseIndex` bütün 6.236 ayet için `{verseId,propositionIds,relationIds,familyIds}` içerir. Boş kayıt anlamı çözülmüş demek değildir.
- `metadata` Arapça kaynak hash'i, korunmuş V3 snapshot'ı, içerik hash'i/sürüm, dürüst kapsam sayıları ve yöntem içerir.

Engine ajanı `domain/meaning.mjs` ve `domain/atlas.mjs` entegrasyonunu yazar. `createAtlas(...,{meaningData})` isteğe bağlıdır; eski çağrılar çalışır. `inspectVerse` yeni `meaning` alanını sunar: `propositions`, `connections`, `families`, `questionsTr`, `coverageTr`. Yeni `meaning` katmanı Türkçe “Anlam ilişkisi”; varsayılan ana görünüm önermeye dayanan bağı öncelikler. Çıplak dil eşleşmeleri kendi filtresinde kalır. Mevcut RDF dışa aktarımı V5 önermeleri ve gerekçeli ilişkileri kaynak/durum/olumsuzluk/şartla reified biçimde içermelidir.

Root arayüz ve derleme/yayın işlerini yapar. Motor ile arayüz alan sözleşmesi ajanlar arasında açıkça paylaşılır.

## Olumsuz değerlendirme örnekleri

`negativePairs` bir ayet çiftini her ilişki için yasaklamaz. `forbiddenBasis`, yalnız yüzey benzerliğinden aynı anlam veya aynı hüküm çıkarma gibi hatalı bağ kurma yöntemini sınar. Aynı ayet çifti, gerekçeli bir karşılaştırma veya karşıtlıkla başka bir türde bağlanabilir.

## Açık kanonik hizalama

`alignments` paketi yalnız editoryal olarak aynı sınırlı önerme olduğuna karar verilen kayıtları birleştirir. Alanlar `from`, `to`, `status:editorial_semantic_alignment`, `reasonTr`. Aynı ayet, tam özgün Arapça aralığı, kutupluluk, söyleyen ve kapsam nitelikleri doğrulanır. Kural benzerlikten mapping üretmez. Aileler, bağlam, kaynaklar ve iki kapsam notu korunur; eski önerme tam hâliyle `data.alignments[].sourceProposition` içinde saklanır. Kanonik kayıt `alignedFromPropositionIds` ve `alignmentReasonsTr` taşır. RDF’de bu işlem `owl:sameAs` olarak yayımlanmaz.

Bu sürümde Necm 40’taki çabanın görülmesi iki pakette aynı yargı olarak yer aldığı için açıkça hizalanır. Necm 39’daki hasrın ayrıntısı ile genel sorumluluk okuması, aynı ibareye dayansalar da ayrı kalır. Tâhâ 14’ün tek ilâh bildirimi ile namaz/anma emri de farklı ibare ve yargılardır.

## İlişki yönü ve yüklem yeterliliği kontrolü

Graf oku yalnız depolama sırası değildir. Her bağlantı, seçili iki önermenin gerçekten söylediği ile aşağıdaki yönde okunur:

| Tür | Kaynak → hedef | Kabul edilmeyen kayma |
| --- | --- | --- |
| explained_by | Açıklanan yargı → onu açıklayan yargı | Açıklama cümlesi ile okun ters yönlerde olması |
| supported_by | Desteklenen yargı → gerekçesi | Gerekçeyi sonuçla destekliyormuş gibi tersleme |
| specified_by | Daha genel kapsam → somut ayrıntı | Farklı gruba veya hükme ait ayrıntıyı taşıma |
| conditioned_by | Sınırlandırılan yargı → onun için geçerli şart/istisna | Başka eylemin şartını, başka gruba ait istisnayı veya yalnız psikolojik betimlemeyi hükme dönüştürme |
| principle_applied_by | Genel ilke → belirli durumda normun uygulanması | Şahitlik ile hâkimliği aynı görev sayma; yemin metnini yeminin fiilen tutulması sayma |
| cause_to_consequence | Gerçekten modellenmiş sebep → bu sebebe bağlı sonuç | Ahit alma önermesini ahdi bozma yerine kullanma; tanımlamayı yeterli sebep yapma |

Hedefin kendi şart facet’inde neden bulunması, seçilen kaynak önermenin o nedeni modellediğini göstermez. Koşulları içeren bileşik bir karşılık tek alt önermeye bağlanarak yeterli neden gibi gösterilemez. İlişki uygun olduğunda tamamlayıcı okuma veya analitik karşılaştırma olarak daraltılır; dayanak yoksa kenar kaldırılır. Aykırı bir bulgu görülürse aynı paketin aynı güçlü türdeki kalan kayıtları da yön/kapsam açısından kontrol edilir.

Birincil tefsir kontrolü, teknik derleyici ve ikinci editoryal gözle inceleme farklı aşamalardır. Hiçbiri bağımsız tefsir uzmanı onayı diye sunulmaz.
