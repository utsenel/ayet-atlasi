// Read-only measurement of the compiled verse graph. It never writes graph data.
// Usage: npm run audit:graph [-- --json] [-- --out path/to/audit.json]
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';

const ROOT=resolve(import.meta.dirname,'..');
const LIST_DIRS=['work/cross-surah/lists','work/cross-surah/queues'];
const verseOf=x=>typeof x==='string'?x:x?.verseId;
const surahOf=id=>Number(id.split(':')[0]);
export const compareVerses=(a,b)=>{const x=a.split(':').map(Number),y=b.split(':').map(Number);return x[0]-y[0]||x[1]-y[1];};
/** Direction-free key: the same two verses are one pair. */
export const pairKey=(a,b)=>[a,b].sort(compareVerses).join('–');

/** Unique verse pairs that a recorded source explicitly relates (Diyanet v2 + tafsir v4). */
export function sourcedPairs(diyanet,tafsir){
 const keys=new Set();
 for(const r of [...diyanet.relations??[],...tafsir.insights??[],...tafsir.legacyRelations??[]]){
  if(r.status!=='source_attributed')continue; // e.g. an editorial comparison kept in the tafsir file
  const a=verseOf(r.from),b=verseOf(r.to);
  if(a&&b&&a!==b)keys.add(pairKey(a,b));
 }
 return [...keys].map(k=>k.split('–')).sort((x,y)=>compareVerses(x[0],y[0])||compareVerses(x[1],y[1]));
}

export function auditMeaningGraph({corpus,meaning,analytical=[],sourced=[],lists=[]}){
 const known=new Set(corpus.verses.map(v=>v.id)),types={},linked=new Set(),crossLinked=new Set(),pairs=new Set(),crossPairs=new Set();
 let cross=0,sourceAttributed=0;
 for(const r of meaning.relations){
  const isCross=surahOf(r.fromVerseId)!==surahOf(r.toVerseId),key=pairKey(r.fromVerseId,r.toVerseId);
  const t=types[r.type]??={total:0,crossSurah:0};
  t.total++;pairs.add(key);linked.add(r.fromVerseId).add(r.toVerseId);
  if(r.status==='source_attributed')sourceAttributed++;
  if(isCross){cross++;t.crossSurah++;crossPairs.add(key);crossLinked.add(r.fromVerseId).add(r.toVerseId);}
 }
 const analyticalPairs=new Set(analytical.filter(r=>r.fromVerseId!==r.toVerseId).map(r=>pairKey(r.fromVerseId,r.toVerseId)));
 const coverage=list=>{
  const out={id:list.id,titleTr:list.titleTr??list.id,total:list.pairs.length,inMeaningGraph:0,analyticalOnly:0,analytical:[],missing:[]};
  for(const [a,b] of list.pairs){
   for(const id of [a,b])if(!known.has(id))throw Error(`${list.id}: geçersiz ayet ${id}`);
   const key=pairKey(a,b);
   if(pairs.has(key))out.inMeaningGraph++;
   else if(analyticalPairs.has(key)){out.analyticalOnly++;out.analytical.push(key);}
   else out.missing.push(key);
  }
  return out;
 };
 const source=coverage({id:'recorded-sources',pairs:sourced});
 const surahs=corpus.surahs.map(s=>{
  const own=corpus.verses.filter(v=>v.surah===s.id);
  return {id:s.id,name:s.name,verses:own.length,withoutCrossSurah:own.filter(v=>!crossLinked.has(v.id)).length,withoutAnyRelation:own.filter(v=>!linked.has(v.id)).length};
 });
 return {
  meaningSnapshotId:meaning.metadata.snapshotId,
  counts:{propositions:meaning.propositions.length,relations:meaning.relations.length,pairs:pairs.size,crossSurahRelations:cross,crossSurahPairs:crossPairs.size,
   versesWithoutCrossSurahRelation:corpus.verses.length-crossLinked.size,versesWithoutAnyRelation:corpus.verses.length-linked.size,
   sourcedPairs:source.total,sourcedPairsMissing:source.total-source.inMeaningGraph,complementedBy:types.complemented_by?.total??0,sourceAttributed,
   analyticalRelations:analytical.length,crossSurahAnalytical:analytical.filter(r=>surahOf(r.fromVerseId)!==surahOf(r.toVerseId)).length},
  types:Object.fromEntries(Object.entries(types).sort(([a,x],[b,y])=>y.total-x.total||a.localeCompare(b))),
  sourcedMissing:[...source.analytical,...source.missing],
  lists:lists.map(coverage),surahs
 };
}

