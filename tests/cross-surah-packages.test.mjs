import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const dir=new URL('../work/cross-surah/',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,dir),'utf8');
const rows=p=>read(p).trimEnd().split('\n').slice(1).map(l=>l.split('\t'));
const surah=v=>Number(v.split(':')[0]);
const key=(a,b)=>`${a}-${b}`;

// The vector list is the one being read; the two older lists are kept as a record of where packages 01-03 came from.
const older=[...rows('candidates/tum-kuran.tsv'),...rows('candidates/tum-kuran-2.tsv')].map(([a,b])=>key(a,b));
const candidates=rows('candidates/vektor.tsv').map(([a,b])=>key(a,b));
const plan=rows('candidates/paket-plani.tsv').map(([pack,,shared,a,b])=>({pack,shared,a,b}));
const packs=Map.groupBy(plan,r=>r.pack);
const decided=new Map();
for(const f of fs.readdirSync(new URL('decisions/',dir)).filter(f=>/^tum-kuran-\d+\.jsonl$/.test(f)))
 for(const l of read(`decisions/${f}`).trimEnd().split('\n'))decided.set(key(...JSON.parse(l).pair),f.match(/\d+/)[0]);

test('vektör listesindeki her aday tek bir pakettedir ve daha önce karara bağlanmamıştır',()=>{
 assert.equal(new Set(candidates).size,candidates.length,'aynı çift listede iki kez');
 const planned=new Map(plan.map(r=>[key(r.a,r.b),r.pack]));
 assert.equal(planned.size,plan.length,'aynı çift iki pakette');
 const known=new Set([...candidates,...older]);
 assert.deepEqual(candidates.filter(k=>!planned.has(k)),[]);
 assert.deepEqual([...planned.keys()].filter(k=>!known.has(k)),[]);
 assert.deepEqual([...planned].filter(([k,p])=>decided.has(k)&&decided.get(k)!==p),[],'çift başka pakette okunmuş');
});

test('başlanan paket eksiksiz okunmuştur',()=>{
 const begun=new Set(decided.values());
 for(const [pack,rs] of packs)if(begun.has(pack))assert.deepEqual(rs.filter(r=>decided.get(key(r.a,r.b))!==pack),[],`paket ${pack}`);
});

test('paketler aynı boyda, her turda aynı yakınlık payında ve Kur’an’ın tamamına yayılmıştır',()=>{
 const place=new Map(rows('candidates/vektor.tsv').map(([a,b,,rank])=>[key(a,b),Number(rank)]));
 const near=rs=>rs.filter(r=>Math.abs(surah(r.a)-surah(r.b))<=3).length/rs.length;
 const rounds=Map.groupBy([...packs].filter(([pack])=>pack>'03'),([,rs])=>rs.every(r=>place.get(key(r.a,r.b))<=5)?'ilk beş':'altı-on');
 assert.deepEqual([...rounds.keys()],['ilk beş','altı-on'],'en yakın komşular önce okunur');
 assert.ok(rounds.get('altı-on').every(([,rs])=>rs.every(r=>place.get(key(r.a,r.b))>5)),'tur karışmış');
 for(const round of rounds.values()){
  const all=round.flatMap(([,rs])=>rs),size=all.length/round.length;
  for(const [pack,rs] of round){
   assert.ok(Math.abs(rs.length-size)<=size*0.02,`paket ${pack}: ${rs.length} çift`);
   assert.ok(Math.abs(near(rs)-near(all))<0.05,`paket ${pack}: yakın payı ${near(rs)}`);
   assert.ok(new Set(rs.flatMap(r=>[surah(r.a),surah(r.b)])).size>=100,`paket ${pack}: sûre sayısı`);
   assert.ok(rs.every(r=>r.a===r.shared||r.b===r.shared),`paket ${pack}: ortak ayet`);
  }
 }
});
