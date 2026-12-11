import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {compileSurahStudies} from '../scripts/build-surah-studies.mjs';
import {packSurahStudy,hydrateSurahStudy} from '../domain/surah-transport.mjs';
const read=name=>readFile(new URL('../data/'+name,import.meta.url),'utf8').then(JSON.parse);
const packs=async dir=>Promise.all((await readdir(new URL('../data/'+dir,import.meta.url))).filter(n=>n.endsWith('.json')).sort().map(n=>read(dir+'/'+n)));
const [corpus,meaning,atlas,nisa,review,analysis,manifest,first]=await Promise.all([read('corpus.json'),read('meaning-graph.json'),read('semantic-atlas.json'),read('nisa-analytical.json'),packs('surah-reviews'),packs('analytical-seeds'),read('surah-progress.json'),read('surah-studies/001.json')]);
const build=(r=review,a=[nisa,...analysis])=>compileSurahStudies(corpus,meaning,atlas,r,a);

test('114-sûre envanteri dil kapsamını, anlam önermesini ve gerçek editoryal incelemeyi ayrı sayar',()=>{
 assert.equal(manifest.surahs.length,114);assert.equal(manifest.metadata.counts.verses,6236);
 const rows=review.flatMap(p=>p.verses),c=manifest.metadata.counts;
 assert.equal(c.editorialVerses,new Set(rows.map(r=>r.verseId)).size);
 assert.equal(c.clauseReviewedVerses,rows.filter(r=>r.clauseCoverage==='reviewed').length);
 assert.equal(c.partialVerses,rows.filter(r=>r.clauseCoverage==='partial').length);
 assert.equal(c.pendingVerses,6236-c.editorialVerses);assert.equal(c.expertReviewedVerses,0);
 assert.equal(c.meaningCoveredVerses,meaning.metadata.counts.deepCoveredVerses);
 for(const s of manifest.surahs){assert.equal(s.counts.verses,s.verseCount);assert.equal(s.counts.editorialVerses+s.counts.pendingVerses,s.verseCount);assert.equal(s.counts.expertReviewedVerses,0);if(s.status==='first_pass_ready'){assert.equal(s.counts.pendingVerses,0);assert.equal(s.counts.partialVerses,0);}}
});

test('Fâtiha ilk incelemesi yedi ayeti gerçek önerme kimlikleriyle kapsar; sonraki sûreler düzmece tamamlanmaz',()=>{
 assert.equal(first.reviews.length,7);assert.equal(first.metadata.counts.pendingVerses,0);
 const props=new Map(meaning.propositions.map(p=>[p.id,p]));
 for(const r of first.reviews)for(const id of r.propositionIds)assert.equal(props.get(id).verseId,r.verseId);
 assert.ok(first.relations.some(r=>r.fromVerseId==='1:6'&&r.toVerseId==='1:7'));
 assert.ok(first.analytical.relations.some(r=>r.fromVerseId==='1:4'&&r.toVerseId==='109:6'));
 for(const r of first.relations.filter(r=>r.fromVerseId==='1:4'&&r.toVerseId==='109:6'))assert.notEqual(r.type,'reformulated_by');
 for(const s of manifest.surahs.filter(s=>s.status==='queued'))assert.equal(s.counts.editorialVerses,0);
});

test('Eksik model kapsamı tam inceleme veya uzman onayı gibi kaydedilemez',()=>{
 const r=structuredClone(review);r[0].verses[0].expertReviewed=true;assert.throws(()=>build(r),/editoryal durum/);
 const p=structuredClone(review);p[0].verses[0].clauseCoverage='reviewed';p[0].verses[0].unresolvedTr=['İncelenmemiş bir kapsam alanı'];assert.throws(()=>build(p),/Açık kapsam/);
 const missing=structuredClone(review);missing[0].verses[0].propositionIds=['invented-proposition'];assert.throws(()=>build(missing),/önerme bağlantısı/);
 assert.throws(()=>build([...review,review[0]]),/Yinelenen ayet incelemesi/);
});

test('Sûre derlemesi deterministiktir; dil anotasyonları editoryal anlam ilişkisine yükseltilmez',()=>{
 const rebuilt=build();assert.equal(rebuilt.manifest.metadata.contentHash,manifest.metadata.contentHash);assert.equal(rebuilt.linguistic.length,manifest.metadata.counts.linguisticRelations);
 const vs=new Map(corpus.verses.map(v=>[v.id,v]));
 for(const d of rebuilt.studies){
  for(const r of d.analytical.relations){assert.equal(r.origin,'editorial_analysis');assert.equal(r.expertReviewed,false);for(const e of [r.fromEvidence,r.toEvidence])assert.equal(vs.get(e.verseId).arabic.slice(e.start,e.end),e.text);}
  for(const r of rebuilt.linguistic.filter(r=>d.analytical.linguisticRelationIds.includes(r.id))){assert.equal(r.origin,'linguistic_annotation');assert.equal(r.automaticLogicalInference,false);assert.ok(!d.relations.some(x=>x.id===r.id));}
 }
 const pending=manifest.surahs.find(s=>s.counts.pendingVerses>0);if(pending)assert.equal(manifest.nextWork.surahId,pending.id);
});

test('Yeni sûre analitik kanıtında olmayan Arapça ibare sessizce kabul edilmez',()=>{
 const p=structuredClone(analysis);p[0].relations[0].fromPatternAr='نص غير موجود في الآية';assert.throws(()=>build(review,[nisa,...p]),/Arapça ibare bulunamadı/);
});

test('Dağıtım başvuruları her sûrenin tam araştırma belgesini kayıpsız geri kurar',()=>{
 const built=build();
 for(const doc of built.studies){
  const packed=packSurahStudy(doc);
  assert.equal(packed.verses.length,0);assert.equal(packed.propositions.length,0);
  assert.deepEqual(hydrateSurahStudy(packed,corpus,meaning),doc);
 }
});

test('Eksik veya farklı sürümdeki ortak kayıtlar bir sûre grafına karışamaz',()=>{
 const packed=packSurahStudy(first);
 const stale=structuredClone(packed);stale.metadata.meaningSnapshotId='stale';
 assert.throws(()=>hydrateSurahStudy(stale,corpus,meaning),/sürümleri uyuşmadı/);
 const broken=structuredClone(packed);broken.transport.propositionIds.push('not-a-proposition');
 assert.throws(()=>hydrateSurahStudy(broken,corpus,meaning),/Eksik sûre önerme/);
 const duplicate=structuredClone(packed);duplicate.transport.verseIds.push(duplicate.transport.verseIds[0]);
 assert.throws(()=>hydrateSurahStudy(duplicate,corpus,meaning),/Geçersiz sûre ayet/);
});
