import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEngine } from '../domain/engine.mjs';

const corpus = JSON.parse(readFileSync(new URL('../data/corpus.json', import.meta.url), 'utf8'));
const graph = JSON.parse(readFileSync(new URL('../data/relations.json', import.meta.url), 'utf8'));
const engine = createEngine(corpus, graph);
const peer = (edge, id) => edge.from === id ? edge.to : edge.from;
const direct = (id, options = {}) => engine.neighbors(id, { mode: 'verses', limit: 12, ...options }).edges.filter(e => e.from === id || e.to === id);

test('v2: reviewed examples are not crowded out by generic faith and closing formula words', () => {
  const cases = [
    ['6:82', ['31:13'], ['49:15', '9:18', '98:7']],
    ['49:6', ['17:36'], ['8:27', '61:2', '60:13']],
    ['94:5', ['94:6'], ['9:63', '79:26', '33:5']],
    ['2:183', ['2:185'], ['10:102', '59:10', '3:130']],
    ['4:135', ['5:8', '16:90'], ['4:128', '9:28', '4:170']],
    ['2:261', ['57:18'], ['2:247', '5:54', '3:73']],
  ];
  for (const [id, wanted, noise] of cases) {
    const edges = direct(id);
    for (const target of wanted) assert.ok(edges.some(e => peer(e, id) === target), `${id}: expected research link ${target}`);
    for (const target of noise) assert.ok(!edges.some(e => peer(e, id) === target && ['phrase', 'lexical'].includes(e.type)), `${id}: generic automatic relation ${target} must be absent`);
  }
});

test('v2: an explanatory citation precedes editorial and automatic comparisons', () => {
  const edges = direct('6:82');
  assert.equal(edges[0].status, 'source_attributed');
  assert.equal(edges[0].family, 'tafsir');
  assert.equal(edges[0].evidenceType, 'source_citation');
  const thematic = direct('2:45').filter(e => e.status === 'candidate');
  const firstGenerated = thematic.findIndex(e => ['phrase', 'lexical'].includes(e.type));
  assert.ok(thematic.some(e => peer(e, '2:45') === '2:153'));
  if (firstGenerated >= 0) assert.ok(thematic.slice(firstGenerated).every(e => ['phrase', 'lexical'].includes(e.type)));
});

test('v2: Arabic and Turkish matches cannot double-count a single translated concept', () => {
  const e = createEngine({ verses: [
    { id: '1:1', surah: 1, ayah: 1, translation: 'Su akar.', arabic: 'ماء' },
    { id: '1:2', surah: 1, ayah: 2, translation: 'Su gökyüzünde.', arabic: 'ماء' },
  ] });
  assert.deepEqual(e.neighbors('1:1').edges, []);
});

test('v2: discriminative repeated expressions survive with explicit non-interpretive labels', () => {
  const pair = direct('94:5', { perspective: 'analytic', analysisKind: 'phrase' }).find(e => peer(e, '94:5') === '94:6');
  assert.ok(pair);
  assert.equal(pair.status, 'candidate');
  assert.equal(pair.family, 'analytic');
  assert.equal(pair.evidenceType, 'text_pattern');
  assert.ok(['tr', 'ar'].includes(pair.language));
  assert.ok(pair.sharedPhraseDisplay.length > 0);
  assert.match(pair.scopeNote, /hüküm|anlam/);
  assert.ok(direct('2:45', { analysisKind: 'phrase' }).some(e => peer(e, '2:45') === '2:153'));
  const refrain = direct('55:13', { analysisKind: 'phrase' });
  assert.ok(refrain.some(e => peer(e, '55:13') === '55:16'));
  assert.ok(refrain.every(e => e.evidenceType === 'text_pattern' && e.status === 'candidate'));
});

