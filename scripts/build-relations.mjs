import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const read=async name=>JSON.parse(await readFile(resolve(root,'data',name),'utf8'));
const [corpus,base,diyanet,analytic,guides]=await Promise.all(['corpus.json','relations-base.json','diyanet-relations-v2.json','analytic-relations-v2.json','research-paths-v2.json'].map(read));
const verses=new Set(corpus.verses.map(v=>v.id));
const nodes=new Set([...verses,...base.hadiths.map(h=>h.id)]);
const relations=[...base.relations,...diyanet.relations,...analytic.relations];
const ids=new Set();
for(const edge of relations){
 if(ids.has(edge.id))throw new Error(`Yinelenen ilişki kimliği: ${edge.id}`);
 if(!nodes.has(edge.from)||!nodes.has(edge.to)||edge.from===edge.to)throw new Error(`Geçersiz ilişki ucu: ${edge.id}`);
 if(['source_attributed','reviewed'].includes(edge.status)&&(!edge.evidence?.sourceId||!edge.evidence?.url))throw new Error(`Kaynak dayanağı eksik: ${edge.id}`);
 ids.add(edge.id);
}
const routeIds=new Set();
for(const guide of guides.paths){
 if(routeIds.has(guide.id)||!guide.steps.some(step=>step.verseId===guide.focus))throw new Error(`Rota kimliği veya odak ayeti geçersiz: ${guide.id}`);
 if(guide.status!=='editorial_reading_guide')throw new Error(`Rota statüsü geçersiz: ${guide.id}`);
 for(const step of guide.steps)if(!verses.has(step.verseId)||!step.why)throw new Error(`Rota adımı geçersiz: ${guide.id}`);
 routeIds.add(guide.id);
}
const sources=[...new Map([...base.sources,...diyanet.sources,...analytic.sources].map(s=>[s.id,s])).values()];
const sourceRelations=relations.filter(e=>['source_attributed','reviewed'].includes(e.status)).length;
const counts={relations:relations.length,sourceRelations,candidateRelations:relations.length-sourceRelations,verseVerse:relations.filter(e=>verses.has(e.from)&&verses.has(e.to)).length,verseHadith:relations.filter(e=>verses.has(e.from)!==verses.has(e.to)).length,diyanetRelations:diyanet.relations.length,diyanetDocuments:diyanet.documents.length,readingPaths:guides.paths.length};
const combined={...base,metadata:{...base.metadata,version:'2026.12.10.2',generatedBy:'scripts/build-relations.mjs',components:['relations-base.json','diyanet-relations-v2.json','analytic-relations-v2.json'],counts},sources,documents:diyanet.documents,relations};
await writeFile(resolve(root,'data/relations.json'),JSON.stringify(combined,null,2)+'\n');
console.log(JSON.stringify(counts));
