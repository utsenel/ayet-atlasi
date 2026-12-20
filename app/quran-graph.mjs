import {fetchData, researchHref, setAtlasSelection, showSection, verseGraphHref, verseReadingHtml} from './graph-ui.mjs';

const byId = id => document.getElementById(id);
const canvas = byId('quran-canvas');
const pen = canvas.getContext('2d');
const status = byId('quran-status');
const surahSelect = byId('quran-surah');
const ayahSelect = byId('quran-ayah');
const layerSelect = byId('quran-layer');
const reading = byId('quran-reading');
const initial = new URLSearchParams(location.hash.slice(1));
const palette = {ink:'#18243a', muted:'#505b72', paper:'#fffdf7', line:'#b0a898', meaning:'#3448a3', analytical:'#9a4e22'};
const world = {width:1200,height:1010};
const camera = {x:world.width / 2,y:world.height / 2,scale:1};
const pointers = new Map();
const nodes = [];
const previews = [];
const textScale = 8;
const maxScale = 44;
const previewWidth = 164, previewHeight = 62;
let groups, edges, verseById, selectedGroup, selectedVerse, corpus, corpusPromise, readingToken = 0;
let columns=12;
let width = 0, height = 0, fit = 0, raf = 0, tap, suppressTap = false;

const option = (text, value) => new Option(text, value);
const caption = node => `${node.group.name} ${node.ayah}`;
const detailed = () => camera.scale >= Math.max(fit * 2.7, 1.4);
const graphLevel = () => camera.scale>=textScale?'text':detailed()?'verse':'surah';
const layer = () => layerSelect.value === 'analytical' ? 'analytical' : 'meaning';
const contextAt = node => ({id:node.id,layer:layer()});
const screen = point => ({x:(point.x-camera.x)*camera.scale+width/2,y:(point.y-camera.y)*camera.scale+height/2});
const layers = () => layerSelect.value === 'all' ? ['meaning','analytical'] : [layer()];

function makeGraph(data) {
  groups = data.surahs.map(surah => {
    const group = {...surah, nodes:[]};
    for (let ayah=1; ayah<=surah.verseCount; ayah++) {
      const angle=(ayah-1)*2.3999632297;
      const radius=36*Math.sqrt((ayah-.5)/Math.max(surah.verseCount,8));
      const node={id:`${surah.id}:${ayah}`,ayah,group,dx:Math.cos(angle)*radius,dy:Math.sin(angle)*radius};
      group.nodes.push(node);
      nodes.push(node);
    }
    return group;
  });
  verseById=new Map(nodes.map(node=>[node.id,node]));
  edges=Object.fromEntries(['meaning','analytical'].map(kind=>{
    const pairs=new Map();
    const verses=data[kind].map(([from,to])=>[nodes[from],nodes[to]]).filter(([a,b])=>a&&b);
    for(const [a,b] of verses){
      if(a.group===b.group)continue;
      const ids=[a.group.id,b.group.id].sort((x,y)=>x-y).join(':');
      if(!pairs.has(ids))pairs.set(ids,[a.group,b.group]);
    }
    return [kind,{verses,surahs:[...pairs.values()]}];
  }));
}

function layoutGroups(count) {
  columns=count;
  world.width=columns*97+35;
  world.height=Math.ceil(groups.length/columns)*86+32;
  groups.forEach((group,i)=>{
    group.x=65+(i%columns)*97;
    group.y=53+Math.floor(i/columns)*86;
    for(const verse of group.nodes){
      verse.x=group.x+verse.dx;
      verse.y=group.y+verse.dy;
    }
  });
}

