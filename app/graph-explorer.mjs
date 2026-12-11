// Presentation only: every line is an existing relation in the atlas.
const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = value => Number(value || 0).toLocaleString('tr-TR');
const layers = [['all','Öne çıkan bağlar'],['meaning','Anlam ilişkileri'],['tafsir','Tefsir atıfları'],['analytical','Dil analizi'],['context','Okuma bağlamı']];

export const GRAPH_STARTS = [
  {id:'49:6',title:'Haber ve güven',question:'Duyduğumuz bir habere nasıl yaklaşmalı?'},
  {id:'12:4',title:'Bir rüyanın izi',question:'Yûsuf’un rüyası nerede açıklanıyor?'},
  {id:'18:71',title:'Olayın ardındaki gerekçe',question:'Gemiye neden zarar verildi?'},
  {id:'5:8',title:'Duygular ve adalet',question:'Öfke, adaleti nasıl etkiler?'}
];

function positions(count, mobile) {
  if (mobile) {
    if (count === 1) return [{x:50,y:85}];
    if (count === 2) return [{x:24,y:15},{x:76,y:85}];
    if (count === 3) return [{x:24,y:15},{x:76,y:15},{x:50,y:85}];
    return [{x:24,y:15},{x:76,y:15},{x:24,y:85},{x:76,y:85}];
  }
  if (count === 1) return [{x:82,y:50}];
  if (count === 2) return [{x:18,y:35},{x:82,y:65}];
  if (count <= 4) return [{x:18,y:25},{x:82,y:25},{x:18,y:75},{x:82,y:75}].slice(0,count);
  return [{x:18,y:20},{x:82,y:20},{x:18,y:50},{x:82,y:50},{x:18,y:80},{x:82,y:80}].slice(0,count);
}

function targetProposition(card, focus) {
  return card.fromProposition?.verseId === focus ? card.toProposition : card.fromProposition;
}

function statusText(card) {
  return card.layer === 'meaning'
    ? card.sourceAttribution ? 'Kaynak atfı var · editoryal model' : 'Editoryal anlam taslağı'
    : card.statusLabelTr || card.layerLabelTr || 'Kayıtlı ilişki';
}

function starts(focus) {
  return `<a class="gx-study-link" href="/sureler.html"><strong>Sûre sûre Kur’an atlası</strong><span>114 sûrenin anlam graflarını ve inceleme ilerlemesini aç</span></a><div class="gx-starts" aria-label="Keşfe başla">${GRAPH_STARTS.map(item=>`<button class="gx-start ${item.id===focus?'active':''}" data-action="atlas-graph-start" data-id="${h(item.id)}" aria-pressed="${item.id===focus}"><strong>${h(item.title)}</strong><span>${h(item.question)}</span></button>`).join('')}</div>`;
}

function preview(info, selected, options) {
  const {icon,open,selectedDetail,verseLabel} = options;
  const close = `<button class="gx-inspector-close icon-button" data-action="atlas-graph-close" aria-label="Ayet önizlemesini kapat">${icon('close')}</button>`;
  if (!selected) {
    const props = info.meaning?.propositions || [];
    return `<aside id="atlas-map-detail" tabindex="-1" class="gx-inspector ${open?'is-open':''}" aria-label="Ayet önizlemesi"><div class="gx-inspector-top"><span class="atlas-mini-heading">MERKEZDEKİ AYET</span>${close}</div><h3>${h(info.labelTr)}</h3><p class="gx-inspector-pair">${h(info.id)} · ${fmt(info.related.length)} seçili bağlantı</p>${props.length?`<p class="gx-inspector-statement">${h(props[0].statementTr)}</p>`:`<p class="gx-inspector-statement">${h(info.verse.translation)}</p><p class="atlas-hint">Meal: Ali Özek ve heyet · QuranEnc</p>`}<div class="gx-gain"><h4>Buradan nereye gidebilirsin?</h4><p>${info.related.length?'Bir ayete dokun. Bu ayetle hangi anlam üzerinden bağlandığını gör; sonra keşfe oradan devam et.':'Bu katmanda kayıtlı bağlantı henüz yok. Ayeti bağlamıyla okuyabilir veya dil bulgularını inceleyebilirsin.'}</p></div><div class="gx-inspector-actions"><button class="button primary" data-action="atlas-focus" data-id="${h(info.id)}">Ayeti oku</button><button class="button" data-action="atlas-context">Öncesi ve sonrasıyla oku</button></div><details class="gx-scope"><summary>Arapça aslı ve meal</summary><p class="arabic gx-arabic" dir="rtl" lang="ar">${h(info.verse.arabic)}</p><p>${h(info.verse.translation)}</p><span class="atlas-hint">Meal: Ali Özek ve heyet · QuranEnc</span></details></aside>`;
  }
  const p = targetProposition(selected, info.id);
  const detail = selectedDetail || selected;
  const other = selected.id;
  return `<aside id="atlas-map-detail" tabindex="-1" class="gx-inspector is-open" aria-label="Bağlantı önizlemesi"><div class="gx-inspector-top"><span class="atlas-tag ${h(selected.layer)}">${h(selected.typeLabelTr)}</span>${close}</div><h3>${h(selected.labelTr)}</h3><p class="gx-inspector-pair">${h(verseLabel(info.id))} ile bağlantısı</p><p class="gx-inspector-statement">${h(p?.statementTr || selected.verse?.translation || selected.whyTr)}</p>${!p&&selected.verse?.translation?'<p class="atlas-hint">Meal: Ali Özek ve heyet · QuranEnc</p>':''}<div class="gx-gain"><h4>Birlikte ne açıklıyor?</h4><p>${h(selected.contributionTr || selected.whyTr)}</p></div><p class="atlas-hint gx-provenance">${h(statusText(selected))}</p>${detail.interpretiveDisagreement?.present?'<p class="gx-disagreement">Bu bağlantıda yorum farkı var.</p>':''}<div class="gx-inspector-actions"><button class="button primary" data-action="atlas-graph-center" data-id="${h(other)}">Bu ayetten devam et</button><button class="button" data-action="atlas-relation" data-id="${h(selected.relationId)}">Gerekçe ve Arapça dayanak</button>${selected.layer==='meaning'&&selected.relationIds?.length>1?`<button class="text-link" data-action="atlas-pair-relations" data-id="${h(other)}">${fmt(selected.relationIds.length)} ayrı anlam yönünü incele</button>`:''}</div><details class="gx-scope"><summary>İki ayetin farkı ve ilişkinin sınırı</summary><p>${h(selected.differenceTr)}</p>${detail.scopeNoteTr||detail.scopeTr?`<p>${h(detail.scopeNoteTr || detail.scopeTr)}</p>`:''}</details></aside>`;
}

