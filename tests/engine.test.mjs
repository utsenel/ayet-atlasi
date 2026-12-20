import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, normalizeText } from '../domain/engine.mjs';

const corpus = {
  surahs: [{ id: 6, name: 'En‘âm', aliases: ['Enam'], verseCount: 165 }, { id: 31, name: 'Lokman', verseCount: 34 }, { id: 1, name: 'Fâtiha', verseCount: 7 }],
  sources: [{ id: 'sample-tr', title: 'Kontrollü test kaynağı', url: 'https://example.org/source', license: 'Test fixture', version: '1' }],
  verses: [
    { id: '6:82', surah: 6, ayah: 82, arabic: 'ٱلَّذِينَ آمَنُوا وَلَمْ يَلْبِسُوا إِيمَانَهُم بِظُلْمٍ', translation: 'İmanlarına zulüm karıştırmayanlar güvendedir.', translationSourceId: 'sample-tr' },
    { id: '31:13', surah: 31, ayah: 13, arabic: 'إِنَّ الشِّرْكَ لَظُلْمٌ عَظِيمٌ', translation: 'Şirk büyük bir zulümdür.', translationSourceId: 'sample-tr' },
    { id: '6:83', surah: 6, ayah: 83, arabic: 'العلم والحكمة', translation: 'Bilgi ve hikmet hakkında bir örnek.', translationSourceId: 'sample-tr' },
    { id: '6:84', surah: 6, ayah: 84, arabic: 'العلم والحكمة', translation: 'Bilgi ve hikmet üzerine başka örnek.', translationSourceId: 'sample-tr' },
    { id: '1:1', surah: 1, ayah: 1, arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', translation: 'Allah adıyla.', translationSourceId: 'sample-tr' },
    { id: '1:2', surah: 1, ayah: 2, arabic: 'بسم الله الرحمن الرحيم', translation: 'Allah.', translationSourceId: 'sample-tr' },
    { id: '1:3', surah: 1, ayah: 3, arabic: 'العدل', translation: 'Adaletli davranın.', translationSourceId: 'sample-tr' },
  ],
};
const evidence = { sourceId: 'bukhari', url: 'https://sunnah.com/bukhari:4776', locator: '4776', summary: 'Bu iki ayetin bağlantısını ele alan rivayet.' };
const graph = {
  sources: [{ id: 'bukhari', title: 'Buhârî', url: 'https://sunnah.com/bukhari:4776' }],
  relations: [
    { id: 'quran-reference', from: '6:82', to: '31:13', type: 'source_reference', label: 'Rivayette atıf', status: 'source_attributed', evidence },
    { id: 'unreviewed', from: '31:13', to: '6:83', type: 'theme', label: 'İncelenmemiş öneri', status: 'candidate', evidence: {} },
    { id: 'invalid', from: '99:999', to: '6:82', type: 'source_reference', status: 'source_attributed', evidence },
  ],
  hadiths: [{ id: 'bukhari:4776', collection: 'Buhârî', number: '4776', title: 'Zulüm ifadesine dair rivayet', summary: 'Örnek kayıt açıklaması.', sourceId: 'bukhari', url: 'https://sunnah.com/bukhari:4776', verseIds: ['6:82', '31:13'], relationStatus: 'source_attributed' }],
};

test('original Arabic and Turkish remain byte-for-byte unchanged', () => {
  const original = JSON.stringify(corpus);
  const e = createEngine(corpus, graph);
  e.search('zulüm'); e.neighbors('6:82'); e.answer('6:82'); e.exportGraph({ includeText: true });
  assert.equal(JSON.stringify(corpus), original);
  assert.equal(e.verse('6:82').arabic, corpus.verses[0].arabic);
});

test('Turkish letters and Arabic vowel marks normalize only in derived search', () => {
  assert.equal(normalizeText('İMAN ŞÜKÜR ÇAĞRI'), 'iman sukur cagri');
  assert.equal(normalizeText('إِنَّ الشِّرْكَ'), 'ان الشرك');
  const e = createEngine(corpus, graph);
  assert.equal(e.search('الشرك')[0].id, '31:13');
  assert.equal(e.search('zulüm')[0].id, '6:82');
  assert.equal(e.search('adalet')[0].id, '1:3');
});

test('direct references and surah names resolve with ranges and invalid references do not fall back', () => {
  const e = createEngine(corpus, graph);
  assert.deepEqual(e.search('6:82–84').map(v => v.id), ['6:82', '6:83', '6:84']);
  assert.equal(e.search('Lokman 13')[0].id, '31:13');
  assert.deepEqual(e.search('6:999 zulüm'), []);
  assert.equal(e.search('Fatiha').length, 3);
});

test('topic search distinguishes clothing from a metaphorical covering', () => {
  const e = createEngine({ verses: [
    { id: '6:25', surah: 6, ayah: 25, translation: 'Kalplerinin üzerine örtüler koyduk.' },
    { id: '33:59', surah: 33, ayah: 59, translation: 'Dış örtülerini üstlerine almalarını söyle.' },
    { id: '24:31', surah: 24, ayah: 31, translation: 'Başörtülerini yakalarının üzerine örtsünler.' },
  ] });
  for (const query of ['Örtünme', 'tesettür', 'Baş örtüsü', 'Kur’an’da örtünme var mı?', 'Kadınların örtünmesi ile ilgili ayetler']) {
    assert.deepEqual(e.search(query).map(v => v.id), ['24:31', '33:59']);
    assert.match(e.search(query)[0].topicReason, /Başörtüsü/);
  }
  assert.equal(e.search('kalbin örtüsü')[0].id, '6:25');
  assert.equal(e.search('24:31')[0].matchType, 'reference');
});

test('unknown questions and stopword-only questions do not invent source evidence', () => {
  const e = createEngine(corpus, graph);
  for (const input of ['', null, 'kuantumsal roketmotoru', 'kuran ayetleri hakkında anlat']) {
    assert.deepEqual(e.search(input), []);
    assert.equal(e.answer(input).status, 'no_evidence');
    assert.deepEqual(e.answer(input).citations, []);
  }
});

test('hadith source identity does not upgrade unreviewed thematic verse mappings', () => {
  const h = { ...graph.hadiths[0], relationStatus: undefined, verseLinks: [{ verseId: '6:82', status: 'source_attributed', evidence }, { verseId: '31:13', status: 'candidate', evidence }] };
  const e = createEngine(corpus, { hadiths: [h] });
  assert.equal(e.neighbors('6:82', { mode: 'hadith', includeCandidates: false }).edges.length, 1);
  assert.equal(e.neighbors('31:13', { mode: 'hadith', includeCandidates: false }).edges.length, 0);
  assert.equal(e.neighbors('31:13', { mode: 'hadith', includeCandidates: true }).edges[0].status, 'candidate');
});

test('hadith layer and verse layer remain selectable and edge provenance is retained', () => {
  const e = createEngine(corpus, graph);
  const v = e.neighbors('6:82', { mode: 'verses', includeCandidates: false });
  assert.deepEqual(v.nodes.map(n => n.id), ['6:82', '31:13']);
  assert.equal(v.edges[0].evidence.url, evidence.url);
  const h = e.neighbors('6:82', { mode: 'hadith', includeCandidates: false });
  assert.deepEqual(h.nodes.map(n => n.id), ['6:82', 'bukhari:4776']);
  assert.equal(h.nodes[1].kind, 'hadith');
  const all = e.neighbors('6:82', { includeCandidates: false });
  assert.equal(all.edges.length, 3, 'visible verse–hadith triangle must keep all three source edges');
});

test('analytical candidates require discriminative content and repeated basmala creates no edge', () => {
  const e = createEngine(corpus, graph);
  const candidates = e.neighbors('6:83', { includeCandidates: true }).edges;
  const lexical = candidates.find(edge => ['lexical', 'phrase'].includes(edge.type) && [edge.from, edge.to].includes('6:84'));
  assert.ok(lexical);
  assert.equal(lexical.status, 'candidate');
  assert.ok(lexical.sharedTerms.length >= 2);
  assert.deepEqual(e.neighbors('1:1').edges, []);
  assert.equal(e.neighbors('6:83', { includeCandidates: false }).edges.length, 0);
  assert.equal(e.relation(lexical.id), lexical, 'details must resolve newly generated neighbor edges');
});

test('shortest path uses source graph by default and does not assert a missing connection is impossible', () => {
  const e = createEngine(corpus, graph);
  const p = e.path('6:82', '31:13');
  assert.equal(p.found, true); assert.equal(p.distance, 1);
  assert.equal(e.path('6:82', '6:83').reason, 'not_in_current_graph');
  const candidate = e.path('6:82', '6:83', { includeCandidates: true });
  assert.equal(candidate.found, true); assert.equal(candidate.includesCandidates, true);
  assert.equal(e.path('6:82', '999:999').reason, 'invalid_reference');
  assert.equal(e.path('6:82', '6:82').distance, 0);
});

test('duplicate IDs are rejected; dangling references counted and excluded', () => {
  assert.throws(() => createEngine({ verses: [corpus.verses[0], corpus.verses[0]] }), /Yinelenen/);
  const e = createEngine(corpus, graph);
  assert.equal(e.stats().rejectedRelations, 1);
  assert.equal(e.stats().verseVerseRelations, 2);
  assert.equal(e.stats().verseHadithRelations, 2);
  const malformed = createEngine(corpus, { relations: [null, undefined, [], { from: '6:82' }] });
  assert.equal(malformed.stats().rejectedRelations, 4);
  assert.equal(malformed.stats().relations, 0);
});

test('a claimed verified relationship without provenance is downgraded to candidate', () => {
  const e = createEngine(corpus, { relations: [{ from: '6:83', to: '1:3', status: 'source_attributed' }] });
  assert.equal(e.relations[0].status, 'candidate');
  assert.equal(e.path('6:83', '1:3').found, false);
});

test('comparison retains source differences and explicit graph connections', () => {
  const e = createEngine(corpus, graph);
  const result = e.compare(['6:82', '31:13', '6:82']);
  assert.equal(result.verses.length, 2);
  assert.equal(result.relations.length, 1);
  assert.equal(result.commonNeighbors[0].id, 'bukhari:4776');
});

test('answer is explicitly extractive and quotes the stored text exactly', () => {
  const e = createEngine(corpus, graph), a = e.answer('6:82');
  assert.equal(a.engine, 'extractive');
  assert.equal(a.status, 'supported');
  assert.equal(a.sections[0].text, corpus.verses[0].translation);
  assert.ok(a.hadiths.some(h => h.id === 'bukhari:4776'));
  assert.ok(a.citations.every(c => c.id && c.label && c.url));
  assert.ok(a.relations.every(r => r.status !== 'candidate'));
});

test('JSON-LD and Turtle export assertions and provenance without silently exporting source text', () => {
  const e = createEngine(corpus, graph);
  e.neighbors('6:83');
  const doc = JSON.parse(e.exportGraph({ verseIds: ['6:82', '31:13'] }));
  const assertion = doc['@graph'].find(item => item['@type'] === 'aa:RelationAssertion');
  assert.equal(assertion['aa:status'], 'source_attributed');
  assert.ok(assertion['prov:wasDerivedFrom']);
  assert.ok(doc['@graph'].every(item => !item['aa:arabic']));
  const ttl = e.exportGraph({ format: 'turtle', verseIds: ['6:82'], includeText: true });
  assert.match(ttl, /@prefix prov:/);
  assert.ok(ttl.includes(JSON.stringify(corpus.verses[0].arabic) + '@ar'));
  assert.doesNotMatch(ttl, /undefined/);
  assert.throws(() => e.exportGraph({ format: 'xml' }), /Desteklenen/);
});

test('export escapes malicious literal content as data', () => {
  const e = createEngine({ ...corpus, verses: [{ ...corpus.verses[0], translation: '" ; <https://evil.test> <https://evil.test> "x\n\\' }] });
  const json = JSON.parse(e.exportGraph({ includeText: true }));
  assert.equal(json['@graph'][0]['aa:translation']['@value'], e.verses[0].translation);
  const turtle = e.exportGraph({ format: 'turtle', includeText: true });
  assert.ok(turtle.includes(JSON.stringify(e.verses[0].translation) + '@tr'));
});
