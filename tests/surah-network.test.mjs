import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { compileSurahNetwork } from '../domain/surah-network.mjs';

const read = file => readFile(new URL(`../data/${file}`, import.meta.url), 'utf8').then(JSON.parse);
const corpus = await read('corpus.json');
const verseMap = new Map(corpus.verses.map(v => [v.id, v]));
const evidence = verseId => ({ verseId, text: verseMap.get(verseId).arabic, start: 0, end: verseMap.get(verseId).arabic.length, offsetUnit: 'utf16', sourceId: 'tanzil' });
const proposition = (id, verseId) => ({ id, verseId, statementTr: `Deney kaydı ${id}`, familyIds: ['same-family'], evidence: evidence(verseId) });
const relation = (id, from, to, type = 'complemented_by') => ({
  id, from, to, type, bridgeTr: 'İki sınırlı önerme karşılaştırılır.', contributionTr: 'Her iki anlatımın katkısı incelenir.',
  differenceTr: 'Uçların farklı kapsamları korunur.', scopeTr: 'Bu kayıt yalnız belirtilen ayet uçlarını kapsar.',
  sourcePackId: 'test-meaning', status: 'editorial_semantic_draft', evidenceStatus: 'editorial_reasoned', automaticLogicalInference: false,
});
const comparison = (id, fromVerseId, toVerseId) => ({
  id, fromVerseId, toVerseId, type: 'parallel_proposition_forms', typeLabelTr: 'Cümle biçimleri',
  fromEvidence: evidence(fromVerseId), toEvidence: evidence(toVerseId),
  bridgeTr: 'İki Arapça cümle biçimi karşılaştırılır.', contributionTr: 'Cümlelerin farklı işlevi görünür.',
  differenceTr: 'Konuşma konumları tekleştirilmez.', scopeTr: 'Biçim karşılaştırması anlam eşitliği değildir.', status: 'analytical_comparison',
});

function fixture() {
  const meaning = {
    metadata: { snapshotId: 'meaning-test', arabicSourceHash: 'fixture-source' },
    propositions: [proposition('p1', '1:1'), proposition('p2', '2:1'), proposition('p2b', '2:2'), proposition('p3', '3:1'), proposition('unlinked', '4:1')],
    relations: [relation('m-a', 'p1', 'p2'), relation('m-b', 'p2', 'p1', 'contrasted_with'), relation('m-intra', 'p2', 'p2b'), relation('m-self', 'p2', 'p2')],
  };
  meaning.relations[0].sourceUrls = ['https://example.test/only-a-url'];
  Object.assign(meaning.relations[1], {
    status: 'source_attributed', evidenceStatus: 'source_attributed', sourceUrls: ['https://example.test/checked'],
    sourceAttribution: { insightId: 'test-citation', sourceId: 'test-source', documentId: 'test-document', sourceSupportsRelation: true, verification: 'indexed_primary_page_checked', url: 'https://example.test/checked', locator: 'Test evidence locator' },
  });
  const analytical = [
    { metadata: { id: 'analysis-a' }, relations: [comparison('a-1', '1:1', '2:1'), comparison('a-intra', '2:2', '2:1')] },
    { metadata: { id: 'analysis-b' }, relations: [comparison('a-2', '3:1', '2:1'), comparison('a-self', '2:2', '2:2')] },
  ];
  return { meaning, analytical };
}

test('114 nodes include isolated sûres; the map contains only recorded cross-sûre verse links', () => {
  const { meaning, analytical } = fixture();
  const result = compileSurahNetwork(corpus, meaning, analytical);
  assert.equal(result.surahs.length, 114);
  assert.equal(result.surahs.find(s => s.id === 2).verseCount, 286);
  assert.deepEqual(result.pairs.map(p => p.id), ['1-2', '2-3']);
  assert.equal(result.surahs.find(s => s.id === 4).connectedSurahs, 0);
  assert.equal(result.metadata.counts.connectedSurahs, 3);
  assert.equal(result.metadata.counts.relations, 8);
  assert.equal(result.metadata.automaticLogicalInference, false);
  assert.equal(result.metadata.meaningSnapshotId, 'meaning-test');
  assert.ok(result.pairs.every(p => p.fromSurahId < p.toSurahId));
});

test('reverse directions and different types remain records but count as one verse pair', () => {
  const { meaning, analytical } = fixture();
  const result = compileSurahNetwork(corpus, meaning, analytical);
  const pair = result.pairs.find(p => p.id === '1-2');
  assert.equal(pair.meaningCount, 2); assert.equal(pair.analyticalCount, 1);
  assert.equal(pair.meaningVersePairs, 1); assert.equal(pair.analyticalVersePairs, 1); assert.equal(pair.versePairCount, 1);
  assert.deepEqual(new Set(pair.relationIds), new Set(['m-a', 'm-b', 'a-1']));
  assert.deepEqual(new Set(pair.samples.map(s => s.layer)), new Set(['meaning', 'analytical']));
  const reverse = result.relations.find(r => r.id === 'm-b');
  assert.equal(reverse.fromSurahId, 2); assert.equal(reverse.toSurahId, 1);
  assert.equal(reverse.fromPropositionId, 'p2'); assert.equal(reverse.toPropositionId, 'p1');
});

