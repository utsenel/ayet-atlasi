import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createAtlas } from '../domain/atlas.mjs';
import { createOntology, appendReview, emptyReviewLog } from '../domain/ontology.mjs';

// Small Arabic fixtures exercise provenance and ranking, not verse interpretation.
function fixture() {
  const texts = [
    'اللَّهُ رَحِيمٌ يُعَلِّمُ الْكِتَابَ', 'اللَّهُ رَحِيمٌ', 'اللَّهُ رَحِيمٌ',
    'اللَّهُ رَحِيمٌ', 'يُعَلِّمُ الْكِتَابَ', 'اعْمَلُوا خَيْرًا',
    'إِنْ جَاءَ نَبَأٌ فَتَبَيَّنُوا', 'اللَّهُ رَحِيمٌ', 'فِي الْكِتَابِ', 'قَالَ هُوَ',
  ];
  const corpus = { surahs: texts.map((_, i) => ({ id: i + 1, name: `Deneme ${i + 1}` })), sources: [{ id: 'tanzil', title: 'Arapça test kaynağı', url: 'https://example.test/arabic' }], verses: texts.map((arabic, i) => ({ id: `${i + 1}:1`, surah: i + 1, ayah: 1, arabic, arabicSourceId: 'tanzil', translation: `Sunum ${i + 1}` })) };
  const arabicSourceHash = createHash('sha256').update(corpus.verses.map(v => `${v.id}\t${v.arabic}`).join('\n')).digest('hex');
  const evidence = (id, phrase) => { const verse = corpus.verses.find(v => v.id === id), text = phrase || verse.arabic, start = verse.arabic.indexOf(text); return { verseId: id, text, start, end: start + text.length, sourceId: 'tanzil', offsetUnit: 'utf16' }; };
  const claim = (id, verseId, predicateId, objectId, phrase, extra = {}) => ({ id, verseId, subjectId: 'allah', predicateId, objectId, polarity: 'positive', modality: 'assertion', context: { scope: 'verse_bound', speakerId: null, addresseeId: null, quotationPresent: false, conditionalPresent: false }, status: 'editorial_draft', labelTr: `${predicateId} ile ${objectId}`, evidence: evidence(verseId, phrase), ...extra });
  const claims = [claim('f-attr', '1:1', 'has_attribute', 'merciful', 'اللَّهُ رَحِيمٌ'), claim('f-teach', '1:1', 'teaches', 'book', 'يُعَلِّمُ الْكِتَابَ'), ...[2, 3, 4, 8].map(i => claim(`a-${i}`, `${i}:1`, 'has_attribute', 'merciful')), claim('t-5', '5:1', 'teaches', 'book')];
  const relations = [2, 3, 4, 8].map(i => ({ id: `attribute-${i}`, from: '1:1', to: `${i}:1`, type: 'semantic_parallel', claimIds: ['f-attr', `a-${i}`], conceptIds: ['allah', 'merciful'], reasonTr: 'Aynı özne ve sıfatın yer aldığı iki ifade birlikte incelenir.', status: 'derived_candidate', derivation: { method: 'compatible_arabic_claim_roles', version: 'test' } }));
  relations.push({ id: 'teaching', from: '1:1', to: '5:1', type: 'semantic_parallel', claimIds: ['f-teach', 't-5'], conceptIds: ['book'], reasonTr: 'Öğretme eylemi ile kitap nesnesi iki ifadede açıkça yer alır.', status: 'derived_candidate', derivation: { method: 'compatible_arabic_claim_roles', version: 'test' } });
  const ontologyData = { metadata: { snapshotId: 'ontology-test', version: 'test', arabicSourceHash }, concepts: [{ id: 'allah', labelTr: 'Allah', kind: 'entity' }, { id: 'merciful', labelTr: 'Rahmet', kind: 'concept' }, { id: 'book', labelTr: 'Kitap', kind: 'concept' }, { id: 'good_deeds', labelTr: 'İyi işler', kind: 'concept' }], predicates: [{ id: 'has_attribute', labelTr: 'niteliği vardır' }, { id: 'teaches', labelTr: 'öğretir' }], verses: corpus.verses.map(v => ({ id: v.id, complete: false, arabicHash: createHash('sha256').update(v.arabic).digest('hex') })), claims, mentions: [], relations };
  const atlasData = {
    metadata: { snapshotId: 'atlas-test', version: 'test', arabicSourceHash, ontologySnapshotId: 'ontology-test' },
    topics: [{ id: 'book', labelTr: 'Kitap', labelAr: 'كتاب' }], passages: [{ id: 'passage-test', verseIds: ['9:1', '10:1'], labelTr: 'Okuma bölümü', topicIds: ['book'] }],
    verseAnalyses: corpus.verses.map(v => ({ verseId: v.id, status: 'analyzed', analysisLevel: claims.some(c => c.verseId === v.id) ? 'semantic_draft' : 'morphology', wordCount: v.arabic.split(' ').length, morphology: { wordCount: v.arabic.split(' ').length }, discourse: { speechActs: [] }, eventFrames: [], topicEvidence: v.id === '9:1' ? [{ topicId: 'book', evidenceLevel: 'morphological', evidence: evidence('9:1', 'الْكِتَابِ') }] : [], passageIds: ['9:1', '10:1'].includes(v.id) ? ['passage-test'] : [], claimIds: claims.filter(c => c.verseId === v.id).map(c => c.id), openQuestionsTr: ['Bağlamdaki göndergeler ayrıca incelenebilir.'] })),
    relations: [{ id: 'structure-6', from: '1:1', to: '6:1', type: 'structural_parallel', evidenceLevel: 'structural', conceptIds: ['good_deeds'], evidence: [evidence('1:1'), evidence('6:1')], reasonTr: 'İki sınırlı Arapça yapının rollerini karşılaştırma önerisidir.', differenceTr: 'Birinde bildirim, diğerinde emir yapısı vardır.', status: 'structural_candidate' }],
  };
  const tafsirData = {
    sources: [{ id: 'tafsir-test', title: 'Birincil tefsir test kaynağı', url: 'https://example.test/tafsir' }],
    verifiedDocuments: [{ id: 'doc-1', sourceId: 'tafsir-test', url: 'https://example.test/tafsir/1', verification: 'indexed_primary_page_checked', recheckedInV4: true }],
    insights: [{ id: 'source-link', titleTr: 'Kaynakta açık karşılaştırma', kind: 'quran_explanation', status: 'source_attributed', from: { verseId: '1:1', arabicEvidence: [evidence('1:1')] }, to: { verseId: '8:1', arabicEvidence: [evidence('8:1')] }, reasonTr: 'Denetlenmiş kaynak bu iki ayet arasında açıklayıcı atıf yapar.', classification: { assignedBy: 'editorial', sourceSupportsRelation: true, formalUsulClaim: false }, sourceEvidence: { sourceId: 'tafsir-test', documentId: 'doc-1', url: 'https://example.test/tafsir/1', verification: 'indexed_primary_page_checked', referenceType: 'explicit_verse_reference', summaryTr: 'Kaynak atfının kısa özgün açıklaması.' } }],
  };
  return { corpus, ontologyData, atlasData, tafsirData, evidence };
}

