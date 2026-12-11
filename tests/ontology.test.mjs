import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createOntology, verifyOntologyCorpus, validateArabicEvidence, emptyReviewLog, appendReview, validateReviewLog, loadReviewLog, persistReviewLog, ONTOLOGY_REVIEW_KEY } from '../domain/ontology.mjs';

function fixture() {
  const corpus = { surahs: [{ id: 1, name: 'Fâtiha' }, { id: 2, name: 'Bakara' }], verses: [
    { id: '1:5', surah: 1, ayah: 5, arabic: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', translation: 'Yalnız sana ibadet ederiz.' },
    { id: '2:21', surah: 2, ayah: 21, arabic: 'يَا أَيُّهَا النَّاسُ اعْبُدُوا رَبَّكُمُ', translation: 'Rabbinize kulluk edin.' },
    { id: '2:22', surah: 2, ayah: 22, arabic: 'فَلَا تَجْعَلُوا لِلَّهِ أَنْدَادًا', translation: 'Allah için eşler koşmayın.' },
    { id: '2:23', surah: 2, ayah: 23, arabic: 'فَأْتُوا بِسُورَةٍ مِنْ مِثْلِهِ', translation: 'Bir sûre getirin.' },
  ] };
  const arabicSourceHash = createHash('sha256').update(corpus.verses.map(v => `${v.id}\t${v.arabic}`).join('\n')).digest('hex');
  const evidence = (id, phrase) => { const v = corpus.verses.find(v => v.id === id), start = v.arabic.indexOf(phrase); return { text: phrase, start, end: start + phrase.length, sourceId: 'tanzil_uthmani' }; };
  const data = {
    metadata: { schemaVersion: '1.0.0', version: 'test-1', snapshotId: 'test-1-' + arabicSourceHash.slice(0, 12), arabicSourceHash, extractionInput: 'arabic_only' },
    concepts: [{ id: 'allah', labelTr: 'Allah', labelAr: 'الله', kind: 'entity', parentIds: [] }, { id: 'people', labelTr: 'İnsanlar', labelAr: 'الناس', kind: 'entity', parentIds: [] }, { id: 'surah', labelTr: 'Sûre', labelAr: 'سورة', kind: 'concept', parentIds: [] }],
    predicates: [{ id: 'worships', labelTr: 'ibadet eder', kind: 'action' }, { id: 'brings', labelTr: 'getirir', kind: 'action' }],
    verses: corpus.verses.map(v => ({ id: v.id, coverage: 'pending' })),
    claims: [
      { id: 'c-1', verseId: '1:5', subjectId: 'people', predicateId: 'worships', objectId: 'allah', polarity: 'affirmed', modality: 'assertion', summaryTr: 'Kulluk yalnız Allah’a yöneltilir.', context: { speakerId: 'people' }, evidence: evidence('1:5', 'إِيَّاكَ نَعْبُدُ'), status: 'editorial_draft', method: 'editorial_arabic_annotation' },
      { id: 'c-2', verseId: '2:21', subjectId: 'people', predicateId: 'worships', objectId: 'allah', polarity: 'affirmed', modality: 'command', summaryTr: 'İnsanlara Rablerine kulluk emredilir.', context: { speakerId: null }, evidence: evidence('2:21', 'اعْبُدُوا رَبَّكُمُ'), status: 'rule_candidate', method: 'arabic_rule' },
    ],
    mentions: [{ id: 'm-1', verseId: '2:22', conceptId: 'allah', evidence: evidence('2:22', 'لِلَّهِ'), status: 'lexical_candidate' }],
    relations: [{ id: 'r-1', from: '1:5', to: '2:21', type: 'contextual_comparison', claimIds: ['c-1', 'c-2'], conceptIds: ['allah'], reasonTr: 'Bildirim ile emrin farklı bağlamları birlikte incelenir.', status: 'derived_candidate', derivation: { method: 'explicit_context_comparison', version: '1' } }],
  };
  return { corpus, data, evidence };
}
const event = (id, claimId, action, extra = {}) => ({ id, claimId, action, reason: 'Anlam yapısı Arapça pasajla birlikte incelendi.', createdAt: '2026-12-10T13:00:00.000Z', actor: 'local-user', ...extra });

test('semantic snapshot is anchored in complete Arabic source; translation changes cannot change it', async () => {
  const { corpus, data } = fixture(), before = JSON.stringify(corpus);
  assert.equal((await verifyOntologyCorpus(corpus, data)).verified, true);
  const changedTranslation = structuredClone(corpus);
  changedTranslation.verses[0].translation = 'Büsbütün farklı Türkçe kelimeler: sabır, adalet, haber.';
  assert.equal((await verifyOntologyCorpus(changedTranslation, data)).verified, true);
  const original = createOntology(corpus, data), changed = createOntology(changedTranslation, data);
  assert.deepEqual(changed.relatedVerses('1:5').map(x => x.id), original.relatedVerses('1:5').map(x => x.id));
  assert.equal(JSON.stringify(corpus), before);
  changedTranslation.verses[0].arabic += ' ';
  await assert.rejects(verifyOntologyCorpus(changedTranslation, data), /eşleşmiyor/);
});

test('exact UTF-16 evidence rejects normalized replacements and wrong offsets', () => {
  const { corpus, data } = fixture();
  assert.equal(validateArabicEvidence(data.claims[0].evidence, corpus.verses[0]), true);
  const bad = structuredClone(data); bad.claims[0].evidence.text = 'اياك نعبد';
  assert.throws(() => createOntology(corpus, bad), /dayanağı eşleşmiyor/);
  assert.equal(validateArabicEvidence({ text: 'ع', start: 2, end: 3 }, { arabic: '😀ع' }), true);
  assert.equal(validateArabicEvidence({ text: 'ع', start: 1, end: 2 }, { arabic: '😀ع' }), false);
});

test('all verse nodes exist while partial semantics, mentions-only and pending stay distinct', () => {
  const { corpus, data } = fixture(), ontology = createOntology(corpus, data), stats = ontology.stats();
  assert.equal(stats.totalVerses, 4); assert.equal(stats.semanticVerses, 2); assert.equal(stats.mentionsOnly, 1); assert.equal(stats.pendingVerses, 1); assert.equal(stats.completeSemanticVerses, 0);
  assert.equal(ontology.verse('2:22').coverage, 'mentions_only'); assert.equal(ontology.verse('2:23').coverage, 'pending');
  assert.equal(ontology.verse('1:5').partial, true);
  const absent = structuredClone(data); absent.verses.pop(); assert.throws(() => createOntology(corpus, absent), /envanteri/);
});

test('shared words or concepts never create an unmaterialized semantic verse edge', () => {
  const { corpus, data } = fixture(); data.relations = [];
  const ontology = createOntology(corpus, data);
  assert.deepEqual(ontology.relatedVerses('1:5'), []);
  assert.deepEqual(ontology.relatedVerses('2:22'), []);
  assert.equal(ontology.semanticGraph('2:22').edges.length, 0);
  assert.equal(ontology.semanticGraph('2:22', { includeMentions: true }).edges[0].type, 'mentions');
});

test('semantic graph preserves typed role direction, original Arabic and modality differences', () => {
  const { corpus, data } = fixture(), ontology = createOntology(corpus, data), graph = ontology.semanticGraph('1:5');
  assert(graph.nodes.some(n => n.id === 'claim:c-1' && n.modality === 'assertion'));
  assert(graph.nodes.some(n => n.id === 'claim:c-2' && n.modality === 'command'));
  assert(graph.edges.some(e => e.from === 'claim:c-1' && e.to === 'concept:people' && e.type === 'subject'));
  assert(graph.edges.some(e => e.from === 'claim:c-1' && e.to === 'concept:allah' && e.type === 'object'));
  assert.equal(ontology.claim('c-1').evidence.text, data.claims[0].evidence.text);
  const invalid = structuredClone(data); invalid.relations[0].claimIds = ['c-1', 'm-1'];
  assert.throws(() => createOntology(corpus, invalid), /dayanağı eksik/);
});

test('personal acceptance never promotes source status; rejection removes supported edges; reset keeps history', () => {
  const { corpus, data } = fixture();
  let log = appendReview(emptyReviewLog(data), event('e1', 'c-1', 'accept'), { data, corpus });
  let ontology = createOntology(corpus, data, { reviewLog: log });
  assert.equal(ontology.claim('c-1').status, 'editorial_draft'); assert.equal(ontology.claim('c-1').reviewStatus, 'user_accepted');
  log = appendReview(log, event('e2', 'c-1', 'reject'), { data, corpus });
  ontology = createOntology(corpus, data, { reviewLog: log });
  assert.equal(ontology.relatedVerses('1:5').length, 0); assert.equal(ontology.relatedVerses('1:5', { includeRejected: true }).length, 1);
  log = appendReview(log, event('e3', 'c-1', 'reset'), { data, corpus });
  assert.equal(log.events.length, 3); assert.equal(log.revision, 3);
  assert.equal(createOntology(corpus, data, { reviewLog: log }).relatedVerses('1:5').length, 1);
});

test('new structured proposal fills a pending verse immediately without modifying the source snapshot', () => {
  const { corpus, data, evidence } = fixture(), before = JSON.stringify(data);
  const proposal = { labelTr: 'Kişisel inceleme önerisi', subjectId: 'people', predicateId: 'worships', objectId: 'allah', conceptIds: ['allah'], polarity: 'affirmed', modality: 'assertion', contextVerseIds: ['2:23'], evidence: evidence('2:23', 'فَأْتُوا') };
  const log = appendReview(emptyReviewLog(data), event('p1', 'user-claim:test', 'propose', { verseId: '2:23', proposal }), { data, corpus });
  const ontology = createOntology(corpus, data, { reviewLog: log });
  assert.equal(ontology.claim('user-claim:test').status, 'user_draft'); assert.equal(ontology.claim('user-claim:test').reviewStatus, 'proposed');
  assert.deepEqual(ontology.claim('user-claim:test').context.contextVerseIds, ['2:23']);
  assert.equal(ontology.verse('2:23').coverage, 'semantic_draft'); assert.equal(ontology.stats().userClaims, 1);
  assert.equal(ontology.relatedVerses('2:23')[0].id, '1:5');
  assert.equal(ontology.relatedVerses('2:23')[0].relations[0].status, 'user_derived_candidate');
  assert.equal(ontology.relatedVerses('2:23').some(v => v.id === '2:21'), false, 'assertion must not match command automatically');
  assert.equal(JSON.stringify(data), before);
  // Exact text anchoring validates evidence integrity, not a user's theology.
  assert.equal(ontology.stats().completeSemanticVerses, 0);
});

test('proposal cannot invent source text, identities, concepts or a reviewed source status', () => {
  const { corpus, data, evidence } = fixture();
  const proposal = { labelTr: 'Bir öneri', subjectId: null, predicateId: 'brings', objectId: 'surah', polarity: 'affirmed', modality: 'command', evidence: evidence('2:23', 'فَأْتُوا') };
  const base = event('p1', 'user-claim:test', 'propose', { verseId: '2:23', proposal });
  assert.throws(() => appendReview(emptyReviewLog(data), { ...base, proposal: { ...proposal, evidence: { ...proposal.evidence, text: 'değişti' } } }, { data, corpus }), /dayanağı/);
  assert.throws(() => appendReview(emptyReviewLog(data), { ...base, proposal: { ...proposal, predicateId: 'invented' } }, { data, corpus }), /Bilinmeyen/);
  assert.throws(() => appendReview(emptyReviewLog(data), { ...base, claimId: 'c-1' }, { data, corpus }), /Geçersiz/);
  const log = appendReview(emptyReviewLog(data), { ...base, actor: 'expert', status: 'source_attributed', proposal: { ...proposal, status: 'reviewed' } }, { data, corpus });
  assert.equal(log.events[0].actor, 'local-user'); assert.equal(log.events[0].proposal.status, undefined); assert.equal(log.events[0].status, undefined);
});

test('correction proposal remains separate from source roles and can be reviewed later', () => {
  const { corpus, data } = fixture();
  const log = appendReview(emptyReviewLog(data), event('flag1', 'c-1', 'flag', { proposal: { subjectId: null, summaryTr: 'Özne bağlamı yeniden incelenmeli.' } }), { data, corpus });
  const claim = createOntology(corpus, data, { reviewLog: log }).claim('c-1');
  assert.equal(claim.subjectId, 'people'); assert.equal(claim.proposedCorrection.subjectId, null); assert.equal(claim.reviewStatus, 'flagged');
});

test('review imports enforce version, source hash, append order and meaningful reasons', () => {
  const { corpus, data } = fixture(), empty = emptyReviewLog(data);
  assert.throws(() => validateReviewLog({ ...empty, arabicSourceHash: 'other' }, { data, corpus }), /sürümüne/);
  assert.throws(() => appendReview(empty, event('e1', 'c-1', 'accept', { reason: '' }), { data, corpus }), /gerekçe/);
  const log = appendReview(empty, event('e1', 'c-1', 'accept'), { data, corpus });
  assert.throws(() => appendReview(log, event('e2', 'c-1', 'reset'), { data, corpus, expectedRevision: 0 }), /sürümü değişti/);
  assert.throws(() => appendReview(log, event('e1', 'c-2', 'accept'), { data, corpus }), /yinelenen/);
  assert.throws(() => validateReviewLog({ ...log, revision: 0 }, { data, corpus }), /sırası/);
});

test('stale device review data is preserved and failed save has no partial effect', () => {
  const { corpus, data } = fixture(), previous = { ...emptyReviewLog(data), snapshotId: 'old' };
  let value = JSON.stringify(previous), writes = 0;
  const storage = { getItem: () => value, setItem: () => { writes++; throw new Error('quota'); } };
  const loaded = loadReviewLog(storage, { data, corpus });
  assert.equal(loaded.log.revision, 0); assert.equal(loaded.staleLog.snapshotId, 'old'); assert(loaded.warning);
  const next = appendReview(emptyReviewLog(data), event('e1', 'c-1', 'accept'), { data, corpus });
  assert.throws(() => persistReviewLog(storage, next, { data, corpus }), /quota/);
  assert.equal(value, JSON.stringify(previous)); assert.equal(writes, 1); assert.equal(next.revision, 1);
  const memory = new Map(); persistReviewLog({ setItem: (key, value) => memory.set(key, value) }, next, { data, corpus });
  assert.equal(JSON.parse(memory.get(ONTOLOGY_REVIEW_KEY)).revision, 1);
});

test('RDF exports claims, polarity, Arabic evidence, typed roles and personal review without upgrading provenance', () => {
  const { corpus, data } = fixture();
  const log = appendReview(emptyReviewLog(data), event('e1', 'c-1', 'accept', { reason: 'Açıklama: "alıntı"\nYeni satır.' }), { data, corpus });
  const ontology = createOntology(corpus, data, { reviewLog: log });
  const jsonld = JSON.parse(ontology.exportGraph({ format: 'jsonld' }));
  const claim = jsonld['@graph'].find(x => x['@type'] === 'aa:SemanticClaim');
  assert.equal(claim['aa:sourceStatus'], 'editorial_draft'); assert.equal(claim['aa:reviewStatus'], 'user_accepted');
  assert.equal(claim['aa:arabicEvidence']['@value'], data.claims[0].evidence.text);
  assert(claim['rdf:subject']['@id'].endsWith('/people')); assert(claim['rdf:object']['@id'].endsWith('/allah'));
  const ttl = ontology.exportGraph({ format: 'turtle' }); assert.match(ttl, /aa:startUtf16/); assert.match(ttl, /aa:PersonalReview/); assert.match(ttl, /\\"alıntı\\"\\nYeni/);
  assert.equal(JSON.parse(ontology.exportGraph({ format: 'json', verseIds: ['1:5'] })).relations.length, 0);
});
