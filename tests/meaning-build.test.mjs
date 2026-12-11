import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileMeaning} from '../scripts/build-meaning.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const [corpus,ontology,practice,tafsir]=await Promise.all(['../data/corpus.json','../data/ontology.json','../data/meaning-seeds/practice.json','../data/tafsir-insights-v4.json'].map(read));
const compile=(pack=practice,c=corpus,tf=tafsir)=>compileMeaning(c,ontology,[pack],tf);

test('meaning extraction is independent of Turkish reading text and deterministic for identical Arabic inputs',()=>{
 const original=compile();
 const translated={...corpus,verses:corpus.verses.map(v=>({...v,translation:'Changed display-only translation'}))};
 const after=compile(practice,translated);
 assert.equal(after.metadata.snapshotId,original.metadata.snapshotId);
 assert.equal(after.metadata.arabicSourceHash,ontology.metadata.arabicSourceHash);
 assert.equal(after.metadata.ontologySnapshotId,ontology.metadata.snapshotId);
 assert.equal(compile().metadata.contentHash,original.metadata.contentHash);
});

test('every compiled proposition and qualifier preserves its exact untouched original Arabic evidence',()=>{
 const data=compile(),byId=new Map(corpus.verses.map(v=>[v.id,v]));
 for(const p of data.propositions){
  for(const e of [p.evidence,...['conditions','exceptions','purposes','consequences'].flatMap(k=>p[k].map(f=>f.evidence))]){
   assert.equal(e.offsetUnit,'utf16');assert.equal(byId.get(e.verseId).arabic.slice(e.start,e.end),e.text);
  }
 }
 const p=structuredClone(practice);p.propositions[0].purposes[0].verseId='2:185';
 p.propositions[0].purposes[0].patternAr='يريد الله بكم اليسر';
 assert.throws(()=>compile(p),/bağlam ayeti belirtilmeli/);
});

test('repeated Arabic phrases need a real occurrence and substrings cannot substitute for word-bound meaning evidence',()=>{
 const p=structuredClone(practice);
 p.relations=[];p.negativePairs=[];p.propositions=[{...p.propositions[0],verseId:'1:7',patternAr:'عليهم',contextVerseIds:[],conditions:[],exceptions:[],purposes:[],consequences:[]}];
 assert.throws(()=>compile(p),/yinelenen Arapça ibare/);
 p.propositions[0].occurrence=0;const first=compile(p).propositions[0].evidence;
 p.propositions[0].occurrence=1;const second=compile(p).propositions[0].evidence;
 assert(second.start>first.end);
 p.propositions[0].occurrence=2;assert.throws(()=>compile(p),/occurrence/);
 delete p.propositions[0].occurrence;p.propositions[0].patternAr='علي';
 assert.throws(()=>compile(p),/ibare bulunamadı/);
});

test('a source URL, surface match or unverified document cannot be laundered into a checked meaning relation',()=>{
 const p=structuredClone(practice);p.relations[0].sourceUrls=['https://kuran.diyanet.gov.tr/'];
 assert.equal(compile(p).relations[0].status,'editorial_semantic_draft');
 p.relations[0].derivation={method:'same_verb'};
 assert.throws(()=>compile(p),/yüzey benzerliği/);
 delete p.relations[0].derivation;p.relations[0].evidenceStatus='source_attributed';
 p.relations[0].sourceAttribution={insightId:'tafsir-v4-zulm-sirk'};
 assert.throws(()=>compile(p),/denetlenmiş aynı ayet çiftine/);
 const known=structuredClone(practice),attributed=known.relations.find(r=>r.sourceAttribution);
 if(attributed){
  const bad=structuredClone(tafsir),entry=bad.insights.find(r=>r.id===attributed.sourceAttribution.insightId);
  bad.verifiedDocuments.find(d=>d.id===entry.sourceEvidence.documentId).verification='unchecked';
  assert.throws(()=>compile(known,corpus,bad),/denetlenmiş aynı ayet çiftine/);
 }
});

test('meaning revision changes its own snapshot without mutating the original Quran or V3 review identity',()=>{
 const before=compile(),p=structuredClone(practice),source=JSON.stringify(corpus),oldSnapshot=ontology.metadata.snapshotId;
 p.relations[0].contributionTr+=' İki işlev ayrı yargılar olarak korunur.';
 const after=compile(p);
 assert.notEqual(after.metadata.snapshotId,before.metadata.snapshotId);
 assert.equal(after.metadata.ontologySnapshotId,oldSnapshot);
 assert.equal(JSON.stringify(corpus),source);
 assert.equal(after.verseIndex.length,6236);
 assert(after.verseIndex.filter(v=>v.propositionIds.length===0).length>6000);
 assert(after.verseIndex.every(v=>v.deepComplete===false));
});

test('role resolution cannot cite a nonexistent verse or conceal a malformed context reference',()=>{
 const p=structuredClone(practice);p.propositions[0].actor.resolutionContextVerseIds=['3:999'];
 assert.throws(()=>compile(p),/rol bağlamında geçersiz ayet/);
 p.propositions[0].actor.resolutionContextVerseIds='3:1';
 assert.throws(()=>compile(p),/rol bağlamı ayet listesi/);
 p.propositions[0].actor.resolutionContextVerseIds=['3:1'];
 p.propositions[0].actor.resolutionNoteTr='Test için rol çözümlemesi açık bir bağlam kaydıdır.';
 assert.equal(compile(p).propositions.find(x=>x.id===p.propositions[0].id).actor.resolutionContextVerseIds[0],'3:1');
});

test('explicit canonical alignment preserves its original record and cannot erase polarity, speaker or qualification differences',()=>{
 const p=structuredClone(practice),original=p.propositions.find(p=>p.id==='pr-striving-seen');
 const clone={...structuredClone(original),id:'test-same-proposition',scopeTr:'Aynı gelecek yargısının bu ailedeki kapsamı ayrıca kaydedildi.'};
 p.propositions.push(clone);
 p.alignments=[{from:clone.id,to:original.id,status:'editorial_semantic_alignment',reasonTr:'İki kayıt aynı Arapça ibare, aynı söyleyen ve aynı sınırlı yargı üzerinden editoryal olarak eşleştirildi.'}];
 const data=compile(p);
 assert(!data.propositions.some(x=>x.id===clone.id));
 assert.equal(data.alignments[0].sourceProposition.id,clone.id);
 const canonical=data.propositions.find(x=>x.id===original.id);
 assert(canonical.scopeTr.includes(clone.scopeTr));assert(canonical.alignedFromPropositionIds.includes(clone.id));
 clone.polarity='negative';assert.throws(()=>compile(p),/aynı ayet, ibare ve kutupluluk/);clone.polarity='positive';
 clone.speaker.id='reported_human_claim';assert.throws(()=>compile(p),/aynı konuşmacı/);
});
