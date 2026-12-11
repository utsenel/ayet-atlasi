import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createWorker} from '../worker/index.mjs';

const text='Türkçe: ş, ğ, ı. العربية: لَمْ يَلِدْ وَلَمْ يُولَدْ';
const asset={path:'/data/sample.json',gzipBase64:gzipSync(Buffer.from(text)).toString('base64'),etag:'W/"source"',type:'application/json; charset=utf-8'};
const worker=createWorker([asset]);
const request=(headers={},method='GET')=>new Request('https://test.invalid'+asset.path,{headers,method});

test('precompressed assets preserve exact Arabic/Turkish for ordinary clients',async()=>{
 const response=await worker.fetch(request());
 assert.equal(response.status,200);assert.equal(response.headers.get('content-encoding'),null);
 assert.equal(await response.text(),text);assert.equal(response.headers.get('vary'),'Accept-Encoding');
});
test('gzip clients receive exactly one gzip layer and q=0 is respected',async()=>{
 for(const header of ['gzip','br, gzip;q=0.8','*;q=1']){
  const response=await worker.fetch(request({'accept-encoding':header}));
  assert.equal(response.headers.get('content-encoding'),'gzip');
  assert.equal(gunzipSync(Buffer.from(await response.arrayBuffer())).toString('utf8'),text);
 }
 for(const header of ['gzip;q=0','br, gzip; q=0, *;q=1','identity']){
  const response=await worker.fetch(request({'accept-encoding':header}));
  assert.equal(response.headers.get('content-encoding'),null);assert.equal(await response.text(),text);
 }
});
test('HEAD and conditional requests preserve representation headers without data',async()=>{
 const head=await worker.fetch(request({'accept-encoding':'gzip'},'HEAD'));
 assert.equal(head.status,200);assert.equal(head.headers.get('content-encoding'),'gzip');assert.equal((await head.arrayBuffer()).byteLength,0);
 const response=await worker.fetch(request({'if-none-match':asset.etag}));
 assert.equal(response.status,304);assert.equal((await response.arrayBuffer()).byteLength,0);
 assert.equal((await worker.fetch(request({},'POST'))).status,405);
});
