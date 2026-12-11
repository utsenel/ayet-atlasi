# V5 anlam motoru ve arayüz sözleşmesi

`domain/meaning.mjs`, özgün Arapça ibareye bağlanmış sınırlı önermeleri ve aralarında önceden kaydedilmiş gerekçeli okuma ilişkilerini sunar. Sorgu anında ortak kelime, yüklem, özne, aile veya grafik yolu üzerinden yeni anlam ilişkisi üretmez. `scripts/build-meaning.mjs` tarafından oluşturulan `data/meaning-graph.json` dosyasını okur.

## Atlas entegrasyonu

```js
const atlas = createAtlas(corpus, ontologyData, atlasData, {
  ontology,       // mevcut V3 kişisel inceleme görünümü
  tafsirData,     // denetlenmiş V4 kaynak kayıtları
  meaningData    // isteğe bağlı V5 sabit anlam snapshot'ı
});
```

`meaningData` olmadığında önceki Atlas API’si çalışır. V5 etkinse varsayılan `all` görünümü önce gerekçeli anlam bağlarını, sonra mevcut denetlenmiş tefsir atıflarını gösterir. Dil/rol eşleşmeleri varsayılan kartları doldurmak için eklenmez. `layer:'meaning'`, `layer:'tafsir'`, `layer:'analytical'` ve `layer:'context'` ayrı erişim sağlar.

V3 inceleme günlüğü V5 önermelerine uygulanmaz. V3’te bir taslağı reddetmek veya kabul etmek başka sürümdeki farklı bir önermeyi değiştirmez. Sabit kaynak indeksleri veri nesnesi başına önbellekte tutulur; V3 kişisel inceleme görünümü yenilenirken yeniden çıkarım yapılmaz.

## Ayet ayrıntısı ve kartlar

`atlas.inspectVerse(id).meaning` alanı:

| Alan | İçerik |
|---|---|
| `propositions` | Ayette gerçekten modellenmiş sınırlı önermeler |
| `connections` | Bu önermelerin kaydedilmiş gerekçeli ilişki kartları |
| `families` | Önermelerin ait olduğu araştırma aileleri |
| `questionsTr` | Ailelerin araştırma soruları |
| `coverageTr` | Hazırlanan önerme ve ilişki sayısını açıkça söyleyen Türkçe metin |
| `covered` / `connected` | En az bir önerme / ilişki bulunup bulunmadığı |
| `complete` / `deepReviewed` | Bu sürümde daima `false` |
| `meaningSnapshotId` | V5 anlam sürümü |

`atlas.relatedVerses(id,{limit,layer,familyId})` ve `atlas.explainRelation(relationId)` mevcut kart biçimini korur. Anlam kartında ayrıca `fromProposition`, `toProposition`, `sourceStatementTr`, `targetStatementTr`, `bridgeTr`, `contributionTr`, `differenceTr`, `scopeTr`, `familyId`, `familyTitleTr`, `meaningSnapshotId` bulunur. `sourceProposition` ve `targetProposition`, sırasıyla `fromProposition` ve `toProposition` eş adlarıdır.

Kartın `from` ve `to` alanları ilişkinin özgün ayet yönüdür. Kartın `id` alanı, açık ayetin karşı ucudur. Ters yönde gezinmek yüklemin veya ilişkinin yönünü değiştirmez. Aynı ayet çiftinde birden fazla ilişki varsa kart `relationIds` ile hepsini korur; ayrıntı her bir ilişki kimliğiyle açılabilir.

Her önerme konuşmacı, yüklem, kutupluluk, kip, varsa aktör/nesne/muhatap ve `conditions`, `exceptions`, `purposes`, `consequences` alanlarını korur. Bu niteliklerin her biri özgün Arapça kanıt aralığına bağlıdır. Başka bir ayetteki nitelik kanıtı ancak `contextVerseIds` içinde açıkça beyan edilmişse kabul edilir. `evidencePanels` ana ibareyi ve bütün bu nitelikleri ayrı Türkçe başlıklarla sunar.

## Kaynak atfının sınırı

Bir URL, bir ortak kelime veya bir eski taslağın onaylanması kaynak atfı oluşturmaz. `source_attributed` için motor, mevcut V4 belgesini, denetim durumunu, kaynak kimliğini, URL’yi ve aynı ayet çiftini bağımsız olarak kontrol eder. Kaynağın ayet çiftine atıfta bulunması, uygulamanın bütün yapılandırılmış önermelerini veya biçimsel ilişki türünü onayladığı anlamına gelmez.

Bu nedenle atıflı kartın da önermeleri `editorial_semantic_draft`, `expertReviewed:false` kalır. Kaynak alanı `attributionScope:'verified_verse_pair_reference'` ve `sourceSupportsFormalType:false` taşır. `formalUsulClaim:false` ve `automaticLogicalInference:false` bütün kartlarda korunur.

## Soru ve araştırma rotası

```js
atlas.searchMeaning('Bir habere göre davranmadan önce ne incelenmeli?', {limit:8});
atlas.meaningRoutes('verified_knowledge', {startVerseId:'49:6', maxHops:2, limit:3});
```