test('v2: tafsir and analytical lenses filter evidence categories without changing attribution', () => {
  const sourced = direct('6:82', { perspective: 'tafsir' });
  assert.ok(sourced.length > 0);
  assert.ok(sourced.every(e => ['source_attributed', 'reviewed'].includes(e.status)));
  const analytical = direct('94:5', { perspective: 'analytic' });
  assert.ok(analytical.length > 0);
  assert.ok(analytical.every(e => e.status === 'candidate'));
  assert.ok(direct('94:5', { includeAutomatic: false }).every(e => !['phrase', 'lexical'].includes(e.type)));
  assert.ok(direct('94:5', { analysisKind: 'phrase' }).every(e => e.analysisKind === 'phrase'));
});

test('v2: canonical adjacency is opt-in, separate from source/semantic links and bounded to a surah', () => {
  const verses = corpus.verses.filter(v => ['1:1', '1:2', '2:1'].includes(v.id));
  const e = createEngine({ verses });
  assert.deepEqual(e.neighbors('1:1', { includeAutomatic: false }).edges, []);
  const sequence = e.neighbors('1:1', { includeAutomatic: false, analysisKind: 'sequence' });
  assert.deepEqual(sequence.nodes.map(n => n.id), ['1:1', '1:2']);
  assert.equal(sequence.edges[0].evidenceType, 'sequence_position');
  assert.deepEqual(e.neighbors('1:1', { analysisKind: 'sequence', includeContext: false }).edges, [], 'explicitly disabling context must override the sequence shortcut');
  assert.equal(e.path('1:1', '1:2').found, false);
  const path = e.path('1:1', '1:2', { includeCandidates: true, analysisKind: 'sequence' });
  assert.equal(path.includesSequence, true);
  assert.equal(path.interpretation, 'research_path_only');
});

test('v2: grouped tafsir reference scope and source direction survive RDF export', () => {
  const evidence = { sourceId: 'diyanet', documentId: 'diyanet-ali17', url: 'https://kuran.diyanet.gov.tr/mushaf', locator: '3:16–17 tefsiri', summary: 'Grup içindeki belirli bir açıklamada başvurulan ayet.',
    sourceRange: '3:16–17', targetRange: '2:153', referenceScope: '3:17 hakkındaki paragraf', scopeNote: 'Atıf bu paragrafla sınırlıdır.', verification: 'indexed_primary_page_checked', retrievedAt: '2026-12-10' };
  const e = createEngine({ verses: corpus.verses.filter(v => ['3:17', '2:153'].includes(v.id)) }, { relations: [{ id: 'scope-test', from: '3:17', to: '2:153', type: 'tafsir_reference', direction: 'directed', relationSubtype: 'explicit_cross_reference', status: 'source_attributed', evidence }] });
  assert.deepEqual(e.relations[0].evidence, evidence);
  assert.equal(e.relations[0].scopeNote, evidence.scopeNote);
  const assertion = JSON.parse(e.exportGraph())['@graph'].find(item => item['@type'] === 'aa:RelationAssertion');
  assert.equal(assertion['aa:documentId'], 'diyanet-ali17');
  assert.equal(assertion['aa:direction'], 'directed');
  assert.equal(assertion['aa:relationSubtype'], 'explicit_cross_reference');
  assert.equal(assertion['aa:sourceRange'], '3:16–17');
  assert.equal(assertion['aa:targetRange'], '2:153');
  assert.equal(assertion['aa:referenceScope'], evidence.referenceScope);
  assert.equal(assertion['aa:verification'], evidence.verification);
  assert.match(assertion['aa:subject']['@id'], /3%3A17/);
  assert.match(assertion['aa:object']['@id'], /2%3A153/);
});

test('v2: comparison reveals shared expressions and their candidate provenance', () => {
  const comparison = engine.compare(['94:5', '94:6']);
  assert.ok(comparison.sharedPhrases.length > 0);
  assert.ok(comparison.sharedPhrases.some(p => p.language === 'ar' && p.wordCount >= 3));
  assert.ok(engine.compare(['2:45', '2:153']).sharedPhrases.some(p => p.language === 'tr' && /Sabır/.test(p.text))); 
  assert.ok(comparison.relations.some(e => e.type === 'phrase' && e.status === 'candidate'));
});