function resize() {
  const rect=canvas.getBoundingClientRect();
  const nextHeight=canvas.clientHeight;
  if(!rect.width||!nextHeight)return;
  const level=fit>0?graphLevel():'surah';
  width=rect.width;
  height=nextHeight;
  const previous=fit;
  const nextColumns=width<500?8:12;
  if(!fit||nextColumns!==columns){
    layoutGroups(nextColumns);
    const focus=selectedVerse||selectedGroup;
    camera.x=focus?.x??world.width/2;
    camera.y=focus?.y??world.height/2;
  }
  fit=Math.min(width/world.width,height/world.height);
  camera.scale=previous?Math.min(maxScale,(camera.scale/previous)*fit):fit;
  if(level!=='surah')camera.scale=Math.max(camera.scale,fit*2.7,1.4);
  if(level==='text')camera.scale=Math.max(camera.scale,textScale);
  const density=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(width*density);
  canvas.height=Math.round(height*density);
  pen.setTransform(density,0,0,density,0,0);
  invalidate();
}

function invalidate() {
  if (!raf) raf=requestAnimationFrame(()=>{raf=0;draw();});
}

function loadCorpus() {
  corpusPromise ||= fetchData('/data/corpus.json','Meal yüklenemedi.').then(data=>{
    corpus=new Map(data.verses.map(verse=>[verse.id,verse]));
    invalidate();
    return corpus;
  }).catch(error=>{
    corpusPromise=null;
    throw error;
  });
  return corpusPromise;
}

function describe(level=graphLevel()) {
  const count=layers().reduce((total,kind)=>total+edges[kind].verses.length,0);
  const scope=selectedGroup?`${selectedGroup.id}. ${selectedGroup.name} · ${selectedGroup.verseCount.toLocaleString('tr-TR')} ayet`:'Ayet düğümleri';
  status.textContent=level==='surah'?`Bütün Kur’an · ${count.toLocaleString('tr-TR')} kayıtlı bağ`:
    level==='text'?`${scope} · Tam meal için bir ayet seç.`:scope;
  if(level==='text'&&canvas.dataset.level!==level)void loadCorpus().catch(()=>{});
  canvas.dataset.level=level;
}

function previewLines(text) {
  const lines=[];
  const maxWidth=previewWidth-16;
  let line='';
  for(const word of text.trim().split(/\s+/)) {
    const candidate=line?`${line} ${word}`:word;
    if(pen.measureText(candidate).width<=maxWidth){line=candidate;continue;}
    if(lines.length||!line) {
      let ending=line||word;
      while(pen.measureText(ending+'…').width>maxWidth)ending=ending.slice(0,-1);
      return [...lines,ending+'…'];
    }
    lines.push(line);
    line=word;
  }
  if(pen.measureText(line).width>maxWidth) {
    while(pen.measureText(line+'…').width>maxWidth)line=line.slice(0,-1);
    line+='…';
  }
  return [...lines,line];
}

function drawVersePreviews(visible) {
  if(!corpus)return;
  const distance=({p})=>Math.hypot(p.x-width/2,p.y-height/2);
  visible.sort((a,b)=>Number(b.node===selectedVerse)-Number(a.node===selectedVerse)||distance(a)-distance(b));
  pen.textAlign='left';
  for(const {node,p} of visible) {
    const verse=corpus.get(node.id);
    if(!verse?.translation)continue;
    const x=Math.max(6,Math.min(width-previewWidth-6,p.x-previewWidth/2));
    const y=p.y+8+previewHeight<=height-6?p.y+8:p.y-previewHeight-8;
    if(y<6||previews.some(box=>Math.abs(box.x-x)<previewWidth+6&&Math.abs(box.y-y)<previewHeight+6))continue;
    previews.push({node,x,y});
    const active=node===selectedVerse;
    pen.beginPath();
    pen.roundRect(x,y,previewWidth,previewHeight,6);
    pen.fillStyle=palette.paper;
    pen.fill();
    pen.strokeStyle=active?palette[layer()]:palette.line;
    pen.lineWidth=active?2:1;
    pen.stroke();
    pen.fillStyle=palette[layer()];
    pen.font='700 12px "Source Sans 3", sans-serif';
    pen.fillText(caption(node),x+8,y+12);
    pen.fillStyle=palette.ink;
    pen.font='400 13px "Source Sans 3", sans-serif';
    previewLines(verse.translation).forEach((line,index)=>pen.fillText(line,x+8,y+30+16*index));
  }
}