test('every verse has an inspectable analysis, while analysis coverage never becomes complete interpretation', () => {
  const f = fixture(), atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { tafsirData: f.tafsirData });
  assert.equal(atlas.stats().analyzedVerses, 10);
  assert.equal(atlas.stats().completeSemanticVerses, 0);
  for (const verse of f.corpus.verses) {
    const inspected = atlas.inspectVerse(verse.id);
    assert(inspected.overviewTr && inspected.analysisLabelTr);
    assert.equal(inspected.reviewedComplete, false);
    assert.equal(inspected.coverage.meaningComplete, false);
  }
  assert.equal(atlas.inspectVerse('9:1').analysisLevel, 'morphology');
  assert.equal(atlas.inspectVerse('9:1').topics[0].evidenceLevel, 'morphological');
  assert.equal(atlas.inspectVerse('10:1').topics.length, 0, 'a passage topic cannot become every member verse’s topic');
  assert.equal(atlas.coverage({ surahId: 9 })[0].id, '9:1');
});

test('source-backed, specific and diverse links outrank a clique built only on a common attribute', () => {
  const f = fixture(), atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { tafsirData: f.tafsirData });
  const cards = atlas.relatedVerses('1:1', { limit: 3 });
  assert.equal(cards[0].id, '8:1');
  assert.equal(cards[0].layer, 'tafsir');
  assert.deepEqual(new Set(cards.slice(1).map(c => c.id)), new Set(['5:1', '6:1']));
  assert.equal(cards.some(c => 'confidence' in c || 'score' in c), false, 'ranking is not a truth probability');
  assert(cards.every(c => c.whyTr && c.differenceTr && c.evidencePanels.length >= 2));
  const all = atlas.relatedVerses('1:1', { limit: 20, layer: 'analytical' });
  assert(all.find(c => c.id === '2:1').rankReasonsTr.some(s => s.includes('önceliği azaltıldı')));
  assert.deepEqual(atlas.relatedVerses('1:1', { limit: 3 }).map(c => c.id), cards.map(c => c.id), 'ranking is deterministic');
});