test('v2: export honors analytical family and does not leak previously viewed context edges', () => {
  engine.neighbors('94:5', { includeContext: true });
  const filtered = JSON.parse(engine.exportGraph({ format: 'json', verseIds: ['94:4', '94:5', '94:6'], includeCandidates: true, perspective: 'analytic', analysisKind: 'phrase' }));
  assert.ok(filtered.relations.length > 0);
  assert.ok(filtered.relations.every(e => e.analysisKind === 'phrase'));
  const curatedOnly = JSON.parse(engine.exportGraph({ format: 'json', verseIds: ['94:4', '94:5', '94:6'], includeCandidates: true, includeAutomatic: false, includeContext: false }));
  assert.ok(curatedOnly.relations.every(e => !['phrase', 'lexical', 'sequence'].includes(e.type)));
});


test('v2: general heaven-earth and closing attribute formulae do not connect the light verse by themselves', () => {
  const edges = direct('24:35');
  for (const target of ['3:189', '24:42', '57:5', '57:3', '45:3']) assert.ok(!edges.some(e => peer(e, '24:35') === target && ['phrase', 'lexical'].includes(e.type)));
  const names = direct('2:255', { analysisKind: 'phrase' });
  assert.ok(names.some(e => peer(e, '2:255') === '3:2'), 'distinctive Hayy/Qayyum phrase remains discoverable');
  const refrain = direct('55:13', { analysisKind: 'phrase' });
  assert.ok(refrain.every(e => e.language === 'ar' && e.patternClass === 'exact_arabic_repetition'));
});


test('v2: path and export honor verse-only versus verse-hadith layer filters', () => {
  const evidence = { sourceId: 'fixture', url: 'https://example.org/record', locator: 'Test', summary: 'Kontrollü kaynak ilişkisi' };
  const e = createEngine({ verses: corpus.verses.filter(v => ['6:82', '31:13'].includes(v.id)) }, {
    relations: [{ id: 'pair', from: '6:82', to: '31:13', type: 'source_reference', status: 'source_attributed', evidence }],
    hadiths: [{ id: 'hadith:1', verseIds: ['6:82', '31:13'], relationStatus: 'source_attributed', sourceId: 'fixture', url: evidence.url }],
  });
  assert.equal(e.path('6:82', '31:13', { mode: 'verses' }).distance, 1);
  const throughHadith = e.path('6:82', '31:13', { mode: 'hadith' });
  assert.equal(throughHadith.distance, 2);
  assert.equal(throughHadith.nodes[1].kind, 'hadith');
  const verses = JSON.parse(e.exportGraph({ format: 'json', mode: 'verses' }));
  assert.equal(verses.hadiths.length, 0);
  assert.equal(verses.relations.length, 1);
  const hadith = JSON.parse(e.exportGraph({ format: 'json', mode: 'hadith' }));
  assert.equal(hadith.relations.length, 2);
  assert.ok(hadith.relations.every(edge => [edge.from, edge.to].includes('hadith:1')));
});


test('v2: personal relation records cannot be promoted to sourced evidence inside the engine', () => {
  const e = createEngine({ verses: corpus.verses.filter(v => ['6:82', '31:13'].includes(v.id)) }, {
    relations: [{ id: 'personal-claim', from: '6:82', to: '31:13', type: 'personal', status: 'source_attributed', evidence: { sourceId: 'personal-notebook', url: 'https://example.org/my-note' } }],
  });
  assert.equal(e.relations[0].status, 'candidate');
  assert.equal(e.relations[0].family, 'personal');
  assert.equal(e.path('6:82', '31:13').found, false);
  assert.equal(JSON.parse(e.exportGraph({ format: 'json' })).relations.length, 0);
});
