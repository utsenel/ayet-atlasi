import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const d=JSON.parse(await readFile(resolve(root,'data/surah-progress.json'),'utf8'));
const c=d.metadata.counts;
console.log(JSON.stringify({snapshot:d.metadata.meaningSnapshotId,counts:c,nextWork:d.nextWork,remainingSurahs:d.surahs.filter(s=>s.counts.pendingVerses>0).map(s=>({id:s.id,name:s.name,nextVerseId:s.nextVerseId,pendingVerses:s.counts.pendingVerses})),scopeReview:d.surahs.filter(s=>s.counts.partialVerses>0).map(s=>({id:s.id,name:s.name,partialVerses:s.counts.partialVerses}))},null,2));
