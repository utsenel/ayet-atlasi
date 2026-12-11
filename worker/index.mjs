import {handleOntologyApi} from './ontology-api.mjs';

// Store compressed immutable assets once; decompress only requested responses.
// The ontology review API never parses the larger analysis atlas.
function compressedBytes(asset) {
  const binary = atob(asset.gzipBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i=0; i<binary.length; i++) bytes[i]=binary.charCodeAt(i);
  return bytes;
}
function decodedBody(asset) {
  if (typeof asset.body === 'string') return asset.body;
  return new Response(compressedBytes(asset)).body.pipeThrough(new DecompressionStream('gzip'));
}
function acceptsGzip(header) {
  const values = new Map(String(header || '').split(',').map(value => {
    const [encoding,...parameters] = value.trim().toLowerCase().split(';');
    const q = parameters.find(p => p.trim().startsWith('q='));
    return [encoding,q ? Number(q.trim().slice(2)) : 1];
  }));
  return (values.get('gzip') ?? values.get('*') ?? 0) > 0;
}
/** The published worker embeds the immutable app and KG snapshot at build time. */
export function createWorker(assetRecords) {
  const assets = new Map(assetRecords.map(asset => [asset.path, asset]));
  let corpusPromise, snapshotPromise;
  const parseAsset = path => new Response(decodedBody(assets.get(path))).json();
  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/api/ontology/')) {
        corpusPromise ||= parseAsset('/data/corpus.json');
        snapshotPromise ||= parseAsset('/data/ontology.json');
        const [corpus,snapshot] = await Promise.all([corpusPromise,snapshotPromise]);
        const response = await handleOntologyApi(request, env, snapshot, corpus);
        if (response) return response;
        return new Response('Bulunamadı', {status:404});
      }
      if (!['GET', 'HEAD'].includes(request.method)) return new Response('Yöntem desteklenmiyor', {status:405,headers:{Allow:'GET, HEAD'}});
      const path = url.pathname === '/' ? '/index.html' : url.pathname;
      const asset = assets.get(path);
      if (!asset) return new Response('Bulunamadı', {status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      const gzip = Boolean(asset.gzipBase64) && acceptsGzip(request.headers.get('accept-encoding'));
      const headers = {'Content-Type':asset.type,'Cache-Control':'private, no-cache','ETag':asset.etag,'Vary':'Accept-Encoding',
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
        'X-Frame-Options':'SAMEORIGIN',...(gzip?{'Content-Encoding':'gzip'}:{})};
      if (request.headers.get('if-none-match') === asset.etag) return new Response(null,{status:304,headers});
      const body = request.method === 'HEAD' ? null : gzip ? compressedBytes(asset) : decodedBody(asset);
      // Cloudflare must send the precompressed bytes without a second gzip pass.
      return new Response(body,{status:200,headers,encodeBody:'manual'});
    },
  };
}