test('unverified editorial comparisons cannot promote themselves to a tafsir source relation', () => {
  const f = fixture(); f.tafsirData.insights[0].classification.sourceSupportsRelation = false;
  let atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { tafsirData: f.tafsirData });
  assert.equal(atlas.explainRelation('source-link').layer, 'analytical');
  assert.equal(atlas.relatedVerses('1:1', { layer: 'tafsir' }).length, 0);
  const wrongDocument = fixture(); wrongDocument.tafsirData.insights[0].sourceEvidence.url = 'https://other.test/not-the-checked-document';
  atlas = createAtlas(wrongDocument.corpus, wrongDocument.ontologyData, wrongDocument.atlasData, { tafsirData: wrongDocument.tafsirData });
  assert.equal(atlas.explainRelation('source-link').layer, 'analytical');
  assert(atlas.explainRelation('source-link').evidencePanels.find(p => p.kind === 'source').verificationLabelTr.includes('henüz'));
});

test('lexical topics and passage proximity cannot create a semantic edge for an unsupported verse', () => {
  const f = fixture(), atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData);
  assert.deepEqual(atlas.relatedVerses('9:1'), []);
  assert.deepEqual(atlas.relatedVerses('10:1'), []);
  assert.equal(atlas.graph('9:1').nodes.length, 1);
  assert.equal(atlas.graph('9:1').edges.length, 0);
  assert.match(atlas.inspectVerse('9:1').relationNoticeTr, /yeterli dayanaklı/);
  assert.equal(atlas.inspectVerse('9:1').passages[0].id, 'passage-test');
});

test('Arabic evidence must be exact on both endpoints; source hashes and complete inventory are mandatory', () => {
  const badText = fixture(); badText.atlasData.relations[0].evidence[0].text = 'الله';
  assert.throws(() => createAtlas(badText.corpus, badText.ontologyData, badText.atlasData), /dayanağı eşleşmiyor/);
  const missing = fixture(); missing.atlasData.relations[0].evidence.pop();
  assert.throws(() => createAtlas(missing.corpus, missing.ontologyData, missing.atlasData), /iki ayette/);
  const wrongHash = fixture(); wrongHash.atlasData.metadata.arabicSourceHash = 'wrong';
  assert.throws(() => createAtlas(wrongHash.corpus, wrongHash.ontologyData, wrongHash.atlasData), /kaynak sürümleri/);
  const absent = fixture(); absent.atlasData.verseAnalyses.pop();
  assert.throws(() => createAtlas(absent.corpus, absent.ontologyData, absent.atlasData), /bütün korpus/);
  const inventedTopic = fixture(); inventedTopic.atlasData.verseAnalyses[9].topicEvidence = [{ topicId: 'book', evidenceLevel: 'semantic' }];
  assert.throws(() => createAtlas(inventedTopic.corpus, inventedTopic.ontologyData, inventedTopic.atlasData), /konusunun ayette Arapça dayanağı/);
});