Arama ailelerin Türkçe başlığı, sorusu ve kayıtlı arama terimlerinde çalışır; bu yalnız erişimdir, Arapça anlam çıkarımına Türkçe meal girişi sağlamaz. Sonuçlar aile nesnesi dizisidir: `id`, `titleTr`, `questionTr`, `summaryTr`, `verseIds`, `propositionIds`, `relationIds`, `propositionCount`, `relationCount`, `matchedTermsTr`.

Boş sorgu aileleri keşfetmek için kullanılır. `ne var` veya `ayetler` gibi, yalnız genel soru kelimeleri içeren dolu sorgu bütün ailelere eşleşmiş sayılmaz; boş sonuç döner. Böyle bir sorgu için hazırlanmış araştırma rotası varmış izlenimi üretilmez.

Rota sonucu bir dizidir. Her öğe `id`, `familyId`, `titleTr`, `questionTr`, `verseIds`, `propositions`, `steps`, `hopCount`, `noticeTr`, `meaningSnapshotId` taşır. `steps` mevcut anlam kartlarıdır; her adımda `traversal:'forward'|'reverse'` gezinme yönünü belirtir.

İki adımın birleşmesi için yalnız ara ayetin aynı olması yetmez: **ara önerme kimliğinin aynı olması gerekir**. Farklı önermelerin aynı ayette bulunması bir mantıksal köprü sayılmaz. Rotalar en çok iki kenar içerir, ayet tekrarlamaz ve son uçlar arasında yeni kenar üretmez. `inferredConclusion:null` ve `automaticLogicalInference:false` rota üzerinde açıkça yer alır.

Rotalar aynı araştırma ailesi içinde kalır. Daha uzun bir rotada zaten bulunan kenarların alt kümesinden ibaret kısa yol, ikinci öneri olarak tekrar gösterilmez. Farklı bir kayıtlı yol yoksa istenen sayıyı doldurmak için tekrar üretilmez.

`negativePairs`, kalite değerlendirme örnekleridir; gelecekte aynı ayetler arasında bağımsız ve gerekçeli bir karşılaştırma kurulmasını sonsuza kadar yasaklayan bir liste değildir. Motor yüzey benzerliğini açıkça ilişki dayanağı olarak bildiren kaydı reddeder; eksik gerekçe, okuma kazancı, fark veya kapsam da kabul edilmez.

## Kapsam ve RDF

`atlas.stats()` eski istatistikleri korur; `meaning`, `meaningSnapshotId`, `deepPropositions`, `deepRelations`, `deepCoveredVerses`, `versesWithMeaningRelations`, `meaningFamilies`, `meaningPairs` ekler. Envanterdeki 6.236 ayet, derin anlam incelemesi yapılan ayet sayısı değildir. `meaning.stats().scholarlyCompletedVerses` sıfırdır. Ayet kapsam satırlarında `meaningCovered`, `meaningPropositionCount`, `meaningRelationCount`, `meaningComplete:false` bulunur.

`atlas.exportTurtle({verseIds?})`, korunmuş V3 ve V4 RDF’sine V5’i ekler. `atlas.meaning.exportTurtle({verseIds?})` yalnız V5’i verir. Seçim verilmezse bütün kayıtlı anlam verisi çıkarılır; seçim verilirse ilişki ancak iki ucu da seçilmişse çıkarılır. Bağlamı korumak için açıkça beyan edilen ayet referansları seçimin dışına işaret edebilir.

Önerme, ilişki, rol ve nitelik IRI’ları sürüm kimliği içerir; `aa:stableId` sürümler arası kayıt kimliğini korur. Olumsuz yargı doğrudan olumlu bir özne–yüklem–nesne üçlüsüne çevrilmez. `aa:MeaningProposition`, `aa:MeaningRelation`, `aa:PropositionRole` ve `aa:ScopeQualifier` kaynak, kutupluluk, kip, kapsam ve Arapça aralığı ayrı kayıtlarla taşır. Kaynak bildirimleri ve özgün metin lisans bilgileri RDF’ye de eklenir.

V5 snapshot’ının V3 ile uyumlu kaynak sürümü `aa:compatibleOntologySnapshot` ile belirtilir; V5 önermelerinin eski V3 taslaklarından otomatik türetildiği iddia edilmez.

## Açık önerme hizalaması

Aynı Arapça ibareyi kullanmak tek başına iki önerme kimliğini birleştirmez. Derleyicide ayrıca kayıtlı bir `editorial_semantic_alignment` kararı varsa motor aynı ayet, tam ibare, kutupluluk ve konuşmacıyı yeniden kontrol eder. Şart/istisna/amaç/sonuç farkları silinemez; eski kapsam, aile, bağlam, kaynak ve inceleme notları korunur.

Kanonik önerme `alignedFromPropositionIds` ve `alignmentReasonsTr` taşır. `data.alignments` eski önermenin tüm kaydını ve açık eşleme gerekçesini saklar. RDF’de bunlar `aa:EditorialPropositionAlignment`, `aa:originalPropositionJson` ve sürümlü kanonik önerme referansı olarak çıkarılır. `owl:sameAs` veya otomatik kimlik çıkarımı üretilmez. İki kayıt 53:40 örneğinde aynı önermeyi paylaşabilir; farklı ibare veya farklı kapsam taşıyan 20:14 ve 53:39 kayıtları bu nedenle kendiliğinden birleştirilmez.