/** The whole-Qur'an packages share one summary line, so the summary stays short however many are read. */
function foldPackages(lists){
 const isPackage=l=>/^tum-kuran-\d+$/.test(l.id),packages=lists.filter(isPackage);
 if(packages.length<2)return lists;
 const sum=key=>packages.reduce((n,l)=>n+l[key],0);
 return [...lists.filter(l=>!isPackage(l)),{id:`tum-kuran (${packages.length} paket)`,inMeaningGraph:sum('inMeaningGraph'),analyticalOnly:sum('analyticalOnly'),missing:packages.flatMap(l=>l.missing),total:sum('total')}];
}

export function formatAudit(a){
 const c=a.counts,n=x=>x.toLocaleString('tr-TR'),pct=(x,y)=>`%${y?Math.round(100*x/y):0}`;
 const row=(label,value)=>`${label.padEnd(44)} ${value}`;
 return [
  `Ayet grafı ölçümü · ${a.meaningSnapshotId}`,'',
  row('Önerme / anlam bağı',`${n(c.propositions)} / ${n(c.relations)}`),
  row('Tekil ayet çifti',n(c.pairs)),
  row('Sûreler arası bağ',`${n(c.crossSurahRelations)} (${pct(c.crossSurahRelations,c.relations)}), ${n(c.crossSurahPairs)} çift`),
  row('Sûreler arası bağı olmayan ayet',n(c.versesWithoutCrossSurahRelation)),
  row('Hiç anlam bağı olmayan ayet',n(c.versesWithoutAnyRelation)),
  row('Kaynaklı tekil çift / grafta olmayan',`${c.sourcedPairs} / ${c.sourcedPairsMissing}`),
  row('Genel complemented_by bağı',`${n(c.complementedBy)} (${pct(c.complementedBy,c.relations)})`),
  row('source_attributed bağ',n(c.sourceAttributed)),
  row('Analitik kayıt / sûreler arası',`${n(c.analyticalRelations)} / ${n(c.crossSurahAnalytical)}`),'',
  'Tür dağılımı (toplam / sûreler arası)',
  ...Object.entries(a.types).map(([t,v])=>`  ${row(t,`${n(v.total)} / ${n(v.crossSurah)}`)}`),'',
  'Liste kapsaması (anlam grafı / yalnız analitik / yok)',
  ...foldPackages(a.lists).map(l=>`  ${row(l.id,`${l.inMeaningGraph} / ${l.analyticalOnly} / ${l.missing.length}  (toplam ${l.total})`)}`),'',
  'Sûreler arası bağı olmayan ayeti en çok olan sûreler',
  ...[...a.surahs].sort((x,y)=>y.withoutCrossSurah-x.withoutCrossSurah||x.id-y.id).slice(0,10).map(s=>`  ${row(`${s.id} ${s.name}`,`${s.withoutCrossSurah} / ${s.verses}`)}`)
 ].join('\n');
}

/** Tracked lists and review queues, both reduced to plain verse pairs. */
export async function loadLists(){
 const out=[];
 for(const dir of LIST_DIRS)for(const n of (await readdir(resolve(ROOT,dir))).filter(n=>n.endsWith('.json')).sort()){
  const list=JSON.parse(await readFile(resolve(ROOT,dir,n),'utf8'));
  out.push({id:list.id,titleTr:list.titleTr,pairs:list.pairs.map(p=>p.pair??p)});
 }
 return out;
}

export async function runAudit(){
 const read=async path=>JSON.parse(await readFile(resolve(ROOT,path),'utf8'));
 const [corpus,meaning,network,diyanet,tafsir,lists]=await Promise.all([read('data/corpus.json'),read('data/meaning-graph.json'),read('data/surah-network.json'),read('data/diyanet-relations-v2.json'),read('data/tafsir-insights-v4.json'),loadLists()]);
 if(network.metadata.meaningSnapshotId!==meaning.metadata.snapshotId)throw Error('Sûre ağı ile anlam grafı farklı sürümde; önce derleyin.');
 return auditMeaningGraph({corpus,meaning,analytical:network.relations.filter(r=>r.layer==='analytical'),sourced:sourcedPairs(diyanet,tafsir),lists});
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
 const audit=await runAudit(),i=process.argv.indexOf('--out');
 if(i>=0)await writeFile(resolve(process.argv[i+1]),JSON.stringify(audit,null,1)+'\n');
 console.log(process.argv.includes('--json')?JSON.stringify(audit,null,1):formatAudit(audit));
}
