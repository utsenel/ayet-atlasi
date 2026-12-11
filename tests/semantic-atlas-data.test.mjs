import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..'),read=async p=>JSON.parse(await readFile(resolve(root,p),'utf8'));
const [atlas,corpus,ontology,manifest]=await Promise.all(['data/semantic-atlas.json','data/corpus.json','data/ontology.json','data/semantic-sources/provenance.json'].map(read));
const verses=new Map(corpus.verses.map(v=>[v.id,v])),analyses=new Map(atlas.verseAnalyses.map(a=>[a.verseId,a]));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function exact(e){assert.ok(e&&Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=0&&e.end>e.start);assert.equal(verses.get(e.verseId)?.arabic.slice(e.start,e.end),e.text,`Arabic evidence ${e.verseId}:${e.start}`);}

test('All 6236 ayahs are analysed without claiming complete interpretation',()=>{
  assert.equal(analyses.size,6236);assert.deepEqual(new Set(analyses.keys()),new Set(verses.keys()));
  for(const a of analyses.values()){assert.equal(a.analysisPerformed,true);assert.equal(a.semanticComplete,false);assert.equal(a.arabicHash,hash(verses.get(a.verseId).arabic));assert.ok(a.insightsTr.length);assert.ok(a.morphology.wordCount>0);assert.ok(a.passageIds.length);}
  assert.equal(atlas.metadata.counts.fullyInterpretedVerses,0);assert.equal(atlas.metadata.ontologySnapshotId,ontology.metadata.snapshotId);
});

test('Arabic source hash is independent of Turkish presentation fields',()=>{
  const payload=corpus.verses.map(v=>`${v.id}\t${v.arabic}`).join('\n');assert.equal(hash(payload),atlas.metadata.arabicSourceHash);assert.equal(atlas.metadata.analysisInput,'arabic_only');
});

test('Every finding, pronoun, antecedent and graph endpoint retains exact Arabic evidence',()=>{
  for(const a of analyses.values()){exact(a.anchor);for(const f of a.eventFrames)exact(f.evidence);for(const m of a.discourse.markers)exact(m.evidence);for(const t of a.topicEvidence)exact(t.evidence);for(const r of a.pronounReferences){exact(r.evidence);if(r.antecedentEvidence)exact(r.antecedentEvidence);}}
  for(const r of atlas.relations){assert.ok(r.reasonTr&&r.differenceTr);for(const e of r.evidence)exact(e);const endpoints=new Set(r.evidence.map(e=>e.verseId));assert.ok(endpoints.has(r.from)&&endpoints.has(r.to));assert.notEqual(r.from,r.to);}
});

test('QAC source inventory is complete and original distribution bytes are preserved',async()=>{
  assert.equal(atlas.metadata.counts.words,77429);assert.equal(atlas.metadata.counts.segments,128219);assert.equal(atlas.metadata.counts.verbFrames,19356);
  for(const source of manifest.sources){const bytes=await readFile(resolve(root,'data/semantic-sources',source.id));assert.equal(hash(bytes),source.sha256,source.id);}
  const raw=await readFile(resolve(root,'data/semantic-sources/quranic-corpus-morphology-0.4.txt'));assert.equal(hash(raw),'a1d12923815341face765083805d2148ed2d9f5cc3f7d6665219d887675d8c46');
});

test('The two known historical spelling differences remain explicitly unresolved',()=>{
  assert.deepEqual(atlas.metadata.alignmentIssues.qac.map(x=>[x.verseId,x.wordIndex]),[['12:39',1],['12:41',1]]);
  assert.equal(atlas.metadata.qacAlignment.unresolved,2);assert.equal(atlas.metadata.qacAlignment.exact+atlas.metadata.qacAlignment.orthographic,77427);
  for(const id of ['12:39','12:41']){const a=analyses.get(id);assert.equal(a.morphology.alignedWords,a.morphology.wordCount-1);assert.ok(a.openQuestionsTr.some(x=>x.includes('yazımı farkı')));}
});

test('112:3 preserves both negations and active/passive distinction',()=>{
  const frames=analyses.get('112:3').eventFrames.filter(f=>f.kind==='verb');assert.equal(frames.length,2);assert.deepEqual(frames.map(f=>f.polarity),['negative','negative']);assert.deepEqual(frames.map(f=>f.voice),['active','passive']);assert.match(frames[1].labelTr,/doğmuş/);
});

test('QAC aspect prevents past zakat statements from becoming imperatives',()=>{
  const a=analyses.get('2:277');const giving=a.eventFrames.find(f=>f.evidence.text.includes('ءَاتَوُا'));assert.ok(giving);assert.equal(giving.aspect,'PERF');assert.notEqual(giving.modality,'imperative_form');
});

