import {fetchData} from './graph-ui.mjs';

const progress=document.querySelector('#method-progress');
const format=new Intl.NumberFormat('tr-TR');

function metric(label,value) {
 const group=document.createElement('div');
 const name=document.createElement('dt');
 const amount=document.createElement('dd');
 name.textContent=label;
 amount.textContent=typeof value==='number'?format.format(value):value;
 group.append(name,amount);
 return group;
}

function showProgress(manifest) {
 progress.innerHTML=`
  <label class="method-filter" for="method-surah">Kapsam
   <select id="method-surah"><option value="">Bütün Kur’an</option></select>
  </label>
  <dl class="method-metrics" aria-live="polite"></dl>
  <p id="method-version"></p>`;
 const select=progress.querySelector('select');
 const list=progress.querySelector('dl');
 const {counts,meaningSnapshotId}=manifest.metadata;
 for(const total of document.querySelectorAll('[data-method-total]')){
  const value=counts[total.dataset.methodTotal];
  if(Number.isFinite(value))total.textContent=format.format(value);
 }
 select.append(...manifest.surahs.map(surah=>new Option(surah.id+'. '+surah.name,surah.id)));

 function render() {
  const record=manifest.surahs.find(surah=>String(surah.id)===select.value);
  const data=record?.counts||counts;
  const values=[
   ['İlk incelemesi yapılan ayet',format.format(data.editorialVerses)+' / '+format.format(data.verses)],
   ['Anlam önermesi bulunan ayet',data.meaningCoveredVerses],
   ['Gerekçeli anlam bağı',data.meaningRelations],
   ['Editoryal yapı karşılaştırması',data.analyticalRelations],
   ['Dil anotasyonu',data.linguisticRelations],
   ['Kaynak kontrolü yapılan ayet',data.sourceCheckedVerses],
   ['Açık kapsam notu bulunan ayet',data.partialVerses],
   ['Bağımsız uzman incelemesi tamamlanan ayet',data.expertReviewedVerses],
  ];
  if(!record)values.unshift(['İlk incelemesi hazır sûre',counts.firstPassSurahs+' / '+counts.surahs]);
  list.replaceChildren(...values.map(([label,value])=>metric(label,value)));
 }
 progress.querySelector('#method-version').textContent='Anlam verisi sürümü · '+meaningSnapshotId;
 select.addEventListener('change',render);
 render();
}

async function load() {
 try {
  showProgress(await fetchData('/data/surah-progress.json','Çalışma kaydı yüklenemedi.'));
 } catch(error) {
  const message=document.createElement('p');
  const retry=document.createElement('button');
  message.setAttribute('role','alert');
  message.textContent=error.message;
  retry.type='button';
  retry.textContent='Tekrar dene';
  retry.addEventListener('click',()=>void load(),{once:true});
  progress.replaceChildren(message,retry);
 }
}

const relBars=[...document.querySelectorAll('.rel-bar i')];
if(relBars.length){
 const max=Math.max(...relBars.map(bar=>Number(bar.dataset.w)));
 const fill=()=>relBars.forEach(bar=>{bar.style.width=(Number(bar.dataset.w)/max*100)+'%';});
 if('IntersectionObserver' in window){
  const watcher=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){fill();watcher.disconnect();}});
  watcher.observe(relBars[0].closest('ul'));
 }else fill();
}

if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
void load();
