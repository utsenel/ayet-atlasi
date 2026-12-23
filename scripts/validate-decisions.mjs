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
 // A queue marked secondCheck:'accepted' only sends accepted links and analytical comparisons to the second reader.
 const acceptedOnly=new Set(queues.filter(q=>q.secondCheck==='accepted').map(q=>q.id));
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
  const unchecked=!d.check&&acceptedOnly.has(d.queue)&&(d.decision==='ret'||d.decision==='beklemede');
  if(!unchecked&&(!CHECK_RESULTS.includes(d.check?.result)||!d.check?.noteTr?.trim()))fail('ikinci kontrol sonucu ve notu gerekli');
  else if(d.check?.result==='anlasmazlik'&&d.decision!=='beklemede')fail('ikinci kontroldeki anlaşmazlık beklemede kalmalı');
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

/** A changed relation keeps its old wording, its new wording and the reason. `after: null` records a removal. */
export function validateCorrections({meaning,corrections}){
 const errors=[],byId=new Map(meaning.map(r=>[r.id,r])),latest=new Map();
 // Files are read in name order; when a field was corrected more than once, the last record states the current wording.
 for(const c of corrections)for(const f of Object.keys(c.after??{}))latest.set(`${c.relationId} ${f}`,c);
 const left=new Map();
 for(const c of corrections){
  const r=byId.get(c.relationId),fail=m=>errors.push(`${c.relationId}: ${m}`);
  if((c.reasonTr?.trim()??'').length<30)fail('gerekçe yetersiz');
  if(!c.origin)fail('düzeltmenin nereden çıktığı yazılmamış');
  if(c.after===null){if(r)fail('silindi denmiş ama grafta duruyor');continue;}
  if(!r){fail('düzeltilen bağ grafta yok');continue;}
  const fields=Object.keys(c.after??{});
  if(!fields.length||fields.join()!==Object.keys(c.before??{}).join())fail('eski hâli ve yeni hâli aynı alanları taşımalı');
  for(const f of fields){
   const key=`${c.relationId} ${f}`;
   if(left.has(key)&&left.get(key)!==c.before?.[f])fail(`${f} iki kez düzeltilmiş ama ikinci kayıt ilkinin bıraktığı hâlden başlamıyor`);
   left.set(key,c.after[f]);
   if(latest.get(key)===c&&r[f]!==c.after[f])fail(`${f} grafla aynı değil`);
   if(c.before?.[f]===c.after[f])fail(`${f} değişmemiş`);
  }
 }
 return errors;
}

export async function loadDecisionInputs(){
 const read=async path=>JSON.parse(await readFile(resolve(ROOT,path),'utf8'));
 const files=async(dir,ext)=>(await readdir(resolve(ROOT,BASE,dir)).catch(e=>{if(e.code==='ENOENT')return [];throw e;})).filter(n=>n.endsWith(ext)).sort();
 const [corpus,meaning,network,queueFiles,decisionFiles,correctionFiles]=await Promise.all([read('data/corpus.json'),read('data/meaning-graph.json'),read('data/surah-network.json'),files('queues','.json'),files('decisions','.jsonl'),files('corrections','.jsonl')]);
 const queues=await Promise.all(queueFiles.map(n=>read(`${BASE}/queues/${n}`)));
 const lines=async(dir,names)=>(await Promise.all(names.map(async n=>parseJsonl(await readFile(resolve(ROOT,BASE,dir,n),'utf8'),n)))).flat();
 const [decisions,corrections]=await Promise.all([lines('decisions',decisionFiles),lines('corrections',correctionFiles)]);
 return {verses:corpus.verses,meaning:meaning.relations,analytical:network.relations.filter(r=>r.layer==='analytical'),queues,decisions,corrections};
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
 const input=await loadDecisionInputs(),{errors,queues}=validateDecisions(input);
 errors.push(...validateCorrections(input));
 for(const q of queues)console.log(`${q.id}: ${q.total} aday · kabul ${q.kabul} · analitik ${q.analitik} · ret ${q.ret} · beklemede ${q.beklemede} · kararsız ${q.kararsiz}`);
 console.log(`düzeltilen mevcut bağ: ${input.corrections.length}`);
 for(const e of errors)console.error('HATA '+e);
 if(errors.length)process.exitCode=1;else console.log('Karar defteri tutarlı.');
}