export function renderGraphExplorer(info, options) {
  const {state,icon,verseLabel,mobile=false} = options;
  const pageSize = mobile ? 4 : 6;
  const pageCount = Math.max(1, Math.ceil(info.related.length/pageSize));
  const page = Math.min(pageCount-1, Math.max(0,state.mapPage || 0));
  const cards = info.related.slice(page*pageSize,(page+1)*pageSize);
  const selected = info.related.find(c=>c.relationId===state.mapPreview) || null;
  const coords = positions(cards.length,mobile);
  const focusProp = info.meaning?.propositions?.[0];
  const centerGist = focusProp?.statementTr || 'Ayetin Arapça aslını ve mealini aç';
  const wires = cards.map((card,i)=>{
    const point=coords[i],x=point.x*10,y=point.y*10;
    const d=`M 500 500 C ${500+(x-500)*0.4} 500, ${x} ${500+(y-500)*0.5}, ${x} ${y}`;
    return `<g class="${h(card.layer)} ${card.relationId===selected?.relationId?'active':''}"><path class="gx-wire" d="${d}"/><path class="gx-wire-hit" d="${d}" data-action="atlas-graph-preview" data-id="${h(card.relationId)}"><title>${h(card.labelTr+' · '+card.typeLabelTr)}</title></path></g>`;
  }).join('');
  const nodes = cards.map((card,i)=>{
    const p=coords[i], gist=targetProposition(card,info.id)?.statementTr || card.whyTr;
    return `<button class="gx-node ${h(card.layer)} ${card.relationId===selected?.relationId?'active':''}" style="left:${p.x}%;top:${p.y}%" data-action="atlas-graph-preview" data-id="${h(card.relationId)}" aria-label="${h(card.labelTr+' bağlantısını incele')}" aria-pressed="${card.relationId===selected?.relationId}" title="${h(gist)}"><span class="gx-node-ref">${h(card.id)}</span><strong>${h(card.labelTr)}</strong><span class="gx-node-gist">${h(gist)}</span>${card.relationIds?.length>1?`<span class="gx-node-count">${fmt(card.relationIds.length)} yön</span>`:''}</button>`;
  }).join('');
  const trail=(state.mapTrail||[info.id]);
  const history=trail.length>1?`<nav class="gx-history" aria-label="Keşif geçmişi"><span>Keşif geçmişi</span>${trail.slice(-5).map((id,i)=>`<button data-action="atlas-graph-trail" data-step="${Math.max(0,trail.length-5)+i}" ${Math.max(0,trail.length-5)+i===trail.length-1?'aria-current="location"':''}>${h(verseLabel(id))}</button>`).join('')}</nav>`:'';
  const canvas = cards.length?`<svg class="gx-wires" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${wires}</svg>${nodes}`:'';
  return `${starts(info.id)}<section class="gx-workspace panel ${state.mapExpanded?'gx-expanded':''}" aria-label="Ayet bağlantılarını keşfet"><div class="gx-toolbar"><div class="gx-focus-label"><span class="atlas-mini-heading">BAĞLANTILARIN İZİNİ SÜR</span><h2>${h(info.labelTr)}</h2></div><div class="gx-toolbar-actions">${trail.length>1?'<button class="button small-button" data-action="atlas-graph-back">Bir adım geri</button>':''}<button class="button small-button" data-action="atlas-graph-picker">${icon('search')} Ayet seç</button><button class="icon-button" data-action="atlas-graph-expand" aria-label="${state.mapExpanded?'Haritayı normal boyuta getir':'Haritayı genişlet'}" aria-pressed="${Boolean(state.mapExpanded)}">${icon('expand')}</button></div></div>${history}<div class="gx-body"><div class="gx-map-area"><div class="gx-filter"><label for="atlas-graph-layer">Bağlantılar</label><select id="atlas-graph-layer">${layers.map(([value,label])=>`<option value="${value}" ${state.layer===value?'selected':''}>${label}</option>`).join('')}</select><button class="text-link" data-action="atlas-method">Nasıl kuruldu?</button></div><div class="gx-space ${state.mapZoom>1?'is-zoomed':''}"><div class="gx-canvas" style="transform:translate(${state.mapX||0}px,${state.mapY||0}px) scale(${state.mapZoom||1})">${canvas}<button class="gx-node gx-center" style="left:50%;top:${cards.length?50:28}%" data-action="atlas-graph-root" aria-label="${h(info.labelTr+' ayetini incele')}"><span class="gx-center-kicker">MERKEZDEKİ AYET · ${h(info.id)}</span><strong>${h(info.labelTr)}</strong><span class="gx-center-gist">${h(centerGist)}</span></button>${!cards.length?`<div class="gx-empty"><h3>Bu katmanda henüz bağlantı yok.</h3><p>${h(info.relationNoticeTr)}</p><button class="button" data-action="atlas-context">Ayeti bağlamıyla oku</button><button class="text-link" data-action="atlas-analysis">Dil bulgularını incele</button></div>`:''}</div></div><div class="gx-map-tools"><span>${state.mapZoom>1?'Haritayı sürükleyerek gezinebilirsin.':'Bir ayete dokun, bağlantısının anlamını keşfet.'}</span><div class="gx-zoom" aria-label="Graf yakınlığı"><button class="icon-button" data-action="atlas-graph-zoom" data-delta="-1" aria-label="Grafı uzaklaştır" ${(state.mapZoom||1)<=0.8?'disabled':''}>${icon('minus')}</button><span>${Math.round((state.mapZoom||1)*100)}%</span><button class="icon-button" data-action="atlas-graph-zoom" data-delta="1" aria-label="Grafı yakınlaştır" ${(state.mapZoom||1)>=1.6?'disabled':''}>${icon('plus')}</button><button class="icon-button" data-action="atlas-graph-fit" aria-label="Grafı ortala">${icon('refresh')}</button></div></div><div class="gx-map-bottom"><div class="gx-legend"><span><i class="meaning"></i>Anlam bağı</span><span><i class="tafsir"></i>Tefsir atfı</span></div>${cards.length?`<span class="gx-count">${page*pageSize+1}–${page*pageSize+cards.length} / ${fmt(info.related.length)} seçili bağ</span>`:''}${pageCount>1?`<div class="gx-pages"><button class="text-link" data-action="atlas-graph-page" data-delta="-1" ${page===0?'disabled':''}>Öncekiler</button><button class="text-link" data-action="atlas-graph-page" data-delta="1" ${page===pageCount-1?'disabled':''}>Diğer bağlar</button></div>`:''}</div></div>${preview(info,selected,{...options,open:state.mapPreviewOpen,selectedDetail:selected?options.explain(selected.relationId):null})}</div></section><div class="gx-footer"><p>Her çizgi kayıtlı bir ilişki. Ayete dokunarak gerekçesini ve Arapça dayanağını inceleyebilirsin.</p><button class="text-link" data-action="atlas-tab" data-id="routes">Sorularla araştırma rotaları</button></div>`;
}

