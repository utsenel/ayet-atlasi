import {cp,mkdir,readFile,writeFile,rm,readdir,stat} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';

const shell=['index.html','harita.html','hikayeler.html','stories.mjs','yontem.html','method.mjs','quran-graph.mjs','quran-graph.css','sureler.html','nisa-orneklem.html','surah-network.mjs','surah-network.css','surah-studies.mjs','surah-studies.css','verse-reader.mjs','verse-reader.css','graph-theme.css','graph-ui.mjs','nisa-study.mjs','nisa-study.css','icon.svg'];
const fonts=['sourcesans3-latin.woff2','sourcesans3-latin-ext.woff2','notonaskharabic-arabic.woff2','sourcesans3-OFL.txt','notonaskharabic-OFL.txt'];
const data=['corpus.json','relations.json','tafsir-insights-v4.json','research-paths-v2.json','quran-graph.json','meaning-graph.json','surah-network.json','surah-progress.json','surah-meaning.ttl','linguistic-links.json','nisa-study.json','nisa-study.ttl','NOTICE.txt','NOTICE-v4.txt'];
const names=['arastirma.html','manifest.webmanifest','sw.js',...shell];
function prefixPaths(text,base){
 // Only rewrite known app paths, not external source URLs or SVG closing tags.
 const esc=s=>s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
 return text.replace(new RegExp('([\\x27\\x22\\x60])/(data/|domain/|'+names.map(esc).join('|')+')','g'),(_,q,path)=>q+base+path)
  .replace(/href=(["'])\/\1/g,(_,q)=>'href='+q+base+q);
}
function png(size){
 const crc=b=>{let c=0xffffffff;for(const n of b){c^=n;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
 const chunk=(type,buf)=>{const h=Buffer.alloc(8);h.writeUInt32BE(buf.length);h.write(type,4);const tail=Buffer.alloc(4);tail.writeUInt32BE(crc(Buffer.concat([Buffer.from(type),buf])));return Buffer.concat([h,buf,tail]);};
 const ih=Buffer.alloc(13);ih.writeUInt32BE(size,0);ih.writeUInt32BE(size,4);ih[8]=8;ih[9]=2;
 const raw=Buffer.alloc(size*(size*3+1));const nodes=[[96,40],[48,116],[144,116],[96,152],[96,100]], edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
 const dist=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const xx=x*192/size,yy=y*192/size;const point=nodes.some(n=>Math.hypot(xx-n[0],yy-n[1])<10);const line=edges.some(([a,b])=>dist(xx,yy,nodes[a],nodes[b])<2.5);const color=point?[246,248,245]:line?[199,223,213]:[18,62,59];const i=y*(size*3+1)+1+x*3;raw.set(color,i);}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
export async function buildPages(root){
 const base=process.env.PAGES_BASE_PATH||'/ayet-atlasi/';
 if(!/^\/(?:[a-zA-Z0-9_.-]+\/)*$/.test(base)||base.includes('..'))throw Error('Invalid Pages base path');
 const src=resolve(root,'dist'),out=resolve(root,'dist-pages');
 await rm(out,{recursive:true,force:true});await mkdir(resolve(out,'data'),{recursive:true});await mkdir(resolve(out,'domain'),{recursive:true});
 for(const f of shell){let c=await readFile(resolve(src,f),'utf8');if(/\.(html|mjs|css)$/.test(f)){c=prefixPaths(c,base);c=c.replaceAll('Hadis, tefsir ve çalışma araçları','Kaynaklar ve yayın kapsamı ↗').replaceAll('İleri araştırma araçları','Kaynaklar ve yayın kapsamı');}await writeFile(resolve(out,f),c);}
 await cp(resolve(src,'fonts'),resolve(out,'fonts'),{recursive:true});
 for(const f of data)await cp(resolve(src,'data',f),resolve(out,'data',f));
 await cp(resolve(src,'data/surah-studies'),resolve(out,'data/surah-studies'),{recursive:true});
 for(const file of ['surah-transport.mjs','workspace.mjs','engine.mjs','meaning.mjs','ontology.mjs'])await cp(resolve(src,'domain',file),resolve(out,'domain',file));
 await cp(resolve(src,'build-info.json'),resolve(out,'build-info.json'));
 const progress=JSON.parse(await readFile(resolve(out,'data/surah-progress.json'),'utf8'));
 // Preserve the derived manifest's data shape; only adapt paths for Pages.
 function adapt(v){if(Array.isArray(v))return v.map(adapt);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,adapt(x)]));return typeof v==='string'&&v.startsWith('/data/')?base+v.slice(1):v;}
 await writeFile(resolve(out,'data/surah-progress.json'),JSON.stringify(adapt(progress)));
 const version=createHash('sha256').update(await readFile(resolve(out,'build-info.json'))).digest('hex').slice(0,20);
 const manifest={id:base,name:'Âyet Atlası — Kur’an’ın Anlam Haritası',short_name:'Âyet Atlası',lang:'tr',description:'Ayet ve sûreler arasında gerekçeli anlam ilişkileri',start_url:base,scope:base,display:'standalone',background_color:'#f7f3e8',theme_color:'#f7f3e8',icons:[192,512].map(s=>({src:base+'icon-'+s+'.png',sizes:s+'x'+s,type:'image/png',purpose:'any'}))};
 await writeFile(resolve(out,'manifest.webmanifest'),JSON.stringify(manifest));
 for(const s of [192,512])await writeFile(resolve(out,'icon-'+s+'.png'),png(s));
 const about='<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Âyet Atlası · Kaynaklar</title><link rel="stylesheet" href="'+base+'nisa-study.css"><main style="max-width:740px;margin:2rem auto;padding:1rem"><a href="'+base+'">← Sûre haritası</a><h1>Kaynaklar ve yayın kapsamı</h1><p>Bu GitHub Pages sürümü araştırma ve okuma önizlemesidir. Ayet notları bu tarayıcıda saklanır. Hesap ve sunucuda eşitleme özellikleri bağlı değildir. İlişkiler editoryal çalışma kayıtlarıdır.</p><p>Arapça: <a href="https://tanzil.net/">Tanzil Uthmani 1.1</a>, özgün metin değiştirilmez. Türkçe meal: Ali Özek ve heyet, <a href="https://quranenc.com/en/browse/turkish_shahin/">QuranEnc</a>. Kur’an Yolu tefsir bağlantıları ilgili kayıtlarda gösterilir.</p><p><a href="'+base+'data/NOTICE.txt">Metin ve meal telif bildirimi</a> · <a href="'+base+'data/NOTICE-v4.txt">Araştırma anotasyonları ve lisansları</a> · <a href="https://github.com/utsenel/ayet-atlasi">Kaynak depo</a></p><p>GitHub barındırması ve açılan harici kaynaklar kendi gizlilik koşullarına tabidir. Dağıtım koşulları ve bağımsız ilmî inceleme, nihai mağaza yayını öncesi ayrıca denetlenecektir.</p><a href="'+base+'sureler.html">Ayet grafını aç</a></main></html>';
 await writeFile(resolve(out,'arastirma.html'),about);
 for(const f of ['index.html','harita.html','sureler.html','hikayeler.html','yontem.html','nisa-orneklem.html']){
 let s=await readFile(resolve(out,f),'utf8');
 if(!s.includes('rel="manifest"'))s=s.replace('</head>','<link rel="manifest" href="'+base+'manifest.webmanifest"></head>');
 s=s.replace('</body>','<footer style="padding:1rem;text-align:center"><a href="'+base+'arastirma.html">Kaynaklar, lisanslar ve önizleme kapsamı</a> · <a href="'+base+'data/NOTICE.txt">Tanzil / QuranEnc</a></footer><script>if("serviceWorker" in navigator)navigator.serviceWorker.register("'+base+'sw.js").catch(()=>{});</script></body>');
 await writeFile(resolve(out,f),s);
 }
 const precache=[...shell,...fonts.map(f=>'fonts/'+f),'arastirma.html','manifest.webmanifest','icon-192.png','icon-512.png','domain/surah-transport.mjs','domain/workspace.mjs','domain/engine.mjs','domain/meaning.mjs','domain/ontology.mjs','data/research-paths-v2.json','data/quran-graph.json','data/surah-network.json','data/surah-progress.json'];
 const sw='const BASE='+JSON.stringify(base)+', CACHE='+JSON.stringify('ayet-atlasi-pages-'+version)+', SHELL='+JSON.stringify(precache.map(f=>base+f))+';\n'+
 'self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));\n'+
 'self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("ayet-atlasi-pages-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));\n'+
 'self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||!u.pathname.startsWith(BASE))return;e.respondWith(fetch(e.request).then(async r=>{if(r.ok&&!r.redirected){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(async()=>{const c=await caches.open(CACHE);return await c.match(e.request)||((u.pathname===BASE)?await c.match(BASE+"index.html"):undefined)||new Response("Çevrimdışı kopya yok.",{status:503});}));});\n';
 await writeFile(resolve(out,'sw.js'),sw);await writeFile(resolve(out,'.nojekyll'),'');
 // Build-time verification: all 114 packed documents and local entry paths.
 const files=await readdir(resolve(out,'data/surah-studies'));if(files.length!==114)throw Error('Pages: 114 surah files required');
 for(const s of progress.surahs){const p=adapt(s).dataUrl;if(!p.startsWith(base))throw Error('Pages data path');await stat(resolve(out,p.slice(base.length)));}
 for(const f of precache)await stat(resolve(out,f));
 console.log('Pages PWA ready:',out,version);
}
