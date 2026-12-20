import {fetchData, researchHref, setAtlasSelection, showSection, verseGraphHref, verseReadingHtml} from './graph-ui.mjs';

const content=document.querySelector('#stories-content');
let paths, verses, names;

function render({moveFocus=false}={}) {
  const params=new URLSearchParams(location.hash.slice(1));
  const path=paths.find(item=>item.id===(params.get('rota')||'musa-ates-sahnesi'))||paths[0];
  const requested=Number(params.get('adim'));
  const index=Number.isInteger(requested)?Math.max(0,Math.min(path.steps.length-1,requested-1)):0;
  const step=path.steps[index], verse=verses.get(step.verseId);
  const context={id:verse.id,layer:'meaning'};
  const heading=`${names.get(verse.surah)} ${verse.ayah}`;
  const stepHash=(route,number)=>'#'+new URLSearchParams({rota:route,adim:number});

  content.innerHTML=`
    <div class="story-picker"><label for="story-path">Okuma rotası</label><select id="story-path"></select></div>
    <section class="story-route">
      <h2 id="story-title"></h2>
      <p id="story-question"></p>
      <p id="story-summary"></p>
      <nav aria-label="Okuma adımları"><ol id="story-steps" class="story-steps"></ol></nav>
      <article class="study-reading story-reading" aria-labelledby="story-verse-title">
        <h3 id="story-verse-title" tabindex="-1"></h3>
        <p id="story-why"></p>
        ${verseReadingHtml(verse)}
        <div class="study-reading-actions">
          <a class="button" id="story-graph">Ayet grafı</a><a class="button" id="story-research">Bu ayeti araştır</a>
        </div>
      </article>
      <div class="story-sequence">
        ${index>0?`<a class="button" href="${stepHash(path.id,index)}">Önceki adım</a>`:''}
        ${index<path.steps.length-1?`<a class="button primary-link" href="${stepHash(path.id,index+2)}">Sonraki adım</a>`:''}
      </div>
      <p id="story-note" class="story-intro"></p>
    </section>`;
  const picker=document.querySelector('#story-path');
  const groups=[['Kıssalar',paths.filter(route=>route.kind==='narrative')],['Tematik okumalar',paths.filter(route=>route.kind!=='narrative')]];
  picker.replaceChildren(...groups.filter(([,routes])=>routes.length).map(([label,routes])=>{
    const group=document.createElement('optgroup');
    group.label=label;
    group.append(...routes.map(route=>new Option(route.title,route.id,false,route.id===path.id)));
    return group;
  }));
  picker.addEventListener('change',()=>{location.hash=stepHash(picker.value,1);});
  document.querySelector('#story-title').textContent=path.title;
  document.querySelector('#story-question').textContent=path.question;
  document.querySelector('#story-summary').textContent=path.summary;
  document.querySelector('#story-note').textContent=path.note||'';
  const verseTitle=document.querySelector('#story-verse-title');
  verseTitle.textContent=`${index+1} / ${path.steps.length} · ${heading}`;
  document.querySelector('#story-why').textContent=step.why;
  document.querySelector('#story-graph').href=verseGraphHref(context);
  document.querySelector('#story-research').href=researchHref(context);
  setAtlasSelection(context);
  document.querySelector('#story-steps').replaceChildren(...path.steps.map((item,at)=>{
    const li=document.createElement('li'), link=document.createElement('a');
    const v=verses.get(item.verseId);
    link.href=stepHash(path.id,at+1);
    link.textContent=`${at+1}. ${names.get(v.surah)} ${v.ayah}`;
    if(at===index)link.setAttribute('aria-current','step');
    li.append(link);
    return li;
  }));
  if(moveFocus)showSection(verseTitle,{block:'nearest'});
}

async function load() {
  try {
    const [guide,corpus]=await Promise.all([
      fetchData('/data/research-paths-v2.json','Okuma rotaları alınamadı.'),
      fetchData('/data/corpus.json','Ayetler alınamadı.')
    ]);
    verses=new Map(corpus.verses.map(verse=>[verse.id,verse]));
    names=new Map(corpus.surahs.map(surah=>[surah.id,surah.name]));
    paths=guide.paths.filter(path=>path.steps.length&&path.steps.every(step=>verses.has(step.verseId)));
    if(!paths.length)throw Error('Okuma rotası bulunamadı.');
    render();
  } catch(error) {
    content.innerHTML='<p role="alert"></p><button type="button">Tekrar dene</button>';
    content.querySelector('p').textContent=error.message;
    content.querySelector('button').addEventListener('click',()=>void load(),{once:true});
  }
}

window.addEventListener('hashchange',()=>{if(paths?.length)render({moveFocus:true});});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
void load();
