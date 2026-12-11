# Atlas V4 — arayüz sözleşmesi

`domain/atlas.mjs` özgün Arapça korpus, mevcut anlam ontolojisi ve bütün ayetleri kapsayan analiz envanteri üzerinde çalışır. Kaynak verisini değiştirmez. Kur’an Yolu dayanaklı ilişkiler ile dil/anlam analizi önerileri ayrı katmanlardır.

```js
import { createAtlas } from '../domain/atlas.mjs';
const atlas = createAtlas(corpus, ontologyData, atlasData, {
  ontology,   // mevcut createOntology() örneği; kişisel inceleme kararlarını içerir
  tafsirData, // data/tafsir-insights-v4.json; isteğe bağlı
});
```

`corpus`, `ontologyData`, `atlasData` ve `tafsirData` aynı nesne referanslarıyla verildiğinde değişmeyen büyük indeksler tekrar kullanılacaktır. İnceleme sonrası yalnız `ontology` örneği değiştirilerek factory yeniden çağrılabilir.

## Ayet incelemesi

```js
atlas.inspectVerse('6:82', { limit: 6, layer: 'all', topicId: undefined });
atlas.inspectVerse('2:282', { allFindings: true, limit: 1 }); // ayrıntıda bütün yapılar
```

Dönen nesne:

```js
{
  id, verse, labelTr, overviewTr,
  analysisLevel, analysisLabelTr,
  findings: [{ kind, labelTr, detailTr, evidenceLevel, evidencePanels }],
  topics: [{ id, labelTr, labelAr, evidenceLevel, evidencePanels }],
  claims, morphology, discourse, passages, openQuestionsTr,
  evidencePanels,
  related: [/* aşağıdaki ilişki kartları */],
  coverage, reviewedComplete: false,
  relationNoticeTr
}
```

- `verse`: özgün korpus kaydı; `arabic` ve kaynak atıfları korunur.
- `overviewTr`: mevcut anlam taslağı veya doğrudan dil bulgusundan kısa açıklama. Türkçe meal yeni bir kanıt üretmekte kullanılmaz.
- `analysisLevel`: `semantic_draft`, `structural`, `morphology` veya `unresolved`.
- `findings.kind`: `meaning`, `structure`, `discourse`, `morphology` veya `topic`.
- `evidenceLevel`: `source`, `semantic`, `structural`, `morphological`, `lexical` veya `context`.
- `openQuestionsTr`: çözülmemiş özne, zamir, bağlam veya anlam kapsamı gibi ayete özgü inceleme alanları.
- `passages`: okuma bağlamı kayıtlarıdır. Bir pasajın konusu, içindeki her ayetin anlamı diye atanmaz.
- `reviewedComplete`: her zaman `false`; analiz envanterinin tamlığı anlam çözümlemesinin tamamlandığı iddiası değildir.
- `allFindings:true`: varsayılan 8 anlam kaydı, 5 yapı ve 8 söz edimi sınırını kaldırır; uzun ayetin ayrıntılı inceleme penceresinde kullanılır.

## İlgili ayet kartları

```js
atlas.relatedVerses('6:82', { limit: 6, layer: 'all', topicId: undefined });
```

```js
{
  id, verse, labelTr,
  layer, layerLabelTr, type, typeLabelTr,
  whyTr, differenceTr,
  evidencePanels,
  relationId, relationIds,
  rankReasonsTr, statusLabelTr,
  from, to, direction,
  sourceEvidence
}
```

`layer`: `tafsir`, `analytical`, `context`. Filtre `all` tüm katmanları kapsar. `tafsir` yalnız kontrol edilmiş birincil kaynak belgesiyle desteklenen ilişkilere verilir; editoryal kıyaslar `analytical` olarak kalır. Sayısal sıralama puanı bir doğruluk olasılığı değildir ve arayüzde güven yüzdesi olarak gösterilmez.

