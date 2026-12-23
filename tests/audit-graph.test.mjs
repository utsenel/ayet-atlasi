import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {auditMeaningGraph,formatAudit,sourcedPairs} from '../scripts/audit-meaning-graph.mjs';

const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const V=(id)=>({id,surah:Number(id.split(':')[0]),ayah:Number(id.split(':')[1]),arabic:'x',translation:'x'});
const corpus={surahs:[{id:1,name:'Bir',verseCount:3},{id:2,name:'İki',verseCount:2}],verses:['1:1','1:2','1:3','2:1','2:2'].map(V)};
const R=(id,a,b,type='complemented_by',status='editorial_semantic_draft')=>({id,fromVerseId:a,toVerseId:b,type,status});
const meaning={metadata:{snapshotId:'t'},propositions:[1,2,3],relations:[
 R('a','1:1','1:2'),R('b','1:1','2:1','supported_by'),R('c','2:1','1:1','explained_by','source_attributed')
]};
const analytical=[{id:'n1',fromVerseId:'1:2',toVerseId:'2:2'}];

test('denetim sûreler arası bağı, tekil çifti ve bağsız ayeti ayrı sayar',()=>{
 const a=auditMeaningGraph({corpus,meaning,analytical,sourced:[],lists:[]});
 assert.equal(a.counts.propositions,3);assert.equal(a.counts.relations,3);
 assert.equal(a.counts.crossSurahRelations,2);assert.equal(a.counts.crossSurahPairs,1,'ters yön aynı çifttir');
 assert.equal(a.counts.versesWithoutCrossSurahRelation,3);
 assert.equal(a.counts.complementedBy,1);assert.equal(a.counts.sourceAttributed,1);
 assert.deepEqual(a.types,{complemented_by:{total:1,crossSurah:0},explained_by:{total:1,crossSurah:1},supported_by:{total:1,crossSurah:1}});
 assert.deepEqual(a.surahs.map(s=>[s.id,s.verses,s.withoutCrossSurah,s.withoutAnyRelation]),[[1,3,2,1],[2,2,1,1]]);
});

test('liste kapsaması yönden bağımsızdır; analitik kayıt anlam bağı sayılmaz',()=>{
 const lists=[{id:'l',titleTr:'L',pairs:[['2:1','1:1'],['1:2','2:2'],['1:3','2:2']]}];
 const {lists:[l]}=auditMeaningGraph({corpus,meaning,analytical,sourced:[],lists});
 assert.equal(l.total,3);assert.equal(l.inMeaningGraph,1);assert.equal(l.analyticalOnly,1);
 assert.deepEqual(l.missing,['1:3–2:2']);assert.deepEqual(l.analytical,['1:2–2:2']);
 assert.throws(()=>auditMeaningGraph({corpus,meaning,analytical,sourced:[],lists:[{id:'x',pairs:[['1:1','9:9']]}]}),/9:9/);
});

test('kaynaklı çiftler iki sicilden tekilleştirilir; editoryal karşılaştırma kaynaklı sayılmaz',()=>{
 const S={status:'source_attributed'};
 const pairs=sourcedPairs({relations:[{...S,from:'1:1',to:'2:1'},{...S,from:'2:1',to:'1:1'}]},{insights:[{...S,from:{verseId:'1:2'},to:{verseId:'2:2'}},{status:'editorial_comparison',from:{verseId:'1:3'},to:{verseId:'2:2'}}],legacyRelations:[{...S,from:'1:1',to:'2:1'}]});
 assert.deepEqual(pairs,[['1:1','2:1'],['1:2','2:2']]);
 const a=auditMeaningGraph({corpus,meaning,analytical,sourced:pairs,lists:[]});
 assert.equal(a.counts.sourcedPairs,2);assert.equal(a.counts.sourcedPairsMissing,1);
});

test('gerçek veri: sayımlar derlenmiş grafla ve ilerleme manifestiyle uyuşur, listeler planla aynı boydadır',async()=>{
 const [c,m,p,network,diyanet,tafsir,l1,l2]=await Promise.all(['data/corpus.json','data/meaning-graph.json','data/surah-progress.json','data/surah-network.json','data/diyanet-relations-v2.json','data/tafsir-insights-v4.json','work/cross-surah/lists/sourced-38.json','work/cross-surah/lists/development-30.json'].map(read));
 assert.ok(network);
 const a=auditMeaningGraph({corpus:c,meaning:m,analytical:[],sourced:sourcedPairs(diyanet,tafsir),lists:[l1,l2]});
 assert.equal(a.counts.propositions,p.metadata.counts.meaningPropositions);assert.equal(a.counts.relations,p.metadata.counts.meaningRelations);
 assert.equal(Object.values(a.types).reduce((n,t)=>n+t.total,0),a.counts.relations);
 assert.equal(a.surahs.reduce((n,s)=>n+s.withoutCrossSurah,0),a.counts.versesWithoutCrossSurahRelation);
 assert.equal(a.counts.sourcedPairs,62);assert.equal(l1.pairs.length,38);assert.equal(l2.pairs.length,30);
 const text=formatAudit(a);assert.match(text,/Sûreler arası bağ/);assert.ok(text.split('\n').length<60);
});
