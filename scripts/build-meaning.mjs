import {readFile,writeFile,readdir,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {arabicView,normalizeArabic,sha256,evidenceFor} from './ontology-extract.mjs';

const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
export const MEANING_VERSION='2026.12.10.5';
export const RELATION_TYPES=new Set(['explained_by','specified_by','conditioned_by','illustrated_by','supported_by','complemented_by','contrasted_with','narrative_resolved_by','means_to_goal','cause_to_consequence','principle_applied_by','reformulated_by']);
const CHECKED=new Set(['indexed_primary_page_checked','primary_page_checked','primary_source_checked','source_text_checked']);
const arr=x=>Array.isArray(x)?x:[];
const nonempty=(x,label,min=1)=>{if(typeof x!=='string'||x.trim().length<min)throw new Error(`Anlam kaydı ${label} eksik veya yetersiz.`);return x.trim();};
const url=x=>{const u=new URL(x);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw new Error('Geçersiz kaynak adresi');return u.href;};
const pair=(a,b)=>[a,b].sort().join('|');
const verseId=x=>typeof x==='string'?x:x?.verseId;
const numeric=(a,b)=>{const x=a.split(':').map(Number),y=b.split(':').map(Number);return x[0]-y[0]||x[1]-y[1];};

export function compileMeaning(corpus,ontology,packs,tafsirData={}){
 const verses=new Map(corpus.verses.map(v=>[v.id,v])),views=new Map(corpus.verses.map(v=>[v.id,arabicView(v)]));
 const sourceHash=sha256(corpus.verses.map(v=>`${v.id}\t${v.arabic}`).join('\n'));
 if(sourceHash!==ontology.metadata.arabicSourceHash)throw new Error('Anlam grafı kaynak Arapça hash uyuşmazlığı.');
 const families=new Map(),propositions=new Map(),relations=new Map(),negativePairs=[],alignments=[],aliases=new Map();
 function anchor(input,id,label){
  const view=views.get(id);if(!view)throw new Error(`${label}: ayet bulunamadı ${id}`);
  const pattern=nonempty(input.patternAr,`${label}.patternAr`),q=normalizeArabic(pattern),hits=[];
  let pos=view.text.indexOf(q);
  while(q && pos>=0){
   const before=view.text[pos-1]||'',after=view.text[pos+q.length]||'';
   const leftOk=!before||before===' '||(['و','ف'].includes(before)&&(pos<2||view.text[pos-2]===' '));
   if(leftOk&&(!after||after===' '))hits.push(pos);
   pos=view.text.indexOf(q,pos+1);
  }
  if(!hits.length)throw new Error(`${label} / ${id}: Arapça ibare bulunamadı: ${pattern}`);
  if(hits.length>1 && input.occurrence===undefined)throw new Error(`${label}: yinelenen Arapça ibare; occurrence belirt: ${id}`);
  const occurrence=input.occurrence===undefined?0:Number(input.occurrence);
  if(!Number.isInteger(occurrence)||occurrence<0||hits[occurrence]===undefined)throw new Error(`${label}: geçersiz veya bulunamayan occurrence`);
  const evidence=evidenceFor(view,hits[occurrence],q.length);
  return {...evidence,verseId:id,offsetUnit:'utf16',language:'ar'};
 }
 function facet(f,owner,name){const id=f.verseId||owner.verseId;if(id!==owner.verseId&&!arr(owner.contextVerseIds).includes(id))throw new Error(`${owner.id}: ${name} kanıtı için bağlam ayeti belirtilmeli: ${id}`);return {...f,verseId:id,labelTr:nonempty(f.labelTr,`${owner.id}.${name}`,5),evidence:anchor(f,id,`${owner.id}.${name}`)};}
 for(const pack of packs){
  if(!pack?.metadata?.id)throw new Error('Anlam paketi metadata.id gerekli');
  for(const f of arr(pack.families)){if(families.has(f.id))throw new Error(`Yinelenen aile: ${f.id}`);nonempty(f.id,'family.id');nonempty(f.titleTr,'family.titleTr',4);nonempty(f.questionTr,'family.questionTr',10);nonempty(f.summaryTr,'family.summaryTr',15);for(const id of arr(f.mainVerseIds))if(!verses.has(id))throw new Error(`Ailede geçersiz ayet: ${id}`);families.set(f.id,{...f,status:'editorial_research_family',formalInference:false});}
 }
 for(const pack of packs)for(const p of arr(pack.propositions)){
  nonempty(p.id,'proposition.id');if(propositions.has(p.id))throw new Error(`Yinelenen önerme: ${p.id}`);
  nonempty(p.statementTr,`${p.id}.statementTr`,12);nonempty(p.scopeTr,`${p.id}.scopeTr`,12);
  if(!p.predicate?.id||!p.predicate?.labelTr)throw new Error(`${p.id}: yüklem gerekli`);
  if(!['positive','negative','unmarked'].includes(p.polarity))throw new Error(`${p.id}: polarity gerekli`);
  nonempty(p.modality,`${p.id}.modality`);
  if(!p.speaker?.id||!p.speaker?.labelTr)throw new Error(`${p.id}: konuşmacı kaydı gerekli`);
  for(const role of ['actor','patient','addressee'])if(p[role]){if(!p[role].id||!p[role].labelTr)throw new Error(`${p.id}: ${role} kimliği ve Türkçe etiketi gerekli`);}
  for(const role of ['actor','patient','speaker','addressee'])if(p[role]){
   const r=p[role];
   if(r.resolutionContextVerseIds!==undefined&&!Array.isArray(r.resolutionContextVerseIds))throw new Error(`${p.id}: rol bağlamı ayet listesi olmalı`);
   for(const id of arr(r.resolutionContextVerseIds))if(!verses.has(id))throw new Error(`${p.id}: rol bağlamında geçersiz ayet: ${id}`);
   if(r.resolutionNoteTr!==undefined&&(typeof r.resolutionNoteTr!=='string'||r.resolutionNoteTr.length<12))throw new Error(`${p.id}: rol çözümleme açıklaması geçersiz`);
  }
  for(const id of arr(p.familyIds))if(!families.has(id))throw new Error(`${p.id}: bilinmeyen aile ${id}`);
  if(!arr(p.familyIds).length)throw new Error(`${p.id}: en az bir aile gerekli`);
  for(const id of arr(p.contextVerseIds))if(!verses.has(id))throw new Error(`${p.id}: bağlam ayeti geçersiz`);
  const evidence=anchor(p,p.verseId,p.id),facets={};for(const key of ['conditions','exceptions','purposes','consequences'])facets[key]=arr(p[key]).map(f=>facet(f,p,key));
  const proposition={...p,...facets,evidence,sourceUrls:arr(p.sourceUrls).map(url),status:'editorial_semantic_draft',expertReviewed:false,sourcePackId:pack.metadata.id,analysisInput:'original_arabic',method:'bounded_arabic_proposition_v1'};
  proposition.contentHash=sha256(JSON.stringify(proposition));propositions.set(p.id,proposition);
 }
 // Only explicit, reviewed editorial alignments may share a canonical proposition.
 // Identical Arabic alone never generates a mapping.
 for(const pack of packs)for(const alignment of arr(pack.alignments)){
  const from=propositions.get(alignment.from),to=propositions.get(alignment.to);
  if(!from||!to||from.id===to.id||aliases.has(from.id)||aliases.has(to.id))throw new Error('Kanonik hizalama uçları geçersiz veya zincirli');
  if(alignment.status!=='editorial_semantic_alignment')throw new Error('Kanonik hizalama açık editoryal inceleme kaydı gerektirir');
  nonempty(alignment.reasonTr,'alignment.reasonTr',30);
  if(from.verseId!==to.verseId||from.evidence.start!==to.evidence.start||from.evidence.end!==to.evidence.end||from.evidence.text!==to.evidence.text||from.polarity!==to.polarity)throw new Error('Kanonik hizalama aynı ayet, ibare ve kutupluluk gerektirir');
  if(from.speaker?.id!==to.speaker?.id)throw new Error('Kanonik hizalama aynı konuşmacı gerektirir');
  for(const kind of ['conditions','exceptions','purposes','consequences']){
   const spans=p=>JSON.stringify(arr(p[kind]).map(f=>({labelTr:f.labelTr,verseId:f.verseId,start:f.evidence.start,end:f.evidence.end})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
   if(spans(from)!==spans(to))throw new Error('Kanonik hizalama farklı kapsam niteliklerini silemez');
  }
  const preservedSource=structuredClone(from),canonicalBeforeHash=to.contentHash;
  to.familyIds=[...new Set([...to.familyIds,...from.familyIds])];
  to.contextVerseIds=[...new Set([...arr(to.contextVerseIds),...arr(from.contextVerseIds)])];
  to.sourceUrls=[...new Set([...arr(to.sourceUrls),...arr(from.sourceUrls)])];
  to.scopeTr=[...new Set([to.scopeTr,from.scopeTr])].join(' ');
  to.interpretationNotesTr=[...new Set([...arr(to.interpretationNotesTr),...arr(from.interpretationNotesTr)])];
  to.alignedFromPropositionIds=[...arr(to.alignedFromPropositionIds),from.id];
  to.alignmentReasonsTr=[...arr(to.alignmentReasonsTr),alignment.reasonTr];
  delete to.contentHash;to.contentHash=sha256(JSON.stringify(to));
  alignments.push({...alignment,verseId:from.verseId,sourcePackId:pack.metadata.id,canonicalBeforeHash,sourceProposition:preservedSource,automaticIdentityInference:false});
  aliases.set(from.id,to.id);propositions.delete(from.id);
 }
 const tf=new Map([...arr(tafsirData.insights),...arr(tafsirData.legacyRelations)].map(r=>[r.id,r]));
 const docs=new Map(arr(tafsirData.verifiedDocuments).map(d=>[d.id,d]));
 for(const pack of packs)for(const r of arr(pack.relations)){
  nonempty(r.id,'relation.id');if(relations.has(r.id))throw new Error(`Yinelenen ilişki: ${r.id}`);
  const from=propositions.get(aliases.get(r.from)||r.from),to=propositions.get(aliases.get(r.to)||r.to);if(!from||!to||from.verseId===to.verseId)throw new Error(`${r.id}: iki farklı ayette kayıtlı önerme gerekli`);
  if(!RELATION_TYPES.has(r.type))throw new Error(`${r.id}: bilinmeyen anlam ilişki türü ${r.type}`);
  for(const key of ['bridgeTr','contributionTr','differenceTr','scopeTr'])nonempty(r[key],`${r.id}.${key}`,15);
  if(new Set([r.bridgeTr.trim(),r.contributionTr.trim(),r.differenceTr.trim()]).size<3)throw new Error(`${r.id}: köprü, kazanç ve fark ayrı açıklamalar gerektirir`);
  const basis=r.basis||r.derivation?.basis||r.derivation?.method||(typeof r.derivation==='string'?r.derivation:'');
  if(['same_word','same_root','same_lemma','same_verb','same_subject','same_topic','shared_verb','shared_subject','lexical_overlap','cosine_similarity','morphological_pattern','compatible_arabic_claim_roles','bounded_action_and_source_role','same_actor','shared_actor','shared_root','shared_word','lexical_similarity','shared_family','surface_word_or_actor_overlap','embedding_similarity_only'].includes(basis))throw new Error(`${r.id}: yüzey benzerliği tek başına anlam bağı olamaz`);
  if(r.automaticLogicalInference===true||r.expertReviewed===true)throw new Error(`${r.id}: bu veri modeli otomatik hüküm veya ilmî onay olarak kaydedilemez`);
  if(!families.has(r.familyId))throw new Error(`${r.id}: anlam ailesi bulunamadı`);
  if(!from.familyIds.includes(r.familyId)||!to.familyIds.includes(r.familyId))throw new Error(`${r.id}: ilişki ailesi her iki önermede de bulunmalı`);
  let sourceAttribution=null;
  if(r.sourceAttribution||r.evidenceStatus==='source_attributed'){
   const request=r.sourceAttribution||{},entry=tf.get(request.insightId||request.legacyRelationId);
   const se=entry?.sourceEvidence||entry?.evidence,doc=docs.get(se?.documentId),source=arr(tafsirData.sources).find(s=>s.id===se?.sourceId);
   if(!entry||entry.status!=='source_attributed'||entry.classification?.sourceSupportsRelation!==true||!source||!CHECKED.has(se?.verification)||!doc||!CHECKED.has(doc.verification||doc.status||doc.reviewStatus)||doc.sourceId&&doc.sourceId!==se.sourceId||!se?.url||url(se.url)!==url(doc.url||doc.sourceUrl)||pair(verseId(entry.from),verseId(entry.to))!==pair(from.verseId,to.verseId))throw new Error(`${r.id}: tefsir atfı kayıtlı ve denetlenmiş aynı ayet çiftine bağlanmalı`);
   if(request.sourceId&&request.sourceId!==se.sourceId||request.documentId&&request.documentId!==se.documentId)throw new Error(`${r.id}: atıf kimliği uyuşmuyor`);
   if(request.url&&url(request.url)!==url(se.url))throw new Error(`${r.id}: atıf adresi uyuşmuyor`);
   sourceAttribution={...request,...se,...(tafsirData.insights?.some(x=>x.id===entry.id)?{insightId:entry.id}:{legacyRelationId:entry.id}),sourceSupportsRelation:true};
  }
  const relation={...r,from:from.id,to:to.id,...(r.from!==from.id||r.to!==to.id?{originalPropositionRefs:{from:r.from,to:r.to}}:{}),fromPropositionId:from.id,toPropositionId:to.id,fromVerseId:from.verseId,toVerseId:to.verseId,evidence:[from.evidence,to.evidence],sourceUrls:arr(r.sourceUrls).map(url),sourceAttribution,status:sourceAttribution?'source_attributed':'editorial_semantic_draft',evidenceStatus:sourceAttribution?'source_attributed':'editorial_reasoned',direction:'from_to',expertReviewed:false,automaticLogicalInference:false,sourcePackId:pack.metadata.id,derivation:'explicit_proposition_bridge'};
  relation.contentHash=sha256(JSON.stringify(relation));relations.set(r.id,relation);
 }
 for(const pack of packs)for(const n of arr(pack.negativePairs)){if(!verses.has(n.fromVerse)||!verses.has(n.toVerse)||n.fromVerse===n.toVerse)throw new Error('Negatif örnek ayetleri geçersiz');nonempty(n.reasonTr,'negative.reasonTr',15);negativePairs.push({...n,sourcePackId:pack.metadata.id,scope:'evaluation_fixture_not_global_verse_pair_prohibition'});}
 const verseIndex=corpus.verses.map(v=>({verseId:v.id,propositionIds:[],relationIds:[],familyIds:[],deepComplete:false})),byVerse=new Map(verseIndex.map(v=>[v.verseId,v]));
 for(const p of propositions.values()){const v=byVerse.get(p.verseId);v.propositionIds.push(p.id);v.familyIds.push(...p.familyIds);}
 for(const r of relations.values()){byVerse.get(r.fromVerseId).relationIds.push(r.id);byVerse.get(r.toVerseId).relationIds.push(r.id);}
 for(const v of verseIndex)v.familyIds=[...new Set(v.familyIds)];
 for(const f of families.values()){f.propositionIds=[...propositions.values()].filter(p=>p.familyIds.includes(f.id)).map(p=>p.id);f.relationIds=[...relations.values()].filter(r=>r.familyId===f.id).map(r=>r.id);f.verseIds=[...new Set(f.propositionIds.map(id=>propositions.get(id).verseId))].sort(numeric);}
 const counts={verseInventory:verseIndex.length,deepPropositions:propositions.size,deepRelations:relations.size,deepCoveredVerses:verseIndex.filter(v=>v.propositionIds.length).length,versesWithMeaningRelations:verseIndex.filter(v=>v.relationIds.length).length,meaningPairs:new Set([...relations.values()].map(r=>pair(r.fromVerseId,r.toVerseId))).size,families:families.size,sourceAttributedRelations:[...relations.values()].filter(r=>r.status==='source_attributed').length,editorialRelations:[...relations.values()].filter(r=>r.status==='editorial_semantic_draft').length,conditionFacets:[...propositions.values()].reduce((n,p)=>n+p.conditions.length,0),exceptionFacets:[...propositions.values()].reduce((n,p)=>n+p.exceptions.length,0),purposeFacets:[...propositions.values()].reduce((n,p)=>n+p.purposes.length,0),consequenceFacets:[...propositions.values()].reduce((n,p)=>n+p.consequences.length,0),negativeExamples:negativePairs.length,explicitPropositionAlignments:alignments.length,scholarlyCompletedVerses:0};
 const payload={families:[...families.values()],propositions:[...propositions.values()],relations:[...relations.values()],verseIndex,negativePairs,alignments};
 const contentHash=sha256(JSON.stringify(payload));return {metadata:{schemaVersion:'1.0.0',version:MEANING_VERSION,snapshotId:`${MEANING_VERSION}-${contentHash.slice(0,16)}`,contentHash,arabicSourceHash:sourceHash,ontologySnapshotId:ontology.metadata.snapshotId,analysisInput:'original_arabic',presentationLanguage:'tr',counts,methodTr:'Arapça ibareye bağlı sınırlı önerme; konuşmacı, şart, istisna, amaç ve sonuç ayrı alanlarda. İki ayet arasında açık gerekçe ve birlikte okuma kazancı bulunan editoryal anlam ilişkileri.',reviewTr:'Yapay zekâ destekli editoryal anlam incelemesidir. Bağımsız ilmî hakem onayı verilmiş değildir. Bir kaynak URL’si veya ortak kelime anlam ilişkisini doğrulamaz.',coverageTr:'Bütün ayetler envanterde; ayrıntılı anlam ilişkileri yalnız gerçekten çalışılan ayetlerde. Dil analizi kapsamı ile derin anlam kapsamı farklıdır.'},...payload};
}

export async function buildMeaning({checkFile}={}){
 const read=async path=>JSON.parse(await readFile(resolve(ROOT,path),'utf8'));
 const [corpus,ontology,tafsirData]=await Promise.all([read('data/corpus.json'),read('data/ontology.json'),read('data/tafsir-insights-v4.json')]);
 const files=checkFile?[checkFile]:(await readdir(resolve(ROOT,'data/meaning-seeds'))).filter(n=>n.endsWith('.json')).sort().map(n=>'data/meaning-seeds/'+n);
 const packs=await Promise.all(files.map(read)),data=compileMeaning(corpus,ontology,packs,tafsirData);
 if(!checkFile){const target=resolve(ROOT,'data/meaning-graph.json'),tmp=target+'.tmp';await writeFile(tmp,JSON.stringify(data)+'\n');await rename(tmp,target);}
 console.log(JSON.stringify({meaningSnapshot:data.metadata.snapshotId,...data.metadata.counts,checkOnly:Boolean(checkFile)}));return data;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const i=process.argv.indexOf('--check-file');await buildMeaning(i>=0?{checkFile:process.argv[i+1]}:{});}
