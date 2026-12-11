import http from 'node:http';
import {stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createLocalD1} from './local-d1.mjs';

// This file only runs inside the managed development preview. Its test identity
// never enters the compiled production Worker, source graph, or remote D1.
const root=resolve(import.meta.dirname,'..');
const workerPath=resolve(root,'dist/server/index.js');
const db=createLocalD1({path:resolve(root,'backend/.runtime/ontology-preview.sqlite'),migrationDir:resolve(root,'drizzle')});
let worker,stamp;
async function currentWorker(){const now=(await stat(workerPath)).mtimeMs;if(now!==stamp){worker=(await import(pathToFileURL(workerPath).href+'?build='+now)).default;stamp=now;}return worker;}
const server=http.createServer(async(req,res)=>{
  try{
    // Development-only responsive viewport; never part of the Worker bundle.
    if(req.method==='GET'&&['/__preview/mobile','/__preview/mobile-home'].includes(req.url)){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      res.end('<!doctype html><html lang="tr"><meta charset="utf-8"><title>Mobil önizleme</title><style>body{margin:0;background:#dce7e4;display:grid;place-items:start center}iframe{width:390px;height:844px;border:0;background:white}</style><iframe title="390 piksel mobil sûre atlası" src="'+(req.url==='/__preview/mobile-home'?'/':'/sureler.html')+'"></iframe></html>');return;
    }
    const chunks=[];let bytes=0;
    for await(const chunk of req){bytes+=chunk.length;if(bytes>32768){res.writeHead(413);res.end('İstek çok büyük');return;}chunks.push(chunk);}
    const headers=new Headers();for(const [key,value]of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(','):value);
    headers.set('oai-authenticated-user-id','local-preview-researcher');
    const body=Buffer.concat(chunks);
    const scheme=String(req.headers['x-forwarded-proto']||'http').split(',')[0].trim()==='https'?'https':'http';
    const request=new Request(`${scheme}://${req.headers.host||'localhost'}${req.url}`,{method:req.method,headers,...(body.length?{body}: {})});
    const response=await(await currentWorker()).fetch(request,{DB:db});
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch(error){console.error(error.message);res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'});res.end('Önizleme hazırlanamadı.');}
});
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Âyet Atlası semantic preview ready'));
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>server.close(()=>{db.close();process.exit(0);}));
