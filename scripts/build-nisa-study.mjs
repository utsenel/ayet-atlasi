import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {arabicView,normalizeArabic,evidenceFor,sha256} from './ontology-extract.mjs';
import {createMeaningGraph} from '../domain/meaning.mjs';

const root=resolve(import.meta.dirname,'..');
const read=name=>readFile(resolve(root,'data',name),'utf8').then(JSON.parse);
export const NISA_VERSES=Array.from({length:8},(_,i)=>`4:${87+i}`);

export function compileNisaStudy(corpus,meaning,analytical){
 const verses=new Map(corpus.verses.map(v=>[v.id,v]));
 const surahs=new Map(corpus.surahs.map(s=>[s.id,s.name]));
 const scope=new Set(NISA_VERSES),views=new Map();
 function anchor(id,pattern,occurrence,label){
  if(!verses.has(id)||!pattern)throw new Error(`Eksik Arapça dayanak: ${label}`);
  if(!views.has(id))views.set(id,arabicView(verses.get(id)));
  const view=views.get(id),q=normalizeArabic(pattern),hits=[];
  let pos=view.text.indexOf(q);
  while(q&&pos>=0){
   const before=view.text[pos-1]||'',after=view.text[pos+q.length]||'';
   if((!before||before===' '||(['و','ف'].includes(before)&&(pos<2||view.text[pos-2]===' ')))&&(!after||after===' '))hits.push(pos);
   pos=view.text.indexOf(q,pos+1);
  }
  if(!hits.length)throw new Error(`Arapça dayanak bulunamadı: ${label} ${id} ${pattern}`);
  if(hits.length>1&&occurrence===undefined)throw new Error(`Tekrar konumu gerekli: ${label}`);
  const index=occurrence===undefined?0:Number(occurrence);
  if(!Number.isInteger(index)||index<0||hits[index]===undefined)throw new Error(`Geçersiz tekrar konumu: ${label}`);
  return {...evidenceFor(view,hits[index],q.length),verseId:id,offsetUnit:'utf16',language:'ar'};
 }
 const notes=analytical.verseNotes.map(n=>({...n,clauses:n.clauses.map(c=>({...c,evidence:anchor(n.verseId,c.patternAr,c.occurrence,c.id)}))}));
 if(notes.length!==8||new Set(notes.map(n=>n.verseId)).size!==8||NISA_VERSES.some(id=>!notes.some(n=>n.verseId===id)))throw new Error('Sekiz ayetin kapsam notları gerekli');
 const relationIds=new Set();
 const analyticalRelations=analytical.relations.map(r=>{
  if(!scope.has(r.fromVerseId)&&!scope.has(r.toVerseId))throw new Error(`Örneklem dışında ilişki: ${r.id}`);
  if(relationIds.has(r.id))throw new Error(`Tekrarlanan ilişki: ${r.id}`);
  relationIds.add(r.id);
  for(const key of ['bridgeTr','contributionTr','differenceTr','scopeTr'])if(!r[key]||r[key].length<15)throw new Error(`Eksik gerekçe: ${r.id}.${key}`);
  return {...r,fromEvidence:anchor(r.fromVerseId,r.fromPatternAr,r.fromOccurrence,`${r.id}.from`),toEvidence:anchor(r.toVerseId,r.toPatternAr,r.toOccurrence,`${r.id}.to`),expertReviewed:false,automaticLogicalInference:false};
 });
 const relations=meaning.relations.filter(r=>scope.has(r.fromVerseId)||scope.has(r.toVerseId));
 const pids=new Set(relations.flatMap(r=>[r.fromPropositionId,r.toPropositionId]));
 for(const p of meaning.propositions)if(scope.has(p.verseId))pids.add(p.id);
 const propositions=meaning.propositions.filter(p=>pids.has(p.id));
 const ids=new Set([...NISA_VERSES,...propositions.flatMap(p=>[p.verseId,...(p.contextVerseIds||[])]),...analyticalRelations.flatMap(r=>[r.fromVerseId,r.toVerseId])]);
 for(const note of notes)for(const c of note.clauses)ids.add(c.evidence.verseId);
 const selected=[...ids].map(id=>({...verses.get(id),labelTr:`${surahs.get(verses.get(id).surah)} ${verses.get(id).ayah}`}));
 const sampleProps=propositions.filter(p=>scope.has(p.verseId));
 if(NISA_VERSES.some(id=>!sampleProps.some(p=>p.verseId===id)))throw new Error('Anlam önermesi olmayan örneklem ayeti var');
 const connected=new Set([...NISA_VERSES,...relations.flatMap(r=>[r.fromVerseId,r.toVerseId]),...analyticalRelations.flatMap(r=>[r.fromVerseId,r.toVerseId])]);
 const counts={sampleVerses:8,connectedVerses:connected.size,externalVerses:[...connected].filter(id=>!scope.has(id)).length,contextOnlyVerses:selected.filter(v=>!connected.has(v.id)).length,storedVerses:selected.length,samplePropositions:sampleProps.length,propositions:propositions.length,meaningRelations:relations.length,analyticalRelations:analyticalRelations.length,uniqueMeaningPairs:new Set(relations.map(r=>[r.fromVerseId,r.toVerseId].sort().join('|'))).size};
 const data={metadata:{id:'nisa-87-94',version:'1.0',date:'2026-12-10',analysisInput:'original_arabic',status:'editorial_research_sample',expertReviewed:false,automaticLogicalInference:false,arabicSourceHash:meaning.metadata.arabicSourceHash,meaningSnapshotId:meaning.metadata.snapshotId,counts},verseIds:NISA_VERSES,verses:selected,propositions,relations,analytical:{verseNotes:notes,relations:analyticalRelations,guardrails:analytical.guardrails}};
 data.metadata.contentHash=sha256(JSON.stringify(data));
 return data;
}