export function bindGraphGestures(state, redraw) {
  let drag = null;
  function finish(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    drag.space.classList.remove('is-panning');
    drag = null;
  }
  document.addEventListener('pointerdown',event=>{
    const space=event.target.closest?.('.gx-space');
    if (!space || (state.mapZoom||1)<=1 || event.button!==0 || event.target.closest('button,[data-action]')) return;
    drag={pointer:event.pointerId,space,canvas:space.querySelector('.gx-canvas'),x:event.clientX,y:event.clientY,baseX:state.mapX||0,baseY:state.mapY||0};
    space.setPointerCapture(event.pointerId);
    space.classList.add('is-panning');
  });
  document.addEventListener('pointermove',event=>{
    if (!drag || event.pointerId!==drag.pointer) return;
    const maxX=drag.space.clientWidth*(state.mapZoom-1)/2,maxY=drag.space.clientHeight*(state.mapZoom-1)/2;
    state.mapX=Math.max(-maxX,Math.min(maxX,drag.baseX+event.clientX-drag.x));
    state.mapY=Math.max(-maxY,Math.min(maxY,drag.baseY+event.clientY-drag.y));
    drag.canvas.style.transform=`translate(${state.mapX}px,${state.mapY}px) scale(${state.mapZoom})`;
  });
  document.addEventListener('pointerup',finish);
  document.addEventListener('pointercancel',finish);
  window.matchMedia('(max-width:760px)').addEventListener('change',()=>{
    if (!document.querySelector('.gx-space')) return;
    state.mapPage=0;state.mapX=0;state.mapY=0;state.mapZoom=1;redraw();
  });
}
