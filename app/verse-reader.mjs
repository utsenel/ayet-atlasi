const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createVerseReader({getVerse, label, surahs, onExplore}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'verse-reader';
  dialog.setAttribute('aria-labelledby','reader-title');
  document.body.append(dialog);
  let current, relation, token=0, textSize=1, returnFocus, oldOverflow='';
  function adjacent(id,delta) {
    let [s,a]=id.split(':').map(Number); a+=delta;
    if(a<1){s--;a=surahs.find(x=>x.id===s)?.verseCount;}
    if(a>surahs.find(x=>x.id===s)?.verseCount){s++;a=1;}
    return s>=1&&s<=114&&a>=1?s+':'+a:null;
  }
  function close(){dialog.close();}
  async function open(id,edge=null) {
    const pending=++token;
    current=id;relation=edge;
    if(!dialog.open){returnFocus=document.activeElement;oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.showModal();}
    dialog.innerHTML='<div class="reader-loading" role="status">Ayet açılıyor…</div>';
    try{
      const verse=await getVerse(id);
      if(pending!==token)return;
      if(!verse)throw Error('Ayet kaydı bulunamadı.');
      const other=edge?(edge.fromVerseId===id?edge.toVerseId:edge.fromVerseId):null;
      const before=adjacent(id,-1),after=adjacent(id,1);
      dialog.innerHTML='<header class="reader-head"><div><span class="eyebrow">GRAFTAN OKU</span><h2 id="reader-title">'+esc(label(id))+'</h2></div><button data-reader-action="close" class="reader-close" aria-label="Ayet penceresini kapat">×</button></header>'+
      '<div class="reader-scroll" style="--reader-size:'+textSize+'"><div class="reader-tools"><span>Arapça ve Türkçe meal</span><div><button data-reader-action="smaller" aria-label="Yazıyı küçült">A−</button><button data-reader-action="larger" aria-label="Yazıyı büyüt">A+</button></div></div>'+
      '<p class="reader-arabic" lang="ar" dir="rtl">'+esc(verse.arabic)+'</p><p class="reader-translation">'+esc(verse.translation)+'</p><p class="reader-attribution">Arapça: Tanzil Uthmani · Meal: Ali Özek ve heyet / QuranEnc</p>'+
      (edge?'<section class="reader-bridge"><span class="reader-layer">'+(edge.layer==='analytical'||edge.origin==='editorial_analysis'||edge.origin==='linguistic_annotation'?'ANALİTİK BAĞLANTI':'ANLAM BAĞLANTISI')+'</span><h3>'+esc(edge.typeLabelTr||'Ayetler arasındaki bağ')+'</h3><p>'+esc(edge.bridgeTr)+'</p><button data-reader-action="other" data-verse="'+esc(other)+'">'+esc(label(other))+' · diğer ayeti oku <span aria-hidden="true">↗</span></button></section>':'')+
      '<nav class="reader-sequence" aria-label="Mushaf sırasıyla oku"><button data-reader-action="previous"'+(!before?' disabled':'')+'>← Önceki ayet</button><button data-reader-action="next"'+(!after?' disabled':'')+'>Sonraki ayet →</button></nav></div>'+
      '<footer class="reader-actions"><button data-reader-action="close">Grafa dön</button><button data-reader-action="explore" class="primary">Bu ayetin bağlantılarını aç <span aria-hidden="true">↗</span></button></footer>';
    }catch(error){if(pending===token)dialog.innerHTML='<header class="reader-head"><h2 id="reader-title">Ayet açılamadı</h2><button data-reader-action="close" aria-label="Kapat">×</button></header><p class="reader-error">'+esc(error.message)+'</p>';}
  }
  dialog.addEventListener('click',async event=>{
    if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();return;}
    const b=event.target.closest('[data-reader-action]');if(!b)return;
    const action=b.dataset.readerAction;
    if(action==='close')close();
    if(action==='other')await open(b.dataset.verse,relation);
    if(action==='previous'||action==='next'){const id=adjacent(current,action==='previous'?-1:1);if(id)await open(id);}
    if(action==='larger'||action==='smaller'){textSize=Math.max(.9,Math.min(1.4,textSize+(action==='larger'?.1:-.1)));dialog.querySelector('.reader-scroll')?.style.setProperty('--reader-size',textSize);}
    if(action==='explore'){const id=current,edge=relation;close();await onExplore(id,edge);}
  });
  dialog.addEventListener('close',()=>{token++;document.body.style.overflow=oldOverflow;returnFocus?.focus?.({preventScroll:true});});
  return {open,close};
}