test('edge details retain both original endpoints, source provenance and contextual differences', () => {
  const f = fixture(), atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { tafsirData: f.tafsirData });
  const detail = atlas.explainRelation('source-link', { focusVerseId: '8:1' });
  assert.equal(detail.id, '1:1');
  assert.equal(detail.from, '1:1');
  assert.equal(detail.to, '8:1');
  assert.equal(detail.endpoints.from.verse.arabic, f.corpus.verses[0].arabic);
  assert.equal(detail.endpoints.to.evidencePanels[0].text, f.corpus.verses[7].arabic);
  assert.equal(detail.formalUsulClaim, false);
  assert.equal(detail.evidencePanels.find(p => p.kind === 'source').sourceUrl, 'https://example.test/tafsir/1');
  const graph = atlas.graph('8:1', { layer: 'tafsir' });
  assert.equal(graph.edges[0].from, 'verse:8:1');
  assert.equal(graph.edges[0].sourceFrom, '1:1');
  assert.equal(atlas.explainRelation('structure-6').differenceTr, 'Birinde bildirim, diğerinde emir yapısı vardır.');
});

test('personal review changes rebuild the view while preserving cached immutable source indexes and provenance', () => {
  const f = fixture(), sourceBefore = JSON.stringify([f.ontologyData, f.atlasData]);
  const ontology = createOntology(f.corpus, f.ontologyData);
  let atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { ontology });
  assert(atlas.relatedVerses('1:1', { limit: 20 }).some(c => c.id === '5:1'));
  const log = appendReview(emptyReviewLog(f.ontologyData), { id: 'reject-1', claimId: 't-5', action: 'reject', reason: 'Özne çözümü için yeniden inceleme gerekli.', createdAt: '2026-12-10T12:00:00.000Z' }, { data: f.ontologyData, corpus: f.corpus });
  const reviewed = createOntology(f.corpus, f.ontologyData, { reviewLog: log });
  atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { ontology: reviewed });
  assert(!atlas.relatedVerses('1:1', { limit: 20 }).some(c => c.id === '5:1'));
  assert(atlas.relatedVerses('1:1', { limit: 20, includeRejected: true }).some(c => c.id === '5:1'));
  assert.equal(atlas.inspectVerse('5:1').claims.length, 0);
  assert.equal(JSON.stringify([f.ontologyData, f.atlasData]), sourceBefore);
});

test('changing Turkish presentation does not change selected graph neighbors', () => {
  const f = fixture(), atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData);
  const changedCorpus = structuredClone(f.corpus);
  for (const verse of changedCorpus.verses) verse.translation = 'Aynı Türkçe sözcükler: adalet sabır kitap rahmet.';
  const changed = createAtlas(changedCorpus, f.ontologyData, f.atlasData);
  assert.deepEqual(changed.relatedVerses('1:1').map(c => c.relationId), atlas.relatedVerses('1:1').map(c => c.relationId));
  assert.equal(changed.searchTopics('kitap')[0].id, 'book');
  assert.equal(changed.searchTopics('kitap nedir')[0].id, 'book');
  const topicVerses = changed.versesForTopic('book');
  assert.deepEqual(topicVerses.map(v => v.id), ['1:1', '5:1', '9:1']);
  assert.equal(topicVerses.at(-1).evidenceLevel, 'morphological');
  assert(!topicVerses.some(v => v.id === '10:1'), 'the passage topic is not promoted to verse membership');
});