test('same-verse and internal-sûre records are retained separately and never become outer-map edges', () => {
  const { meaning, analytical } = fixture();
  const result = compileSurahNetwork(corpus, meaning, analytical);
  const own = result.intraSurah.find(s => s.surahId === 2);
  assert.equal(own.meaningCount, 1); assert.equal(own.analyticalCount, 1); assert.equal(own.versePairCount, 1);
  assert.equal(own.sameVerse.meaningCount, 1); assert.equal(own.sameVerse.analyticalCount, 1); assert.equal(own.sameVerse.versePairCount, 2);
  assert.ok(result.relations.filter(r => r.scope !== 'inter_surah').every(r => r.pairId === null));
  assert.equal(result.metadata.counts.interSurah.meaningCount, 2);
  assert.equal(result.metadata.counts.intraSurah.meaningCount, 1);
  assert.equal(result.metadata.counts.sameVerse.meaningCount, 1);
});

test('a URL alone never becomes source-backed; checked attribution, scope and Arabic provenance survive', () => {
  const { meaning, analytical } = fixture();
  const result = compileSurahNetwork(corpus, meaning, analytical);
  const ordinary = result.relations.find(r => r.id === 'm-a'), sourced = result.relations.find(r => r.id === 'm-b');
  assert.equal(ordinary.sourceBacked, false); assert.equal(sourced.sourceBacked, true);
  assert.equal(result.pairs.find(p => p.id === '1-2').sourceAttributedMeaningCount, 1);
  assert.equal(result.metadata.counts.sourceAttributedAnalyticalRelations, 0);
  assert.deepEqual(sourced.sourceAttribution, meaning.relations[1].sourceAttribution);
  assert.equal(sourced.scopeTr, meaning.relations[1].scopeTr);
  assert.equal(sourced.fromEvidence.text, verseMap.get('2:1').arabic);
  sourced.sourceAttribution.locator = 'output-only edit';
  ordinary.sourceUrls.push('https://example.test/output-only');
  assert.equal(meaning.relations[1].sourceAttribution.locator, 'Test evidence locator');
  assert.equal(meaning.relations[0].sourceUrls.length, 1);
  const fake = fixture(); fake.meaning.relations[0].status = 'source_attributed';
  assert.throws(() => compileSurahNetwork(corpus, fake.meaning, fake.analytical), /doğrulanmış ilişki atfı eksik/);
});

test('permuting input records cannot change the network or samples', () => {
  const { meaning, analytical } = fixture();
  const original = JSON.stringify({ corpus, meaning, analytical });
  const first = compileSurahNetwork(corpus, meaning, analytical);
  const shuffledCorpus = { ...corpus, surahs: [...corpus.surahs].reverse(), verses: [...corpus.verses].reverse() };
  const shuffledMeaning = { ...meaning, propositions: [...meaning.propositions].reverse(), relations: [...meaning.relations].reverse() };
  const shuffledAnalytical = [...analytical].reverse().map(p => ({ ...p, relations: [...p.relations].reverse() }));
  assert.deepEqual(compileSurahNetwork(shuffledCorpus, shuffledMeaning, shuffledAnalytical), first);
  assert.equal(JSON.stringify({ corpus, meaning, analytical }), original);
});

test('shared families, isolated propositions and zero relations never invent network edges', () => {
  const { meaning } = fixture(); meaning.relations = [];
  const result = compileSurahNetwork(corpus, meaning, []);
  assert.equal(result.surahs.length, 114); assert.equal(result.pairs.length, 0); assert.equal(result.relations.length, 0);
  assert.equal(result.metadata.counts.connectedSurahs, 0);
  assert.ok(result.surahs.every(s => s.meaningCount === 0 && s.analyticalCount === 0));
});

test('duplicate relation IDs are rejected within a layer and across layers', () => {
  let { meaning, analytical } = fixture();
  meaning.relations.push(structuredClone(meaning.relations[0]));
  assert.throws(() => compileSurahNetwork(corpus, meaning, analytical), /yinelenen ilişki kimliği/);
  ({ meaning, analytical } = fixture()); analytical[0].relations[0].id = 'm-a';
  assert.throws(() => compileSurahNetwork(corpus, meaning, analytical), /yinelenen ilişki kimliği/);
  ({ meaning, analytical } = fixture());
  assert.throws(() => compileSurahNetwork(corpus, meaning, [...analytical, analytical[0]]), /yinelenen analitik paket/);
});