Varsayılan `all`, ilk okuma için kalite eşiği de uygular: yalnız yaygın sıfat veya yaygın fiil + genel gönderge ortaklığını kart sayısını doldurmak için kullanmaz. Bu adaylar `analytical` filtresinde korunur; `discoveryNoteTr` sınırlı dayanaklarını açıklar. Aynı inceleme grubundan en fazla iki kaynak dışı kart seçilir. `limit` üst sınırdır, doldurulması gereken sayı değildir.

Yaygın `type` değerleri:

| Tür | Türkçe sunum |
|---|---|
| `quran_explanation` | Ayeti başka ayetle açıklama |
| `qualification` | Kapsam ve kayıt karşılaştırması |
| `narrative_parallel` | Aynı kıssanın başka anlatımı |
| `purpose` | Amaç ve sonuç ilişkisi |
| `example` | İlke ve örnek |
| `source_reference` | Tefsirde açık atıf |
| `semantic_parallel` | Benzer anlam yapısı |
| `contextual_comparison` | Bağlam karşılaştırması |
| `personal_semantic_comparison` | Kişisel anlam karşılaştırması |
| `phrase_parallel` | Benzer Arapça ifade |
| `structural_parallel` | Benzer cümle yapısı |
| `lexical_comparison` | Kelime ve kullanım karşılaştırması |
| `contrast` | Karşıtlık karşılaştırması |
| `topic_comparison` | Konu üzerinden inceleme |
| `passage_context` | Birlikte okuma bağlamı |
| `pronoun_reference` | Zamirin işaret ettiği kişi veya varlık |
| `action_role_comparison` | Eylem ve rol karşılaştırması |
| `discourse_context` | Cümlenin okuma bağlamı |

Motor bilinmeyen ama etiketli yeni ilişki türlerini `typeLabelTr` alanından sunabilir. Her kartta `whyTr` ilişkinin dayanağını, `differenceTr` ayetler arasında korunması gereken farkı açıklar. Genel sıfat / yüksek frekanslı kavram kümeleri önceliği azaltır; farklı eylem, bağlam ve kaynak türleri sonuçları çeşitlendirir. Sadece yan yana durmak anlam ilişkisi üretmez.

## Kanıt panelleri

```js
{
  id,
  kind: 'arabic' | 'source' | 'morphology',
  labelTr, verseId,
  text, start, end, language: 'ar', // Arapça panelde UTF-16 özgün metin aralığı
  sourceId, sourceTitleTr, sourceUrl,
  summaryTr, locator, verificationLabelTr,
  claimId
}
```

Kaynak panelindeki `summaryTr` kısa editoryal açıklamadır; tefsirden uzun alıntı değildir. `sourceUrl` denetlenmiş kaynağa yönlendirir. Bilinmeyen alanlar `undefined` olabilir.

`kind:'morphology'` QAC, QurAna ve okuma metadata kaynaklarını taşır. Araştırma anotasyonu tefsir kaynağı diye gösterilmez. Kart ve `explainRelation` içindeki `interpretiveDisagreement:{present:true,summaryTr}` bilinen yorum farkını ayrıca gösterir; `formalUsulClaim:false` korunur.

## İlişki açıklaması ve grafik

```js
atlas.explainRelation(relationId, { focusVerseId: '6:82' });
// Kart alanlarına ek olarak endpoints:{from:{verse,evidencePanels},to:{verse,evidencePanels}}

atlas.graph('6:82', { limit: 6, layer: 'all' });
// {focusId:'verse:6:82',nodes,edges,noticeTr}
```

Grafik düğümü: `{id:'verse:6:82',kind:'verse',verseId,ref,labelTr,summaryTr,arabic,focus,coverage}`.

Grafik kenarı: `{id,relationId,from:'verse:…',to:'verse:…',sourceFrom,sourceTo,type,layer,labelTr,whyTr,differenceTr,evidencePanels}`. `sourceFrom/sourceTo` özgün ilişkinin yönünü korur; çizim merkez ayete göre döndürülebilir. Kenara tıklanınca `explainRelation` çağrılır.

