const VERSION='ayet-atlasi-v7.1.0-research-method';
const UI_ASSETS=['/hikayeler.html','/stories.mjs','/yontem.html','/method.mjs','/graph-theme.css','/graph-ui.mjs','/fonts/sourcesans3-latin.woff2','/fonts/sourcesans3-latin-ext.woff2','/fonts/notonaskharabic-arabic.woff2'];
const GRAPH_ASSETS=['/harita.html','/quran-graph.mjs','/quran-graph.css','/data/quran-graph.json'];
const ASSETS=[...UI_ASSETS,...GRAPH_ASSETS,'/arastirma.html','/research-shell.css','/surah-network.mjs','/surah-network.css','/verse-reader.mjs','/verse-reader.css','/data/surah-network.json','/sureler.html','/surah-studies.mjs','/domain/surah-transport.mjs','/surah-studies.css','/data/surah-progress.json','/nisa-orneklem.html','/nisa-study.mjs','/nisa-study.css','/data/nisa-study.json','/data/nisa-study.ttl','/','/index.html','/styles.css','/ontology.css','/atlas.css','/atlas-ui.mjs','/graph-explorer.mjs','/graph-explorer.css','/domain/atlas.mjs','/domain/meaning.mjs','/data/meaning-graph.json','/data/semantic-atlas.json','/data/tafsir-insights-v4.json','/data/NOTICE-v4.txt','/app.mjs','/ontology-ui.mjs','/domain/engine.mjs','/domain/workspace.mjs','/domain/ontology.mjs','/icon.svg','/manifest.webmanifest','/data/corpus.json','/data/relations.json','/data/ontology.json','/data/ontology-schema.ttl','/data/ontology-shapes.ttl','/data/research-paths-v2.json','/data/NOTICE.txt'];
const SHELL=[...UI_ASSETS,'/data/research-paths-v2.json',...GRAPH_ASSETS,'/domain/workspace.mjs','/domain/engine.mjs','/sureler.html','/surah-studies.mjs','/surah-studies.css','/domain/surah-transport.mjs','/','/index.html','/nisa-study.css','/surah-network.mjs','/surah-network.css','/verse-reader.mjs','/verse-reader.css','/icon.svg','/manifest.webmanifest','/data/surah-network.json','/data/surah-progress.json'];
self.addEventListener('install',event=>event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ayet-atlasi-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 const isStudyData=/^\/data\/surah-studies\/\d{3}\.json$/.test(url.pathname)||url.pathname==='/data/linguistic-links.json';
 if(event.request.method!=='GET'||url.origin!==self.location.origin||(!ASSETS.includes(url.pathname)&&!isStudyData))return;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  try{
   const response=await fetch(event.request);
   if(response.ok&&!response.redirected){
    try{await cache.put(event.request,response.clone());}catch{ /* A full cache must not block reading. */ }
   }
   return response;
  }catch{
   const saved=await cache.match(event.request);
   if(saved)return saved;
   if(isStudyData||url.pathname.endsWith('.json')){
    return new Response(JSON.stringify({error:'Bu veri için çevrimdışı kopya yok.'}),{status:503,headers:{'Content-Type':'application/json'}});
   }
   return new Response('Bu sayfa veya dosya çevrimdışı kullanılamıyor.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
