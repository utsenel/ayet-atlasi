import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCorrections,validateDecisions,loadDecisionInputs,parseJsonl} from '../scripts/validate-decisions.mjs';

const verses=['1:1','1:2','2:1','2:2','3:1','3:2'].map(id=>({id}));
const base=()=>({
 verses,
 meaning:[{id:'m1',fromVerseId:'2:1',toVerseId:'1:1'},{id:'m9',fromVerseId:'3:1',toVerseId:'3:2'}],
 analytical:[{id:'a1',fromVerseId:'1:2',toVerseId:'2:2'}],
 queues:[{id:'q',pairs:[{pair:['1:1','2:1'],channels:['ar_char_tfidf']},{pair:['1:2','2:2'],channels:['recorded_source']},{pair:['1:1','3:1'],channels:['tr_bm25']},{pair:['2:1','3:2'],channels:['tr_bm25']}]}],
 decisions:[
  {pair:['1:1','2:1'],queue:'q',channels:['ar_char_tfidf'],decision:'kabul',reasonTr:'İki önerme aynı soruyu farklı muhatapla ele alır ve ilk okumayı daraltır.',relationIds:['m1'],check:{result:'uygun',noteTr:'Yön ve konuşmacı uygun.'}},
  {pair:['2:2','1:2'],queue:'q',channels:['recorded_source'],decision:'analitik',reasonTr:'Yalnız şart cümlesinin kuruluşu karşılaştırılabilir; anlam kazancı yok.',relationIds:['a1'],check:{result:'uygun',noteTr:'Tür uygun.'}},
  {pair:['1:1','3:1'],queue:'q',channels:['tr_bm25'],decision:'ret',reasonTr:'Ortaklık yalnız bir kelimedir; iki yargı birbirini açıklamaz.',check:{result:'uygun',noteTr:'Ret yerinde.'}},
  {pair:['2:1','3:2'],queue:'q',channels:['tr_bm25'],decision:'beklemede',reasonTr:'Zamirin göndergesi iki okumada farklıdır; tefsir kaydı gerekir.',check:{result:'anlasmazlik',noteTr:'İkinci okuma başka gönderge seçti.'}}
 ]
});
const errors=mutate=>{const x=base();mutate(x);return validateDecisions(x).errors;};

test('tam karar defteri hatasız geçer ve kararları sayar',()=>{
 const r=validateDecisions(base());
 assert.deepEqual(r.errors,[]);
 assert.deepEqual(r.queues,[{id:'q',total:4,kabul:1,analitik:1,ret:1,beklemede:1,kararsiz:0}]);
});

test('silinen karar, yinelenen çift ve kuyrukta olmayan karar hatadır',()=>{
 assert.match(errors(x=>x.decisions.splice(2,1)).join('\n'),/q: kararsız aday 1:1–3:1/);
 assert.match(errors(x=>x.decisions.push({...x.decisions[2],pair:['3:1','1:1'],reasonTr:'Ters yönde yazılmış ikinci bir karar kaydıdır.'})).join('\n'),/iki kez karara bağlandı/);
 assert.match(errors(x=>{x.decisions[2].pair=['1:2','3:1'];}).join('\n'),/kuyrukta yok/);
 assert.match(errors(x=>x.queues.push({id:'p',pairs:[{pair:['2:1','1:1'],channels:['x']}]})).join('\n'),/iki kuyrukta/);
 assert.match(errors(x=>{x.queues[0].pairs[0].pair=['1:1','9:9'];}).join('\n'),/geçersiz ayet/);
});

test('kabul edilen bağ grafta ve aynı çiftte olmalıdır; ret edilen çift grafta kalamaz',()=>{
 assert.match(errors(x=>{x.meaning=x.meaning.filter(r=>r.id!=='m1');}).join('\n'),/m1 grafta yok/);
 assert.match(errors(x=>{x.decisions[0].relationIds=['m9'];}).join('\n'),/m9 bu çifti bağlamıyor/);
 assert.match(errors(x=>{delete x.decisions[0].relationIds;}).join('\n'),/ilişki kimliği gerekli/);
 assert.match(errors(x=>{x.analytical=[];}).join('\n'),/a1 analitik katmanda yok/);
 assert.match(errors(x=>x.meaning.push({id:'m2',fromVerseId:'1:1',toVerseId:'3:1'})).join('\n'),/ret kararı var ama anlam grafında bağlı/);
 assert.match(errors(x=>{x.decisions[2].relationIds=['m1'];}).join('\n'),/ilişki kimliği taşıyamaz/);
});

