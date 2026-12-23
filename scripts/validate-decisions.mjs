// Checks the cross-surah decision log against its queues and the compiled graph.
// Usage: npm run validate:decisions
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pairKey} from './audit-meaning-graph.mjs';

const ROOT=resolve(import.meta.dirname,'..'),BASE='work/cross-surah';
export const DECISIONS=['kabul','analitik','ret','beklemede'];
const CHECK_RESULTS=['uygun','anlasmazlik'];

export function parseJsonl(text,name){
 return text.split('\n').flatMap((line,i)=>{
  if(!line.trim())return [];
  try{return [JSON.parse(line)];}catch(e){throw Error(`${name}:${i+1}: geçersiz JSON (${e.message})`);}
 });
}

export function validateDecisions({verses,meaning,analytical,queues,decisions}){
 const errors=[],known=new Set(verses.map(v=>v.id)),byId=rows=>new Map(rows.map(r=>[r.id,r]));
 const meaningById=byId(meaning),analyticalById=byId(analytical),linked=new Set(meaning.map(r=>pairKey(r.fromVerseId,r.toVerseId)));
 const queued=new Map(),decided=new Map(),reasons=new Map();
 for(const q of queues)for(const {pair,channels} of q.pairs){
  const key=pairKey(...pair);
  for(const id of pair)if(!known.has(id))errors.push(`${q.id}: geçersiz ayet ${id}`);
  if(!channels?.length)errors.push(`${q.id}: ${key} için aday kanalı yazılmamış`);
  if(queued.has(key))errors.push(`${key}: iki kuyrukta yer alıyor (${queued.get(key)}, ${q.id})`);
  queued.set(key,q.id);
 }
 for(const d of decisions){
  const key=Array.isArray(d.pair)&&d.pair.length===2?pairKey(...d.pair):String(d.pair),fail=m=>errors.push(`${key}: ${m}`);
  if(decided.has(key)){fail('iki kez karara bağlandı');continue;}
  decided.set(key,d);
  if(!queued.has(key)||queued.get(key)!==d.queue)fail(`karar ${d.queue} kuyruğuna yazılmış ama çift o kuyrukta yok`);
  if(!d.channels?.length)fail('adayı getiren kanal yazılmamış');
  if(!DECISIONS.includes(d.decision)){fail(`geçersiz karar ${d.decision}`);continue;}
  const reason=d.reasonTr?.trim()??'';
  if(reason.length<30)fail('gerekçe yetersiz');
  else if(reasons.has(reason))fail(`${reasons.get(reason)} ile aynı gerekçe; her çift kendi gerekçesini taşır`);
  reasons.set(reason,key);
  if(!CHECK_RESULTS.includes(d.check?.result)||!d.check?.noteTr?.trim())fail('ikinci kontrol sonucu ve notu gerekli');
  else if(d.check.result==='anlasmazlik'&&d.decision!=='beklemede')fail('ikinci kontroldeki anlaşmazlık beklemede kalmalı');
  const ids=d.relationIds??[];
  if(d.decision==='kabul'||d.decision==='analitik'){
   const layer=d.decision==='kabul'?meaningById:analyticalById;
   if(!ids.length)fail(`${d.decision} kararı için ilişki kimliği gerekli`);
   for(const id of ids){
    const r=layer.get(id);
    if(!r)fail(d.decision==='kabul'?`kabul edilen ${id} grafta yok`:`${id} analitik katmanda yok`);
    else if(pairKey(r.fromVerseId,r.toVerseId)!==key)fail(`${id} bu çifti bağlamıyor`);
   }
  }else if(ids.length)fail(`${d.decision} kararı ilişki kimliği taşıyamaz`);
  if(d.decision==='ret'&&linked.has(key))fail('ret kararı var ama anlam grafında bağlı');
 }
 const summary=queues.map(q=>{
  const row={id:q.id,total:q.pairs.length,kabul:0,analitik:0,ret:0,beklemede:0,kararsiz:0};
  for(const {pair} of q.pairs){
   const d=decided.get(pairKey(...pair));
   if(!d){row.kararsiz++;errors.push(`${q.id}: kararsız aday ${pairKey(...pair)}`);}
   else if(DECISIONS.includes(d.decision))row[d.decision]++;
  }
  return row;
 });
 return {errors,queues:summary};
}

export async function loadDecisionInputs(){
 const read=async path=>JSON.parse(await readFile(resolve(ROOT,path),'utf8'));
 const files=async(dir,ext)=>(await readdir(resolve(ROOT,BASE,dir)).catch(e=>{if(e.code==='ENOENT')return [];throw e;})).filter(n=>n.endsWith(ext)).sort();
 const [corpus,meaning,network,queueFiles,decisionFiles]=await Promise.all([read('data/corpus.json'),read('data/meaning-graph.json'),read('data/surah-network.json'),files('queues','.json'),files('decisions','.jsonl')]);
 const queues=await Promise.all(queueFiles.map(n=>read(`${BASE}/queues/${n}`)));
 const decisions=(await Promise.all(decisionFiles.map(async n=>parseJsonl(await readFile(resolve(ROOT,BASE,'decisions',n),'utf8'),n)))).flat();
 return {verses:corpus.verses,meaning:meaning.relations,analytical:network.relations.filter(r=>r.layer==='analytical'),queues,decisions};
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
 const {errors,queues}=validateDecisions(await loadDecisionInputs());
 for(const q of queues)console.log(`${q.id}: ${q.total} aday · kabul ${q.kabul} · analitik ${q.analitik} · ret ${q.ret} · beklemede ${q.beklemede} · kararsız ${q.kararsiz}`);
 for(const e of errors)console.error('HATA '+e);
 if(errors.length)process.exitCode=1;else console.log('Karar defteri tutarlı.');
}
