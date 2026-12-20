import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {resolve} from 'node:path';

// Three owned, dependency-free modules. Reject unrecognized ESM constructs
// instead of silently changing their behavior. Browser modules stay untouched.
function namespace(source, imports = {}) {
  source = source.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm, (_, names, path) => {
    if (!imports[path]) throw new Error(`Unsupported worker dependency: ${path}`);
    return `const {${names}} = ${imports[path]};`;
  });
  const names = [];
  source = source.replace(/^export\s+(async\s+)?(function|const|let|class)\s+(\w+)/gm, (_, asyncWord='', kind, name) => {
    names.push(name); return `${asyncWord}${kind} ${name}`;
  });
  if (/^\s*(import\s|export\s)/m.test(source)) throw new Error('Unsupported module syntax in the worker bundle');
  return `(()=>{\n${source}\nreturn {${names.join(',')}};\n})()`;
}

export async function buildWorker(root, assetPaths) {
  const mime = {html:'text/html',css:'text/css',mjs:'text/javascript',js:'text/javascript',json:'application/json',jsonld:'application/ld+json',ttl:'text/turtle',webmanifest:'application/manifest+json',svg:'image/svg+xml',txt:'text/plain',woff2:'font/woff2'};
  const records = [];
  for (const path of assetPaths) {
    const extension = path.split('.').at(-1);
    const body = await readFile(resolve(root,'dist',path));
    const type = mime[extension] || 'text/plain';
    records.push({path:'/'+path,gzipBase64:gzipSync(body,{level:9}).toString('base64'),uncompressedBytes:body.length,type:extension==='woff2'?type:type+'; charset=utf-8',etag:'W/"'+createHash('sha256').update(body).digest('hex').slice(0,24)+'"'});
  }
  const ontologySource = await readFile(resolve(root,'domain/ontology.mjs'),'utf8');
  const apiSource = await readFile(resolve(root,'worker/ontology-api.mjs'),'utf8');
  const routerSource = await readFile(resolve(root,'worker/index.mjs'),'utf8');
  const source = `// Generated from immutable build inputs. No credentials are embedded.\nconst ontologyModule=${namespace(ontologySource)};\nconst ontologyApi=${namespace(apiSource,{'../domain/ontology.mjs':'ontologyModule'})};\nconst runtime=${namespace(routerSource,{'./ontology-api.mjs':'ontologyApi'})};\nconst assets=${JSON.stringify(records)};\nexport default runtime.createWorker(assets);\n`;
  await mkdir(resolve(root,'dist/server'),{recursive:true});
  await mkdir(resolve(root,'dist/.openai'),{recursive:true});
  await writeFile(resolve(root,'dist/server/index.js'),source);
  await writeFile(resolve(root,'dist/.openai/hosting.json'),await readFile(resolve(root,'.openai/hosting.json')));
  return {assetCount:records.length,workerBytes:Buffer.byteLength(source),workerGzipBytes:gzipSync(Buffer.from(source),{level:9}).byteLength,assetUncompressedBytes:records.reduce((n,r)=>n+r.uncompressedBytes,0)};
}