function draw() {
  pen.clearRect(0,0,width,height);
  if(!groups)return;
  const level=graphLevel();
  const detail=level!=='surah';
  if(level!==canvas.dataset.level)describe(level);
  previews.length=0;
  const visible=[];
  const project = detail ? nodes : groups;
  const activePoint=detail?selectedVerse:selectedGroup;
  const inFrame=({x,y})=>x>=-8&&x<=width+8&&y>=-8&&y<=height+8;
  for(const kind of layers()) {
    pen.strokeStyle=palette[kind];
    pen.setLineDash(kind==='analytical'?[4,3]:[]);
    for(const emphasis of activePoint?[false,true]:[false]){
      pen.beginPath();
      pen.globalAlpha=emphasis ? .68 : detail ? .13 : .24;
      pen.lineWidth=emphasis ? 1.65 : 1;
      for(const [a,b] of edges[kind][detail?'verses':'surahs']){
        if(a===b||Boolean(activePoint&&(a===activePoint||b===activePoint))!==emphasis)continue;
        const p=screen(a),q=screen(b);
        if(!inFrame(p)&&!inFrame(q))continue;
        pen.moveTo(p.x,p.y);
        pen.lineTo(q.x,q.y);
      }
      pen.stroke();
    }
  }
  pen.setLineDash([]);
  pen.globalAlpha=1;
  pen.textAlign='center';
  pen.textBaseline='middle';
  for(const point of project) {
    const p=screen(point);
    if(p.x < -30||p.y < -24||p.x > width+30||p.y > height+24)continue;
    const active=detail?point===selectedVerse:point===selectedGroup;
    if(detail) {
      const radius=active?5:Math.max(2,Math.min(camera.scale*.92,4));
      pen.beginPath();
      pen.arc(p.x,p.y,radius,0,Math.PI*2);
      pen.fillStyle=active?palette[layer()]:palette.ink;
      pen.fill();
      if(level==='text'&&p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height)visible.push({node:point,p});
      if(active||camera.scale>=5) {
        pen.font='600 12px "Source Sans 3", sans-serif';
        pen.strokeStyle=palette.paper;
        pen.lineWidth=3;
        pen.strokeText(String(point.ayah),p.x,p.y+12);
        pen.fillText(String(point.ayah),p.x,p.y+12);
      }
    } else {
      const boxWidth=Math.max(22,Math.min(91,camera.scale*88));
      const boxHeight=Math.max(26,Math.min(40,camera.scale*47));
      pen.beginPath();
      pen.roundRect(p.x-boxWidth/2,p.y-boxHeight/2,boxWidth,boxHeight,4);
      pen.fillStyle=active?palette[layer()]:palette.paper;
      pen.fill();
      pen.strokeStyle=active?palette[layer()]:palette.line;
      pen.lineWidth=1;
      pen.stroke();
      pen.fillStyle=active?'#fff':palette.muted;
      pen.font=`600 ${boxWidth<42?9:11}px "Source Sans 3", sans-serif`;
      pen.fillText(String(point.id),p.x,p.y-boxHeight*.21,boxWidth-4);
      pen.fillStyle=active?'#fff':palette.ink;
      pen.font=`650 ${boxWidth<42?10:13}px "Source Sans 3", sans-serif`;
      pen.fillText(point.name,p.x,p.y+boxHeight*.19,boxWidth-4);
    }
  }
  if(level==='text')drawVersePreviews(visible);
}

function zoom(factor,x=width/2,y=height/2) {
  const before=camera.scale;
  const after=Math.max(fit*.8,Math.min(maxScale,before*factor));
  camera.x+=(x-width/2)*(1/before-1/after);
  camera.y+=(y-height/2)*(1/before-1/after);
  camera.scale=after;
  invalidate();
}

