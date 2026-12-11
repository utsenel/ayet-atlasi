import {createVerseReader} from './verse-reader.mjs';
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const fmt=n=>Number(n||0).toLocaleString('tr-TR');
const typeLabels={narrative_resolved_by:'Anlatının açıklanması',explained_by:'Açıklama',specified_by:'Kapsamı ayrıntılandırma',conditioned_by:'Şart ve kapsam',illustrated_by:'Somut örnek',supported_by:'Gerekçe',complemented_by:'Tamamlayıcı okuma',contrasted_with:'Farkları karşılaştırma',principle_applied_by:'İlke ve uygulama',reformulated_by:'Farklı ifadeyle aynı yargı',cause_to_consequence:'Sebep ve sonuç',means_to_goal:'Araç ve amaç'};
const params=new URLSearchParams(location.hash.slice(1));
const state={surah:Number(params.get('sure'))||4,layer:params.get('katman')==='analytical'?'analytical':'meaning',pair:params.get('bag')||null,page:0,edgePage:0,type:'all',query:'',trail:[],notice:''};
let network,manifest,bySurah,byRelation,reader,corpusPromise;
const mobile=()=>matchMedia('(max-width:760px)').matches;
const pageSize=()=>mobile()?4:6;
const sName=id=>bySurah.get(Number(id))?.name||String(id);
const vName=id=>{const [s,a]=id.split(':');return sName(s)+' '+a;};
const count=p=>state.layer==='meaning'?p.meaningCount:p.analyticalCount;
const label=r=>r.typeLabelTr||typeLabels[r.type]||'Gerekçeli bağlantı';
const url=(id,r=null)=>'/sureler.html#sure='+id.split(':')[0]+'&ayet='+encodeURIComponent(id)+'&katman='+state.layer+(r?'&bag='+encodeURIComponent(r.id):'');
const edges=p=>network.relations.filter(r=>r.pairId===p.id&&r.layer===state.layer);
const neighbors=()=>network.pairs.filter(p=>(p.fromSurahId===state.surah||p.toSurahId===state.surah)&&count(p)>0).sort((a,b)=>count(b)-count(a)||a.fromSurahId-b.fromSurahId||a.toSurahId-b.toSurahId);
const other=p=>p.fromSurahId===state.surah?p.toSurahId:p.fromSurahId;
function activePair(){const rows=neighbors();return rows.find(x=>x.id===state.pair)||rows[0];}
async function getVerse(id){if(!corpusPromise)corpusPromise=fetch('/data/corpus.json').then(r=>{if(!r.ok)throw Error('Ayet metni yüklenemedi.');return r.json();}).then(c=>new Map(c.verses.map(v=>[v.id,v]))).catch(e=>{corpusPromise=null;throw e;});return (await corpusPromise).get(id);}
function relationCard(r){
 const first=Number(r.fromVerseId.split(':')[0])===state.surah?r.fromVerseId:r.toVerseId;
 const source=r.status==='source_attributed'||r.evidenceStatus==='source_attributed';
 return '<article class="bridge-card"><div class="bridge-verses"><button data-network-action="read" data-verse="'+h(r.fromVerseId)+'" data-edge="'+h(r.id)+'">'+h(vName(r.fromVerseId))+' <span>Meali oku ↗</span></button><span class="bridge-arrow" aria-hidden="true">→</span><button data-network-action="read" data-verse="'+h(r.toVerseId)+'" data-edge="'+h(r.id)+'">'+h(vName(r.toVerseId))+' <span>Meali oku ↗</span></button></div><div class="bridge-type">'+h(label(r))+(source?'<span class="source-badge">Tefsir atfı</span>':'')+'</div><p>'+h(r.bridgeTr)+'</p><a href="'+h(url(first,r))+'">İlişkiyi ayet grafında incele <span aria-hidden="true">↗</span></a></article>';
}
function pairDetail(){
 const p=activePair(),s=bySurah.get(state.surah);
 if(!p)return '<aside class="pair-detail" id="pair-detail"><span class="eyebrow">İNCELEME ALANI</span><h2>'+h(s.name)+'</h2><p>Bu katmanda başka sûrelerle gerekçeli bağlantı henüz kaydedilmedi.</p><p class="muted">Bütün ayetler okunabilir. Sûre incelemesi ilerledikçe bu haritaya yeni bağlar eklenir.</p><a class="button primary-link" href="'+h(url(s.defaultVerseId))+'">Ayetlerini ve mevcut iç bağlarını aç</a></aside>';
 const rows=edges(p),filtered=state.type==='all'?rows:rows.filter(r=>r.type===state.type),types=[...new Map(rows.map(r=>[r.type,label(r)])).entries()],limit=4,pages=Math.max(1,Math.ceil(filtered.length/limit));
 state.edgePage=Math.min(state.edgePage,pages-1);
 const pairCount=state.layer==='meaning'?p.meaningVersePairs:p.analyticalVersePairs;
 return '<aside class="pair-detail" id="pair-detail" tabindex="-1"><div class="pair-heading"><span class="eyebrow">BU ÇİZGİNİN İÇİNDE</span><h2>'+h(sName(state.surah))+' <span>↔</span> '+h(sName(other(p)))+'</h2><p><strong>'+fmt(count(p))+' ilişki</strong> · '+fmt(pairCount)+' farklı ayet çifti</p><button data-network-action="surah" data-id="'+other(p)+'" class="continue-surah">'+h(sName(other(p)))+' sûresinden devam et ↗</button></div>'+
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
 return '<section class="surah-graph '+state.layer+'" aria-label="'+h(s.name)+' sûresinin diğer sûrelerle bağlantıları"><div class="surah-graph-head"><span><i class="live-dot"></i> '+ns.length+' bağlantılı sûre</span><button data-network-action="back"'+(!state.trail.length?' disabled':'')+' aria-label="Önceki sûreye dön">← Geri</button></div><div class="surah-canvas"><div class="graph-orbit orbit-one"></div><div class="graph-orbit orbit-two"></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lineParts.join('')+'</svg>'+
 '<a class="surah-center" href="'+h(url(s.defaultVerseId))+'"><span>'+s.id+'. SÛRE</span><strong>'+h(s.name)+'</strong><small>'+s.verseCount+' ayet</small><em>Ayet grafını aç ↗</em></a>'+
 shown.map((p,i)=>'<button class="surah-neighbor '+(p.id===selected?.id?'selected':'')+'" data-network-action="pair" data-id="'+h(p.id)+'" style="left:'+pos[i][0]+'%;top:'+pos[i][1]+'%" aria-pressed="'+(p.id===selected?.id)+'"><span class="neighbor-number">'+other(p)+'</span><strong>'+h(sName(other(p)))+'</strong><small>'+fmt(count(p))+' '+(state.layer==='meaning'?'anlam':'analitik')+' bağı</small></button>').join('')+
 (!shown.length?'<p class="surah-empty">Bu katmanda sûreler arası bağ henüz eklenmedi.</p>':'')+'</div><div class="surah-graph-foot"><p>Bir sûreye dokun; onu bağlayan ayetleri gör.</p>'+
 (pages>1?'<div class="pagination"><button data-network-action="page" data-delta="-1"'+(!state.page?' disabled':'')+'>Önceki sûreler</button><span>'+(state.page+1)+' / '+pages+'</span><button data-network-action="page" data-delta="1"'+(state.page===pages-1?' disabled':'')+'>Diğer sûreler</button></div>':'')+'</div></section>';
}
function catalog(){
 const q=norm(state.query);
 return manifest.surahs.filter(s=>!q||norm(s.name).includes(q)||String(s.id)===q||norm(s.transliteration).includes(q)).map(s=>{
  const c=s.counts;return '<button class="mini-surah '+(state.surah===s.id?'selected':'')+'" data-network-action="surah" data-id="'+s.id+'"><span>'+s.id+'</span><strong>'+h(s.name)+'</strong><small>'+c.editorialVerses+'/'+s.verseCount+' ayet incelendi</small></button>';
 }).join('')||'<p>Bu adla sûre bulunamadı.</p>';
}
function render(){
 const s=bySurah.get(state.surah),c=manifest.metadata.counts,p=activePair();state.pair=p?.id||null;
 history.replaceState(null,'','#sure='+state.surah+'&katman='+state.layer+(state.pair?'&bag='+encodeURIComponent(state.pair):''));
 document.querySelector('#network-main').innerHTML=
 '<section class="network-intro"><div><span class="eyebrow">ANLAMIN İZİNİ SÜR</span><h1>Kur’an’ı bağlantılarıyla oku.</h1><p>Sûreden ayete, ayetten başka bir ayete.<br class="desktop-break"> Her çizginin gerekçesine ve Arapça dayanağına ulaş.</p></div><div class="network-totals"><span><strong>114</strong>sûre</span><span><strong>'+fmt(c.meaningRelations)+'</strong>anlam bağı</span><span><strong>'+fmt(c.analyticalRelations)+'</strong>analitik bağ</span></div></section>'+
 '<section class="discovery-controls"><label class="surah-picker">İncelenen sûre<select id="network-surah" aria-label="Haritada sûre seç">'+manifest.surahs.map(x=>'<option value="'+x.id+'"'+(x.id===state.surah?' selected':'')+'>'+x.id+'. '+h(x.name)+'</option>').join('')+'</select></label><form id="jump-form"><label for="jump-input">Doğrudan ayete git</label><div><input id="jump-input" placeholder="Örn. 4:94 veya Bakara" aria-label="Sûre adı veya ayet numarası" autocomplete="off"><button type="submit" aria-label="Ayet veya sûreyi aç">Git ↗</button></div></form><div class="network-tabs" role="group" aria-label="Sûre bağlantı katmanı"><button data-network-action="layer" data-id="meaning" class="'+(state.layer==='meaning'?'active':'')+'" aria-pressed="'+(state.layer==='meaning')+'">Anlamsal</button><button data-network-action="layer" data-id="analytical" class="'+(state.layer==='analytical'?'active':'')+'" aria-pressed="'+(state.layer==='analytical')+'">Analitik</button></div></section>'+
 '<p class="network-caption">'+(state.layer==='meaning'?'Açıklama, şart, gerekçe ve kapsam ilişkileri.':'Şart, istisna, söyleyen ve ifade yapılarının editoryal karşılaştırması.')+' Çizgiler kayıtlı ayet ilişkilerinden oluşur.</p>'+
 '<p class="network-notice" id="network-notice" role="status">'+h(state.notice)+'</p><div class="network-workspace">'+graph()+pairDetail()+'</div>'+
 '<section class="reading-shortcuts"><div><span class="eyebrow">KEŞFE DEVAM</span><h2>'+h(s.name)+' içinde dolaş</h2><p>'+fmt(s.counts.editorialVerses)+' / '+fmt(s.verseCount)+' ayette ilk inceleme'+(s.counts.partialVerses?' · '+s.counts.partialVerses+' açık kapsam notu':'')+'</p></div><a class="button primary-link" href="'+h(url(s.defaultVerseId))+'">Ayet bağlantılarını aç ↗</a><button data-network-action="read" data-verse="'+s.id+':1">İlk ayetten okumaya başla</button></section>'+
 '<details class="all-surahs" id="all-surahs"><summary>114 sûreyi ve inceleme ilerlemesini gör</summary><p>'+fmt(c.editorialVerses)+' / 6.236 ayette ilk editoryal inceleme · '+fmt(c.partialVerses)+' kapsam notu açık. Arapça metin ve dil analizi bütün Kur’an’ı kapsar; anlam incelemesi sûre sırasıyla genişliyor.</p><label>Sûre ara<input id="catalog-query" type="search" placeholder="Sûre adı veya numarası" value="'+h(state.query)+'"></label><div class="mini-surah-grid" id="mini-surah-grid">'+catalog()+'</div></details>'+
 '<footer class="network-footer"><div><strong>Her bağlantı incelenebilir.</strong><p>Türkçe sunum, özgün Arapça dayanak, açık kaynak ve yorum sınırları. Editoryal ilişkiler bağımsız uzman onayı taşımaz.</p></div><a href="/arastirma.html">Hadis, tefsir ve çalışma araçları ↗</a><a href="/data/surah-network.json" download>Sûre grafını JSON indir</a></footer>';
}
function selectSurah(id){
 if(!bySurah.has(Number(id)))return;
 if(state.surah!==Number(id))state.trail.push(state.surah);
 state.surah=Number(id);state.page=0;state.edgePage=0;state.pair=null;state.type='all';state.notice='';render();
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-network-action]');if(!b)return;const a=b.dataset.networkAction,id=b.dataset.id;
 if(a==='surah'){selectSurah(id);document.querySelector('.discovery-controls').scrollIntoView({behavior:'smooth',block:'start'});}
 if(a==='pair'){state.pair=id;state.edgePage=0;state.type='all';render();if(mobile())document.querySelector('#pair-detail').scrollIntoView({behavior:'smooth',block:'start'});}
 if(a==='layer'){state.layer=id;state.page=0;state.edgePage=0;state.type='all';state.pair=null;render();}
 if(a==='page'){state.page=Math.max(0,state.page+Number(b.dataset.delta));state.pair=neighbors()[state.page*pageSize()]?.id;state.type='all';state.edgePage=0;render();}
 if(a==='edge-page'){state.edgePage=Math.max(0,state.edgePage+Number(b.dataset.delta));render();document.querySelector('#pair-detail').scrollIntoView({behavior:'smooth',block:'start'});}
 if(a==='back'&&state.trail.length){state.surah=state.trail.pop();state.pair=null;state.page=0;state.edgePage=0;state.type='all';render();}
 if(a==='read'){const r=byRelation.get(b.dataset.edge);await reader.open(b.dataset.verse,r?{...r,typeLabelTr:label(r)}:null);}
});
document.addEventListener('change',e=>{if(e.target.id==='network-surah')selectSurah(e.target.value);if(e.target.id==='pair-type'){state.type=e.target.value;state.edgePage=0;render();}});
document.addEventListener('input',e=>{if(e.target.id==='catalog-query'){state.query=e.target.value;document.querySelector('#mini-surah-grid').innerHTML=catalog();}});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='jump-form')return;e.preventDefault();const value=document.querySelector('#jump-input').value.trim(),m=value.match(/^(\d+)\s*[:/.,]\s*(\d+)$/);
 if(m){const sid=Number(m[1]),ayah=Number(m[2]),s=bySurah.get(sid);if(s&&ayah>=1&&ayah<=s.verseCount){await reader.open(sid+':'+ayah);return;}}
 const q=norm(value),s=manifest.surahs.find(s=>norm(s.name)===q||norm(s.transliteration)===q||String(s.id)===value);
 if(s){selectSurah(s.id);return;}document.querySelector('#network-notice').textContent='Sûre adı veya sûre:ayet biçimini kullan. Örnek: Nisâ ya da 4:94.';
});
matchMedia('(max-width:760px)').addEventListener('change',()=>{if(network){state.page=Math.max(0,Math.floor(neighbors().findIndex(x=>x.id===state.pair)/pageSize()));render();}});
window.addEventListener('hashchange',()=>{const p=new URLSearchParams(location.hash.slice(1));if(!p.has('sure'))return;const id=Number(p.get('sure'));if(!bySurah?.has(id))return;state.surah=id;state.layer=p.get('katman')==='analytical'?'analytical':'meaning';state.pair=p.get('bag');state.page=Math.max(0,Math.floor(neighbors().findIndex(x=>x.id===state.pair)/pageSize()));state.type='all';state.edgePage=0;render();});
if(/^#(?:atlas|reader|research|notebooks|sources|ontology|explore|analysis)(?:\?|$)/.test(location.hash)){location.replace('/arastirma.html'+location.hash);}
else try{
 [network,manifest]=await Promise.all(['/data/surah-network.json','/data/surah-progress.json'].map(async u=>{const r=await fetch(u);if(!r.ok)throw Error('Harita verisi yüklenemedi.');return r.json();}));
 if(network.metadata.meaningSnapshotId!==manifest.metadata.meaningSnapshotId)throw Error('Harita sürümleri eşleşmiyor. Sayfayı yenileyebilirsin.');
 bySurah=new Map(manifest.surahs.map(s=>[s.id,s]));byRelation=new Map(network.relations.map(r=>[r.id,r]));
 if(!bySurah.has(state.surah))state.surah=4;
 state.page=Math.max(0,Math.floor(neighbors().findIndex(x=>x.id===state.pair)/pageSize()));
 reader=createVerseReader({getVerse,label:vName,surahs:manifest.surahs,onExplore:async(id,r)=>{location.href=url(id,r);}});
 render();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
}catch(error){document.querySelector('#network-main').innerHTML='<div class="loading"><h1>Harita açılamadı</h1><p>'+h(error.message)+'</p><a href="/sureler.html">Ayet grafını aç</a></div>';}
