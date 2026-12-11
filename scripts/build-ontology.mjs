import {readFile,writeFile,rename} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {arabicView,findArabic,makeClaim,lexicalMentions,deriveRelations,sha256,normalizeArabic} from './ontology-extract.mjs';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
export const ONTOLOGY_VERSION='2026.12.10.3';
const EXTRACTION_VERSION='arabic-clause-frames-1.1.0';

function buildRules(){
  const rules=[];
  function add(patternAr,subjectId,predicateId,objectId,labelTr,{polarity='positive',modality='assertion',context={},id,originalPatternAr}={}){rules.push({ruleId:id||`rule-${sha256([patternAr,subjectId,predicateId,objectId,polarity,modality].join('|')).slice(0,12)}`,patternAr,subjectId,predicateId,objectId,labelTr,polarity,modality,context,...(originalPatternAr?{originalPatternAr}:{}),scopeNoteTr:'Arapça cümle kalıbından çıkarılmış inceleme adayıdır. Yalnız belirtilen rol/eylem parçasını temsil eder; tüm ayet anlamı ve zamir çözümü tamamlanmış değildir.'});}
  const attributes=[['غفور','forgiving','bağışlayıcılık'],['رحيم','merciful','rahmet'],['عليم','knowing','bilme'],['حكيم','wise','hikmet'],['سميع','hearing','işitme'],['بصير','sight','görme'],['قدير','power','kudret'],['حي','life','hayat']];
  for(const [ar,id,tr] of attributes){
    for(const actor of [['الله','allah','Allah'],['ربك','lord','Rab']]){
      for(const connector of ['', 'كان ', 'بكل شيء ', 'بما تعملون ']){
        add(`${actor[0]} ${connector}${ar}`,actor[1],'has_attribute',id,`${actor[2]}, seçili Arapça ifadede ${tr} niteliğiyle anılır.`);
        if(connector==='كان ')add(`${actor[0]} ${connector}${ar}ا`,actor[1],'has_attribute',id,`${actor[2]}, seçili Arapça ifadede ${tr} niteliğiyle anılır.`);
      }
    }
  }
  // The second nominal attribute is extracted only when the explicit subject and
  // first attribute are part of the matched clause, never from a word in isolation.
  for(const [firstAr] of attributes)for(const [secondAr,id,tr]of attributes){
    if(firstAr===secondAr)continue;
    add(`الله ${firstAr} ${secondAr}`,'allah','has_attribute',id,`Allah, bu iki sıfatlı Arapça cümlede ${tr} niteliğiyle de anılır.`);
    add(`الله كان ${firstAr}ا ${secondAr}ا`,'allah','has_attribute',id,`Allah, bu iki sıfatlı Arapça cümlede ${tr} niteliğiyle de anılır.`);
  }
  const loveTargets=[['المحسنين','good_doers','iyilik yapanlar'],['المتقين','god_conscious_people','takvâ sahipleri'],['الصبرين','patient_people','sabredenler'],['المقسطين','just_people','adaletle davrananlar'],['المتوكلين','trusting_people','tevekkül edenler'],['التوبين','repentant_people','tövbe edenler'],['المتطهرين','pure_people','temizlenenler']];
  for(const [ar,id,tr]of loveTargets)add(`الله يحب ${ar}`,'allah','loves',id,`Allah’ın ${tr} ile sevgi ilişkisi açık özne ve yüklemle belirtilir.`);
  const noLoveTargets=[['المعتدين','transgressors','haddi aşanlar'],['المفسدين','corruptors','bozguncular'],['الظلمين','wrongdoers','zalimler'],['المسرفين','wasteful_people','israf edenler'],['الكفرين','disbelievers','inkâr edenler']];
  for(const [ar,id,tr]of noLoveTargets)add(`الله لا يحب ${ar}`,'allah','loves',id,`Allah’ın ${tr} için sevgi yüklemi olumsuzlanır.`,{polarity:'negative'});
  for(const [ar,id,tr] of [['الظلمين','wrongdoers','zalimler'],['الكفرين','disbelievers','inkâr edenler'],['الفسقين','fasiq_people','fâsık olarak nitelenenler']])add(`الله لا يهدي القوم ${ar}`,'allah','guides',id,`Bu ayet bağlamında ${tr} için hidayet yüklemi olumsuzlanır.`,{polarity:'negative'});
  for(const [ar,id,tr]of [['الصبرين','patient_people','sabredenler'],['المتقين','god_conscious_people','takvâ sahipleri'],['المحسنين','good_doers','iyilik yapanlar']])add(`الله مع ${ar}`,'allah','supports',id,`Allah’ın ${tr} ile beraberliği belirtilir; beraberliğin yorumu bu kuralla tüketilmez.`);
  for(const [phrase,object,tr]of [['ما تعملون','accountable_actions','yapılanlar'],['ما تفعلون','accountable_actions','yapılanlar'],['كل شيء','all_creation','her şey'],['ما في السموت والارض','heavens_and_earth','göklerde ve yerde olanlar']])add(`الله يعلم ${phrase}`,'allah','knows',object,`Allah’ın ${tr} hakkındaki bilgisi ifade edilir.`);

  const commands=[
    ['اعبدوا الله','worships','allah','Allah’a kulluk çağrısı yapılır.'],
    ['اعبدوا ربكم','worships','lord','Rabbe kulluk çağrısı yapılır.'],
    ['اقيموا الصلوة','establishes','prayer','Hitap edilenlere namazı yerine getirme çağrısı yapılır.'],
    ['اقم الصلوة','establishes','prayer','Hitap edilen kişiye namazı yerine getirme çağrısı yapılır.'],
    ['اتوا الزكوة','gives','almsgiving','Hitap edilenlere zekât verme çağrısı yapılır.'],
    ['استعينوا بالصبر والصلوة','seeks_help_through','patience_and_prayer','Sabır ve namazla yardım isteme çağrısı yapılır.'],
    ['اتقوا الله','performs','god_consciousness','Allah’a karşı sorumluluk bilinci çağrısı yapılır.'],
    ['اذكروا الله','performs','remembrance','Allah’ı anma çağrısı yapılır.'],
    ['استغفروا ربكم','asks_for','forgiveness','Rabden bağışlanma isteme çağrısı yapılır.'],
    ['استغفروا الله','asks_for','forgiveness','Allah’tan bağışlanma isteme çağrısı yapılır.'],
    ['توبوا الي الله','performs','repentance','Allah’a tövbe çağrısı yapılır.'],
    ['انفقوا في سبيل الله','performs','spending','Allah yolunda harcama çağrısı yapılır.'],
    ['توكل علي الله','trusts','allah','Allah’a tevekkül çağrısı yapılır.'],
    ['فليتوكل المؤمنون','performs','trust','Müminlere tevekkül çağrısı yapılır.'],
    ['اطيعوا الله','performs','obedience','Allah’a itaat çağrısı yapılır.'],
    ['اقرا باسم ربك','recites','divine_name','Rabbin adıyla okuma çağrısı yapılır.'],
    ['اوفوا بالعهد','performs','pledge_fulfillment','Ahde bağlılık çağrısı yapılır.'],
    ['اوفوا الكيل','performs','justice','Ölçüyü tam tutma çağrısı yapılır.'],
    ['اوفوا المكيال والميزان','performs','justice','Ölçü ve tartıyı tam tutma çağrısı yapılır.'],
  ];
  // Removing vowels merges some past-tense and imperative forms. Keep these
  // commands only when the untouched original contains the imperative vowels.
  const imperativeGuards=new Map([['اتوا الزكوة','ءَاتُوا'],['اتقوا الله','تَّقُوا'],['استغفروا ربكم','فِرُوا'],['استغفروا الله','فِرُوا'],['انفقوا في سبيل الله','فِقُوا'],['توكل علي الله','كَّلْ'],['اوفوا بالعهد','فُوا'],['اوفوا الكيل','فُوا'],['اوفوا المكيال والميزان','فُوا']]);
  for(const [phrase,predicate,object,label]of commands)add(phrase,phrase==='فليتوكل المؤمنون'?'believers':'recipient',predicate,object,label,{modality:'command',originalPatternAr:imperativeGuards.get(phrase),context:{addresseeId:'recipient',resolution:'addressed_role_identity_unresolved'}});
  const prohibitions=[
    ['لا تشركوا','performs','polytheism','Ortak koşmama çağrısı yapılır.'],
    ['لا تشرك بالله','performs','polytheism','Allah’a ortak koşmama çağrısı yapılır.'],
    ['لا تعتدوا','performs','aggression','Haddi aşmama çağrısı yapılır.'],
    ['لا تسرفوا','performs','extravagance','İsraf etmeme çağrısı yapılır.'],
    ['لا تفسدوا في الارض','performs','corruption','Yeryüzünde bozgunculuk yapmama çağrısı yapılır.'],
    ['لا تقربوا مال اليتيم','performs','orphan_abuse','Yetim malına yaklaşmama ifadesi geçer; devamındaki istisnalar ayrıca incelenmelidir.'],
    ['لا تقتلوا النفس','performs','killing','Can öldürmeme ifadesi geçer; ayetin devamındaki kayıt ve istisnalar ayrıca incelenmelidir.'],
    ['لا تقتلوا اولدكم','performs','killing','Çocukları öldürmeme ifadesi geçer.'],
    ['لا تزر وازرة وزر اخري','bears','personal_burden','Bir yük taşıyanın başkasının yükünü taşımaması ifade edilir.'],
    ['لا تقنطوا من رحمة الله','performs','despair','Allah’ın rahmetinden ümit kesmeme çağrısı yapılır.'],
    ['لا تتبع الهوي','performs','ego_desire','Hevâya uymama çağrısı yapılır.'],
    ['لا تتبعوا الهوي','performs','ego_desire','Hevâya uymama çağrısı yapılır.'],
    ['لا تبخسوا الناس اشياءهم','performs','injustice_in_trade','İnsanların haklarını eksiltmeme çağrısı yapılır.'],
    ['لا تقربوا الفوحش','performs','indecency','Hayâsızlıklara yaklaşmama çağrısı yapılır.'],
  ];
  for(const [phrase,predicate,object,label]of prohibitions)add(phrase,predicate==='bears'?'soul':'recipient',predicate,object,label,{modality:predicate==='bears'?'assertion':'prohibition',polarity:'negative',context:{resolution:'bounded_clause_only'}});

  // Descriptive clauses have two semantic roles. Bare words such as ایمان or
  // صلاة never enter this branch; they remain lexical mentions below.
  add('الذين امنوا وعملوا الصلحت','believers','performs','good_deeds','İman edenlerin iyi işler yaptığı alt grup tarif edilir; bütün müminler için ayrı bir genelleme kurulmaz.',{modality:'description',context:{scope:'relative_subgroup'}});
  add('الذين يقيمون الصلوة',null,'establishes','prayer','Namazı yerine getiren grup tarif edilir; kimliği pasajdan ayrıca çözülmelidir.',{modality:'description',context:{scope:'relative_subgroup'}});
  add('يقيمون الصلوة ويؤتون الزكوة',null,'gives','almsgiving','Namaz ve zekât fiilleri birlikte nitelenir; özne bu kısa kalıptan çözülmez.',{modality:'description'});
  // Time and created-object roles are kept distinct from creator identity.
  add('خلق السموت والارض',null,'creates','heavens_and_earth','Gökler ve yer yaratma eyleminin nesnesidir; failin kimliği bu kalıpta açık adla verilmez.',{context:{resolution:'subject_unresolved'}});
  add('خلقكم من تراب',null,'creates','human','İnsanın topraktan yaratılışı ifade edilir; fail zamirinin kimliği otomatik çözülmez.',{context:{resolution:'subject_unresolved',roleNoteTr:'Malzeme: toprak; muhataplar: insanlar.'}});
  add('انزل من السماء ماء',null,'sends_down','water','Gökten su indirme eylemi belirtilir; fail bu kısa kalıpta çözülmez.',{context:{resolution:'subject_unresolved',roleNoteTr:'Kaynak yön: gök; nesne: su.'}});
  add('انزلنا من السماء ماء',null,'sends_down','water','Gökten su indirme birinci çoğul şahısla anlatılır; fail kimliği ayrıca çözülmelidir.',{context:{resolution:'subject_unresolved',roleNoteTr:'Kaynak yön: gök; nesne: su.'}});
  add('الله الذي خلق','allah','performs','creation','Allah, yaratma eyleminin açık öznesi olarak anılır; yaratılan nesnenin devamı ayrıca incelenir.');
  add('ان مع العسر يسرا','hardship','accompanies','ease','Zorlukla beraber kolaylık bulunduğu ifade edilir.');
  add('لا اله الا هو',null,'professes_uniqueness','oneness','İlâhın birliği zamirli ifadeyle belirtilir; zamirin göndergesi kalıptan otomatik çıkarılmaz.');
  return rules;
}