test('gerekçe ve ikinci kontrol zorunludur; kalıp gerekçe ve çözülmemiş anlaşmazlık kabul edilmez',()=>{
 assert.match(errors(x=>{x.decisions[2].reasonTr='Yok';}).join('\n'),/gerekçe yetersiz/);
 assert.match(errors(x=>{x.decisions[2].reasonTr=x.decisions[3].reasonTr;}).join('\n'),/aynı gerekçe/);
 assert.match(errors(x=>{delete x.decisions[0].check;}).join('\n'),/ikinci kontrol/);
 assert.match(errors(x=>{x.decisions[0].check.result='anlasmazlik';}).join('\n'),/anlaşmazlık beklemede kalmalı/);
 assert.match(errors(x=>{x.decisions[0].decision='evet';}).join('\n'),/geçersiz karar/);
 assert.match(errors(x=>{x.decisions[0].channels=[];}).join('\n'),/kanal/);
 assert.throws(()=>parseJsonl('{"a":1}\n{bozuk','d.jsonl'),/d\.jsonl:2/);
});

test('ikinci kontrolü yalnız kabullere yapan kuyrukta ret ve bekleyen kayıt kontrolsüz olabilir, kabul olamaz',()=>{
 const only=mutate=>errors(x=>{x.queues[0].secondCheck='accepted';mutate(x);}).join('\n');
 assert.equal(only(x=>{delete x.decisions[2].check;delete x.decisions[3].check;}),'');
 assert.match(only(x=>{delete x.decisions[0].check;}),/1:1–2:1: ikinci kontrol/);
 assert.match(only(x=>{delete x.decisions[1].check;}),/1:2–2:2: ikinci kontrol/);
 assert.match(only(x=>{x.decisions[2].check={result:'uygun'};}),/ikinci kontrol/);
});

test('düzeltme kaydı eski ve yeni hâli taşır, yeni hâl grafla aynı olmalıdır',()=>{
 const meaning=[{id:'m1',type:'complemented_by',bridgeTr:'yeni'}];
 const ok={relationId:'m1',origin:'plan',before:{type:'cause_to_consequence',bridgeTr:'eski'},after:{type:'complemented_by',bridgeTr:'yeni'},reasonTr:'Metin iki ayet arasında bir sebep zinciri kurmaz.'};
 const check=c=>validateCorrections({meaning,corrections:c}).join('\n');
 assert.equal(check([ok]),'');
 assert.match(check([{...ok,after:{...ok.after,bridgeTr:'başka'}}]),/bridgeTr grafla aynı değil/);
 assert.match(check([{...ok,before:{type:'complemented_by',bridgeTr:'eski'}}]),/type değişmemiş/);
 assert.match(check([{...ok,before:{bridgeTr:'eski'}}]),/eski hâli/);
 assert.match(check([{...ok,reasonTr:'kısa'}]),/gerekçe yetersiz/);
 assert.match(check([ok,ok]),/iki kez/);
 // A later correction of the same link must start from the wording the earlier one left behind.
 const first={...ok,after:{type:'complemented_by',bridgeTr:'ara'}},second={...ok,before:{bridgeTr:'ara'},after:{bridgeTr:'yeni'}};
 assert.equal(check([first,second]),'');
 assert.match(check([first,{...second,before:{bridgeTr:'eski'}}]),/iki kez/);
 assert.match(check([first,{...second,after:{bridgeTr:'başka'}}]),/bridgeTr grafla aynı değil/);
 assert.match(check([{...ok,relationId:'yok'}]),/grafta yok/);
 assert.match(check([{...ok,after:null}]),/silindi denmiş ama grafta duruyor/);
 assert.equal(check([{...ok,relationId:'yok',after:null}]),'');
});

test('depodaki karar defteri eksiksizdir ve tek bir kararın silinmesi yakalanır',async()=>{
 const input=await loadDecisionInputs();
 assert.deepEqual(validateDecisions(input).errors,[]);
 assert.deepEqual(validateCorrections(input),[]);
 for(const q of input.queues){
  const i=input.decisions.findIndex(d=>d.queue===q.id);assert.ok(i>=0,q.id);
  const cut={...input,decisions:input.decisions.filter((_,j)=>j!==i)};
  assert.ok(validateDecisions(cut).errors.some(e=>e.startsWith(`${q.id}: kararsız aday`)),q.id);
 }
});
