// Validate the two-edge V6-H pilot against the original queues and a rebuilt V5 graph.
// Usage: node research/hybrid-v6/check_pilot.mjs [path-to-pre-pilot-graph.json]
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const load = path => JSON.parse(readFileSync(path));
const work = 'work/hybrid-v6/';
const state = load(work + 'checkpoint.json');
const review = load(work + 'surah-001/review-20261215-a.json');
const pilot = load(review.seed);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(hash(readFileSync('data/corpus.json')), review.corpusSha256);
const corpus = new Map(load('data/corpus.json').verses.map(v => [v.id, v.arabic]));
assert.equal(corpus.size,6236);
const after = load('data/meaning-graph.json');
const stage = process.argv[2] === '--stage-in-ci';
const compare = !stage && Boolean(process.argv[2]);
const before = compare ? load(process.argv[2]) : after;
const ext = review.familyExtension;
assert.equal(ext.path,'data/meaning-seeds/surah-010-a.json');
assert.equal(ext.propositionId,'s010-10-praise');
assert.equal(ext.addFamilyId,'s001-foundation');
const priorYunus = before.propositions.find(p=>p.id===ext.propositionId);
assert.equal(priorYunus.verseId,'10:10');
assert.equal(priorYunus.speaker.id,ext.primarySpeakerId);
assert.deepEqual(priorYunus.contextVerseIds,ext.contextVerseIds);
assert.equal(priorYunus.evidence.text,review.pairs.find(p=>p.pair[1]==='10:10').evidenceAr[1]);
assert.ok(!priorYunus.familyIds.includes(ext.addFamilyId));
const expectedYunus = {...priorYunus, familyIds:[...priorYunus.familyIds,ext.addFamilyId]};
const rels = new Map(before.relations.map(r => [r.id,r]));
const props = new Map(before.propositions.map(p => [p.id,p]));
const sources = new Map(review.sources.map(s => [s.id,s]));
assert.equal(sources.size,review.sources.length);
assert.equal(review.review.expertReviewed,false);
const pair = (x,y) => [x,y].sort().join('|');
const directions = [...state.candidateQueue.queries,...state.prefetch.queries]
    .flatMap(q => ['required','priority','deferred'].flatMap(k =>
        q[k].split(/\s+/).filter(Boolean).map(t => [q.query,t])));