test('unknown, mismatched or corrupted endpoints fail instead of silently changing counts', () => {
  let { meaning, analytical } = fixture(); meaning.relations[0].from = 'missing';
  assert.throws(() => compileSurahNetwork(corpus, meaning, analytical), /önerme ucu/);
  ({ meaning, analytical } = fixture()); meaning.relations[0].fromVerseId = '2:1';
  assert.throws(() => compileSurahNetwork(corpus, meaning, analytical), /ayet ve önerme ucu/);
  ({ meaning, analytical } = fixture()); analytical[0].relations[0].fromVerseId = '115:1';
  assert.throws(() => compileSurahNetwork(corpus, meaning, analytical), /bilinmeyen ilişki ayeti/);
  ({ meaning, analytical } = fixture()); meaning.propositions[0].evidence.text = 'changed';
  assert.throws(() => compileSurahNetwork(corpus, meaning, analytical), /özgün Arapça dayanağı/);
  ({ meaning, analytical } = fixture()); analytical[0].relations[0].fromEvidence.end--;
  assert.throws(() => compileSurahNetwork(corpus, meaning, analytical), /özgün Arapça dayanağı/);
});

test('raw analytical seeds retain their pattern and status without inventing compiled evidence', () => {
  const { meaning } = fixture();
  const r = comparison('a-pattern', '1:1', '2:2');
  delete r.fromEvidence; delete r.toEvidence;
  r.fromPatternAr = verseMap.get('1:1').arabic; r.toPatternAr = verseMap.get('2:2').arabic;
  const pack = { metadata: { id: 'raw-seed' }, relations: [r] };
  const output = compileSurahNetwork(corpus, meaning, [pack]).relations.find(x => x.id === r.id);
  assert.equal(output.fromPatternAr, r.fromPatternAr); assert.equal(output.status, 'analytical_comparison');
  assert.equal(output.fromEvidence, undefined); assert.equal(output.sourcePackId, 'raw-seed');
  r.fromPatternAr = 'نص غير موجود في الآية';
  assert.throws(() => compileSurahNetwork(corpus, meaning, [pack]), /Arapça ibare/);
});

test('validated analytical wrapper preserves the actual pack ID, editorial status and original anchors', () => {
  const { meaning, analytical } = fixture();
  const compiled = analytical.flatMap(pack => pack.relations.map(r => ({ ...r, sourcePackId: pack.metadata.id, origin: 'editorial_analysis', status: 'editorial_analytical_draft' })));
  const result = compileSurahNetwork(corpus, meaning, [{ metadata: { id: 'validated-analytical' }, relations: compiled }]);
  assert.deepEqual(result.metadata.analyticalSourcePackIds, ['analysis-a', 'analysis-b']);
  for (const r of result.relations.filter(r => r.layer === 'analytical')) {
    const original = compiled.find(x => x.id === r.id);
    assert.equal(r.sourcePackId, original.sourcePackId); assert.equal(r.origin, 'editorial_analysis');
    assert.equal(r.status, 'editorial_analytical_draft'); assert.deepEqual(r.fromEvidence, original.fromEvidence);
  }
});

test('the complete active dataset reconciles exactly with input records and untouched Arabic', async () => {
  const names = (await readdir(new URL('../data/analytical-seeds/', import.meta.url))).filter(n => n.endsWith('.json')).sort();
  const [meaning, nisa, ...packs] = await Promise.all([read('meaning-graph.json'), read('nisa-analytical.json'), ...names.map(n => read(`analytical-seeds/${n}`))]);
  const before = JSON.stringify(corpus.verses.map(v => [v.id, v.arabic]));
  const all = [nisa, ...packs], result = compileSurahNetwork(corpus, meaning, all);
  assert.equal(result.surahs.length, 114); assert.equal(result.metadata.counts.verses, 6236);
  assert.equal(result.metadata.counts.meaningRelations, meaning.relations.length);
  assert.equal(result.metadata.counts.analyticalRelations, all.reduce((n, p) => n + p.relations.length, 0));
  assert.equal(result.metadata.counts.sourceAttributedMeaningRelations, meaning.relations.filter(r => r.status === 'source_attributed').length);
  const external = result.relations.filter(r => r.scope === 'inter_surah');
  assert.equal(result.pairs.reduce((n, p) => n + p.meaningCount + p.analyticalCount, 0), external.length);
  assert.deepEqual(new Set(result.pairs.flatMap(p => p.relationIds)), new Set(external.map(r => r.id)));
  assert.ok(result.pairs.every(p => p.samples.length <= 6));
  for (const r of result.relations) {
    assert.equal(verseMap.get(r.fromVerseId).surah, r.fromSurahId);
    assert.equal(verseMap.get(r.toVerseId).surah, r.toSurahId);
    for (const e of [r.fromEvidence, r.toEvidence].filter(Boolean)) assert.equal(verseMap.get(e.verseId).arabic.slice(e.start, e.end), e.text);
  }
  assert.equal(JSON.stringify(corpus.verses.map(v => [v.id, v.arabic])), before);
});
