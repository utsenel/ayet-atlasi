const VERSION='ayet-atlasi-v7.0.0';
const ASSETS=['/arastirma.html','/surah-network.mjs','/surah-network.css','/verse-reader.mjs','/verse-reader.css','/data/surah-network.json','/sureler.html','/surah-studies.mjs','/domain/surah-transport.mjs','/surah-studies.css','/data/surah-progress.json','/nisa-orneklem.html','/nisa-study.mjs','/nisa-study.css','/data/nisa-study.json','/data/nisa-study.ttl','/','/index.html','/styles.css','/ontology.css','/atlas.css','/atlas-ui.mjs','/graph-explorer.mjs','/graph-explorer.css','/domain/atlas.mjs','/domain/meaning.mjs','/data/meaning-graph.json','/data/semantic-atlas.json','/data/tafsir-insights-v4.json','/data/NOTICE-v4.txt','/app.mjs','/ontology-ui.mjs','/domain/engine.mjs','/domain/workspace.mjs','/domain/ontology.mjs','/icon.svg','/manifest.webmanifest','/data/corpus.json','/data/relations.json','/data/ontology.json','/data/ontology-schema.ttl','/data/ontology-shapes.ttl','/data/research-paths-v2.json','/data/NOTICE.txt'];
const SHELL=['/','/index.html','/nisa-study.css','/surah-network.mjs','/surah-network.css','/verse-reader.mjs','/verse-reader.css','/icon.svg','/manifest.webmanifest','/data/surah-network.json','/data/surah-progress.json'];
self.addEventListener('install',event=>event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ayet-atlasi-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 const isStudyData=/^\/data\/surah-studies\/\d{3}\.json$/.test(url.pathname)||url.pathname==='/data/linguistic-links.json';
 if(event.request.method!=='GET'||url.origin!==self.location.origin||(!ASSETS.includes(url.pathname)&&!isStudyData))return;
 event.respondWith(fetch(event.request).then(response=>{
  if(response.ok&&!response.redirected){const clone=response.clone();caches.open(VERSION).then(cache=>cache.put(event.request,clone));}
  return response;
 }).catch(()=>caches.match(event.request).then(r=>r||((isStudyData||url.pathname.endsWith('.json'))?new Response(JSON.stringify({error:'Bu veri için çevrimdışı kopya yok.'}),{status:503,headers:{'Content-Type':'application/json'}}):caches.match('/index.html')))));
});