test('49:6 condition and verified pronoun antecedent survive the broken legacy mapping',()=>{
  const a=analyses.get('49:6'),f=a.eventFrames.find(f=>f.wordIndex===8),r=a.pronounReferences.find(r=>r.id===f.subject.referenceId);
  assert.equal(a.discourse.conditionalPresent,true);assert.equal(f.contextFlags.conditionalInVerse,true);assert.equal(f.contextFlags.conditionalScope,'unresolved');assert.equal(f.aspect,'IMPV');assert.equal(f.subject.entityId,'qurana:97');assert.equal(r.antecedentEvidence.text,'ٱلَّذِينَ ءَامَنُوٓا۟');assert.ok(atlas.metadata.quranaAlignment.legacyMappingDisagreements>0);
});

test('Initial letters and grammatical imperatives are not converted to invented tafsir',()=>{
  const letters=analyses.get('2:1');assert.ok(letters.discourse.markers.some(m=>m.kind==='INL'));assert.equal(letters.eventFrames.length,0);assert.ok(letters.openQuestionsTr.some(t=>t.includes('anlamı')));
  const dua=analyses.get('1:6').eventFrames.find(f=>f.kind==='verb');assert.equal(dua.aspect,'IMPV');assert.equal(dua.modality,'imperative_form');assert.ok(dua.claimIds.length);
});

test('Source references and action comparisons stay bounded research relations',()=>{
  assert.ok(atlas.relations.every(r=>r.type!=='semantic_equivalence'&&r.layer!=='tafsir'));
  for(const r of atlas.relations.filter(r=>r.type==='pronoun_reference')){assert.equal(r.provenance.method,'original_arabic_character_alignment');assert.ok(r.provenance.referenceId);}
  const genericAction=/^action:(qaAla|kaAna|l~ayosa|faEala|jaEala):/;
  assert.ok(atlas.relations.filter(r=>r.type==='action_role_comparison').every(r=>r.frameIds.length===2&&!genericAction.test(r.groupId)));
  assert.ok(atlas.relations.length<20000);
});

test('Nominal negation does not spill into 24:35 yakadu but direct lam still negates tamsas',()=>{
  const frames=analyses.get('24:35').eventFrames;assert.equal(frames.find(f=>f.wordIndex===26).polarity,'unmarked');
  const touching=frames.find(f=>f.lemmaId==='mas~a');assert.ok(touching);assert.equal(touching.polarity,'negative');
});

test('Agreement suffixes remain grammatical subjects, not mistaken objects',()=>{
  const faith=analyses.get('2:3').eventFrames.find(f=>f.wordIndex===2);assert.equal(faith.subject.basis,'qurana_source_annotation');assert.equal(faith.object,null);
  const provision=analyses.get('2:3').eventFrames.find(f=>f.wordIndex===7);assert.equal(provision.subject.entityId,'qurana:1');assert.ok(provision.object?.entityId);assert.notEqual(provision.object.entityId,'qurana:1');
  const dual=analyses.get('2:125').eventFrames.find(f=>f.wordIndex===17);assert.equal(dual.person,'2MD');assert.equal(dual.subject.basis,'qurana_source_annotation');assert.equal(dual.object,null);
  const received=analyses.get('12:37').eventFrames.find(f=>f.wordIndex===5);assert.equal(received.voice,'passive');assert.equal(received.subject.basis,'qurana_source_annotation');assert.ok(received.object?.entityId);assert.notEqual(received.subject.entityId,received.object.entityId);
});

test('Known contested source annotations are retained but excluded from role and edge derivation',()=>{
  const disputed=analyses.get('2:186').eventFrames.find(f=>f.wordIndex===11);assert.ok(disputed.upstreamIssue);assert.equal(disputed.status,'upstream_issue');assert.equal(disputed.aspect,'unresolved');assert.equal(disputed.subject,null);assert.equal(disputed.object,null);
  assert.ok(!atlas.relations.some(r=>r.frameIds?.includes(disputed.id)));
  const refs=analyses.get('12:37').pronounReferences.filter(r=>r.upstreamIssue);assert.equal(refs.length,3);for(const ref of refs){assert.equal(ref.status,'source_annotation_contested');assert.ok(!atlas.relations.some(r=>r.provenance.referenceId===ref.id));for(const a of analyses.values())for(const f of a.eventFrames)assert.ok(f.subject?.referenceId!==ref.id&&f.object?.referenceId!==ref.id);}
});
