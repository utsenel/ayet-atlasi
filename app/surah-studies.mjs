import {createVerseReader} from './verse-reader.mjs';
import {hydrateSurahStudy} from './domain/surah-transport.mjs';
const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cut=(text,n=145)=>String(text||'').length>n?String(text).slice(0,n-1)+'…':String(text||'');
const types={narrative_resolved_by:'Anlatının açıklanması',explained_by:'Açıklama',specified_by:'Kapsamı ayrıntılandırma',conditioned_by:'Şart ve kapsam',illustrated_by:'Somut örnek',supported_by:'Gerekçe',complemented_by:'Tamamlayıcı okuma',contrasted_with:'Farkları karşılaştırma',principle_applied_by:'İlke ve uygulama',reformulated_by:'Farklı ifadeyle aynı yargı',cause_to_consequence:'Sebep ve sonuç',means_to_goal:'Araç ve amaç'};
const initial=new URLSearchParams(location.hash.slice(1));
const state={surah:Number(initial.get('sure'))||1,focus:initial.get('ayet')||null,mode:initial.get('katman')==='analytical'?'analytical':'meaning',language:initial.get('dil')==='1',view:'graph',edge:null,page:0,trail:[],query:'',notice:''};
let data,downloadData,verses,props,notes,manifest,loadToken=0,linguisticPromise,sharedPromise,reader,allVerseMap;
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
const type=r=>state.mode==='meaning'?(types[r.type]||r.type):r.typeLabelTr;
const sourceUrl=id=>{const [sure,ayet]=id.split(':');return `https://kuran.diyanet.gov.tr/kuran?sure=${sure}&ayet=${ayet}&mode=tefsir`;};
function sourceLink(url,text){try{const u=new URL(url);if(u.protocol!=='https:'&&u.protocol!=='http:')return '';return `<a href="${h(u.href)}" target="_blank" rel="noopener noreferrer">${h(text)}</a>`;}catch{return '';}}
function allRelations(){return state.mode==='meaning'?data.relations:[...data.analytical.relations,...(state.language?data.analytical.linguisticRelations:[])];}
function relations(){return allRelations().filter(r=>r.fromVerseId===state.focus||r.toVerseId===state.focus);}
function grouped(){const map=new Map();for(const r of relations()){const id=other(r);if(id===state.focus)continue;if(!map.has(id))map.set(id,[]);map.get(id).push(r);}return [...map].map(([id,edges])=>({id,edges}));}
function selectEdge(id){state.edge=id;const at=grouped().findIndex(g=>g.edges.some(r=>r.id===id));if(at>=0)state.page=Math.floor(at/perPage());}
function selected(){const rs=relations();return rs.find(r=>r.id===state.edge)||rs.find(r=>other(r)!==state.focus)||rs[0];}
async function focus(id){
 if(!/^\d+:\d+$/.test(id))return;
 const surahId=Number(id.split(':')[0]);
 if(state.focus!==id)state.trail=[...state.trail,{surah:state.surah,focus:state.focus}].slice(-20);
 if(surahId!==state.surah){await loadSurah(surahId,id);return;}
 if(!verses.has(id))return;state.focus=id;state.edge=null;state.page=0;render();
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
async function loadSurah(id,verseId=null){
 const record=manifest.surahs.find(s=>s.id===Number(id));if(!record)return;
 const token=++loadToken;
 document.querySelector('#study-main').setAttribute('aria-busy','true');
 try{
  const response=await fetch(record.dataUrl);if(!response.ok)throw Error('Sûre verisi yüklenemedi.');const packed=await response.json();
  const next=packed.transport?hydrateSurahStudy(packed,...await sharedData()):packed;
  if(token!==loadToken)return;
  const original=structuredClone(next);
  if(state.language){try{await ensureLanguage(next);}catch(error){state.language=false;state.notice=error.message;}}
  if(token!==loadToken)return;
  data=next;downloadData=original;state.surah=record.id;verses=new Map(data.verses.map(v=>[v.id,v]));props=new Map(data.propositions.map(p=>[p.id,p]));notes=new Map(data.analytical.verseNotes.map(n=>[n.verseId,n]));
  state.focus=data.verseIds.includes(verseId)?verseId:record.defaultVerseId;state.edge=null;state.page=0;
  document.title=`${record.name} · Sûre Atlası`;render();
 }catch(error){if(token===loadToken)document.querySelector('#study-main').innerHTML=`<div class="loading"><h1>Sûre açılamadı</h1><p>${h(error.message)}</p><a href="/sureler.html">Yeniden aç</a></div>`;}
 finally{if(token===loadToken)document.querySelector('#study-main').removeAttribute('aria-busy');}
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
 return `<section class="endpoint"><div class="endpoint-head"><strong>${h(label(id))}</strong><span>${h(id)}</span><button class="endpoint-read" data-action="read" data-id="${h(id)}">Meali oku</button></div>${p?`<p>${h(p.statementTr)}</p>`:''}${review?.clauseCoverage==='partial'?`<p class="scope"><strong>Açık kapsam notu:</strong> ${h((review.unresolvedTr||[]).join(' '))}</p>`:''}${evidence(e)}${p?`<ul class="facets">${facetList(p)}</ul><details><summary>Önermenin kapsamı</summary><p>${h(p.scopeTr)}</p>${roleNotes(p)}${(p.interpretationNotesTr||[]).map(n=>`<p>${h(n)}</p>`).join('')}</details>`:''}</section>`;
}
function detail(){
 const r=selected();
 if(!r)return `<aside class="detail"><h2>${state.mode==='meaning'?'Gerekçeli anlam bağı henüz yok':'Editoryal yapı bağı henüz yok'}</h2><p>${state.mode==='meaning'?'Ayetin Arapça metnini ve varsa anlam önermelerini aşağıdan açabilirsin. Sûre incelemesi ilerledikçe bağlantılar eklenecek.':'Arapça dil anotasyonlarını görmek için “Dil verilerini de göster” seçeneğini açabilirsin.'}</p><button data-action="context">Ayet ve önermelerini aç</button></aside>`;
 const target=other(r),siblings=relations().filter(e=>other(e)===target);
 const sources=[...new Set([...(r.sourceUrls||[]),sourceUrl(r.fromVerseId),sourceUrl(r.toVerseId)])];
 return `<aside class="detail" id="edge-detail" tabindex="-1"><div class="detail-kicker">${state.mode==='meaning'?(r.status==='source_attributed'?'TEFSİR ATFIYLA DESTEKLENEN ANLAM BAĞI':'ANLAM BAĞLANTISI'):r.origin==='linguistic_annotation'?'DİL VERİSİ · ANLAM ONAYI DEĞİL':'EDİTORYAL YAPI İNCELEMESİ'}</div><h2>${h(label(r.fromVerseId))} <span class="detail-pair">/ ${h(label(r.toVerseId))}</span></h2><span class="relation-label">${h(type(r))}</span>${siblings.length>1?`<div class="sibling-list" aria-label="Aynı ayetler arasındaki farklı bağlantılar">${siblings.map((e,i)=>`<button data-action="edge" data-id="${h(e.id)}" class="${e.id===r.id?'active':''}" aria-pressed="${e.id===r.id}">${i+1}. ${h(state.mode==='meaning'?types[e.type]||e.type:e.typeLabelTr)}</button>`).join('')}</div>`:''}<div class="why"><h3>Neden bağlantılı?</h3><p>${h(r.bridgeTr)}</p></div>${endpoint(r,'from')}${endpoint(r,'to')}<div class="gain"><h3>Birlikte ne açıklıyor?</h3><p>${h(r.contributionTr)}</p></div><div class="difference"><h3>Nerede ayrılıyorlar?</h3><p>${h(r.differenceTr)}</p><p class="scope">${h(r.scopeTr)}</p></div>${r.sourceSummaryTr?`<p class="source-note">${h(r.sourceSummaryTr)}</p>`:''}<details class="sources"><summary>Kaynak ve kayıt bilgisi</summary><p>${state.mode==='meaning'?(r.status==='source_attributed'?'Tefsirde bu ayetler arasında kaynak atfı kayıtlıdır; önerme sınırları ve ilişki türü editoryal modellemedir.':'Arapça önermeler arasında gerekçeli editoryal ilişki.'):r.origin==='linguistic_annotation'?'Kaynak veya kural tabanlı Arapça dil anotasyonu. Bağımsız anlam ilişkisi olarak onaylanmamıştır.':'Arapça ibarelerden hazırlanmış editoryal yapı karşılaştırması.'} İlmî heyet onayı değildir.</p>${r.sourceAttribution?.locator?`<p>${h(r.sourceAttribution.locator)}</p>`:''}${r.sourceAttribution?.verification==='indexed_primary_page_checked'?'<p>Atıf, birincil kaynağın arama dizinindeki metni üzerinden kontrol edilmiştir.</p>':''}<div>${sources.map((url,i)=>sourceLink(url,`Kaynak ${i+1}`)).join('')}</div><p class="record-id">Kayıt: ${h(r.id)}</p></details><div class="detail-actions">${target!==state.focus?`<button class="primary" data-action="focus" data-id="${h(target)}">${h(label(target))} ile devam et</button>`:''}<a class="button" href="/arastirma.html#atlas?ayet=${encodeURIComponent(target)}">Genel haritada aç</a></div></aside>`;
}
function nodeText(group){const r=group.edges[0],p=props.get(r.fromVerseId===group.id?r.fromPropositionId:r.toPropositionId);return state.mode==='meaning'?p?.statementTr||r.bridgeTr:r.bridgeTr;}
function graph(){
 const groups=grouped(),pageSize=perPage(),pages=Math.max(1,Math.ceil(groups.length/pageSize));state.page=Math.min(state.page,pages-1);
 const visible=groups.slice(state.page*pageSize,(state.page+1)*pageSize),chosen=selected();
 const positions=small()?[[25,18],[75,18],[25,82],[75,82]]:[[23,16],[77,16],[16,50],[84,50],[23,84],[77,84]];
 const self=relations().filter(r=>other(r)===state.focus);
 const paths=visible.map((g,i)=>{const [x,y]=positions[i],r=g.edges.find(e=>e.id===chosen?.id)||g.edges[0],active=g.edges.some(e=>e.id===chosen?.id),points=r.fromVerseId===state.focus?[50,50,x,y]:[x,y,50,50];return `<g class="graph-edge ${active?'selected':''}" data-action="edge" data-id="${h(r.id)}" role="button" tabindex="0" aria-label="${h(label(g.id))}: ${h(type(r))}"><title>${h(type(r))}: ${h(r.bridgeTr)}</title><line class="edge-hit" x1="${points[0]}" y1="${points[1]}" x2="${points[2]}" y2="${points[3]}"></line><line class="edge-line" x1="${points[0]}" y1="${points[1]}" x2="${points[2]}" y2="${points[3]}" marker-end="url(#end-arrow)"></line></g>`;}).join('');
 return `<section class="graph-panel ${state.mode}"><div class="graph-toolbar"><span><strong>${h(label(state.focus))}</strong> · ${groups.length} bağlantılı ayet</span><button data-action="back" ${state.trail.length?'':'disabled'}>Önceki ayet</button></div><div class="network" aria-label="${h(label(state.focus))} için ${state.mode==='meaning'?'anlam':'analitik'} graf"><svg class="graph-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="false"><defs><marker id="end-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5" fill="currentColor"></path></marker></defs>${paths}</svg><button class="graph-center" data-action="read" data-id="${h(state.focus)}"><span>İNCELENEN AYET</span><strong>${h(label(state.focus))}</strong><small>${h(title(state.focus))}</small><em>Meali aç ↗</em></button>${visible.map((g,i)=>{const [x,y]=positions[i],active=g.edges.some(e=>e.id===chosen?.id);return `<button class="graph-node ${active?'selected':''}" style="left:${x}%;top:${y}%" data-action="edge" data-id="${h(g.edges[0].id)}" aria-pressed="${active}"><strong>${h(label(g.id))}</strong><span>${h(cut(nodeText(g),small()?88:100))}</span><small>${g.edges.length>1?g.edges.length+' ayrı bağlantı':h(type(g.edges[0]))}</small></button>`;}).join('')}${!visible.length?'<p class="network-empty">Bu katmanda gerekçeli bağlantı henüz yok.</p>':''}</div><div class="graph-footer"><p>Düğüme dokun: meali oku, ilişkiyi gör, o ayetten devam et.</p>${pages>1?`<div class="pagination"><button data-action="page" data-delta="-1" aria-label="Önceki bağlantılar" ${state.page===0?'disabled':''}>Önceki</button><span>${state.page+1} / ${pages}</span><button data-action="page" data-delta="1" aria-label="Sonraki bağlantılar" ${state.page>=pages-1?'disabled':''}>Sonraki</button></div>`:''}</div>${self.length?`<div class="self-edges"><span>AYETİN KENDİ İÇİNDE</span>${self.map(r=>`<button data-action="edge" data-id="${h(r.id)}" class="${r.id===chosen?.id?'active':''}">${h(r.typeLabelTr)}</button>`).join('')}</div>`:''}</section>`;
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
function list(){return `<section class="relation-table"><h2>${h(label(state.focus))} için bütün bağlantılar</h2>${relations().map(r=>`<button data-action="edge" data-id="${h(r.id)}" class="list-edge ${selected()?.id===r.id?'active':''}"><span>${h(label(r.fromVerseId))} / ${h(label(r.toVerseId))}</span><strong>${h(type(r))}</strong><p>${h(r.bridgeTr)}</p></button>`).join('')}</section>`;}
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
function render(){
 const c=data.metadata.counts,global=manifest.metadata.counts,rs=relations();if(!rs.some(r=>r.id===state.edge))state.edge=(rs.find(r=>other(r)!==state.focus)||rs[0])?.id||null;
 const ayah=Number(state.focus.split(':')[1]),record=data.surah;
 history.replaceState(null,'',`#sure=${state.surah}&ayet=${encodeURIComponent(state.focus)}&katman=${state.mode}${state.language?'&dil=1':''}${state.edge?'&bag='+encodeURIComponent(state.edge):''}`);
 document.querySelector('#study-main').innerHTML=`<section class="study-heading"><div><span class="eyebrow">SÛRE SÛRE KUR’AN İNCELEMESİ</span><h1>${h(record.name)}</h1><p>Özgün Arapçadan anlam ve bağlantı.</p></div><div class="study-counts"><span><strong>${c.meaningRelations}</strong>anlam bağı</span><span><strong>${c.analyticalRelations}</strong>yapı bağı</span><span><strong>${c.externalVerses}</strong>dış ayet</span></div></section>
 <section class="surah-nav" aria-label="Sûre ve ayet seçimi"><label>Sûre<select id="surah-select" aria-label="Sûre seç">${manifest.surahs.map(s=>`<option value="${s.id}" ${s.id===state.surah?'selected':''}>${s.id}. ${h(s.name)}</option>`).join('')}</select></label><label>Ayet<select id="verse-select" aria-label="Ayet seç">${data.verseIds.map(id=>`<option value="${h(id)}" ${id===state.focus?'selected':''}>${h(id.split(':')[1])}. ayet</option>`).join('')}</select></label><button data-action="step" data-delta="-1" aria-label="Önceki sıra ayeti" ${ayah<=1?'disabled':''}>Önceki</button><button data-action="step" data-delta="1" aria-label="Sonraki sıra ayeti" ${ayah>=record.verseCount?'disabled':''}>Sonraki</button></section>
 <section class="surah-progress-line"><div><strong>${c.editorialVerses} / ${c.verses}</strong> ayette ilk inceleme <span>${c.partialVerses?`· ${c.partialVerses} kapsam notu açık`:''}</span></div><button data-action="catalog">114 sûrenin ilerlemesi</button><progress value="${c.editorialVerses}" max="${c.verses}" aria-label="Bu sûrenin ilk inceleme ilerlemesi"></progress></section>
 <section class="mode-toolbar"><div class="mode-tabs" role="group" aria-label="Graf katmanı"><button data-action="mode" data-id="meaning" class="${state.mode==='meaning'?'active':''}" aria-pressed="${state.mode==='meaning'}">Anlam grafı</button><button data-action="mode" data-id="analytical" class="${state.mode==='analytical'?'active':''}" aria-pressed="${state.mode==='analytical'}">Analitik graf</button></div><button class="view-toggle" data-action="view">${state.view==='graph'?'Liste görünümü':'Graf görünümü'}</button></section>
 <p class="layer-caption">${state.mode==='meaning'?'Bir ayetin yargısı diğer ayetle nasıl açıklanıyor, sınırlanıyor veya karşılaştırılıyor?':'Şart, istisna, söyleyen ve ifade yapısı. Her bağlantının kapsamı ayrıca gösterilir.'}</p>${state.mode==='analytical'?`<label class="language-toggle"><input type="checkbox" id="language-toggle" ${state.language?'checked':''}>Dil verilerini de göster <span>${c.linguisticRelations} anotasyon · anlam onayı değildir</span></label>`:''}
 ${state.notice?`<p class="scope" role="alert">${h(state.notice)}</p>`:''}${journey()}<div class="study-workspace">${state.view==='graph'?graph():list()}${detail()}</div>${context()}${openScopeNotes()}
 ${data.analytical.guardrails.length?`<details class="guardrails"><summary>Bu sûrede korunan önemli ayrımlar</summary><div class="guard-grid">${data.analytical.guardrails.map(g=>`<article><h3>${h(g.titleTr)}</h3><p>${h(g.detailTr)}</p><span>${h(g.verseIds.join(' · '))}</span></article>`).join('')}</div></details>`:''}
 <details class="catalog-panel" id="surah-catalog"><summary>Bütün Kur’an’da ilerleme · ${global.editorialVerses} / ${global.verses} ayet</summary><div class="global-metrics"><span><strong>${global.firstPassSurahs} / 114</strong>ilk incelemesi hazır sûre</span><span><strong>${global.meaningCoveredVerses}</strong>anlam önermesi bulunan ayet</span><span><strong>${global.meaningRelations}</strong>gerekçeli anlam bağı</span></div><p>Dil analizi 6.236 ayeti kapsar. İlk editoryal inceleme, anlam önermesi bulunması ve bağımsız uzman onayı ayrı aşamalardır. Bağımsız uzman onayı henüz yoktur.</p><p>${manifest.nextWork?`Sıradaki çalışma: <strong>${h(manifest.nextWork.surahName)} ${h(manifest.nextWork.verseId.split(':')[1])}</strong>.`:'Sûrelerin ilk inceleme kayıtları hazır; sonraki tur kaynak ve kapsam kontrolüdür.'}</p><label class="catalog-search">Sûre ara<input id="surah-search" type="search" placeholder="Sûre adı veya numarası" value="${h(state.query)}"></label><div class="surah-grid" id="surah-grid">${catalogCards()}</div></details>
 <details class="source-checks"><summary>Bu sûrenin kaynak kontrolleri · ${data.sourceChecks.length} kayıt</summary>${data.sourceChecks.map(c=>`<article><strong>${h(c.verseIds.join(" · "))}</strong><p>${h(c.noteTr)}</p><small>${c.verification==="indexed_primary_page_checked"?"Arama dizinindeki birincil kaynak metni kontrol edildi":"Birincil kaynak metni kontrol edildi"}</small>${sourceLink(c.url,"İncelenen kaynak sayfasını aç")}</article>`).join("")||"<p>Bu sûre için kaynak kontrol kaydı henüz eklenmedi.</p>"}</details>
 <footer class="study-footer"><div><strong>Gerekçesi açık, sürümlü inceleme</strong><p>İlişkiler özgün Arapça ibarelere bağlı editoryal modellerdir. Açık kapsam notları tamamlanmış sayılmaz. Her yeni sûre turu aynı grafa eklenir.</p></div><div class="exports"><button class="button" data-action="download-json">Bu sûreyi JSON indir</button><a class="button" href="/data/surah-meaning.ttl" download="Ayet_Atlasi_Anlam_Grafi.ttl">Anlam grafını RDF indir</a><a class="button" href="/">Sûreler arası graf</a><a class="button" href="/nisa-orneklem.html">Nisâ örneklemi</a></div><small>Anlam sürümü ${h(data.metadata.meaningSnapshotId)} · ${global.editorialVerses} ayet ilk inceleme · ${global.partialVerses} kapsam notu açık</small></footer>`;
}
document.addEventListener('click',async event=>{
 const el=event.target.closest('[data-action]');if(!el)return;const a=el.dataset.action,id=el.dataset.id;
 if(a==='download-json'){const url=URL.createObjectURL(new Blob([JSON.stringify(downloadData,null,2)+'\n'],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`Sure_${data.surah.id}_Ontoloji.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 else if(a==='focus'){const continuing=Boolean(el.closest('.detail-actions'));await focus(id);if(continuing)requestAnimationFrame(()=>document.querySelector('.graph-panel,.relation-table')?.scrollIntoView({behavior:'smooth',block:'start'}));announce(`${label(id)} bağlantıları açıldı.`);}
 else if(a==='edge'){selectEdge(id);const r=relations().find(r=>r.id===id);render();(document.querySelector('.graph-node.selected')||document.querySelector('.graph-center'))?.focus({preventScroll:true});if(r){await reader.open(other(r),{...r,layer:state.mode,typeLabelTr:type(r)});}announce('Ayetin meali ve bağlantı gerekçesi açıldı.');}
 else if(a==='read'){await reader.open(id||state.focus);}
 else if(a==='trail'){await focus(id);}
 else if(a==='mode'){state.mode=id;state.edge=null;state.page=0;render();}
 else if(a==='view'){state.view=state.view==='graph'?'list':'graph';render();}
 else if(a==='page'){state.page=Math.max(0,state.page+Number(el.dataset.delta));state.edge=grouped()[state.page*perPage()]?.edges[0]?.id||state.edge;render();}
 else if(a==='back'&&state.trail.length){const previous=state.trail.pop();await loadSurah(previous.surah,previous.focus);}
 else if(a==='step'){await focus(`${state.surah}:${Number(state.focus.split(':')[1])+Number(el.dataset.delta)}`);}
 else if(a==='surah'){await loadSurah(Number(id));document.querySelector('#study-main')?.scrollIntoView({behavior:'smooth'});}
 else if(a==='catalog'){const d=document.querySelector('#surah-catalog');d.open=true;d.scrollIntoView({behavior:'smooth'});}
 else if(a==='review-verse'){await focus(id);const d=document.querySelector('#verse-context details');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});}}
 else if(a==='context'){const d=document.querySelector('#verse-context details');d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});}
});
document.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)&&event.target.matches('svg [data-action]')){event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
matchMedia('(max-width:760px)').addEventListener('change',()=>{if(data){selectEdge(state.edge);render();}});
document.addEventListener('change',async event=>{
 if(event.target.id==='surah-select')await loadSurah(Number(event.target.value));
 else if(event.target.id==='verse-select')await focus(event.target.value);
 else if(event.target.id==='language-toggle'){
  state.notice='';const target=data;
  if(event.target.checked){document.querySelector('#study-main').setAttribute('aria-busy','true');try{await ensureLanguage(target);if(data!==target)return;state.language=true;verses=new Map(data.verses.map(v=>[v.id,v]));}catch(error){state.language=false;state.notice=error.message;}finally{document.querySelector('#study-main').removeAttribute('aria-busy');}}
  else state.language=false;state.edge=null;state.page=0;render();
 }
});
document.addEventListener('input',event=>{if(event.target.id==='surah-search'){state.query=event.target.value;document.querySelector('#surah-grid').innerHTML=catalogCards();}});
window.addEventListener('hashchange',async()=>{const p=new URLSearchParams(location.hash.slice(1));if(!manifest||!['sure','ayet','katman','dil'].some(k=>p.has(k)))return;state.mode=p.get('katman')==='analytical'?'analytical':'meaning';state.language=p.get('dil')==='1';const id=Number(p.get('sure'))||1;await loadSurah(manifest.surahs.some(s=>s.id===id)?id:1,p.get('ayet'));const edge=p.get('bag');if(edge&&relations().some(r=>r.id===edge)){selectEdge(edge);render();}});
try{const response=await fetch('/data/surah-progress.json');if(!response.ok)throw Error('Sûre ilerleme kaydı yüklenemedi.');manifest=await response.json();
 reader=createVerseReader({surahs:manifest.surahs,label:id=>{const [sid,aid]=id.split(':').map(Number);return (manifest.surahs.find(s=>s.id===sid)?.name||sid)+' '+aid;},getVerse:async id=>{if(verses?.has(id))return verses.get(id);if(!allVerseMap){const [corpus]=await sharedData();allVerseMap=new Map(corpus.verses.map(v=>[v.id,v]));}return allVerseMap.get(id);},onExplore:async(id,r)=>{await focus(id);if(r&&relations().some(x=>x.id===r.id)){selectEdge(r.id);render();}document.querySelector('.graph-panel,.relation-table')?.scrollIntoView({behavior:'smooth',block:'start'});}});
 if(!manifest.surahs.some(s=>s.id===state.surah))state.surah=1;await loadSurah(state.surah,state.focus);
 const incoming=initial.get('bag');if(incoming&&relations().some(r=>r.id===incoming)){selectEdge(incoming);render();}
 if(initial.get('oku')==='1')await reader.open(state.focus);
}catch(error){document.querySelector('#study-main').innerHTML=`<div class="loading"><h1>Sûre atlası açılamadı</h1><p>${h(error.message)}</p><a href="/sureler.html">Yeniden aç</a></div>`;}