Kanıtla desteklenmeyen bir ayet için boş `related` ve açıklayıcı `relationNoticeTr` döner. Okuma bağlamı ayrıca gösterilebilir; semantik komşu uydurulmaz.

## Kapsam ve arama

```js
atlas.stats();
atlas.coverage({ surahId: 6 }); // parametresiz bütün ayetlerin hafif envanteri
atlas.searchTopics('sabır', { limit: 20 });
atlas.searchTopics('adalet nedir', { limit: 20 });
atlas.versesForTopic('patience', { limit: 60 });
atlas.topic('patience');
```

Kapsam kaydı: `{id,surah,ayah,analyzed,analysisLevel,analysisLabelTr,claimCount,topicCount,structuralCount,sourceInsightCount,relatedCandidateCount,hasSupportedRelations,meaningComplete:false}`.

`versesForTopic` kayıtları: `{id,verse,labelTr,overviewTr,evidenceLevel,evidencePanels}`. Anlam önermesi, yapı veya doğrudan kelime dayanağı olan ayetler döner; bir pasajda bulunmak tek başına konu üyeliği üretmez. Varsayılan üst sınır 60, istenebilen üst sınır 6.236'dır. `includeContext:true` açıkça istenirse bağlam düzeyindeki konu kayıtları da eklenebilir.

`searchTopics` Türkçe soru sözcüklerini ayıklayıp kalan konu ifadelerini sözlükte arar. Bu işlem yalnız var olan kayıtları bulur; Türkçe sorudan veya meal benzerliğinden graf ilişkisi üretmez.

`stats()` analizlenen ayet, anlam taslaklı ayet, dil/yapı analizi düzeyleri, kaynaklı/analitik/bağlam ilişkileri ve ilişki dayanağı olmayan ayet sayılarını ayrı verir. `completeSemanticVerses:0` korunur. `relations` ve `sourceRelations` dayanak kayıtlarını; `uniqueVersePairs` ve `sourceRelationPairs` yinelenmeyen ayet çiftlerini sayar. Kapsam tablosu factory örneği içinde önbelleğe alınır.

## GraphDB için V4 Turtle

```js
atlas.exportTurtle({ verseIds: ['6:82', '31:13'] }); // seçili altgraf
atlas.exportTurtle();                            // bütün korpus
```

Çıktı `text/turtle` metnidir. V3 canonical ontoloji ihracına V4 ayet analizleri, özgün Arapça ayet metni, dil yapıları (`StructuralFrame`), ayrı roller (`FrameRole`), UTF-16 kanıt kaynakları (`ArabicEvidence`), işaretler ve gerekçeli ilişki kayıtları (`AtlasRelation`) eklenir. Negatif veya şartlı yapı doğrudan olumlu özne–yüklem–nesne üçlüsüne çevrilmez. Kutup, kip, çatı, çözülmemiş kapsam, araştırma statüsü, kaynak atfı ve sürüm ayrı özellikler olarak korunur.

Seçili ihracın ilişkileri iki ucu da seçilmiş ayetlerle sınırlıdır. İlk okuma kalite eşiğinin geriye aldığı araştırma adayları da RDF'de statüleriyle bulunur; ihracat grafın kayıtlarını kaybetmez. Kaynak bildirimi, lisans alanları ve özgün metin atfı korunur. Mevcut V3 RDF ihracı değiştirilmez.

## Kaynak doğrulama

Yeni analiz dosyası bütün korpus ayetlerini bir kez içermeli; `metadata.arabicSourceHash` ontoloji kaynağıyla eşleşmelidir. Arapça kanıt aralıkları özgün `verse.arabic.slice(start,end)` ile birebir doğrulanır. Tefsir statüsü için denetlenmiş belge, gerçek kaynak, kaynak tarafından desteklenen ilişki ve iki uçta Arapça kanıt gerekir. Bunlar yoksa öneri kaynaklıymış gibi gösterilmez.
