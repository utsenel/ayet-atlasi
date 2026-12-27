import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const dir=new URL('../work/cross-surah/',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,dir),'utf8');
const rows=p=>read(p).trimEnd().split('\n').slice(1).map(l=>l.split('\t'));
const surah=v=>Number(v.split(':')[0]);
const key=(a,b)=>`${a}-${b}`;

const candidates=[...rows('candidates/tum-kuran.tsv'),...rows('candidates/tum-kuran-2.tsv')].map(([a,b])=>key(a,b));
const plan=rows('candidates/paket-plani.tsv').map(([pack,,shared,a,b])=>({pack,shared,a,b}));
const packs=Map.groupBy(plan,r=>r.pack);
const decided=new Map();
for(const f of fs.readdirSync(new URL('decisions/',dir)).filter(f=>/^tum-kuran-\d+\.jsonl$/.test(f)))
 for(const l of read(`decisions/${f}`).trimEnd().split('\n'))decided.set(key(...JSON.parse(l).pair),f.match(/\d+/)[0]);

test('iki listedeki her aday ya karara bağlanmıştır ya da tek bir pakettedir',()=>{
 assert.equal(new Set(candidates).size,candidates.length,'aynı çift iki listede');
 const planned=new Map(plan.map(r=>[key(r.a,r.b),r.pack]));
 assert.equal(planned.size,plan.length,'aynı çift iki pakette');
 const known=new Set(candidates);
 assert.deepEqual(candidates.filter(k=>!planned.has(k)&&!decided.has(k)),[]);
 assert.deepEqual([...planned.keys()].filter(k=>!known.has(k)),[]);
 assert.deepEqual([...planned].filter(([k,p])=>decided.has(k)&&decided.get(k)!==p),[],'çift başka pakette okunmuş');
});

test('başlanan paket eksiksiz okunmuştur',()=>{
 const begun=new Set(decided.values());
 for(const [pack,rs] of packs)if(begun.has(pack))assert.deepEqual(rs.filter(r=>decided.get(key(r.a,r.b))!==pack),[],`paket ${pack}`);
});

test('paketler aynı boyda, aynı yakınlık payında ve Kur’an’ın tamamına yayılmıştır',()=>{
 const all=plan.filter(r=>Math.abs(surah(r.a)-surah(r.b))<=3).length/plan.length;
 const size=plan.length/packs.size;
 for(const [pack,rs] of packs){
  assert.ok(Math.abs(rs.length-size)<=size*0.02,`paket ${pack}: ${rs.length} çift`);
  const near=rs.filter(r=>Math.abs(surah(r.a)-surah(r.b))<=3).length/rs.length;
  assert.ok(Math.abs(near-all)<0.04,`paket ${pack}: yakın payı ${near}`);
  assert.ok(new Set(rs.flatMap(r=>[surah(r.a),surah(r.b)])).size>=95,`paket ${pack}: sûre sayısı`);
  assert.ok(rs.every(r=>r.a===r.shared||r.b===r.shared),`paket ${pack}: ortak ayet`);
 }
 const first=packs.get([...packs.keys()][0]);
 assert.equal(new Set(first.flatMap(r=>[surah(r.a),surah(r.b)])).size,114);
});
