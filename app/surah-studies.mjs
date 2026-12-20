import {hydrateSurahStudy} from './domain/surah-transport.mjs';
import {fetchData, rememberFocus, showSection, writeSelection, researchHref, advancedResearchHref, setAtlasSelection, verseGraphHref, verseReadingHtml} from './graph-ui.mjs';

import {loadWorkspace,persistWorkspace} from './domain/workspace.mjs';
import {createEngine} from './domain/engine.mjs';

const main=document.querySelector('#study-main');
const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cut=(text,n=145)=>String(text||'').length>n?String(text).slice(0,n-1)+'…':String(text||'');
const types={narrative_resolved_by:'Anlatının açıklanması',explained_by:'Açıklama',specified_by:'Kapsamı ayrıntılandırma',conditioned_by:'Şart ve kapsam',illustrated_by:'Somut örnek',supported_by:'Gerekçe',complemented_by:'Tamamlayıcı okuma',contrasted_with:'Farkları karşılaştırma',principle_applied_by:'İlke ve uygulama',reformulated_by:'Farklı ifadeyle aynı yargı',cause_to_consequence:'Sebep ve sonuç',means_to_goal:'Araç ve amaç'};
const state={surah:1,focus:null,mode:'meaning',language:false,view:'graph',pane:'graph',preview:null,edge:null,page:0,trail:history.state?.atlasTrail || [],query:'',notice:''};
let pendingRetry;
let researchQuery='',searchResults=null,searchTools;
let data,downloadData,verses,props,notes,manifest,loadToken=0,linguisticPromise,sharedPromise;
async function sharedData(){
 if(!sharedPromise)sharedPromise=Promise.all(['/data/corpus.json','/data/meaning-graph.json'].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('Ortak anlam verisi yüklenemedi.');return r.json();})).catch(error=>{sharedPromise=null;throw error;});
 return sharedPromise;
}
const small=()=>matchMedia('(max-width:760px)').matches;
const perPage=()=>small()?4:6;
const label=id=>{const [sid,aid]=String(id).split(':').map(Number);return verses?.get(id)?.labelTr||((manifest?.surahs.find(s=>s.id===sid)?.name||sid)+' '+aid);};
const shortTitles={'4:87':'Birlik ve diriliş','4:88':'Fiil ve sonuç','4:89':'Hicret ve istisna','4:90':'Antlaşma ve barış','4:91':'Farklı grup ve şart','4:92':'Hata ve telafi','4:93':'Kasıt ve sorumluluk','4:94':'Araştırma ve beyan'};
const title=id=>shortTitles[id]||notes.get(id)?.titleTr||'';
const other=r=>r.fromVerseId===state.focus?r.toVerseId:r.fromVerseId;
const graphContext=()=>({id:state.focus,edge:state.edge,layer:state.mode,language:state.language});
const previewHash=()=>state.preview&&verses.has(state.preview)?'&meal='+encodeURIComponent(state.preview):'';
const researchUrl=(id=state.focus,edge=id===state.focus?state.edge:null)=>{
 const url=researchHref({id,edge,layer:state.mode,language:state.language});
 return id===state.focus?url+previewHash():url;
};
const researchLink=(id=state.focus,edge=state.edge)=>`<a class="button research-link" href="${h(researchUrl(id,edge))}">Araştırmada incele</a>`;
const type=r=>state.mode==='meaning'?(types[r.type]||r.type):r.typeLabelTr;
const sourceUrl=id=>{const [sure,ayet]=id.split(':');return `https://kuran.diyanet.gov.tr/kuran?sure=${sure}&ayet=${ayet}&mode=tefsir`;};
function sourceLink(url,text){try{const u=new URL(url);if(u.protocol!=='https:'&&u.protocol!=='http:')return '';return `<a href="${h(u.href)}" target="_blank" rel="noopener noreferrer">${h(text)}</a>`;}catch{return '';}}
function allRelations(){return state.mode==='meaning'?data.relations:[...data.analytical.relations,...(state.language?data.analytical.linguisticRelations:[])];}
function relations(){return allRelations().filter(r=>r.fromVerseId===state.focus||r.toVerseId===state.focus);}
function grouped(){const map=new Map();for(const r of relations()){const id=other(r);if(id===state.focus)continue;if(!map.has(id))map.set(id,[]);map.get(id).push(r);}return [...map].map(([id,edges])=>({id,edges}));}
function selectEdge(id){state.edge=id;const at=grouped().findIndex(g=>g.edges.some(r=>r.id===id));if(at>=0)state.page=Math.floor(at/perPage());}
function selected(){const rs=relations();return rs.find(r=>r.id===state.edge)||rs.find(r=>other(r)!==state.focus)||rs[0];}
async function focus(id,edge=null) {
 if(!/^\d+:\d+$/.test(id))return false;
 const [surahId,ayah]=id.split(':').map(Number);
 const record=manifest.surahs.find(s=>s.id===surahId);
 if(!record || ayah<1 || ayah>record.verseCount)return false;
 const trail=state.focus!==id?[...state.trail,{surah:state.surah,focus:state.focus,edge:state.edge}].slice(-20):state.trail;
 if(surahId!==state.surah)return loadSurah(surahId,id,{push:true,edge,trail});
 state.trail=trail;
 state.focus=id;
 state.preview=null;
 state.page=0;
 selectEdge(edge);
 render(true);
 return true;
}
async function ensureLanguage(doc){
 if(doc.analytical.languageLoaded)return;
 if(!linguisticPromise){
  linguisticPromise=Promise.all(['/data/linguistic-links.json','/data/corpus.json'].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('Dil verisi şu anda yüklenemedi.');return r.json();})).catch(error=>{linguisticPromise=null;throw error;});
 }
 const [links,corpus]=await linguisticPromise;
 if(links.metadata.arabicSourceHash!==doc.metadata.arabicSourceHash)throw Error('Kaynak sürümleri uyuşmadı. Sayfayı yenileyebilirsin.');
 const linkMap=new Map(links.relations.map(r=>[r.id,r])),existing=new Set(doc.verses.map(v=>v.id)),names=new Map(manifest.surahs.map(s=>[s.id,s.name]));
 const rows=(doc.analytical.linguisticRelationIds||[]).map(id=>linkMap.get(id));
 if(rows.some(r=>!r))throw Error('Bazı dil kayıtları bulunamadı. Sayfayı yenileyebilirsin.');
 const needed=new Set(rows.flatMap(r=>[r.fromVerseId,r.toVerseId]));
 for(const v of corpus.verses)if(needed.has(v.id)&&!existing.has(v.id))doc.verses.push({...v,labelTr:`${names.get(v.surah)} ${v.ayah}`});
 doc.analytical.linguisticRelations=rows;doc.analytical.languageLoaded=true;
}
async function loadSurah(id,verseId=null,{push=false,edge=null,trail=state.trail,mode=state.mode,language=state.language,pane=state.pane,preview=null}={}) {
 const record=manifest.surahs.find(s=>s.id===Number(id));
 if(!record)return false;
 const token=++loadToken;
 const restoreFocus=rememberFocus(main);
 pendingRetry=null;
 main.querySelector('.study-load-error')?.remove();
 main.setAttribute('aria-busy','true');
 try{
  const packed=await fetchData(record.dataUrl,'Sûre verisi yüklenemedi.');
  const next=packed.transport?hydrateSurahStudy(packed,...await sharedData()):packed;
  if(token!==loadToken)return false;
  const original=structuredClone(next);
  let notice='';
  if(language){
   try{await ensureLanguage(next);}
   catch(error){language=false;notice=error.message;}
  }
  if(token!==loadToken)return false;
  data=next;
  downloadData=original;
  Object.assign(state,{surah:record.id,focus:data.verseIds.includes(verseId)?verseId:record.defaultVerseId,mode,language,pane,preview,trail,notice,page:0});
  verses=new Map(data.verses.map(v=>[v.id,v]));
  props=new Map(data.propositions.map(p=>[p.id,p]));
  notes=new Map(data.analytical.verseNotes.map(n=>[n.verseId,n]));
  selectEdge(edge);
  document.title=`${record.name} · Sûre Atlası`;
  render(push);
  restoreFocus();
  return true;
 }catch(error){
  if(token!==loadToken)return false;
  pendingRetry=()=>loadSurah(id,verseId,{push,edge,trail,mode,language,pane,preview});
  if(!data)main.innerHTML='<h1>Sûre açılamadı</h1>';
  main.insertAdjacentHTML('afterbegin',`<div class="study-load-error"><p role="alert">${h(record.name)} yüklenemedi. ${h(error.message)}</p><button data-action="retry">Tekrar dene</button></div>`);
  const select=document.querySelector('#surah-select');
  if(select)select.value=String(state.surah);
  main.querySelector('.study-load-error button').focus();
  return false;
 }finally{
  if(token===loadToken)main.removeAttribute('aria-busy');
 }
}
function announce(text){document.querySelector('#study-announcement').textContent=text;}
function evidence(e){return e?`<p class="arabic evidence" lang="ar" dir="rtl">${h(e.text)}</p>`:'';}
function facetList(p){return ['conditions','exceptions','purposes','consequences'].map(key=>{const labels={conditions:'Şart',exceptions:'İstisna',purposes:'Amaç',consequences:'Sonuç'};return (p[key]||[]).map(f=>`<li><strong>${labels[key]}:</strong> ${h(f.labelTr)}${f.verseId&&f.verseId!==p.verseId?` <span class="small-ref">(${h(f.verseId)})</span>`:''}<details class="facet-evidence"><summary>Arapça dayanak</summary>${evidence(f.evidence)}</details></li>`).join('');}).join('');}
function roleNotes(p){
 const labels={speaker:'Söyleyen',actor:'Özne / katılımcı',patient:'İlgili varlık',addressee:'Muhatap'};
 return Object.entries(labels).map(([key,name])=>{const r=p?.[key];if(!r?.resolutionNoteTr)return '';return `<div class="role-note"><strong>${h(name)} nasıl çözümlendi?</strong><p>${h(r.resolutionNoteTr)}</p><div>${(r.resolutionContextVerseIds||[]).map(id=>sourceLink(sourceUrl(id),`${id} bağlamını aç`)).join(' · ')}</div></div>`;}).join('');
}
function endpoint(r,side){
 const id=r[`${side}VerseId`],p=state.mode==='meaning'?props.get(r[`${side}PropositionId`]):null,e=p?.evidence||r[`${side}Evidence`];
 const review=(data.reviewContext||data.reviews).find(v=>v.verseId===id);
 return `<section class="endpoint"><div class="endpoint-head"><strong>${h(label(id))}</strong><span>${h(id)}</span><button class="endpoint-read" data-action="read" data-id="${h(id)}" data-edge="${h(r.id)}" aria-label="${h(label(id))} · Meali oku">Meali oku</button></div>${p?`<p>${h(p.statementTr)}</p>`:''}${review?.clauseCoverage==='partial'?`<p class="scope"><strong>Açık kapsam notu:</strong> ${h((review.unresolvedTr||[]).join(' '))}</p>`:''}${evidence(e)}${p?`<ul class="facets">${facetList(p)}</ul><details><summary>Önermenin kapsamı</summary><p>${h(p.scopeTr)}</p>${roleNotes(p)}${(p.interpretationNotesTr||[]).map(n=>`<p>${h(n)}</p>`).join('')}</details>`:''}</section>`;
}
function detail({showResearchLink=state.pane==='graph'}={}){
 const r=selected();
 if(!r)return `<aside class="detail ${state.mode}" id="edge-detail" tabindex="-1"><h2>${state.mode==='meaning'?'Gerekçeli anlam bağı henüz yok':'Editoryal yapı bağı henüz yok'}</h2><p>${state.mode==='meaning'?'Ayetin Arapça metnini ve varsa anlam önermelerini aşağıdan açabilirsin. Sûre incelemesi ilerledikçe bağlantılar eklenecek.':'Arapça dil anotasyonlarını görmek için “Dil verilerini de göster” seçeneğini açabilirsin.'}</p><div class="detail-actions"><button data-action="read" data-id="${h(state.focus)}">Meali oku</button><button data-action="context">Ayet ve önermelerini aç</button>${showResearchLink?researchLink():''}</div></aside>`;
 const target=other(r),siblings=relations().filter(e=>other(e)===target);
 const sources=[...new Set([...(r.sourceUrls||[]),sourceUrl(r.fromVerseId),sourceUrl(r.toVerseId)])];
 return `<aside class="detail ${state.mode}" id="edge-detail" tabindex="-1"><div class="detail-kicker">${state.mode==='meaning'?(r.status==='source_attributed'?'TEFSİR ATFIYLA DESTEKLENEN ANLAM BAĞI':'ANLAM BAĞLANTISI'):r.origin==='linguistic_annotation'?'DİL VERİSİ · ANLAM ONAYI DEĞİL':'EDİTORYAL YAPI İNCELEMESİ'}</div><h2>${h(label(r.fromVerseId))} <span class="detail-pair">/ ${h(label(r.toVerseId))}</span></h2><span class="relation-label">${h(type(r))}</span>${siblings.length>1?`<div class="sibling-list" aria-label="Aynı ayetler arasındaki farklı bağlantılar">${siblings.map((e,i)=>`<button data-action="edge" data-id="${h(e.id)}" class="${e.id===r.id?'active':''}" aria-pressed="${e.id===r.id}">${i+1}. ${h(state.mode==='meaning'?types[e.type]||e.type:e.typeLabelTr)}</button>`).join('')}</div>`:''}<div class="why"><h3>Birlikte ne açıklıyor?</h3><p>${h(r.contributionTr||r.bridgeTr)}</p>${r.contributionTr&&r.bridgeTr!==r.contributionTr?`<p>${h(r.bridgeTr)}</p>`:''}${showResearchLink?researchLink():''}</div>${r.differenceTr||r.scopeTr?`<div class="difference"><h3>Fark ve kapsam</h3>${r.differenceTr?`<p>${h(r.differenceTr)}</p>`:''}${r.scopeTr?`<p class="scope">${h(r.scopeTr)}</p>`:''}</div>`:''}${endpoint(r,'from')}${endpoint(r,'to')}${r.sourceSummaryTr?`<p class="source-note">${h(r.sourceSummaryTr)}</p>`:''}<details class="sources"><summary>Kaynak ve kayıt bilgisi</summary><p>${state.mode==='meaning'?(r.status==='source_attributed'?'Tefsirde bu ayetler arasında kaynak atfı kayıtlıdır; önerme sınırları ve ilişki türü editoryal modellemedir.':'Arapça önermeler arasında gerekçeli editoryal ilişki.'):r.origin==='linguistic_annotation'?'Kaynak veya kural tabanlı Arapça dil anotasyonu. Bağımsız anlam ilişkisi olarak onaylanmamıştır.':'Arapça ibarelerden hazırlanmış editoryal yapı karşılaştırması.'} İlmî heyet onayı değildir.</p>${r.sourceAttribution?.locator?`<p>${h(r.sourceAttribution.locator)}</p>`:''}${r.sourceAttribution?.verification==='indexed_primary_page_checked'?'<p>Atıf, birincil kaynağın arama dizinindeki metni üzerinden kontrol edilmiştir.</p>':''}<div>${sources.map((url,i)=>sourceLink(url,`Kaynak ${i+1}`)).join('')}</div><p class="record-id">Kayıt: ${h(r.id)}</p></details><div class="detail-actions">${target!==state.focus?`<button class="primary" data-action="focus" data-id="${h(target)}">${h(label(target))} ile devam et</button>`:''}</div></aside>`;
}
function nodeText(group){const r=group.edges[0],p=props.get(r.fromVerseId===group.id?r.fromPropositionId:r.toPropositionId);return state.mode==='meaning'?p?.statementTr||r.bridgeTr:r.bridgeTr;}
function graph(){
 const groups=grouped(),pageSize=perPage(),pages=Math.max(1,Math.ceil(groups.length/pageSize));state.page=Math.min(state.page,pages-1);
 const visible=groups.slice(state.page*pageSize,(state.page+1)*pageSize),chosen=selected();
 const positions=small()?[[25,18],[75,18],[25,82],[75,82]]:[[23,16],[77,16],[16,50],[84,50],[23,84],[77,84]];
 const self=relations().filter(r=>other(r)===state.focus);
 const paths=visible.map((g,i)=>{const [x,y]=positions[i],r=g.edges.find(e=>e.id===chosen?.id)||g.edges[0],active=g.edges.some(e=>e.id===chosen?.id),points=r.fromVerseId===state.focus?[50,50,x,y]:[x,y,50,50];return `<g class="graph-edge ${active?'selected':''}" data-action="edge" data-id="${h(r.id)}"><title>${h(type(r))}: ${h(r.bridgeTr)}</title><line class="edge-hit" x1="${points[0]}" y1="${points[1]}" x2="${points[2]}" y2="${points[3]}"></line><line class="edge-line" x1="${points[0]}" y1="${points[1]}" x2="${points[2]}" y2="${points[3]}" marker-end="url(#end-arrow)"></line></g>`;}).join('');
 return `<section class="graph-panel ${state.mode}"><div class="graph-toolbar"><span><strong>${h(label(state.focus))}</strong> · ${groups.length} bağlantılı ayet</span><button data-action="back" ${state.trail.length?'':'disabled'}>Önceki ayet</button></div><div class="network" aria-label="${h(label(state.focus))} için ${state.mode==='meaning'?'anlam':'analitik'} graf"><svg class="graph-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="end-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5" fill="currentColor"></path></marker></defs>${paths}</svg><button class="graph-center" data-action="preview" data-id="${h(state.focus)}"><strong>${h(label(state.focus))}</strong><small>${h(title(state.focus))}</small><em>Meali oku</em></button>${visible.map((g,i)=>{const [x,y]=positions[i],active=g.edges.some(e=>e.id===chosen?.id);return `<button class="graph-node ${active?'selected':''}" style="left:${x}%;top:${y}%" data-action="edge" data-id="${h(g.edges[0].id)}" aria-pressed="${active}"><strong>${h(label(g.id))}</strong><span>${h(cut(nodeText(g),small()?88:100))}</span><small>${g.edges.length>1?g.edges.length+' ayrı bağlantı':h(type(g.edges[0]))}</small></button>`;}).join('')}${!visible.length?'<p class="network-empty">Bu katmanda gerekçeli bağlantı henüz yok.</p>':''}</div><div class="graph-footer"><p>Bir ayet seçerek bağlantının gerekçesini incele.</p>${pages>1?`<div class="pagination"><button data-action="page" data-delta="-1" aria-label="Önceki bağlantılar" ${state.page===0?'disabled':''}>Önceki</button><span>${state.page+1} / ${pages}</span><button data-action="page" data-delta="1" aria-label="Sonraki bağlantılar" ${state.page>=pages-1?'disabled':''}>Sonraki</button></div>`:''}</div>${self.length?`<div class="self-edges"><span>AYETİN KENDİ İÇİNDE</span>${self.map(r=>`<button data-action="edge" data-id="${h(r.id)}" class="${r.id===chosen?.id?'active':''}">${h(r.typeLabelTr)}</button>`).join('')}</div>`:''}</section>`;
}
function context(){
 const verse=verses.get(state.focus),note=notes.get(state.focus),ps=data.propositions.filter(p=>p.verseId===state.focus),review=data.reviews.find(r=>r.verseId===state.focus);
 return `<section class="context-panel" id="verse-context"><details><summary>${h(label(state.focus))} · Arapça metin ve anlam birimleri</summary><p class="arabic full-verse" lang="ar" dir="rtl">${h(verse.arabic)}</p><p>${h(verse.translation)}</p><p class="attribution">Arapça: Tanzil Uthmani · Meal: Ali Özek ve heyet / QuranEnc</p>${review?`<div class="verse-review"><strong>${review.clauseCoverage==='reviewed'?'İlk editoryal kapsam kontrolü yapıldı':'Kapsam incelemesi sürüyor'}</strong><p>${h(review.reviewNoteTr)}</p>${(review.unresolvedTr||[]).map(x=>`<p class="scope">${h(x)}</p>`).join('')}</div>`:'<p class="scope">Bu ayetin sûre sırasındaki ayrıntılı incelemesi henüz kaydedilmedi.</p>'}${note?`<h3>Pasajdaki işlevi</h3><p>${h(note.summaryTr)}</p>${note.scopeTr&&note.scopeTr!==note.summaryTr?`<p class="scope">${h(note.scopeTr)}</p>`:''}`:''}<h3>${ps.length} anlam önermesi</h3>${ps.map(p=>`<details class="proposition"><summary>${h(p.statementTr)}</summary>${evidence(p.evidence)}<dl class="role-grid"><dt>Söyleyen</dt><dd>${h(p.speaker?.labelTr||'Belirtilmedi')}</dd><dt>Özne / katılımcı</dt><dd>${h(p.actor?.labelTr||'Belirtilmedi')}${p.actor?.resolution==='editorial_context'?'<small> · Bağlamdan çözümlendi</small>':''}</dd><dt>Yüklem</dt><dd>${h(p.predicate?.labelTr||'Belirtilmedi')}</dd>${p.patient?`<dt>İlgili varlık</dt><dd>${h(p.patient.labelTr)}</dd>`:''}${p.addressee?`<dt>Muhatap</dt><dd>${h(p.addressee.labelTr)}</dd>`:''}<dt>Kutupluluk</dt><dd>${p.polarity==='negative'?'Olumsuz':p.polarity==='positive'?'Olumlu':'İşaretlenmemiş'}</dd></dl>${roleNotes(p)}<ul class="facets">${facetList(p)}</ul><p>${h(p.scopeTr)}</p>${(p.interpretationNotesTr||[]).map(n=>`<p>${h(n)}</p>`).join('')}</details>`).join('')}${note?`<h3>Arapça yapı kayıtları</h3>${(note.clauses||[]).map(c=>`<div class="clause"><strong>${h(c.labelTr)}</strong>${evidence(c.evidence)}</div>`).join('')}`:`<p>Yapı notları sûre incelemesiyle birlikte genişletiliyor.</p>`}${sourceLink(sourceUrl(state.focus),'Diyanet Kur’an Yolu tefsirini aç')}</details></section>`;
}
function openScopeNotes(){
 const rows=data.reviews.filter(r=>r.clauseCoverage==='partial');
 if(!rows.length)return '';
 return `<details class="scope-review-panel" id="scope-review"><summary>${rows.length} açık kapsam notunu incele</summary><p>Bu ayetler ilk turdan geçti; aşağıdaki alanlar sonraki incelemeye açık kaldı.</p><div class="scope-review-list">${rows.map(r=>`<article><button data-action="review-verse" data-id="${h(r.verseId)}">${h(label(r.verseId))} ayetini incele</button>${(r.unresolvedTr||[]).map(note=>`<p>${h(note)}</p>`).join('')}</article>`).join('')}</div></details>`;
}
function list(){const rows=relations();return `<section class="relation-table"><h2 tabindex="-1">${h(label(state.focus))} için bütün bağlantılar</h2>${rows.length?rows.map(r=>`<button data-action="edge" data-id="${h(r.id)}" class="list-edge ${selected()?.id===r.id?'active':''}" aria-pressed="${selected()?.id===r.id}"><span>${h(label(r.fromVerseId))} / ${h(label(r.toVerseId))}</span><strong>${h(type(r))}</strong><p>${h(r.bridgeTr)}</p></button>`).join(''):'<p>Bu katmanda gerekçeli bağlantı henüz yok.</p>'}</section>`;}
const statusLabel={queued:'İnceleme bekliyor',in_progress:'İnceleme sürüyor',scope_review:'Açık kapsam notları var',first_pass_ready:'İlk inceleme hazır'};
const normalize=text=>String(text||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[\s'’\-]/g,'');
function catalogCards(){
 const q=normalize(state.query);
 return manifest.surahs.filter(s=>/^\d+$/.test(q)?String(s.id)===q:normalize(`${s.id} ${s.name} ${s.transliteration}`).includes(q)).map(s=>`<button class="surah-card ${s.id===state.surah?'selected':''}" data-action="surah" data-id="${s.id}"><span class="surah-number">${s.id}</span><strong>${h(s.name)}</strong><span>${s.verseCount} ayet</span><span class="surah-state ${s.status}">${h(statusLabel[s.status])}</span><progress value="${s.counts.editorialVerses}" max="${s.verseCount}" aria-label="${h(s.name)} ilk inceleme ilerlemesi"></progress><small>${s.counts.editorialVerses} / ${s.verseCount} ilk inceleme · ${s.counts.meaningRelations} anlam bağı</small></button>`).join('')||'<p role="status">Sûre bulunamadı.</p>';
}
function journey(){
 const path=[...state.trail.map(x=>x.focus),state.focus].filter(Boolean).slice(-6);
 if(path.length<2)return '';
 return '<nav class="verse-journey" aria-label="İnceleme yolun"><span>İzlediğin yol</span>'+path.map((id,i)=>'<button data-action="trail" data-id="'+h(id)+'" '+(i===path.length-1?'aria-current="step"':'')+'>'+h(label(id))+'</button>').join('<span class="journey-arrow" aria-hidden="true">→</span>')+'</nav>';
}
function readPreview(id,{research=false}={}){
 const verse=verses.get(id);
 if(!verse)return '';
 return `<section class="study-reading" aria-labelledby="study-reading-title" id="study-reading" tabindex="-1">
  <div class="study-reading-head"><h2 id="study-reading-title">${research?'Meal':h(label(id))+' · Meal'}</h2></div>
  ${verseReadingHtml(verse)}
  ${!research?`<div class="study-reading-actions">
    ${id!==state.focus?`<button type="button" class="button primary-link" data-action="focus" data-id="${h(id)}">${h(label(id))} ${state.view==='graph'?'grafını aç':'bağlantılarına git'}</button>`:''}
    <a class="button" href="${h(researchUrl(id,state.edge))}">Bu ayeti araştır</a>
  </div>`:''}
 </section>`;
}
function researchNotes(){
 let saved=[];
 try{saved=loadWorkspace(window.localStorage).notes.filter(note=>note.refs.includes(state.focus));}catch{}
 return `<div class="study-note-tool">
  <h3>Ayet notlarım</h3>
  ${saved.length?`<ul>${[...saved].reverse().map(note=>`<li>${h(note.body||note.title)}</li>`).join('')}</ul>`:''}
  <form id="study-research-note" data-verse="${h(state.focus)}">
   <label>Not ekle<textarea id="study-note-text" name="note" rows="3" required maxlength="20000"></textarea></label>
   <button type="submit">Notu kaydet</button>
   <span id="study-note-status" role="status"></span>
  </form>
 </div>`;
}
async function getSearchTools(){
 if(!searchTools)searchTools=sharedData().then(async([corpus,meaning])=>{
  const [relations,tafsir,{createMeaningGraph}]=await Promise.all([
   fetchData('/data/relations.json','Bağlantılı kaynaklar alınamadı.'),
   fetchData('/data/tafsir-insights-v4.json','Tefsir kayıtları alınamadı.'),
   import('./domain/meaning.mjs')
  ]);
  return {engine:createEngine(corpus,relations),graph:createMeaningGraph(corpus,meaning,{tafsirData:tafsir})};
 }).catch(error=>{searchTools=null;throw error;});
 return searchTools;
}
function researchResults(){
 if(!searchResults)return '';
 const {verses:hits,families,hadiths,citations,relations}=searchResults;
 if(!hits.length&&!families.length&&!hadiths.length)return '<p>Sonuç bulunamadı. Bir kavramı daha kısa yazabilir veya ayet numarasıyla arayabilirsin.</p>';
 return `
  ${families.length?`<section class="research-results-section"><h3>Anlam rotaları</h3><ul class="research-results-list">${families.map(family=>{
   const first=family.mainVerseIds?.[0]||family.verseIds[0];
   return `<li><strong>${h(family.titleTr)}</strong><p>${h(family.questionTr)}</p><p>${h(family.summaryTr)}</p>
    <span>${family.relationCount} kayıtlı bağ</span>${first?` · <a href="${h(verseGraphHref({id:first,layer:'meaning'}))}">${h(label(first))} grafını aç</a>`:''}</li>`;
  }).join('')}</ul></section>`:''}
  ${hits.length?`<section class="research-results-section"><h3>Ayetler</h3><ul class="research-results-list">${hits.map(verse=>
   `<li><a class="result-verse" href="${h(researchUrl(verse.id,null))}">${h(label(verse.id))}</a><p>${h(cut(verse.translation,250))}</p>
     <a href="${h(verseGraphHref({id:verse.id,layer:'meaning'}))}">Ayet grafını aç</a></li>`).join('')}</ul></section>`:''}
  ${hadiths.length||relations.length?`<details class="research-disclosure"><summary>Bağlantılı kaynak kayıtları</summary>
   <ul class="research-results-list">${relations.map(relation=>`<li><strong>${h(relation.label)}</strong><p>${h(relation.evidence?.summary||'')}</p>${sourceLink(relation.evidence?.url,'Kaynağı aç')}</li>`).join('')}
   ${hadiths.map(record=>{
    const citation=citations.find(item=>item.id===record.id);
    return `<li><strong>${h(citation?.label||record.title)}</strong><p>${h(record.summary||record.translation||'')}</p>${sourceLink(citation?.url,'Kaynak kaydını aç')}</li>`;
   }).join('')}</ul></details>`:''}`;
}
function researchSearch(){
 return `<section class="research-search" aria-labelledby="research-search-title">
  <h2 id="research-search-title">Kur’an’da ara</h2>
  <form id="study-search-form"><label for="study-query">Kavram, Arapça ifade veya ayet numarası</label>
   <div class="research-search-controls">
    <input id="study-query" name="query" value="${h(researchQuery)}" required maxlength="160" placeholder="Örn. sabır, Nisâ 94 veya 4:94">
    <button type="submit" class="primary">Ara</button>
   </div>
  </form>
  <div id="study-search-results" aria-live="polite">${researchResults()}</div>
 </section>`;
}
function studyHeading(){
 const research=state.pane==='research';
 return `<header class="study-heading">
  <div><h1 id="study-title" tabindex="-1">${research?'Araştırma':h(label(state.focus))}</h1>
  ${research?`<p class="study-focus">İncelenen ayet · ${h(label(state.focus))}</p>`:''}</div>
 </header>`;
}
function connectionSummary({research=false}={}){
 const relation=selected();
 if(!relation)return `<section class="research-reason" aria-labelledby="research-reason-title">
  <h2 id="research-reason-title">Ayet bağlantıları</h2>
  <p>Bu katmanda kayıtlı bağlantı bulunamadı.</p>
 </section>`;

 const target=other(relation);
 const references=[...new Set([relation.fromVerseId,relation.toVerseId])].map(label).join(' · ');
 return `<section class="research-reason" aria-labelledby="research-reason-title">
  <h2 id="research-reason-title">Bu bağ neyi açıklıyor?</h2>
  <p class="research-pair">${h(references)}</p>
  <p class="research-kind">${h(type(relation))}</p>
  <p>${h(relation.contributionTr||relation.bridgeTr)}</p>
  ${relation.differenceTr?`<p><strong>Fark</strong> ${h(relation.differenceTr)}</p>`:''}
  ${research?(target!==state.focus?`<a href="${h(researchUrl(target,relation.id))}">${h(label(target))} ayetini incele</a>`:''):researchLink()}
 </section>`;
}
function researchPane(){
 const relation=selected();
 return `<div class="research-view">
  ${studyHeading()}
  ${researchSearch()}
  ${connectionSummary({research:true})}
  ${readPreview(state.focus,{research:true})}
  <details class="research-disclosure" id="research-evidence">
   <summary>Dayanak ve kaynaklar</summary>
   ${relation?detail():''}
   ${context()}
  </details>
  <details class="research-disclosure" id="research-tools">
   <summary>Notlar ve araçlar</summary>
   ${researchNotes()}
   <p class="research-advanced"><a href="${h(advancedResearchHref(graphContext()))}">İleri araştırma araçları</a></p>
  </details>
 </div>`;
}
function graphExplanation(){
 if(!selected())return detail();
 return `<aside class="graph-explanation">
  ${connectionSummary()}
  <details class="research-disclosure" id="graph-evidence">
   <summary>Bağlantı ayrıntıları</summary>
   ${detail({showResearchLink:false})}
  </details>
 </aside>`;
}
function restoreOpenPanels(ids){
 for(const id of ids){
  const panel=document.getElementById(id);
  if(panel)panel.open=true;
 }
}
function render(push=false){
 const restoreFocus=rememberFocus(main);
 const openPanels=[...main.querySelectorAll('details[id][open]')].map(element=>element.id);
 const c=data.metadata.counts,global=manifest.metadata.counts;
 const relation=selected();
 state.edge=relation?.id||null;
 const ayah=Number(state.focus.split(':')[1]),record=data.surah;
 setAtlasSelection(graphContext());
 for(const link of document.querySelectorAll('[data-atlas-page]')){
  const page=state.pane==='research'?'research':'verse';
  if(link.dataset.atlasPage==='verse')link.href=verseGraphHref(graphContext())+previewHash();
  if(link.dataset.atlasPage==='research')link.href=researchUrl();
  if(link.dataset.atlasPage===page)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 }
 const hash=verseGraphHref(graphContext()).split('#')[1];
 writeSelection('#'+hash+(state.pane==='research'?'&incele=1':'')+previewHash(),state.trail,push);
 if(state.pane==='research'){
  main.innerHTML=researchPane();
  restoreOpenPanels(openPanels);
  restoreFocus();
  return;
 }
 main.innerHTML=`${studyHeading()}
 <section class="surah-nav" aria-label="Sûre ve ayet seçimi"><label>Sûre<select id="surah-select" aria-label="Sûre seç">${manifest.surahs.map(s=>`<option value="${s.id}" ${s.id===state.surah?'selected':''}>${s.id}. ${h(s.name)}</option>`).join('')}</select></label><label>Ayet<select id="verse-select" aria-label="Ayet seç">${data.verseIds.map(id=>`<option value="${h(id)}" ${id===state.focus?'selected':''}>${h(id.split(':')[1])}. ayet</option>`).join('')}</select></label><button data-action="step" data-delta="-1" aria-label="Önceki sıra ayeti" ${ayah<=1?'disabled':''}>Önceki</button><button data-action="step" data-delta="1" aria-label="Sonraki sıra ayeti" ${ayah>=record.verseCount?'disabled':''}>Sonraki</button></section>
 <section class="mode-toolbar"><div class="mode-tabs" role="group" aria-label="Graf katmanı"><button data-action="mode" data-id="meaning" class="${state.mode==='meaning'?'active':''}" aria-pressed="${state.mode==='meaning'}">Anlam grafı</button><button data-action="mode" data-id="analytical" class="${state.mode==='analytical'?'active':''}" aria-pressed="${state.mode==='analytical'}">Analitik graf</button></div><button class="view-toggle" data-action="view">${state.view==='graph'?'Liste görünümü':'Graf görünümü'}</button></section>
 <p class="layer-caption">${state.mode==='meaning'?'Bir ayetin yargısı diğer ayetle nasıl açıklanıyor, sınırlanıyor veya karşılaştırılıyor?':'Şart, istisna, söyleyen ve ifade yapısı. Her bağlantının kapsamı ayrıca gösterilir.'}</p>${state.mode==='analytical'?`<label class="language-toggle"><input type="checkbox" id="language-toggle" ${state.language?'checked':''}>Dil verilerini de göster <span>${c.linguisticRelations} anotasyon · anlam onayı değildir</span></label>`:''}
 ${state.notice?`<p class="scope" role="alert">${h(state.notice)}</p>`:''}${journey()}<div class="study-workspace"><div class="study-visual">${state.view==='graph'?graph():list()}${readPreview(state.preview&&verses.has(state.preview)?state.preview:state.focus)}</div>${graphExplanation()}</div>
 <section class="surah-progress-line"><div><strong>${c.editorialVerses} / ${c.verses}</strong> ayette ilk inceleme <span>${c.partialVerses?`· ${c.partialVerses} kapsam notu açık`:''}</span></div><button data-action="catalog">114 sûrenin ilerlemesi</button><progress value="${c.editorialVerses}" max="${c.verses}" aria-label="Bu sûrenin ilk inceleme ilerlemesi"></progress></section>
${context()}${openScopeNotes()}
 ${data.analytical.guardrails.length?`<details class="guardrails"><summary>Bu sûrede korunan önemli ayrımlar</summary><div class="guard-grid">${data.analytical.guardrails.map(g=>`<article><h3>${h(g.titleTr)}</h3><p>${h(g.detailTr)}</p><span>${h(g.verseIds.join(' · '))}</span></article>`).join('')}</div></details>`:''}
 <details class="catalog-panel" id="surah-catalog"><summary>Bütün Kur’an’da ilerleme · ${global.editorialVerses} / ${global.verses} ayet</summary><div class="global-metrics"><span><strong>${global.firstPassSurahs} / 114</strong>ilk incelemesi hazır sûre</span><span><strong>${global.meaningCoveredVerses}</strong>anlam önermesi bulunan ayet</span><span><strong>${global.meaningRelations}</strong>gerekçeli anlam bağı</span></div><p>Dil analizi 6.236 ayeti kapsar. İlk editoryal inceleme, anlam önermesi bulunması ve bağımsız uzman onayı ayrı aşamalardır. Bağımsız uzman onayı henüz yoktur.</p><p>${manifest.nextWork?`Sıradaki çalışma: <strong>${h(manifest.nextWork.surahName)} ${h(manifest.nextWork.verseId.split(':')[1])}</strong>.`:'Sûrelerin ilk inceleme kayıtları hazır; sonraki tur kaynak ve kapsam kontrolüdür.'}</p><label class="catalog-search">Sûre ara<input id="surah-search" type="search" placeholder="Sûre adı veya numarası" value="${h(state.query)}"></label><div class="surah-grid" id="surah-grid">${catalogCards()}</div></details>
 <details class="source-checks"><summary>Bu sûrenin kaynak kontrolleri · ${data.sourceChecks.length} kayıt</summary>${data.sourceChecks.map(c=>`<article><strong>${h(c.verseIds.join(" · "))}</strong><p>${h(c.noteTr)}</p><small>${c.verification==="indexed_primary_page_checked"?"Arama dizinindeki birincil kaynak metni kontrol edildi":"Birincil kaynak metni kontrol edildi"}</small>${sourceLink(c.url,"İncelenen kaynak sayfasını aç")}</article>`).join("")||"<p>Bu sûre için kaynak kontrol kaydı henüz eklenmedi.</p>"}</details>
 <footer class="study-footer"><div><strong>Gerekçesi açık, sürümlü inceleme</strong><p>İlişkiler özgün Arapça ibarelere bağlı editoryal modellerdir. Açık kapsam notları tamamlanmış sayılmaz. Her yeni sûre turu aynı grafa eklenir.</p></div><div class="exports"><button class="button" data-action="download-json">Bu sûreyi JSON indir</button><a class="button" href="/data/surah-meaning.ttl" download="Ayet_Atlasi_Anlam_Grafi.ttl">Anlam grafını RDF indir</a><a class="button" href="/">Sûreler arası graf</a><a class="button" href="/nisa-orneklem.html">Nisâ örneklemi</a></div><small>Anlam sürümü ${h(data.metadata.meaningSnapshotId)} · ${global.editorialVerses} ayet ilk inceleme · ${global.partialVerses} kapsam notu açık</small></footer>`;
 restoreOpenPanels(openPanels);
 if(pendingRetry)main.insertAdjacentHTML('afterbegin','<div class="study-load-error"><p role="alert">Seçilen sûre yüklenemedi.</p><button data-action="retry">Tekrar dene</button></div>');
 restoreFocus();
}
document.addEventListener('click',async event=>{
 const el=event.target.closest('[data-action]');if(!el)return;const a=el.dataset.action,id=el.dataset.id;
 if(a==='download-json'){const url=URL.createObjectURL(new Blob([JSON.stringify(downloadData,null,2)+'\n'],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`Sure_${data.surah.id}_Ontoloji.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 else if(a==='retry')await pendingRetry?.();
 else if(a==='focus'){
  if(await focus(id)){
   showSection(main.querySelector('.graph-center, .relation-table h2'),{block:'nearest'});
   announce(`${label(id)} bağlantıları açıldı.`);
  }
 }
 else if(a==='edge'){
  selectEdge(id);
  const relation=selected();
  if(state.pane==='graph'&&relation)state.preview=other(relation);
  render(true);
  showSection(main.querySelector('#study-reading, #edge-detail'),{block:'nearest'});
  announce('Ayetin meali ve bağlantı gerekçesi gösteriliyor.');
 }
 else if(a==='preview'){
  state.preview=id||state.focus;
  render(true);
  showSection(main.querySelector('#study-reading'),{block:'nearest'});
 }
 else if(a==='read'){
  if(state.pane==='research'){
   if(await focus(id||state.focus,el.dataset.edge||state.edge))showSection(main.querySelector('#study-reading'),{block:'nearest'});
  }else{
   state.preview=id||state.focus;
   render(true);
   showSection(main.querySelector('#study-reading'),{block:'nearest'});
  }
 }
 else if(a==='trail'){await focus(id);}
 else if(a==='mode'){state.mode=id;state.edge=null;state.preview=null;state.page=0;render(true);}
 else if(a==='view'){state.view=state.view==='graph'?'list':'graph';render();}
 else if(a==='page'){state.page=Math.max(0,state.page+Number(el.dataset.delta));state.edge=grouped()[state.page*perPage()]?.edges[0]?.id||state.edge;render(true);}
 else if(a==='back'&&state.trail.length){
  const previous=state.trail.at(-1);
  await loadSurah(previous.surah,previous.focus,{push:true,edge:previous.edge,trail:state.trail.slice(0,-1)});
 }
 else if(a==='step'){await focus(`${state.surah}:${Number(state.focus.split(':')[1])+Number(el.dataset.delta)}`);}
 else if(a==='surah'){if(await loadSurah(Number(id),null,{push:true}))showSection(document.querySelector('#surah-select'));}
 else if(a==='catalog'){
  const panel=document.querySelector('#surah-catalog');
  panel.open=true;
  showSection(panel.querySelector('summary'));
 }
 else if(a==='review-verse'||a==='context'){
  if(a==='review-verse'&&!(await focus(id)))return;
  const panel=document.querySelector('#verse-context details');
  panel.open=true;
  showSection(panel.querySelector('summary'));
 }
});
matchMedia('(max-width:760px)').addEventListener('change',()=>{if(data){selectEdge(state.edge);render();}});
document.addEventListener('change',async event=>{
 if(event.target.id==='surah-select')await loadSurah(Number(event.target.value),null,{push:true});
 else if(event.target.id==='verse-select')await focus(event.target.value);
 else if(event.target.id==='language-toggle'){
  const input=event.target, target=data, token=loadToken;
  state.notice='';
  if(input.checked){
   input.disabled=true;
   main.setAttribute('aria-busy','true');
   try{
    await ensureLanguage(target);
    if(token!==loadToken)return;
    state.language=true;
    verses=new Map(data.verses.map(v=>[v.id,v]));
   }catch(error){
    if(token!==loadToken)return;
    state.language=false;state.notice=error.message;
   }finally{
    if(token===loadToken){main.removeAttribute('aria-busy');input.disabled=false;}
   }
  }else state.language=false;
  state.edge=null;
  state.preview=null;
  state.page=0;
  render(true);
  document.querySelector('#language-toggle')?.focus({preventScroll:true});
 }
});
document.addEventListener('input',event=>{if(event.target.id==='surah-search'){state.query=event.target.value;document.querySelector('#surah-grid').innerHTML=catalogCards();}});
main.addEventListener('submit',async event=>{
 const form=event.target;
 if(form.id!=='study-research-note'&&form.id!=='study-search-form')return;
 event.preventDefault();
 const fields=new FormData(form);
 if(form.id==='study-research-note'){
  const body=String(fields.get('note')||'').trim();
  if(!body)return;
  try{
   const id=form.dataset.verse;
   const workspace=loadWorkspace(window.localStorage);
   if(workspace.notes.length>=500){
    form.querySelector('#study-note-status').textContent='500 not sınırına ulaşıldı.';
    return;
   }
   workspace.notes.push({id:crypto.randomUUID(),title:label(id),body,refs:[id],type:'general',updatedAt:new Date().toISOString()});
   persistWorkspace(window.localStorage,workspace);
   render();
   const status=document.querySelector('#study-note-status');
   status.textContent='Not kaydedildi.';
   document.querySelector('#study-note-text').focus({preventScroll:true});
  }catch{form.querySelector('#study-note-status').textContent='Not kaydedilemedi.';}
  return;
 }
 const query=String(fields.get('query')||'').trim();
 if(!query)return;
 researchQuery=query;
 const result=main.querySelector('#study-search-results');
 result.textContent='Aranıyor…';
 try{
  const {engine,graph}=await getSearchTools();
  if(!form.isConnected||query!==researchQuery)return;
  const verses=engine.search(query,{limit:10});
  const exact=verses.some(verse=>verse.matchType==='reference');
  const answer=engine.answer(query,{mode:'all',includeCandidates:false,includeAutomatic:false,includeContext:false});
  searchResults={
   verses,
   families:exact?[]:graph.search(query,{limit:3}),
   hadiths:answer.hadiths,
   citations:answer.citations,
   relations:answer.relations.filter(relation=>['source_attributed','reviewed'].includes(relation.status)).slice(0,6)
  };
  render();
  main.querySelector('#study-search-form input')?.focus({preventScroll:true});
 }catch{result.textContent='Arama verisi yüklenemedi.';}
});
async function restoreSelection(){
 const params=new URLSearchParams(location.hash.slice(1));
 const id=Number(params.get('sure'))||1;
 const target=manifest.surahs.some(s=>s.id===id)?id:1;
 const options={
  mode:params.get('katman')==='analytical'?'analytical':'meaning',
  language:params.get('dil')==='1',
  edge:params.get('bag'),
  pane:params.get('incele')==='1'?'research':'graph',
  preview:params.get('meal')||(params.get('oku')==='1'?params.get('ayet'):null),
  trail:history.state?.atlasTrail || []
 };
 const ayet=params.get('ayet');
 const changedPane=state.pane!==options.pane;
 if(data&&state.surah===target&&state.mode===options.mode&&state.language===options.language&&data.verseIds.includes(ayet)){
  Object.assign(state,options,{focus:ayet,page:0});
  selectEdge(options.edge);
  render();
  if(changedPane)showSection(main.querySelector('#study-title'));
  if(params.get('oku')==='1')showSection(main.querySelector('#study-reading'),{block:'nearest'});
  return;
 }
 const loaded=await loadSurah(target,ayet,options);
 if(loaded&&params.get('oku')==='1')showSection(main.querySelector('#study-reading'),{block:'nearest'});
}
document.querySelector('.skip-link').addEventListener('click',event=>{
 event.preventDefault();
 showSection(main);
});
window.addEventListener('hashchange',()=>{if(manifest)void restoreSelection();});
async function init(){
 try{
  manifest=await fetchData('/data/surah-progress.json','Sûre ilerleme kaydı yüklenemedi.');
  await restoreSelection();
 }catch(error){
  pendingRetry=init;
  main.innerHTML=`<div class="loading"><h1>Sûre atlası açılamadı</h1><p role="alert">${h(error.message)}</p><button data-action="retry">Tekrar dene</button></div>`;
 }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
await init();
