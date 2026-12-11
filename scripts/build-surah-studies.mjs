import {readFile,writeFile,readdir,mkdir,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {arabicView,normalizeArabic,evidenceFor,sha256} from './ontology-extract.mjs';
import {createMeaningGraph} from '../domain/meaning.mjs';
import {compileSurahNetwork} from '../domain/surah-network.mjs';

const ROOT=resolve(import.meta.dirname,'..');
const read=async path=>JSON.parse(await readFile(resolve(ROOT,path),'utf8'));
const arr=x=>Array.isArray(x)?x:[];
const unique=x=>[...new Set(x)];
const byNumber=(a,b)=>{const x=a.split(':').map(Number),y=b.split(':').map(Number);return x[0]-y[0]||x[1]-y[1];};
const safeUrl=u=>{const url=new URL(u);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error('Geçersiz kaynak URL');return url.href;};

export function compileSurahStudies(corpus,meaning,atlas,reviewPacks,analyticalPacks){
 const verseMap=new Map(corpus.verses.map(v=>[v.id,v])),propMap=new Map(meaning.propositions.map(p=>[p.id,p]));
 const hash=sha256(corpus.verses.map(v=>`${v.id}\t${v.arabic}`).join('\n'));
 if(hash!==meaning.metadata.arabicSourceHash||hash!==atlas.metadata.arabicSourceHash)throw Error('Sûre atlası: Arapça kaynak hash uyuşmazlığı');
 const views=new Map(),reviews=new Map(),sourceChecks=[],analytical=[],notes=new Map(),guardrails=[];
 const ids=new Set();
 function anchor(id,pattern,occurrence,label){
  if(!verseMap.has(id)||!pattern)throw Error(`Eksik Arapça dayanak: ${label}`);
  if(!views.has(id))views.set(id,arabicView(verseMap.get(id)));
  const view=views.get(id),q=normalizeArabic(pattern),hits=[];let pos=view.text.indexOf(q);
  while(q&&pos>=0){const before=view.text[pos-1]||'',after=view.text[pos+q.length]||'';if((!before||before===' '||(['و','ف'].includes(before)&&(pos<2||view.text[pos-2]===' ')))&&(!after||after===' '))hits.push(pos);pos=view.text.indexOf(q,pos+1);}
  if(!hits.length)throw Error(`Arapça ibare bulunamadı: ${label} ${id} ${pattern}`);
  if(hits.length>1&&occurrence===undefined)throw Error(`Tekrar konumu gerekli: ${label}`);
  const i=occurrence===undefined?0:Number(occurrence);if(!Number.isInteger(i)||i<0||hits[i]===undefined)throw Error(`Geçersiz tekrar konumu: ${label}`);
  return {...evidenceFor(view,hits[i],q.length),verseId:id,language:'ar',offsetUnit:'utf16'};
 }
 for(const pack of reviewPacks){
  const meta=pack.metadata;if(!meta?.id||!Number.isInteger(meta.surahId))throw Error('Sûre inceleme metadata eksik');
  const surah=corpus.surahs.find(s=>s.id===meta.surahId);if(!surah)throw Error('Geçersiz inceleme sûresi');
  const range=meta.range;if(!Array.isArray(range)||range.length!==2||!range.every(Number.isInteger)||range[0]<1||range[1]>surah.verseCount||range[0]>range[1])throw Error(`İnceleme aralığı geçersiz: ${meta.id}`);
  for(const v of arr(pack.verses)){
   const verse=verseMap.get(v.verseId);if(!verse||verse.surah!==meta.surahId||verse.ayah<range[0]||verse.ayah>range[1])throw Error(`İnceleme ayeti kapsam dışı: ${v.verseId}`);
   if(reviews.has(v.verseId))throw Error(`Yinelenen ayet incelemesi: ${v.verseId}`);
   if(v.status!=='editorial_draft'||!['reviewed','partial'].includes(v.clauseCoverage)||v.expertReviewed===true)throw Error(`Geçersiz editoryal durum: ${v.verseId}`);
   if(!v.reviewNoteTr||v.reviewNoteTr.length<12)throw Error(`İnceleme notu gerekli: ${v.verseId}`);
   if(!arr(v.propositionIds).length)throw Error(`Önermesiz ayet incelemesi: ${v.verseId}`);
   for(const id of v.propositionIds)if(!propMap.has(id)||propMap.get(id).verseId!==v.verseId)throw Error(`İnceleme önerme bağlantısı bozuk: ${v.verseId} ${id}`);
   if(v.clauseCoverage==='reviewed'&&arr(v.unresolvedTr).length)throw Error(`Açık kapsam sorunu olan ayet reviewed olamaz: ${v.verseId}`);
   reviews.set(v.verseId,{...v,sourcePackId:meta.id,expertReviewed:false});
  }
  for(const s of arr(pack.sourceChecks)){
   if(!['indexed_primary_page_checked','primary_page_checked','primary_source_checked','source_text_checked'].includes(s.verification))throw Error(`Doğrulanmayan kaynak durumu: ${meta.id}`);
   if(!s.noteTr||!arr(s.verseIds).length)throw Error(`Kaynak kontrol kapsamı eksik: ${meta.id}`);
   for(const id of s.verseIds)if(!verseMap.has(id))throw Error('Kaynak kontrolünde geçersiz ayet');
   sourceChecks.push({...s,url:safeUrl(s.url),sourcePackId:meta.id});
  }
 }
 for(const pack of analyticalPacks){
  if(!pack.metadata?.id)throw Error('Analitik paket kimliği eksik');
  for(const n of arr(pack.verseNotes)){
   if(!verseMap.has(n.verseId))throw Error('Analitik not ayeti geçersiz');
   const compiled={...n,clauses:arr(n.clauses).map(c=>({...c,evidence:anchor(n.verseId,c.patternAr,c.occurrence,c.id)}))};
   if(notes.has(n.verseId))throw Error(`Yinelenen analitik ayet notu: ${n.verseId}`);
   notes.set(n.verseId,compiled);
  }
  for(const r of arr(pack.relations)){
   if(!r.id||ids.has(r.id))throw Error(`Yinelenen analitik kayıt: ${r.id}`);ids.add(r.id);
   for(const key of ['bridgeTr','contributionTr','differenceTr','scopeTr'])if(!r[key]||r[key].length<15)throw Error(`Eksik analitik açıklama: ${r.id}.${key}`);
   if(!r.type||!r.typeLabelTr)throw Error(`Analitik ilişki türü eksik: ${r.id}`);
   analytical.push({...r,sourceUrls:arr(r.sourceUrls).map(safeUrl),fromEvidence:anchor(r.fromVerseId,r.fromPatternAr,r.fromOccurrence,r.id+'.from'),toEvidence:anchor(r.toVerseId,r.toPatternAr,r.toOccurrence,r.id+'.to'),origin:'editorial_analysis',status:'editorial_analytical_draft',expertReviewed:false,automaticLogicalInference:false,sourcePackId:pack.metadata.id});
  }
  for(const g of arr(pack.guardrails)){if(!g?.titleTr||!g?.detailTr||!arr(g.verseIds).length)throw Error('Analitik kapsam notu eksik');for(const id of g.verseIds)if(!verseMap.has(id))throw Error('Kapsam notu ayeti geçersiz');guardrails.push(g);}
 }
 // Existing V4 annotations remain source/rule observations, never promoted to meaning.
 const typeLabels={pronoun_reference:'Zamir ve gönderge',same_entity_role:'Ortak varlık rolü',same_action_role:'Fiil ve rol karşılaştırması',same_nominal_predication:'İsim cümlesi karşılaştırması',discourse_pattern:'Söylem kalıbı'};
 const linguistic=[];
 for(const r of arr(atlas.relations)){
  if(!verseMap.has(r.from)||!verseMap.has(r.to))continue;
  const evidence=arr(r.evidence),a=evidence.find(e=>e.verseId===r.from),b=evidence.find(e=>e.verseId===r.to);if(!a||!b)continue;
  if([a,b].some(e=>verseMap.get(e.verseId).arabic.slice(e.start,e.end)!==e.text))throw Error(`Dil kanıtı özgün metinle eşleşmiyor: ${r.id}`);
  linguistic.push({id:r.id,fromVerseId:r.from,toVerseId:r.to,type:r.type,typeLabelTr:typeLabels[r.type]||'Arapça yapı bağlantısı',bridgeTr:r.reasonTr,contributionTr:'Kayıtlı Arapça dil öğeleri yan yana incelenebilir; anlam ilişkisi ayrıca gerekçelendirilmelidir.',differenceTr:r.differenceTr||'Kaynak anotasyonu ayetlerin bütün anlamlarını aynılaştırmaz.',scopeTr:r.scopeNoteTr||'Yapı benzerliğinden hüküm veya anlamsal eşitlik çıkarılmaz.',fromEvidence:{...a,offsetUnit:'utf16',language:'ar'},toEvidence:{...b,offsetUnit:'utf16',language:'ar'},origin:'linguistic_annotation',status:r.provenance?.status||r.confidenceBand||'rule_candidate',provenance:r.provenance,evidenceLevel:r.evidenceLevel,sourceUrls:[],expertReviewed:false,automaticLogicalInference:false});
 }
 const sourceCovered=new Set(sourceChecks.flatMap(s=>s.verseIds)),surahLabels=new Map(corpus.surahs.map(s=>[s.id,s.name]));
 const docs=[],summary=[];
 for(const surah of corpus.surahs){
  const own=corpus.verses.filter(v=>v.surah===surah.id),scope=new Set(own.map(v=>v.id));
  const rel=meaning.relations.filter(r=>scope.has(r.fromVerseId)||scope.has(r.toVerseId));
  const analysis=analytical.filter(r=>scope.has(r.fromVerseId)||scope.has(r.toVerseId));
  const language=linguistic.filter(r=>scope.has(r.fromVerseId)||scope.has(r.toVerseId));
  const pids=new Set(rel.flatMap(r=>[r.fromPropositionId,r.toPropositionId]));for(const p of meaning.propositions)if(scope.has(p.verseId))pids.add(p.id);
  const ps=meaning.propositions.filter(p=>pids.has(p.id));
  const included=new Set([...scope,...ps.flatMap(p=>[p.verseId,...arr(p.contextVerseIds)]),...analysis.flatMap(r=>[r.fromVerseId,r.toVerseId])]);
  const connected=new Set([...rel,...analysis].flatMap(r=>[r.fromVerseId,r.toVerseId]));
  const rv=own.map(v=>reviews.get(v.id)).filter(Boolean);
  const counts={verses:own.length,editorialVerses:rv.length,clauseReviewedVerses:rv.filter(v=>v.clauseCoverage==='reviewed').length,partialVerses:rv.filter(v=>v.clauseCoverage==='partial').length,pendingVerses:own.length-rv.length,meaningCoveredVerses:own.filter(v=>meaning.verseIndex.find(x=>x.verseId===v.id)?.propositionIds.length).length,linkedVerses:own.filter(v=>connected.has(v.id)).length,sourceCheckedVerses:own.filter(v=>sourceCovered.has(v.id)).length,propositions:ps.filter(p=>scope.has(p.verseId)).length,meaningRelations:rel.length,analyticalRelations:analysis.length,linguisticRelations:language.length,externalVerses:[...connected].filter(id=>!scope.has(id)).length,expertReviewedVerses:0};
  const status=counts.editorialVerses===0?'queued':counts.pendingVerses>0?'in_progress':counts.partialVerses>0?'scope_review':'first_pass_ready';
  const next=own.find(v=>!reviews.has(v.id))||own.find(v=>reviews.get(v.id)?.clauseCoverage==='partial');
  const mostLinked=[...own].sort((a,b)=>rel.filter(r=>r.fromVerseId===b.id||r.toVerseId===b.id).length-rel.filter(r=>r.fromVerseId===a.id||r.toVerseId===a.id).length)[0];
  const record={...surah,status,counts,nextVerseId:next?.id||null,defaultVerseId:mostLinked.id,dataUrl:`/data/surah-studies/${String(surah.id).padStart(3,'0')}.json`};
  summary.push(record);
  const doc={metadata:{id:`surah-${surah.id}`,version:'1.0',surahId:surah.id,titleTr:`${surah.name} sûresi`,status,analysisInput:'original_arabic',presentationLanguage:'tr',expertReviewed:false,automaticLogicalInference:false,arabicSourceHash:hash,meaningSnapshotId:meaning.metadata.snapshotId,counts},surah:record,verseIds:own.map(v=>v.id),verses:[...included].sort(byNumber).map(id=>({...verseMap.get(id),labelTr:`${surahLabels.get(verseMap.get(id).surah)} ${verseMap.get(id).ayah}`})),propositions:ps,relations:rel,analytical:{verseNotes:[...notes.values()].filter(n=>included.has(n.verseId)),relations:analysis,linguisticRelations:[],linguisticRelationIds:language.map(r=>r.id),linguisticSourceUrl:'/data/linguistic-links.json',guardrails:guardrails.filter(g=>g.verseIds.some(id=>scope.has(id)))},reviews:rv,reviewContext:[...included].map(id=>reviews.get(id)).filter(Boolean),sourceChecks:sourceChecks.filter(s=>s.verseIds.some(id=>scope.has(id)))};
  doc.metadata.contentHash=sha256(JSON.stringify(doc));docs.push(doc);
 }
 const totals={surahs:summary.length,verses:corpus.verses.length,editorialVerses:reviews.size,clauseReviewedVerses:[...reviews.values()].filter(v=>v.clauseCoverage==='reviewed').length,partialVerses:[...reviews.values()].filter(v=>v.clauseCoverage==='partial').length,pendingVerses:corpus.verses.length-reviews.size,firstPassSurahs:summary.filter(s=>s.status==='first_pass_ready').length,startedSurahs:summary.filter(s=>s.counts.editorialVerses>0).length,meaningCoveredVerses:meaning.metadata.counts.deepCoveredVerses,meaningPropositions:meaning.propositions.length,meaningRelations:meaning.relations.length,analyticalRelations:analytical.length,linguisticRelations:linguistic.length,sourceCheckedVerses:sourceCovered.size,expertReviewedVerses:0};
 const nextSurah=summary.find(s=>s.counts.pendingVerses>0)||summary.find(s=>s.counts.partialVerses>0);
 const manifest={metadata:{version:'1.0',status:'ongoing_editorial_program',methodTr:'Sûre sırasıyla özgün Arapça ibarelerden önerme, kapsam ve gerekçeli ilişki incelemesi.',reviewTr:'İlk editoryal inceleme bağımsız tefsir uzmanı onayı değildir. Dil kapsamı, önerme bulunan ayetler ve sûre incelemesi ayrı sayılır.',arabicSourceHash:hash,meaningSnapshotId:meaning.metadata.snapshotId,counts:totals},surahs:summary,nextWork:nextSurah?{surahId:nextSurah.id,surahName:nextSurah.name,verseId:nextSurah.nextVerseId,reason:nextSurah.counts.pendingVerses?'unreviewed_verses':'open_scope_items'}:null};
 manifest.metadata.contentHash=sha256(JSON.stringify(manifest));
 return {manifest,studies:docs,analytical,linguistic};
}

export async function buildSurahStudies(){
 const loadDir=async path=>(await readdir(resolve(ROOT,path))).filter(n=>n.endsWith('.json')).sort().map(n=>path+'/'+n);
 const [c,m,a,nisa,rf,af]=await Promise.all([read('data/corpus.json'),read('data/meaning-graph.json'),read('data/semantic-atlas.json'),read('data/nisa-analytical.json'),loadDir('data/surah-reviews'),loadDir('data/analytical-seeds')]);
 const [reviews,analysis]=await Promise.all([Promise.all(rf.map(read)),Promise.all(af.map(read))]);
 const result=compileSurahStudies(c,m,a,reviews,[nisa,...analysis]);
 const dir=resolve(ROOT,'data/surah-studies');await mkdir(dir,{recursive:true});
 for(const d of result.studies)await writeFile(resolve(dir,`${String(d.surah.id).padStart(3,'0')}.json`),JSON.stringify(d)+'\n');
 await writeFile(resolve(ROOT,'data/surah-progress.json'),JSON.stringify(result.manifest)+'\n');
 const network=compileSurahNetwork(c,m,[{metadata:{id:'validated-analytical'},relations:result.analytical}]);
 await writeFile(resolve(ROOT,'data/surah-network.json'),JSON.stringify(network)+'\n');
 result.network=network;
 await writeFile(resolve(ROOT,'data/linguistic-links.json'),JSON.stringify({metadata:{arabicSourceHash:m.metadata.arabicSourceHash,atlasSnapshotId:a.metadata.snapshotId,status:'source_and_rule_annotations_not_meaning_approval'},relations:result.linguistic})+'\n');
 const tafsirData=await read('data/tafsir-insights-v4.json');
 let turtle=createMeaningGraph(c,m,{tafsirData}).exportTurtle();
 const base='https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/ontology/',iri=(kind,id)=>`<${base}${kind}/${encodeURIComponent(id)}>`;
 const lit=(v,lang='')=>JSON.stringify(v)+(lang?'@'+lang:'');
 const triple=(node,items)=>`${node}\n  ${items.map(([k,v])=>`${k} ${v}`).join(' ;\n  ')} .\n`;
 for(const r of result.analytical){
  const items=[['a','aa:AnalyticalComparison'],['aa:stableId',lit(r.id)],['aa:from',iri('verse',r.fromVerseId)],['aa:to',iri('verse',r.toVerseId)],['aa:relationType',lit(r.type)],['rdfs:label',lit(r.typeLabelTr,'tr')],['aa:bridgeTr',lit(r.bridgeTr,'tr')],['aa:contributionTr',lit(r.contributionTr,'tr')],['aa:differenceTr',lit(r.differenceTr,'tr')],['aa:scopeTr',lit(r.scopeTr,'tr')],['aa:sourceStatus',lit(r.status)],['aa:expertReviewed','false'],['aa:automaticLogicalInference','false'],['prov:wasDerivedFrom',iri('snapshot',m.metadata.snapshotId)]];
  for(const side of ['from','to']){const e=r[`${side}Evidence`],id=iri('surah-evidence',`${result.manifest.metadata.contentHash}:${r.id}:${side}`);turtle+=triple(id,[['a','aa:ArabicEvidence'],['aa:inVerse',iri('verse',e.verseId)],['aa:arabicEvidence',lit(e.text,'ar')],['aa:startUtf16',String(e.start)],['aa:endUtf16',String(e.end)],['aa:offsetUnit',lit('utf16')],['prov:wasDerivedFrom',iri('source','tanzil')]]);items.push([`aa:${side}Evidence`,id]);}
  for(const u of r.sourceUrls)items.push(['rdfs:seeAlso',`<${u}>`]);
  turtle+=triple(iri('surah-analytical',`${result.manifest.metadata.contentHash}:${r.id}`),items);
 }
 await writeFile(resolve(ROOT,'data/surah-meaning.ttl'),turtle);
 console.log(JSON.stringify({surahProgress:result.manifest.metadata.counts,nextWork:result.manifest.nextWork}));return result;
}
if(process.argv[1]===import.meta.filename)await buildSurahStudies();