export async function buildNisaStudy(){
 const [corpus,meaning,analytical,tafsirData]=await Promise.all([read('corpus.json'),read('meaning-graph.json'),read('nisa-analytical.json'),read('tafsir-insights-v4.json')]);
 const data=compileNisaStudy(corpus,meaning,analytical);
 await writeFile(resolve(root,'data/nisa-study.json'),JSON.stringify(data));
 const pids=new Set(data.propositions.map(p=>p.id));
 const scoped={...meaning,propositions:data.propositions,relations:data.relations,alignments:(meaning.alignments||[]).filter(a=>pids.has(a.to)),verseIndex:corpus.verses.map(v=>({verseId:v.id,propositionIds:data.propositions.filter(p=>p.verseId===v.id).map(p=>p.id),relationIds:data.relations.filter(r=>r.fromVerseId===v.id||r.toVerseId===v.id).map(r=>r.id)}))};
 let ttl=createMeaningGraph(corpus,scoped,{tafsirData}).exportTurtle();
 const base='https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/ontology/';
 const iri=(kind,id)=>`<${base}${kind}/${encodeURIComponent(id)}>`;
 const literal=(text,lang='')=>JSON.stringify(text)+(lang?'@'+lang:'');
 const triples=(id,items)=>`${id}\n  ${items.map(([key,value])=>`${key} ${value}`).join(' ;\n  ')} .\n`;
 const studySnapshot=iri('study-snapshot',`nisa:${data.metadata.contentHash}`);
 ttl+=triples(studySnapshot,[['a','aa:ResearchStudySnapshot'],['aa:contentHash',literal(data.metadata.contentHash)],['aa:arabicSourceHash',literal(data.metadata.arabicSourceHash)],['aa:sourceStatus',literal('editorial_research_sample')],['aa:expertReviewed','false'],['aa:automaticLogicalInference','false'],['prov:wasDerivedFrom',iri('snapshot',data.metadata.meaningSnapshotId)]]);
 for(const r of data.analytical.relations){
  const items=[['a','aa:AnalyticalComparison'],['aa:stableId',literal(r.id)],['aa:from',iri('verse',r.fromVerseId)],['aa:to',iri('verse',r.toVerseId)],['aa:relationType',literal(r.type)],['rdfs:label',literal(r.typeLabelTr,'tr')],['aa:bridgeTr',literal(r.bridgeTr,'tr')],['aa:contributionTr',literal(r.contributionTr,'tr')],['aa:differenceTr',literal(r.differenceTr,'tr')],['aa:scopeTr',literal(r.scopeTr,'tr')],['aa:expertReviewed','false'],['aa:automaticLogicalInference','false']];
  items.push(['aa:sourceStatus',literal('editorial_analytical_draft')],['aa:analysisKind',literal(r.status)],['prov:wasDerivedFrom',studySnapshot]);
  for(const side of ['from','to']){const e=r[`${side}Evidence`],id=iri('study-evidence',`nisa:${data.metadata.contentHash}:${r.id}:${side}`);ttl+=triples(id,[['a','aa:ArabicEvidence'],['aa:inVerse',iri('verse',e.verseId)],['aa:arabicEvidence',literal(e.text,'ar')],['aa:startUtf16',String(e.start)],['aa:endUtf16',String(e.end)],['aa:offsetUnit',literal('utf16')],['aa:sourceId',literal('tanzil')],['prov:wasDerivedFrom',iri('source','tanzil')],['prov:wasDerivedFrom',studySnapshot]]);items.push([`aa:${side}Evidence`,id]);}
  ttl+=triples(iri('analytical-relation',`nisa:${data.metadata.contentHash}:${r.id}`),items);
 }
 await writeFile(resolve(root,'data/nisa-study.ttl'),ttl);
 return data;
}
if(process.argv[1]===import.meta.filename){const data=await buildNisaStudy();console.log(JSON.stringify(data.metadata));}
