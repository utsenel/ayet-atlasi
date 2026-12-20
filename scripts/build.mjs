import './build-relations.mjs';
import {buildOntology} from './build-ontology.mjs';
import {buildSemanticAtlas} from './build-semantic-atlas.mjs';
import {buildMeaning} from './build-meaning.mjs';
import {buildNisaStudy} from './build-nisa-study.mjs';
import {buildSurahStudies} from './build-surah-studies.mjs';
import {packSurahStudy} from '../domain/surah-transport.mjs';
import {mkdir,copyFile,cp,rm,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {buildWorker} from './worker-bundle.mjs';
const root=resolve(import.meta.dirname,'..');
await buildOntology();
const atlas=await buildSemanticAtlas();
const meaning=await buildMeaning();
await buildNisaStudy();
const surahStudies=await buildSurahStudies();
await rm(resolve(root,'dist'),{recursive:true,force:true});
await mkdir(resolve(root,'dist/data'),{recursive:true});
await mkdir(resolve(root,'dist/domain'),{recursive:true});
await cp(resolve(root,'app'),resolve(root,'dist'),{recursive:true});
for(const name of ['engine.mjs','workspace.mjs','ontology.mjs','atlas.mjs','meaning.mjs','surah-transport.mjs']) await copyFile(resolve(root,'domain',name),resolve(root,'dist/domain',name));
for(const name of ['corpus.json','relations.json','ontology.json','ontology-schema.ttl','ontology-shapes.ttl','research-paths-v2.json','NOTICE.txt','semantic-atlas.json','tafsir-insights-v4.json','NOTICE-v4.txt','meaning-graph.json','nisa-study.json','nisa-study.ttl','surah-progress.json','surah-network.json','surah-meaning.ttl','linguistic-links.json']) await copyFile(resolve(root,'data',name),resolve(root,'dist/data',name));
await mkdir(resolve(root,'dist/data/surah-studies'),{recursive:true});
for(const doc of surahStudies.studies) await writeFile(resolve(root,'dist/data/surah-studies',`${String(doc.surah.id).padStart(3,'0')}.json`),JSON.stringify(packSurahStudy(doc))+'\n');
const corpus=JSON.parse(await readFile(resolve(root,'data/corpus.json'),'utf8'));
const relations=JSON.parse(await readFile(resolve(root,'data/relations.json'),'utf8'));
const ontology=JSON.parse(await readFile(resolve(root,'data/ontology.json'),'utf8'));
if(corpus.verses.length!==6236||corpus.surahs.length!==114) throw new Error('Kur’an kapsamı doğrulanamadı');
const verseIndices=new Map(corpus.verses.map((verse,index)=>[verse.id,index]));
const graphEdges=rows=>rows.map(({fromVerseId,toVerseId})=>{
 const from=verseIndices.get(fromVerseId),to=verseIndices.get(toVerseId);
 if(from===undefined||to===undefined)throw new Error('Kur’an grafında ayet başvurusu bulunamadı.');
 return [from,to];
});
await writeFile(resolve(root,'dist/data/quran-graph.json'),JSON.stringify({
 surahs:corpus.surahs.map(({id,name,verseCount})=>({id,name,verseCount})),
 meaning:graphEdges(meaning.relations),
 analytical:graphEdges(surahStudies.analytical)
}));

const manifest=JSON.parse(await readFile(resolve(root,'.openai/hosting.json'),'utf8'));
if(!manifest.project_id||manifest.static||manifest.d1!=='DB') throw new Error('Worker / D1 hosting manifest invalid');
await writeFile(resolve(root,'dist/build-info.json'),JSON.stringify({version:'0.7.0',builtAt:new Date().toISOString(),verses:corpus.verses.length,relations:relations.relations.length,hadiths:relations.hadiths.length,ontologySnapshotId:ontology.metadata.snapshotId,semanticClaims:ontology.claims.length,semanticRelations:ontology.relations.length,atlasSnapshotId:atlas.metadata.snapshotId,atlasCounts:atlas.metadata.counts,meaningSnapshotId:meaning.metadata.snapshotId,meaningCounts:meaning.metadata.counts,surahProgress:surahStudies.manifest.metadata.counts}));
async function listFiles(dir){const out=[];for(const entry of await readdir(dir,{withFileTypes:true})){const path=resolve(dir,entry.name);if(entry.isDirectory())out.push(...await listFiles(path));else out.push(relative(resolve(root,'dist'),path));}return out;}
if(process.argv.includes('--pages')){
 const {buildPages}=await import('./build-pages.mjs');
 await buildPages(root);
}
const assets=await listFiles(resolve(root,'dist'));
const built=await buildWorker(root,assets);
// The Worker already embeds these exact assets. Avoid a second copy in deployment.
for(const name of assets) await rm(resolve(root,'dist',name));
await cp(resolve(root,'drizzle'),resolve(root,'dist/.openai/drizzle'),{recursive:true});
console.log(JSON.stringify({version:'0.7.0',verses:corpus.verses.length,ontologyClaims:ontology.claims.length,ontologyRelations:ontology.relations.length,meaning:meaning.metadata.counts,...built}));