function saveSelection() {
  const params=new URLSearchParams({katman:layerSelect.value});
  if(selectedVerse)params.set('ayet',selectedVerse.id);
  else if(selectedGroup)params.set('sure',selectedGroup.id);
  history.replaceState(null,'','#'+params);
}

function selectGroup(group,{center=true}={}) {
  selectedGroup=group;
  surahSelect.value=group.id;
  ayahSelect.replaceChildren(option('Ayet seç',''),...group.nodes.map(node=>option(String(node.ayah),node.id)));
  ayahSelect.disabled=false;
  if(center)Object.assign(camera,{x:group.x,y:group.y,scale:Math.max(fit*3.4,Math.min(width,height)/125,1.55)});
  updateNavigation(group.nodes[0]);
  describe();
  invalidate();
}

function updateNavigation(node) {
  setAtlasSelection(contextAt(node));
}

async function openVerse(node,opener) {
  if(selectedGroup!==node.group)selectGroup(node.group,{center:false});
  selectedVerse=node;
  ayahSelect.value=node.id;
  const token=++readingToken;
  const body=byId('quran-reading-body');
  byId('quran-reading-actions').hidden=true;
  byId('quran-reading-title').textContent=caption(node);
  body.textContent='Meal yükleniyor…';
  reading.hidden=false;
  byId('quran-verse-link').href=verseGraphHref(contextAt(node));
  byId('quran-verse-research').href=researchHref(contextAt(node));
  updateNavigation(node);
  saveSelection();
  invalidate();
  if(opener)showSection(reading,{block:'nearest'});
  try{
    const verse=(await loadCorpus()).get(node.id);
    if(token!==readingToken)return;
    body.innerHTML=verseReadingHtml(verse);
    byId('quran-reading-actions').hidden=false;
  }catch{
    if(token!==readingToken)return;
    const message=document.createElement('p');
    message.textContent='Meal yüklenemedi.';
    const retry=document.createElement('button');
    retry.textContent='Tekrar dene';
    retry.addEventListener('click',()=>void openVerse(node,opener));
    body.replaceChildren(message,retry);
  }
}

function resetReading() {
  readingToken++;
  reading.hidden=true;
}

function pick(x,y) {
  if(graphLevel()==='text') {
    const preview=previews.find(box=>x>=box.x&&x<=box.x+previewWidth&&y>=box.y&&y<=box.y+previewHeight);
    if(preview){void openVerse(preview.node,canvas);return;}
  }
  const detail=detailed();
  let nearest;
  let distance=detail?Math.max(10,Math.min(16,camera.scale*3)):Math.max(15,camera.scale*32);
  for(const point of detail?nodes:groups){
    const p=screen(point);
    const next=Math.hypot(p.x-x,p.y-y);
    if(next<distance){nearest=point;distance=next;}
  }
  if(!nearest)return;
  if(detail)void openVerse(nearest,canvas);
  else {resetReading();selectedVerse=null;selectGroup(nearest);saveSelection();}
}

