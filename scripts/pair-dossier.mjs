// Prints what an editor needs to judge a verse pair: full Arabic, translation, near context,
// existing propositions and any recorded source summary. Retrieval scores are deliberately absent.
// Usage: node scripts/pair-dossier.mjs 2:40-3:187 [...] [--queue <id>] [--slice from:to] [--context 2] [--full]
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pairKey} from './audit-meaning-graph.mjs';

const ROOT=resolve(import.meta.dirname,'..'),read=async p=>JSON.parse(await readFile(resolve(ROOT,p),'utf8'));
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf('--'+n);return i<0?undefined:args.splice(i,2)[1];};
const queue=opt('queue'),slice=opt('slice'),span=Number(opt('context')??2),full=args.includes('--full')&&args.splice(args.indexOf('--full'),1);
const [corpus,meaning,network,diyanet,tafsir]=await Promise.all(['data/corpus.json','data/meaning-graph.json','data/surah-network.json','data/diyanet-relations-v2.json','data/tafsir-insights-v4.json'].map(read));
let pairs=args.map(a=>a.split(/[-–]/));
if(queue)pairs=(await read(`work/cross-surah/queues/${queue}.json`)).pairs.map(p=>p.pair);
if(slice){const [a,b]=slice.split(':').map(Number);pairs=pairs.slice(a,b);}
const verses=new Map(corpus.verses.map(v=>[v.id,v])),surahs=new Map(corpus.surahs.map(s=>[s.id,s.name])),props=new Map();
for(const p of meaning.propositions)props.set(p.verseId,[...props.get(p.verseId)??[],p]);
const facets=p=>['conditions','exceptions','purposes','consequences'].flatMap(k=>p[k].map(f=>`${k.slice(0,-1)}: ${f.labelTr}`));
const shown=new Set();
function showVerse(id){
 const v=verses.get(id);if(!v)throw Error(`Geçersiz ayet ${id}`);
 console.log(`\n[${id}] ${surahs.get(v.surah)} ${v.ayah}`);
 if(shown.has(id)){console.log('  (yukarıda gösterildi)');return;}shown.add(id);
 for(let i=-span;i<=span;i++){const c=verses.get(`${v.surah}:${v.ayah+i}`);if(!c)continue;console.log(i?`   ${c.id} ~ ${Math.abs(i)===1?c.arabic+' | ':''}${c.translation}`:` ▶ ${c.id} ${c.arabic}\n     ${c.translation}`);}
 for(const p of props.get(id)??[])console.log(`   • ${p.id} {${p.familyIds.join(',')}} ${p.polarity}/${p.modality} [${p.speaker.labelTr}] ${p.statementTr} ⟨${p.evidence.text}⟩ ${facets(p).join('; ')}${full?`\n      kapsam: ${p.scopeTr}`:''}`);
}
const vid=x=>typeof x==='string'?x:x.verseId;
for(const [a,b] of pairs){
 console.log(`\n${'='.repeat(20)} ${a} – ${b}`);showVerse(a);showVerse(b);
 const key=pairKey(a,b);
 for(const r of [...tafsir.insights,...diyanet.relations])if(pairKey(vid(r.from),vid(r.to))===key)console.log(`   KAYNAK ${r.id} ${vid(r.from)}→${vid(r.to)} [${r.type??r.kind}] ${(r.sourceEvidence??r.evidence).summary??r.sourceEvidence?.summaryTr} ${r.reasonTr??''} ${r.scopeNoteTr??r.evidence?.scopeNote??''}`);
 for(const r of network.relations)if(pairKey(r.fromVerseId,r.toVerseId)===key)console.log(`   MEVCUT ${r.layer} ${r.id} ${r.fromVerseId}→${r.toVerseId} ${r.type}: ${r.bridgeTr}`);
}