function uniqueById(records,name){const map=new Map();for(const record of records){if(map.has(record.id))throw new Error(`${name} duplicate id ${record.id}`);map.set(record.id,record);}return [...map.values()];}
function assertSemanticReferences(claims,concepts,predicates,verses){
  const c=new Set(concepts.map(x=>x.id)),p=new Set(predicates.map(x=>x.id)),v=new Map(verses.map(x=>[x.id,x]));
  for(const x of concepts)for(const parent of x.parentIds||[])if(!c.has(parent))throw new Error(`Concept ${x.id} missing parent ${parent}`);
  for(const claim of claims){if(!p.has(claim.predicateId))throw new Error(`Unknown predicate: ${claim.predicateId}`);for(const id of [claim.subjectId,claim.objectId,claim.context?.speakerId,claim.context?.addresseeId].filter(Boolean))if(!c.has(id))throw new Error(`Unknown concept ${id}`);const verse=v.get(claim.verseId);if(!verse||verse.arabic.slice(claim.evidence.start,claim.evidence.end)!==claim.evidence.text)throw new Error(`Invalid original Arabic anchor ${claim.id}`);for(const id of claim.context?.contextVerseIds||[])if(!v.has(id))throw new Error(`Invalid context verse ${id}`);}
}

export function compileOntology(corpus,catalog,seedData,extras=[]){
  // Keep the extraction input explicitly Arabic-only, even though the displayed
  // corpus file also carries a separately sourced Turkish meal.
  const verses=corpus.verses.map(({id,arabic,arabicBismillahIncluded,arabicBismillahPrefix})=>({id,arabic,arabicBismillahIncluded,arabicBismillahPrefix}));
  const concepts=uniqueById([...catalog.concepts,...extras.flatMap(x=>x.additionalConcepts||[])],'concept');
  const predicates=uniqueById([...catalog.predicates,...extras.flatMap(x=>x.additionalPredicates||[])],'predicate');
  const allSeeds=[...seedData.claims,...extras.flatMap(x=>x.claims||[])];
  const seedByVerse=new Map();for(const seed of allSeeds){if(!seedByVerse.has(seed.verseId))seedByVerse.set(seed.verseId,[]);seedByVerse.get(seed.verseId).push(seed);}
  const claims=[],mentions=[],inventory=[],rules=buildRules(),badSeeds=[];
  for(const verse of verses){const view=arabicView(verse),local=new Map();
    for(const record of seedByVerse.get(verse.id)||[]){const claim=makeClaim({verse,view,record,status:'editorial_draft',method:'editorial_arabic_clause_v1'});if(!claim){badSeeds.push(`${record.verseId}: ${record.patternAr}`);continue;}local.set(claim.id,claim);}
    for(const record of rules){const claim=makeClaim({verse,view,record,status:'rule_candidate',method:EXTRACTION_VERSION});if(claim&&!local.has(claim.id))local.set(claim.id,claim);}
    const localClaims=[...local.values()],localMentions=lexicalMentions(verse,view,concepts);
    claims.push(...localClaims);mentions.push(...localMentions);
    inventory.push({id:verse.id,arabicHash:sha256(verse.arabic),coverage:localClaims.length?'semantic_draft':localMentions.length?'mentions_only':'pending',claimIds:localClaims.map(c=>c.id),mentionIds:localMentions.map(m=>m.id),conceptIds:[...new Set(localClaims.flatMap(c=>[c.subjectId,c.objectId]).filter(Boolean))],complete:false,partialSemantic:localClaims.length>0,hasEditorialClaims:localClaims.some(c=>c.status==='editorial_draft'),hasRuleClaims:localClaims.some(c=>c.status==='rule_candidate'),excludedPrefixLength:view.offset,pendingReasonTr:localClaims.length?'Seçili anlam parçaları modellenmiştir; ayetin bütün anlamı henüz tamamlanmadı.':localMentions.length?'Arapça kavram değinileri bulundu; anlam önermesi henüz hazırlanmadı.':'Bu ayetin anlam anotasyonu henüz hazırlanmadı.'});
  }
  if(badSeeds.length)throw new Error(`Unmatched Arabic seed anchors:\n${badSeeds.join('\n')}`);
  assertSemanticReferences(claims,concepts,predicates,verses);
  const relations=deriveRelations(claims,EXTRACTION_VERSION,[...(seedData.semanticBridges||[]),...extras.flatMap(x=>x.semanticBridges||[])]);
  const arabicSourceHash=sha256(verses.map(v=>`${v.id}\t${v.arabic}`).join('\n'));
  const ontologyHash=sha256(JSON.stringify({concepts,predicates,verses:inventory,claims,mentions,relations}));
  const count={verses:inventory.length,concepts:concepts.length,predicates:predicates.length,claims:claims.length,editorialClaims:claims.filter(c=>c.status==='editorial_draft').length,ruleClaims:claims.filter(c=>c.status==='rule_candidate').length,mentions:mentions.length,relations:relations.length,versesWithClaims:inventory.filter(v=>v.claimIds.length).length,versesWithEditorialClaims:inventory.filter(v=>v.hasEditorialClaims).length,versesWithRuleClaims:inventory.filter(v=>v.hasRuleClaims).length,versesMentionsOnly:inventory.filter(v=>v.coverage==='mentions_only').length,versesPending:inventory.filter(v=>v.coverage==='pending').length,fullyReviewedVerses:0};
  const surahCoverage=Array.from({length:114},(_,i)=>{const id=i+1,rows=inventory.filter(v=>+v.id.split(':')[0]===id);return {id,verseCount:rows.length,semanticDraft:rows.filter(v=>v.coverage==='semantic_draft').length,mentionsOnly:rows.filter(v=>v.coverage==='mentions_only').length,pending:rows.filter(v=>v.coverage==='pending').length,editorial:rows.filter(v=>v.hasEditorialClaims).length,claimCount:rows.reduce((n,v)=>n+v.claimIds.length,0)};});
  return {metadata:{schemaVersion:'1.0.0',version:ONTOLOGY_VERSION,snapshotId:`${ONTOLOGY_VERSION}-${ontologyHash.slice(0,16)}`,ontologyHash,arabicSourceHash,sourceHash:arabicSourceHash,arabicSourceId:'tanzil',extractionVersion:EXTRACTION_VERSION,extractionInput:'arabic_only',presentationLanguage:'tr',builtAt:'2026-12-10',counts:count,sourceSerialization:'UTF-8 verses.map(v => `${v.id}\\t${v.arabic}`).join("\\n"); canonical corpus order; no final newline',ontologySerialization:'SHA256 UTF-8 JSON.stringify({concepts,predicates,verses,claims,mentions,relations}) in builder key order; no timestamps',policyTr:'Kalıcı ve sürümlü araştırma grafı. Kaynak Arapça değişmeden saklanır. Kavram değinileri, anlam taslakları ve ayetler arası türetilmiş öneriler ayrı kayıtlardır. Hiçbir ayet bütünüyle yorumlanmış/ilmî olarak onaylanmış sayılmaz.',relationPolicyTr:'Ayet kenarları anlam önermelerinin yüklem, nesne, kutupluluk ve kip uyumundan önceden üretilir; sözcük benzerliği veya yalnız ortak kavram kenar üretmez. Uyumlu önerme grubundaki bütün farklı ayet çiftleri saklanır; ayrıca gerekçesi ve iki Arapça kanıtı bulunan editoryal karşılaştırma köprüleri eklenir. Bu, henüz anotasyonlanmamış anlamların kapsandığı anlamına gelmez.',researchReferences:[{id:'qac-ontology-reference',title:'Quranic Arabic Corpus — Ontology of Quranic Concepts',url:'https://corpus.quran.com/ontology.jsp',status:'architecture_reference_not_imported',notesTr:'Kavram, semantik rol ve zamir çözümü yaklaşımı araştırıldı. QAC ontoloji veya morfoloji dosyaları bu veri kümesine ithal edilmedi.'},{id:'qac-download-reference',title:'Quranic Arabic Corpus — Data download',url:'https://corpus.quran.com/download/',status:'not_imported',notesTr:'Resmî indirme sayfası morfoloji 0.4 ve kullanım şartlarını sunar; bu yapı tam QAC ontolojisinin indirilip kullanıldığı iddiası taşımaz.'}],rules:rules.map(({ruleId,patternAr,originalPatternAr,predicateId,polarity,modality})=>({id:ruleId,patternAr,...(originalPatternAr?{originalPatternAr}:{}),predicateId,polarity,modality}))},concepts,predicates,verses:inventory,claims,mentions,relations,surahCoverage};
}

export async function buildOntology(){const read=async path=>JSON.parse(await readFile(resolve(root,path),'utf8'));const [corpus,catalog,seeds]=await Promise.all([read('data/corpus.json'),read('data/ontology-concepts.json'),read('data/ontology-seeds.json')]);const extras=[];for(const path of ['data/ontology-seeds-short-surahs.json'])if(existsSync(resolve(root,path)))extras.push(await read(path));const ontology=compileOntology(corpus,catalog,seeds,extras);const target=resolve(root,'data/ontology.json'),temporary=`${target}.${process.pid}.tmp`;await writeFile(temporary,JSON.stringify(ontology)+'\n');await rename(temporary,target);console.log(JSON.stringify({ontologySnapshot:ontology.metadata.snapshotId,...ontology.metadata.counts}));return ontology;}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await buildOntology();