function point(event) {
  const rect=canvas.getBoundingClientRect();
  return {x:event.clientX-rect.left,y:event.clientY-rect.top};
}
canvas.addEventListener('wheel',event=>{
  if(!groups)return;
  event.preventDefault();
  const p=point(event);
  zoom(Math.exp(-Math.max(-200,Math.min(200,event.deltaY))*.0035),p.x,p.y);
},{passive:false});
canvas.addEventListener('pointerdown',event=>{
  if(!groups||event.button!==0)return;
  const p=point(event);
  if(!pointers.size){tap=p;suppressTap=false;}
  pointers.set(event.pointerId,p);
  if(pointers.size>1)suppressTap=true;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
  const previous=pointers.get(event.pointerId);
  if(!previous)return;
  const p=point(event);
  const other=[...pointers].find(([id])=>id!==event.pointerId)?.[1];
  if(other) {
    const before=Math.hypot(previous.x-other.x,previous.y-other.y);
    if(before>0)zoom(Math.hypot(p.x-other.x,p.y-other.y)/before,(other.x+previous.x)/2,(other.y+previous.y)/2);
  }
  if(other||suppressTap||Math.hypot(p.x-tap.x,p.y-tap.y)>5) {
    const origin=suppressTap?previous:tap;
    const divisor=camera.scale*(other?2:1);
    camera.x-=(p.x-origin.x)/divisor;
    camera.y-=(p.y-origin.y)/divisor;
    suppressTap=true;
    invalidate();
  }
  pointers.set(event.pointerId,p);
});
canvas.addEventListener('pointerup',event=>{
  if(!pointers.delete(event.pointerId)||pointers.size||suppressTap)return;
  const p=point(event);
  pick(p.x,p.y);
});
canvas.addEventListener('pointercancel',event=>pointers.delete(event.pointerId));
canvas.addEventListener('keydown',event=>{
  if(!groups)return;
  const vectors={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(event.key==='+'||event.key==='=')zoom(1.5);
  else if(event.key==='-')zoom(1/1.5);
  else if(event.key==='Home')byId('quran-reset').click();
  else if(Object.hasOwn(vectors,event.key)){
    const [x,y]=vectors[event.key];
    camera.x+=x*60/camera.scale;
    camera.y+=y*60/camera.scale;
    invalidate();
  }else return;
  event.preventDefault();
});
byId('quran-in').addEventListener('click',()=>zoom(1.65));
byId('quran-out').addEventListener('click',()=>zoom(1/1.65));
byId('quran-reset').addEventListener('click',()=>{
  Object.assign(camera,{x:world.width/2,y:world.height/2,scale:fit});
  selectedGroup=selectedVerse=null;
  surahSelect.value='';
  ayahSelect.value='';
  ayahSelect.disabled=true;
  resetReading();
  updateNavigation(nodes[0]);
  saveSelection();
  describe();
  invalidate();
});
surahSelect.addEventListener('change',()=>{
  const group=groups.find(item=>item.id===Number(surahSelect.value));
  if(group){resetReading();selectedVerse=null;selectGroup(group);saveSelection();}
  else byId('quran-reset').click();
});
ayahSelect.addEventListener('change',()=>{
  const node=verseById.get(ayahSelect.value);
  if(node){camera.x=node.x;camera.y=node.y;void openVerse(node,ayahSelect);}
  else {selectedVerse=null;resetReading();updateNavigation(selectedGroup.nodes[0]);saveSelection();invalidate();}
});
layerSelect.addEventListener('change',()=>{
  if(selectedVerse) {
    byId('quran-verse-link').href=verseGraphHref(contextAt(selectedVerse));
    byId('quran-verse-research').href=researchHref(contextAt(selectedVerse));

  }
  updateNavigation(selectedVerse||selectedGroup?.nodes[0]||nodes[0]);
  saveSelection();
  describe();
  invalidate();
});

async function start() {
  try{
    makeGraph(await fetchData('/data/quran-graph.json','Kur’an grafı yüklenemedi.'));
    surahSelect.replaceChildren(option('Sûre seç',''),...groups.map(group=>option(`${group.id}. ${group.name}`,String(group.id))));
    for(const key of ['quran-surah','quran-layer','quran-in','quran-out','quran-reset'])byId(key).disabled=false;
    if([...layerSelect.options].some(item=>item.value===initial.get('katman')))layerSelect.value=initial.get('katman');
    resize();
    new ResizeObserver(resize).observe(canvas);
    const node=verseById.get(initial.get('ayet'));
    if(node){selectGroup(node.group);void openVerse(node);}
    else {
      const group=groups.find(item=>item.id===Number(initial.get('sure')));
      if(group)selectGroup(group);
    }
  }catch{
    status.textContent='Kur’an grafı yüklenemedi. ';
    const retry=document.createElement('button');
    retry.textContent='Tekrar dene';
    retry.addEventListener('click',()=>void start(),{once:true});
    status.append(retry);
  }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
void start();
