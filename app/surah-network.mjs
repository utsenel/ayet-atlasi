import {fetchData, rememberFocus, showSection, writeSelection, researchHref, setAtlasSelection, verseGraphHref, verseReadingHtml} from './graph-ui.mjs';

const main = document.querySelector('#network-main');
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const fmt=n=>Number(n||0).toLocaleString('tr-TR');
const typeLabels={narrative_resolved_by:'Anlatının açıklanması',explained_by:'Açıklama',specified_by:'Kapsamı ayrıntılandırma',conditioned_by:'Şart ve kapsam',illustrated_by:'Somut örnek',supported_by:'Gerekçe',complemented_by:'Tamamlayıcı okuma',contrasted_with:'Farkları karşılaştırma',principle_applied_by:'İlke ve uygulama',reformulated_by:'Farklı ifadeyle aynı yargı',cause_to_consequence:'Sebep ve sonuç',means_to_goal:'Araç ve amaç'};
const state={surah:4,layer:'meaning',pair:null,page:0,edgePage:0,type:'all',query:'',trail:history.state?.atlasTrail || [],view:'graph',jump:'',notice:''};
let network,manifest,bySurah,byRelation,corpusPromise,mealRequest=0;
let reading;
const mobile=()=>matchMedia('(max-width:760px)').matches;
const pageSize=()=>mobile()?4:6;
const syncPage=()=>{state.page=Math.max(0,Math.floor(neighbors().findIndex(p=>p.id===state.pair)/pageSize()));};
const sName=id=>bySurah.get(Number(id))?.name||String(id);
const vName=id=>{const [s,a]=id.split(':');return sName(s)+' '+a;};
const count=p=>state.layer==='meaning'?p.meaningCount:p.analyticalCount;
const label=r=>r.typeLabelTr||typeLabels[r.type]||'Gerekçeli bağlantı';
const context=(id,r)=>({id,layer:state.layer,edge:r?.id});
const url=(id,r=null)=>verseGraphHref(context(id,r));
const edges=p=>network.relations.filter(r=>r.pairId===p.id&&r.layer===state.layer);
const neighbors=()=>network.pairs.filter(p=>(p.fromSurahId===state.surah||p.toSurahId===state.surah)&&count(p)>0).sort((a,b)=>count(b)-count(a)||a.fromSurahId-b.fromSurahId||a.toSurahId-b.toSurahId);
const other=p=>p.fromSurahId===state.surah?p.toSurahId:p.fromSurahId;
function activePair(){const rows=neighbors();return rows.find(x=>x.id===state.pair)||rows[0];}
async function getVerse(id){if(!corpusPromise)corpusPromise=fetch('/data/corpus.json').then(r=>{if(!r.ok)throw Error('Ayet metni yüklenemedi.');return r.json();}).then(c=>new Map(c.verses.map(v=>[v.id,v]))).catch(e=>{corpusPromise=null;throw e;});return (await corpusPromise).get(id);}
function relationCard(r){
 const first=Number(r.fromVerseId.split(':')[0])===state.surah?r.fromVerseId:r.toVerseId;
 const source=r.status==='source_attributed'||r.evidenceStatus==='source_attributed';
 const readButton=id=>`<button data-network-action="read" data-verse="${h(id)}" data-edge="${h(r.id)}">${h(vName(id))}<span>Meali oku</span></button>`;
 return `<article class="bridge-card">
  <h3>${h(vName(r.fromVerseId))} <span aria-hidden="true">→</span> ${h(vName(r.toVerseId))}</h3>
  <div class="bridge-type">${h(label(r))}${source?'<span class="source-badge">Tefsir atfı</span>':''}</div>
  <p>${h(r.bridgeTr)}</p>
  <div class="bridge-verses">${readButton(r.fromVerseId)}${readButton(r.toVerseId)}</div>
  <a href="${h(url(first,r))}">İlişkiyi ayet grafında incele</a>
 </article>`;
}
function pairDetail(){
 const p=activePair(),s=bySurah.get(state.surah);
 if(!p)return '<aside class="pair-detail '+state.layer+'" id="pair-detail"><h2>'+h(s.name)+'</h2><p>Bu katmanda başka sûrelerle gerekçeli bağlantı henüz kaydedilmedi.</p><p class="muted">Bütün ayetler okunabilir. Sûre incelemesi ilerledikçe bu haritaya yeni bağlar eklenir.</p><a class="button primary-link" href="'+h(url(s.defaultVerseId))+'">Ayetlerini ve mevcut iç bağlarını aç</a></aside>';
 const rows=edges(p),filtered=state.type==='all'?rows:rows.filter(r=>r.type===state.type),types=[...new Map(rows.map(r=>[r.type,label(r)])).entries()],limit=4,pages=Math.max(1,Math.ceil(filtered.length/limit));
 state.edgePage=Math.min(state.edgePage,pages-1);
 const pairCount=state.layer==='meaning'?p.meaningVersePairs:p.analyticalVersePairs;
 return '<aside class="pair-detail '+state.layer+'" id="pair-detail" tabindex="-1"><div class="pair-heading"><h2>'+h(sName(state.surah))+' <span>↔</span> '+h(sName(other(p)))+'</h2><p><strong>'+fmt(count(p))+' ilişki</strong> · '+fmt(pairCount)+' farklı ayet çifti</p><button data-network-action="surah" data-id="'+other(p)+'" class="continue-surah">'+h(sName(other(p)))+' sûresinden devam et</button></div>'+
 '<label class="pair-filter">İlişkiyi daralt<select id="pair-type"><option value="all">Bütün bağlantı türleri</option>'+types.map(([id,name])=>'<option value="'+h(id)+'"'+(state.type===id?' selected':'')+'>'+h(name)+'</option>').join('')+'</select></label>'+
 '<div class="bridge-cards">'+filtered.slice(state.edgePage*limit,(state.edgePage+1)*limit).map(relationCard).join('')+'</div>'+
 (pages>1?'<div class="pagination"><button data-network-action="edge-page" data-delta="-1"'+(state.edgePage===0?' disabled':'')+'>Önceki</button><span>'+ (state.edgePage+1)+' / '+pages+'</span><button data-network-action="edge-page" data-delta="1"'+(state.edgePage===pages-1?' disabled':'')+'>Sonraki</button></div>':'')+
 '<p class="pair-explanation">Sûre çizgisi, aşağıdaki ayet bağlarının toplu görünümüdür. Sûrelerin bütünü aynı anlamda kabul edilmez.</p></aside>';
}
function graph(){
 const ns=neighbors(),size=pageSize(),pages=Math.max(1,Math.ceil(ns.length/size));state.page=Math.min(state.page,pages-1);
 const shown=ns.slice(state.page*size,(state.page+1)*size),selected=activePair(),s=bySurah.get(state.surah);
 const pos=mobile()?[[24,18],[76,18],[24,82],[76,82]]:[[24,16],[76,16],[15,50],[85,50],[24,84],[76,84]];
 const centers=new Map([[state.surah,[50,50]]]);shown.forEach((p,i)=>centers.set(other(p),pos[i]));
 const lineParts=[];
 for(const p of network.pairs){if(!count(p)||!centers.has(p.fromSurahId)||!centers.has(p.toSurahId))continue;
  const a=centers.get(p.fromSurahId),b=centers.get(p.toSurahId),focused=p.fromSurahId===state.surah||p.toSurahId===state.surah;
  lineParts.push('<line class="surah-line '+(p.id===selected?.id?'chosen ':'')+(!focused?'cross-link':'')+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" style="--line-width:'+Math.min(.65,.15+Math.log2(count(p)+1)*.07)+'"><title>'+h(sName(p.fromSurahId)+' / '+sName(p.toSurahId))+': '+count(p)+' kayıt</title></line>');
 }
 return '<section class="surah-graph '+state.layer+'" aria-label="'+h(s.name)+' sûresinin diğer sûrelerle bağlantıları"><div class="surah-graph-head"><span><i class="live-dot"></i> '+ns.length+' bağlantılı sûre</span><button data-network-action="back"'+(!state.trail.length?' disabled':'')+'>Önceki sûre</button></div><div class="surah-canvas"><div class="graph-orbit orbit-one"></div><div class="graph-orbit orbit-two"></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lineParts.join('')+'</svg>'+
 '<a class="surah-center" href="'+h(url(s.defaultVerseId))+'"><span>'+s.id+'. SÛRE</span><strong>'+h(s.name)+'</strong><small>'+s.verseCount+' ayet</small><em>Ayet grafını aç</em></a>'+
 shown.map((p,i)=>'<button class="surah-neighbor '+(p.id===selected?.id?'selected':'')+'" data-network-action="pair" data-id="'+h(p.id)+'" style="left:'+pos[i][0]+'%;top:'+pos[i][1]+'%" aria-pressed="'+(p.id===selected?.id)+'"><strong>'+h(sName(other(p)))+'</strong><small>'+fmt(count(p))+' '+(state.layer==='meaning'?'anlam':'analitik')+' bağı</small></button>').join('')+
 (!shown.length?'<p class="surah-empty">Bu katmanda sûreler arası bağ henüz eklenmedi.</p>':'')+'</div><div class="surah-graph-foot"><p>Bir sûre seçerek aradaki ayet bağlarını incele.</p>'+
 (pages>1?'<div class="pagination"><button data-network-action="page" data-delta="-1"'+(!state.page?' disabled':'')+'>Önceki sûreler</button><span>'+(state.page+1)+' / '+pages+'</span><button data-network-action="page" data-delta="1"'+(state.page===pages-1?' disabled':'')+'>Diğer sûreler</button></div>':'')+'</div></section>';
}
function catalog(){
 const q=norm(state.query);
 return manifest.surahs.filter(s=>!q||norm(s.name).includes(q)||String(s.id)===q||norm(s.transliteration).includes(q)).map(s=>{
  const c=s.counts;return '<button class="mini-surah '+(state.surah===s.id?'selected':'')+'" data-network-action="surah" data-id="'+s.id+'"><span>'+s.id+'</span><strong>'+h(s.name)+'</strong><small>'+c.editorialVerses+'/'+s.verseCount+' ayet incelendi</small></button>';
 }).join('')||'<p>Bu adla sûre bulunamadı.</p>';
}
function list() {
 const rows = neighbors();
 return `<section class="surah-graph network-list ${state.layer}">
  <div class="surah-graph-head"><h2>${h(sName(state.surah))} · Bağlantılı sûreler</h2>
  <button data-network-action="back" ${state.trail.length?'':'disabled'}>Önceki sûre</button></div>
  ${rows.length ? `<ul>${rows.map(p=>`<li><button data-network-action="pair" data-id="${h(p.id)}" aria-pressed="${state.pair===p.id}">
   <strong>${h(sName(other(p)))}</strong><span>${fmt(count(p))} ${state.layer==='meaning'?'anlam':'analitik'} bağı</span>
  </button></li>`).join('')}</ul>` : '<p>Bu katmanda sûreler arası bağ henüz eklenmedi.</p>'}
 </section>`;
}
function render(push=false){
 const restoreFocus=rememberFocus(main), catalogOpen=main.querySelector('#all-surahs')?.open;
 const s=bySurah.get(state.surah),c=manifest.metadata.counts,p=activePair();state.pair=p?.id||null;
 setAtlasSelection(context(reading?.id||s.defaultVerseId,reading?.relation));
 writeSelection('#sure='+state.surah+'&katman='+state.layer+(state.pair?'&bag='+encodeURIComponent(state.pair):''),state.trail,push);
 main.innerHTML=
 '<section class="network-intro"><div><h1>Kur’an’ı bağlantılarıyla oku.</h1><p>Sûreden ayete, ayetten başka bir ayete.<br class="desktop-break"> Her çizginin gerekçesine ve Arapça dayanağına ulaş.</p><a class="button primary-link network-overview-link" href="/harita.html">Bütün Kur’an grafını aç</a></div></section>'+
 '<section class="discovery-controls"><label class="surah-picker">İncelenen sûre<select id="network-surah" aria-label="Haritada sûre seç">'+manifest.surahs.map(x=>'<option value="'+x.id+'"'+(x.id===state.surah?' selected':'')+'>'+x.id+'. '+h(x.name)+'</option>').join('')+'</select></label><form id="jump-form"><label for="jump-input">Doğrudan ayete git</label><div><input id="jump-input" name="ayet" value="'+h(state.jump)+'" placeholder="Örn. 4:94 veya Bakara…" aria-describedby="network-notice" aria-invalid="'+Boolean(state.notice)+'" autocomplete="off" spellcheck="false"><button type="submit" aria-label="Git: Ayeti veya sûreyi aç">Git</button></div><p class="network-notice" id="network-notice" role="status">'+h(state.notice)+'</p></form><div class="network-tabs" role="group" aria-label="Sûre bağlantı katmanı"><button data-network-action="layer" data-id="meaning" class="'+(state.layer==='meaning'?'active':'')+'" aria-pressed="'+(state.layer==='meaning')+'">Anlam</button><button data-network-action="layer" data-id="analytical" class="'+(state.layer==='analytical'?'active':'')+'" aria-pressed="'+(state.layer==='analytical')+'">Analitik</button></div></section>'+
 '<p class="network-caption">'+(state.layer==='meaning'?'Açıklama, şart, gerekçe ve kapsam ilişkileri.':'Şart, istisna, söyleyen ve ifade yapılarının editoryal karşılaştırması.')+' Çizgiler kayıtlı ayet ilişkilerinden oluşur.</p>'+
 '<div class="network-view-bar"><h2>Sûre bağlantıları</h2><button class="view-toggle" data-network-action="view">'+(state.view==='graph'?'Liste görünümü':'Graf görünümü')+'</button></div>'+
 '<div class="network-workspace"><div class="study-visual">'+(state.view==='graph'?graph():list())+networkReading()+'</div>'+pairDetail()+'</div>'+
 '<section class="reading-shortcuts"><div><h2>'+h(s.name)+' içinde dolaş</h2><p>'+fmt(s.counts.editorialVerses)+' / '+fmt(s.verseCount)+' ayette ilk inceleme'+(s.counts.partialVerses?' · '+s.counts.partialVerses+' açık kapsam notu':'')+'</p></div><a class="button primary-link" href="'+h(url(s.defaultVerseId))+'">Ayet bağlantılarını aç</a><button data-network-action="read" data-verse="'+s.id+':1">İlk ayetten okumaya başla</button></section>'+
 '<details class="all-surahs" id="all-surahs"><summary>114 sûreyi ve inceleme ilerlemesini gör</summary><p>'+fmt(c.editorialVerses)+' / 6.236 ayette ilk editoryal inceleme · '+fmt(c.partialVerses)+' kapsam notu açık. Arapça metin ve dil analizi bütün Kur’an’ı kapsar; anlam incelemesi sûre sırasıyla genişliyor.</p><label>Sûre ara<input id="catalog-query" type="search" placeholder="Sûre adı veya numarası" value="'+h(state.query)+'"></label><div class="mini-surah-grid" id="mini-surah-grid">'+catalog()+'</div></details>'+
 '<footer class="network-footer"><div><strong>Her bağlantı incelenebilir.</strong><p>Türkçe sunum, özgün Arapça dayanak, açık kaynak ve yorum sınırları. Editoryal ilişkiler bağımsız uzman onayı taşımaz.</p></div><a href="'+h(researchHref(context(s.defaultVerseId)))+'">Ayet araştırması</a><a href="/data/surah-network.json" download>Sûre grafını JSON indir</a></footer>';
 main.querySelector('#all-surahs').open=Boolean(catalogOpen);
 restoreFocus();
}
function networkReading(){
 const id=reading?.id;
 if(!id)return '';
 return `<section class="study-reading" id="network-reading" aria-labelledby="network-reading-title" tabindex="-1">
  <h2 id="network-reading-title">${h(vName(id))} · Meal</h2>
  ${reading?.verse?` ${verseReadingHtml(reading.verse)}<a class="button" href="${h(url(id,reading.relation))}">Ayet grafını aç</a>`
   : reading?.failed?`<p role="alert">Meal yüklenemedi.</p><button data-network-action="read" data-verse="${h(id)}" data-edge="${h(reading.relation?.id)}">Tekrar dene</button>`
   : '<p role="status">Meal yükleniyor…</p>'}
 </section>`;
}
async function openMeal(id,relation){
 const current=++mealRequest;
 reading={id,relation};
 render();
 showSection(main.querySelector('#network-reading'),{block:'nearest'});
 try{
  const verse=await getVerse(id);
  if(current!==mealRequest)return;
  if(!verse)throw Error('Ayet bulunamadı.');
  reading.verse=verse;
 }catch{
  if(current!==mealRequest)return;
  reading.failed=true;
 }
 const focused=document.activeElement?.id==='network-reading';
 render();
 if(focused)main.querySelector('#network-reading').focus({preventScroll:true});
}
function clearReading(){
 mealRequest++;
 reading=null;
}
function selectSurah(id,{remember=true}={}){
 if(!bySurah.has(Number(id)))return;
 clearReading();
 if(remember&&state.surah!==Number(id))state.trail.push(state.surah);
 state.surah=Number(id);state.page=0;state.edgePage=0;state.pair=null;state.type='all';state.notice='';render(true);
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-network-action]');if(!b)return;const a=b.dataset.networkAction,id=b.dataset.id;
 if(a==='surah'){selectSurah(id);showSection(document.querySelector('#network-surah'));}
 if(a==='pair'){
  clearReading();
  state.pair=id;state.edgePage=0;state.type='all';syncPage();render(true);
  if(mobile())showSection(document.querySelector('#pair-detail'));
  document.querySelector('#network-announcement').textContent=sName(other(activePair()))+' bağlantıları gösteriliyor.';
 }
 if(a==='view'){state.view=state.view==='graph'?'list':'graph';syncPage();render();}
 if(a==='layer'){state.layer=id;state.page=0;state.edgePage=0;state.type='all';state.pair=null;render(true);}
 if(a==='page'){state.page=Math.max(0,state.page+Number(b.dataset.delta));state.pair=neighbors()[state.page*pageSize()]?.id;state.type='all';state.edgePage=0;render(true);}
 if(a==='edge-page'){state.edgePage=Math.max(0,state.edgePage+Number(b.dataset.delta));render();}
 if(a==='back'&&state.trail.length)selectSurah(state.trail.pop(),{remember:false});
 if(a==='retry'){await loadNetwork();document.querySelector('#network-surah')?.focus();}
 if(a==='read'){const r=byRelation.get(b.dataset.edge);await openMeal(b.dataset.verse,r);}
});
document.addEventListener('change',e=>{if(e.target.id==='network-surah')selectSurah(e.target.value);if(e.target.id==='pair-type'){state.type=e.target.value;state.edgePage=0;render();}});
document.addEventListener('input',e=>{if(e.target.id==='jump-input'){
  state.jump=e.target.value;
  state.notice='';
  e.target.setAttribute('aria-invalid','false');
  document.querySelector('#network-notice').textContent='';
 }
 if(e.target.id==='catalog-query'){state.query=e.target.value;document.querySelector('#mini-surah-grid').innerHTML=catalog();}});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='jump-form')return;e.preventDefault();const value=document.querySelector('#jump-input').value.trim(),m=value.match(/^(\d+)\s*[:/.,]\s*(\d+)$/);
 if(m){const sid=Number(m[1]),ayah=Number(m[2]),s=bySurah.get(sid);if(s&&ayah>=1&&ayah<=s.verseCount){await openMeal(sid+':'+ayah,null);return;}}
 const q=norm(value),s=manifest.surahs.find(s=>norm(s.name)===q||norm(s.transliteration)===q||String(s.id)===value);
 if(s){selectSurah(s.id);return;}state.notice=m?'Bu sûre ve ayet numarası bulunamadı. Örnek: 4:94.':'Sûre adı veya sûre:ayet biçimini kullan. Örnek: Nisâ ya da 4:94.';
 const input=document.querySelector('#jump-input');
 input.setAttribute('aria-invalid','true');
 document.querySelector('#network-notice').textContent=state.notice;
 input.focus();
});
matchMedia('(max-width:760px)').addEventListener('change',()=>{if(network&&bySurah){syncPage();render();}});
function restoreSelection() {
 const params=new URLSearchParams(location.hash.slice(1));
 const id=Number(params.get('sure'));
 state.surah=bySurah.has(id)?id:4;
 state.layer=params.get('katman')==='analytical'?'analytical':'meaning';
 state.pair=params.get('bag');
 state.trail=history.state?.atlasTrail || [];
 state.type='all';
 state.edgePage=0;
 syncPage();
 render();
}
document.querySelector('.skip-link').addEventListener('click',event=>{
 event.preventDefault();
 showSection(main);
});
window.addEventListener('hashchange',()=>{if(network&&bySurah)restoreSelection();});
async function loadNetwork() {
 main.setAttribute('aria-busy','true');
 try {
  [network,manifest]=await Promise.all([fetchData('/data/surah-network.json','Harita verisi yüklenemedi.'),fetchData('/data/surah-progress.json','Sûre ilerlemesi yüklenemedi.')]);
  if(network.metadata.meaningSnapshotId!==manifest.metadata.meaningSnapshotId)throw Error('Harita sürümleri eşleşmiyor.');
  bySurah=new Map(manifest.surahs.map(s=>[s.id,s]));
  byRelation=new Map(network.relations.map(r=>[r.id,r]));
  restoreSelection();
 }catch(error){
  main.innerHTML='<section class="loading"><h1>Harita açılamadı</h1><p role="alert">'+h(error.message)+'</p><button data-network-action="retry">Tekrar dene</button> <a href="/sureler.html">Ayet grafını aç</a></section>';
 }finally{
  main.removeAttribute('aria-busy');
 }
}
if(/^#(?:atlas|reader|research|notebooks|sources|ontology|explore|analysis)(?:\?|$)/.test(location.hash)){
 location.replace('/arastirma.html'+location.hash);
}else{
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
 await loadNetwork();
}
