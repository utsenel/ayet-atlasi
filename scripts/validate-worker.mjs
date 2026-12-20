import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createLocalD1} from './local-d1.mjs';
import {hydrateSurahStudy} from '../domain/surah-transport.mjs';
const root=resolve(import.meta.dirname,'..');
const module=await import(pathToFileURL(resolve(root,'dist/server/index.js')));
assert.equal(typeof module.default?.fetch,'function');
const db=createLocalD1({migrationDir:resolve(root,'drizzle')});
const origin='https://atlas-validation.test';
try{
  for(const path of ['/hikayeler.html','/stories.mjs','/yontem.html','/method.mjs','/data/research-paths-v2.json','/harita.html','/quran-graph.css','/quran-graph.mjs','/arastirma.html','/research-shell.css','/surah-network.mjs','/surah-network.css','/verse-reader.mjs','/verse-reader.css','/graph-theme.css','/graph-ui.mjs','/data/surah-network.json','/sureler.html','/surah-studies.mjs','/surah-studies.css','/data/surah-progress.json','/data/linguistic-links.json','/data/surah-studies/001.json','/data/surah-studies/002.json','/data/surah-studies/114.json','/data/surah-meaning.ttl','/nisa-orneklem.html','/nisa-study.mjs','/nisa-study.css','/data/nisa-study.json','/data/nisa-study.ttl','/','/app.mjs','/ontology-ui.mjs','/ontology.css','/atlas.css','/atlas-ui.mjs','/graph-explorer.mjs','/graph-explorer.css','/domain/atlas.mjs','/domain/meaning.mjs','/domain/ontology.mjs','/data/corpus.json','/data/ontology.json','/sw.js']){
    const response=await module.default.fetch(new Request(origin+path),{DB:db});assert.equal(response.status,200,path);assert.ok((await response.text()).length>0,path);
  }
  for(const path of ['/fonts/sourcesans3-latin.woff2','/fonts/sourcesans3-latin-ext.woff2','/fonts/notonaskharabic-arabic.woff2']){
    const response=await module.default.fetch(new Request(origin+path),{DB:db});
    assert.equal(response.headers.get('content-type'),'font/woff2');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile(resolve(root,'app'+path)));
  }
  const compressed=await module.default.fetch(new Request(origin+'/data/semantic-atlas.json',{headers:{'accept-encoding':'gzip'}}),{DB:db});
  assert.equal(compressed.headers.get('content-encoding'),'gzip');
  const atlasBody=gunzipSync(Buffer.from(await compressed.arrayBuffer())).toString('utf8');
  assert.equal(atlasBody,await readFile(resolve(root,'data/semantic-atlas.json'),'utf8'));
  assert.equal(JSON.parse(atlasBody).verseAnalyses.length,6236);
  const meaningResponse=await module.default.fetch(new Request(origin+'/data/meaning-graph.json',{headers:{'accept-encoding':'gzip'}}),{DB:db});
  assert.equal(meaningResponse.status,200);assert.equal(meaningResponse.headers.get('content-encoding'),'gzip');
  const meaningBody=gunzipSync(Buffer.from(await meaningResponse.arrayBuffer())).toString('utf8');
  assert.equal(meaningBody,await readFile(resolve(root,'data/meaning-graph.json'),'utf8'));
  const meaningData=JSON.parse(meaningBody);assert.equal(meaningData.verseIndex.length,6236);assert.ok(meaningData.relations.length>=30);
  const surahResponse=await module.default.fetch(new Request(origin+'/data/surah-progress.json'),{DB:db});
  const surahData=await surahResponse.json();assert.equal(surahData.surahs.length,114);assert.equal(surahData.metadata.counts.verses,6236);
  assert.equal(surahData.metadata.counts.expertReviewedVerses,0);
  const quranGraph=await(await module.default.fetch(new Request(origin+'/data/quran-graph.json'),{DB:db})).json();
  assert.equal(quranGraph.surahs.length,114);
  assert.equal(quranGraph.surahs.reduce((total,surah)=>total+surah.verseCount,0),6236);
  assert.equal(quranGraph.meaning.length,meaningData.relations.length);
  assert.equal(quranGraph.analytical.length,surahData.metadata.counts.analyticalRelations);
  assert.ok([...quranGraph.meaning,...quranGraph.analytical].flat().every(index=>Number.isInteger(index)&&index>=0&&index<6236));
  const networkData=await(await module.default.fetch(new Request(origin+'/data/surah-network.json'),{DB:db})).json();
  assert.equal(networkData.surahs.length,114);assert.equal(networkData.metadata.meaningSnapshotId,meaningData.metadata.snapshotId);
  const sharedCorpus=await(await module.default.fetch(new Request(origin+'/data/corpus.json'),{DB:db})).json();
  for(const id of ['001','002','114']){
    const packed=await(await module.default.fetch(new Request(origin+`/data/surah-studies/${id}.json`),{DB:db})).json();
    assert.deepEqual(hydrateSurahStudy(packed,sharedCorpus,meaningData),JSON.parse(await readFile(resolve(root,`data/surah-studies/${id}.json`),'utf8')));
  }
  const anonymous=await module.default.fetch(new Request(origin+'/api/ontology/reviews'),{DB:db});assert.equal(anonymous.status,401);
  const current=await module.default.fetch(new Request(origin+'/api/ontology/reviews',{headers:{'oai-authenticated-user-id':'artifact-test'}}),{DB:db});assert.equal(current.status,200);assert.equal((await current.json()).revision,0);
  const snapshot=JSON.parse(await readFile(resolve(root,'data/ontology.json'),'utf8'));
  const payload={snapshotId:snapshot.metadata.snapshotId,arabicSourceHash:snapshot.metadata.arabicSourceHash,expectedRevision:0,event:{id:'artifact-validation',claimId:snapshot.claims[0].id,action:'flag',reason:'Derlenmiş Worker uçtan uca doğrulama kaydı.',actor:'local-user'}};
  const saved=await module.default.fetch(new Request(origin+'/api/ontology/reviews',{method:'POST',headers:{'oai-authenticated-user-id':'artifact-test','Origin':origin,'Content-Type':'application/json'},body:JSON.stringify(payload)}),{DB:db});assert.equal(saved.status,200);assert.equal((await saved.json()).revision,1);
  const unknown=await module.default.fetch(new Request(origin+'/missing'),{DB:db});assert.equal(unknown.status,404);
  console.log('Compiled Worker: assets, full 6236-verse compressed atlas, proposition meaning graph, ontology snapshot, auth, D1 read/write and unknown routes passed.');
}finally{db.close();}