const seen = new Set(), tally = {}, seenEdges = new Set();
let resolvedDirections = 0;
for(const entry of review.pairs){
  const [x,y] = entry.pair, key = pair(x,y);
  assert.ok(!seen.has(key) && x!==y && entry.reviewTr.trim().length>=30);
  seen.add(key);
  const old = state.first_pass.notes.find(n => n.from===x && n.to===y);
  assert.equal(entry.firstProposal,old.proposal);
  assert.deepEqual(entry.evidenceAr,old.ar);
  for(const [i,id] of entry.pair.entries()){
    const span = entry.evidenceAr[i];
    assert.ok(span && corpus.get(id).includes(span));
    const source = sources.get(entry.sourceIds[i]);
    assert.equal(new URL(source.url).origin,'https://kuran.diyanet.gov.tr');
    assert.ok(['indexed_tafsir_excerpt','indexed_meal'].includes(source.access));
  }
  assert.ok(entry.contextVerseIds.length>0 && entry.contextVerseIds.every(v=>corpus.has(v)));
  const found = directions.filter(([a,b]) => pair(a,b)===key);
  assert.ok(found.length);
  assert.deepEqual(entry.discoveryDirections,found);
  const existing = before.relations.filter(r=>pair(r.fromVerseId,r.toVerseId)===key);
  const fixtures = pilot.negativePairs.filter(n=>pair(n.fromVerse,n.toVerse)===key);
  const kind = entry.decision;
  tally[kind]=(tally[kind]||0)+1;
  if(kind==='retain_canonical'){
    assert.ok(old.proposal.startsWith('retain_existing') && existing.length>0);
    assert.deepEqual(existing.map(r=>r.id).sort(),entry.relations.map(r=>r.id).sort());
  } else {
    assert.equal(existing.length,0);
    if(kind==='accept_for_pilot'){
      assert.equal(old.proposal,'meaning_candidate_provisional');
      assert.equal(entry.relations.length,1);
    } else {
      assert.equal(entry.relations.length,0);
      if(kind==='reject_semantic'){
        assert.equal(old.proposal,'reject_candidate_provisional');
        assert.equal(fixtures.length,1);
        assert.equal(fixtures[0].reasonTr,entry.reviewTr);
      } else {
        assert.equal(kind,'hold_analytical');
        assert.equal(old.proposal,'analytical_candidate_provisional');
      }
    }
  }
  if(kind!=='reject_semantic') assert.equal(fixtures.length,0);
  if(kind!=='hold_analytical') resolvedDirections+=found.length;
  for(const recorded of entry.relations){
    const r = kind==='retain_canonical' ? rels.get(recorded.id) :
        pilot.relations.find(edge=>edge.id===recorded.id);
    assert.ok(r && !seenEdges.has(r.id));
    seenEdges.add(r.id);
    for(const k of ['from','to','type','familyId']) assert.equal(r[k],recorded[k]);
    const endpoints = [props.get(r.from),props.get(r.to) || pilot.propositions.find(p=>p.id===r.to)];
    assert.deepEqual(endpoints.map(p=>p.verseId),entry.pair);
    assert.ok(endpoints.every(p=>(p.id===ext.propositionId ? expectedYunus : p).familyIds.includes(r.familyId)));
    assert.equal(r.evidenceStatus,'editorial_reasoned');
    for(const p of endpoints){
      const span=p.evidence?.text ?? p.patternAr;
      assert.ok(span && corpus.get(p.verseId).includes(span));
    }
  }
}
assert.deepEqual(tally,{retain_canonical:5,reject_semantic:4,hold_analytical:1,accept_for_pilot:2});
assert.equal(resolvedDirections,14);
assert.equal(pilot.negativePairs.length,4);
assert.equal(pilot.relations.length,2);
assert.equal(pilot.propositions.length,1);
for(const p of pilot.propositions){
  assert.ok(!props.has(p.id) && !before.propositions.some(old=>old.verseId===p.verseId),
            'A target verse has a canonical anchor. Reconcile before staging '+p.verseId);
}
if(stage){
  assert.equal(process.env.GITHUB_ACTIONS,'true');
  assert.equal(process.env.GITHUB_REF,'refs/heads/research/hybrid-v6');
  const pack=load(ext.path);
  const target=pack.propositions.filter(p=>p.id===ext.propositionId);
  assert.equal(target.length,1);
  assert.equal(target[0].patternAr,priorYunus.evidence.text);
  assert.deepEqual(target[0].familyIds,priorYunus.familyIds);
  target[0].familyIds=expectedYunus.familyIds;
  writeFileSync(ext.path,JSON.stringify(pack,null,2)+'\n');
  assert.deepEqual(load(ext.path),pack);
}
if(compare){
  for(const [rows,base,add] of [[after.propositions,props,pilot.propositions],
                               [after.relations,rels,pilot.relations]]){
    const current = new Map(rows.map(r=>[r.id,r]));
    assert.equal(current.size,base.size+add.length);
    assert.equal(rows.length,current.size);
    for(const [id,prior] of base){
      if(id===ext.propositionId){
        const {contentHash,...actual}=current.get(id);
        const {contentHash:oldHash,...expected}=expectedYunus;
        assert.deepEqual(actual,expected);
        assert.notEqual(contentHash,oldHash);
      } else assert.equal(current.get(id).contentHash,prior.contentHash,id);
    }
    for(const r of add) assert.ok(current.has(r.id));
  }
  for(const p of pilot.relations){
    const r=after.relations.find(x=>x.id===p.id);
    assert.equal(r.expertReviewed,false);
    assert.equal(r.automaticLogicalInference,false);
    assert.equal(r.sourceAttribution,null);
    assert.equal(r.evidenceStatus,'editorial_reasoned');
    assert.equal(r.fromVerseId,'1:2');
    assert.equal(r.toVerseId,after.propositions.find(t=>t.id===p.to).verseId);
    assert.equal(r.evidence.length,2);
    for(const e of r.evidence){
      assert.equal(e.offsetUnit,'utf16');
      assert.equal(corpus.get(e.verseId).slice(e.start,e.end),e.text);
    }
  }
  assert.equal(after.negativePairs.length,before.negativePairs.length+4);
  assert.equal(after.metadata.counts.meaningPairs,before.metadata.counts.meaningPairs+2);
}
console.log(JSON.stringify({tally,resolvedDirections,checkedCompiledDelta:compare,
  before:before.metadata.contentHash,after:after.metadata.contentHash,
  beforeEdges:before.relations.length,afterEdges:after.relations.length}));
