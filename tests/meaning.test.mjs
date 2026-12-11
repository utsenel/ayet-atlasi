import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { compileMeaning } from '../scripts/build-meaning.mjs';
import { createMeaningGraph } from '../domain/meaning.mjs';
import { createAtlas } from '../domain/atlas.mjs';
import { createOntology, appendReview, emptyReviewLog } from '../domain/ontology.mjs';

const actualCorpus = JSON.parse(await readFile(new URL('../data/corpus.json', import.meta.url), 'utf8'));
const actualOntology = JSON.parse(await readFile(new URL('../data/ontology.json', import.meta.url), 'utf8'));

function fixture() {
  const ids = ['1:1', '2:188', '3:103', '4:94', '17:36', '49:6', '112:3'];
  const corpus = { ...actualCorpus, verses: actualCorpus.verses.filter(v => ids.includes(v.id)) };
  const hash = createHash('sha256').update(corpus.verses.map(v => `${v.id}\t${v.arabic}`).join('\n')).digest('hex');
  const ontologyData = { ...actualOntology, metadata: { ...actualOntology.metadata, snapshotId: 'v3-fixture-unchanged', arabicSourceHash: hash }, verses: actualOntology.verses.filter(v => ids.includes(v.id)), claims: actualOntology.claims.filter(c => ids.includes(c.verseId)), mentions: [], relations: [] };
  const priorA = ontologyData.claims.find(c => c.verseId === '49:6'), priorB = ontologyData.claims.find(c => c.verseId === '3:103');
  ontologyData.relations.push({ id: 'prior-role-comparison', from: '49:6', to: '3:103', type: 'contextual_comparison', claimIds: [priorA.id, priorB.id], conceptIds: ['believers'], reasonTr: 'Önceki katmandaki kişi ve fiil örüntüsünü inceleme adayı.', status: 'derived_candidate' });
  const role = (id, labelTr) => ({ id, labelTr, resolution: 'explicit_address' });
  const proposition = (id, verseId, statementTr, patternAr, predicateId, extra = {}) => ({ id, verseId, familyIds: ['knowledge'], statementTr, patternAr, actor: role('believers', 'Hitap edilen müminler'), predicate: { id: predicateId, labelTr: predicateId === 'verify' ? 'Araştırmak' : 'Davranışın kapsamı' }, patient: null, polarity: 'positive', modality: 'assertion', speaker: role('divine_address', 'İlâhî hitap'), conditions: [], exceptions: [], purposes: [], consequences: [], contextVerseIds: [], scopeTr: 'Bu kayıt yalnız belirtilen Arapça ibarenin sınırlı yargısını modeller.', interpretationNotesTr: [], sourceUrls: [], ...extra });
  const bridge = (id, from, to, type, extra = {}) => ({ id, from, to, type, familyId: 'knowledge', bridgeTr: 'Habere göre davranış, bilgi temelini araştırma ve değerlendirme sorumluluğuyla birlikte incelenir.', contributionTr: 'Bir önerme değerlendirme yükümlülüğünü, diğeri bu yükümlülüğün ayrı bir uygulama alanını görünür kılar.', differenceTr: 'Haberin kaynağı ile kişinin bilgi temeli aynı kapsamda değildir; muhatap ve olay koşulları korunur.', scopeTr: 'Bu karşılaştırmadan bütün durumlar için tek bir ispat veya yargılama standardı çıkarılmaz.', evidenceStatus: 'editorial_reasoned', sourceUrls: [], sourceSummaryTr: '', ...extra });
  const pack = {
    metadata: { id: 'test', method: 'arabic_proposition_reading', status: 'editorial_semantic_draft' },
    families: [
      { id: 'knowledge', titleTr: 'Haberi ve bilgiyi doğrulama', questionTr: 'Bir habere göre davranmadan önce ne incelenmeli?', summaryTr: 'Haber, bilgi, inceleme ve davranış sorumluluğu farklı kapsamlarıyla birlikte okunur.', searchTermsTr: ['bilgi', 'haber', 'araştırma', 'doğrulama'], mainVerseIds: ['49:6', '17:36'] },
      { id: 'oneness', titleTr: 'Allah’ın doğurma ve doğmuş olma bakımından nitelenmemesi', questionTr: 'Doğurma ve doğmuş olma iki ayrı yüklem olarak nasıl olumsuzlanır?', summaryTr: 'Etken ve edilgen doğum yüklemleri ayrı önermeler olarak korunur.', searchTermsTr: ['tevhid', 'doğum'], mainVerseIds: ['112:3'] },
    ],
    propositions: [
      proposition('verify-news', '49:6', 'Fâsık haber getirirse muhatapların araştırması istenir.', 'إن جاءكم فاسق بنبإ فتبينوا', 'verify', { modality: 'conditional_command', patient: role('report_from_fasiq', 'Fâsıktan gelen haber'), conditions: [{ labelTr: 'Fâsığın haber getirmesi', patternAr: 'إن جاءكم فاسق بنبإ' }], purposes: [{ labelTr: 'Bilgisizlikle topluluğa zarar vermekten kaçınma', patternAr: 'أَن تُصِيبُوا۟ قَوْمًۢا بِجَهَٰلَةٍ' }] }),
      proposition('avoid-unfounded', '17:36', 'Kişinin bilgisi bulunmayan şeyin peşinden gitmesi yasaklanır.', 'ولا تقف ما ليس لك به علم', 'follow', { polarity: 'negative', modality: 'prohibition' }),
      proposition('verify-encounter', '4:94', 'Allah yolundaki sefer bağlamında karşılaşılan durumun araştırılması istenir.', 'إذا ضربتم في سبيل الله فتبينوا', 'verify', { modality: 'conditional_command', patient: role('encounter', 'Seferde karşılaşılan durum'), conditions: [{ labelTr: 'Allah yolunda sefere çıkma bağlamı', patternAr: 'إذا ضربتم في سبيل الله' }] }),
      proposition('accountable-faculties', '17:36', 'İşitme, görme ve kalp hakkında sorumluluk bulunduğu bildirilir.', 'إِنَّ ٱلسَّمْعَ وَٱلْبَصَرَ وَٱلْفُؤَادَ كُلُّ أُو۟لَٰٓئِكَ كَانَ عَنْهُ مَسْـُٔولًا', 'accountability'),
      proposition('avoid-property-abuse', '2:188', 'Malların bâtıl yolla yenmesi yasaklanır.', 'وَلَا تَأْكُلُوٓا۟ أَمْوَٰلَكُم بَيْنَكُم بِٱلْبَٰطِلِ', 'appropriate_wealth', { polarity: 'negative', modality: 'prohibition' }),
      proposition('unity', '3:103', 'Muhatapların birlikte tutunması ve ayrılmaması istenir.', 'واعتصموا بحبل الله جميعا ولا تفرقوا', 'unite', { modality: 'command' }),
      proposition('not-beget', '112:3', 'Allah hakkında doğurma eylemi olumsuzlanır.', 'لم يلد', 'gives_birth_to', { familyIds: ['oneness'], actor: role('allah', 'Allah'), polarity: 'negative' }),
      proposition('not-begotten', '112:3', 'Allah hakkında doğmuş olma durumu olumsuzlanır.', 'لم يولد', 'is_born_from', { familyIds: ['oneness'], actor: role('allah', 'Allah'), polarity: 'negative' }),
    ],
    relations: [
      bridge('news-knowledge', 'verify-news', 'avoid-unfounded', 'complemented_by'),
      bridge('knowledge-encounter', 'avoid-unfounded', 'verify-encounter', 'principle_applied_by', { contributionTr: 'Bilgiyi gözetme ilkesi, seferde karşılaşılan kişiyi değerlendirme koşullarıyla daha belirli bir alanda incelenir.' }),
      bridge('faculties-property', 'accountable-faculties', 'avoid-property-abuse', 'principle_applied_by', { bridgeTr: 'Bilerek yapılan davranışın sorumluluğu, haksız mal edinme örneğiyle birlikte okunur.' }),
    ],
    negativePairs: [{ fromVerse: '49:6', toVerse: '3:103', reasonTr: 'Aynı muhatap veya genel olmak fiili, bu iki önerme arasında okuma gerekçesi sağlamaz.' }],
  };
  const tafsirData = { sources: [{ id: 'primary-test', title: 'Denetlenmiş test kaynağı', url: 'https://example.test/' }], verifiedDocuments: [{ id: 'doc-test', sourceId: 'primary-test', url: 'https://example.test/49-6', verification: 'indexed_primary_page_checked' }], insights: [{ id: 'tf-news-knowledge', from: { verseId: '49:6' }, to: { verseId: '17:36' }, status: 'source_attributed', classification: { sourceSupportsRelation: true }, sourceEvidence: { sourceId: 'primary-test', documentId: 'doc-test', url: 'https://example.test/49-6', verification: 'indexed_primary_page_checked', summaryTr: 'Bu test kaydı denetlenmiş aynı ayet çifti için bir atfı temsil eder.' } }], legacyRelations: [] };
  const data = compileMeaning(corpus, ontologyData, [pack], tafsirData);
  const atlasData = { metadata: { snapshotId: 'atlas-fixture', arabicSourceHash: hash, ontologySnapshotId: ontologyData.metadata.snapshotId }, verseAnalyses: corpus.verses.map(v => ({ verseId: v.id, analysisLevel: 'morphology', topicEvidence: [], passageIds: [] })), passages: [], relations: [] };
  return { corpus, ontologyData, atlasData, data, pack, tafsirData };
}

test('shared verb, actor and family never create a meaning edge without an explicit warranted bridge', () => {
  const f = fixture(), graph = createMeaningGraph(f.corpus, f.data, { ontologyData: f.ontologyData });
  assert.deepEqual(graph.relatedVerses('49:6').map(r => r.id), ['17:36']);
  assert(!graph.relatedVerses('49:6').some(r => r.id === '4:94'), 'same verify verb and addressed believers do not create an edge');
  assert(!graph.relatedVerses('49:6').some(r => r.id === '3:103'), 'same audience and research family do not create an edge');
  assert.equal(graph.stats().deepRelations, 3);
});

test('missing warrant, duplicated boilerplate and an explicitly lexical derivation fail independent runtime validation', () => {
  for (const field of ['bridgeTr', 'contributionTr', 'differenceTr', 'scopeTr']) {
    const f = fixture(); f.data.relations[0][field] = '';
    assert.throws(() => createMeaningGraph(f.corpus, f.data, { ontologyData: f.ontologyData }), /eksik veya yetersiz/);
  }
  const duplicated = fixture(); duplicated.data.relations[0].contributionTr = duplicated.data.relations[0].bridgeTr;
  assert.throws(() => createMeaningGraph(duplicated.corpus, duplicated.data), /ayrı açıklamalar/);
  const lexical = fixture(); lexical.data.relations[0].basis = 'same_verb';
  assert.throws(() => createMeaningGraph(lexical.corpus, lexical.data), /tek başına anlam bağı/);
});

test('proposition scope, condition, purpose, negation and original Arabic offsets remain inspectable', () => {
  const f = fixture(), graph = createMeaningGraph(f.corpus, f.data);
  const card = graph.explainRelation('news-knowledge');
  assert.equal(card.fromProposition.modality, 'conditional_command');
  assert.equal(card.fromProposition.conditions.length, 1);
  assert.equal(card.fromProposition.purposes.length, 1);
  assert.equal(card.toProposition.modality, 'prohibition');
  assert.equal(card.toProposition.polarity, 'negative');
  assert(card.fromProposition.scopeTr && card.scopeTr && card.contributionTr);
  for (const panel of card.evidencePanels.filter(p => p.kind === 'arabic')) assert.equal(f.corpus.verses.find(v => v.id === panel.verseId).arabic.slice(panel.start, panel.end), panel.text);
  assert(card.evidencePanels.some(p => p.labelTr.includes('Şart')));
  assert(card.evidencePanels.some(p => p.labelTr.includes('Amaç')));
  const wrong = fixture(); wrong.data.propositions[0].conditions[0].evidence.text = 'إن';
  assert.throws(() => createMeaningGraph(wrong.corpus, wrong.data), /Arapça dayanağı eşleşmiyor/);
});

test('whole-inventory coverage never becomes full semantic coverage or scholarly review', () => {
  const f = fixture(), graph = createMeaningGraph(f.corpus, f.data);
  assert.equal(graph.stats().verseInventory, 7);
  assert.equal(graph.stats().deepCoveredVerses, 6);
  assert.equal(graph.stats().scholarlyCompletedVerses, 0);
  assert.equal(graph.inspectVerse('1:1').covered, false);
  assert.match(graph.inspectVerse('1:1').coverageTr, /henüz hazırlanmadı/);
  assert(graph.coverage().every(r => r.deepComplete === false));
  assert.equal(graph.proposition('not-beget').polarity, 'negative');
  assert.notEqual(graph.proposition('not-beget').predicate.id, graph.proposition('not-begotten').predicate.id);
});

test('source URLs cannot upgrade editorial interpretation; checked attribution is bound to the exact verse pair', () => {
  const f = fixture(); f.data.relations[0].sourceUrls = ['https://example.test/49-6'];
  assert.equal(createMeaningGraph(f.corpus, f.data, { tafsirData: f.tafsirData }).relation('news-knowledge').status, 'editorial_semantic_draft');
  const forged = fixture(); forged.data.relations[0].status = 'source_attributed';
  assert.throws(() => createMeaningGraph(forged.corpus, forged.data, { tafsirData: forged.tafsirData }), /kaynak atfı eksik/);
  const attributed = fixture(); attributed.pack.relations[0].evidenceStatus = 'source_attributed'; attributed.pack.relations[0].sourceAttribution = { insightId: 'tf-news-knowledge' };
  attributed.tafsirData.insights[0].interpretiveDisagreement = { present: true, summaryTr: 'Kaynakta yorumların kapsamına ilişkin farklı görüşler ayrıca belirtilir.' };
  const data = compileMeaning(attributed.corpus, attributed.ontologyData, [attributed.pack], attributed.tafsirData);
  const card = createMeaningGraph(attributed.corpus, data, { tafsirData: attributed.tafsirData }).relation('news-knowledge');
  assert.equal(card.status, 'source_attributed');
  assert.equal(card.fromProposition.sourceStatus, 'editorial_semantic_draft');
  assert.equal(card.fromProposition.expertReviewed, false);
  assert.equal(card.sourceAttribution.sourceSupportsFormalType, false);
  assert.equal(card.interpretiveDisagreement.present, true);
  assert.match(card.interpretiveDisagreement.summaryTr, /farklı görüşler/);
  const badSource = structuredClone(attributed.tafsirData); badSource.insights[0].to.verseId = '3:103';
  assert.throws(() => createMeaningGraph(attributed.corpus, data, { tafsirData: badSource }), /aynı ayet çiftine/);
});

test('two-hop routes require the exact shared middle proposition and never synthesize a transitive relation or ruling', () => {
  const f = fixture(), graph = createMeaningGraph(f.corpus, f.data);
  const routes = graph.routes('knowledge', { startVerseId: '49:6', maxHops: 2, limit: 20 });
  assert(routes.some(r => r.verseIds.join('|') === '49:6|17:36|4:94'));
  assert.equal(routes.length, 1, 'a one-hop subset of the selected two-hop route is not repeated as another recommendation');
  assert(routes.every(r => !r.verseIds.includes('2:188')), 'a different proposition in the middle verse cannot silently join a chain');
  assert(routes.every(r => r.inferredConclusion === null && r.automaticLogicalInference === false));
  assert.equal(graph.stats().deepRelations, 3);
  assert(!graph.relatedVerses('49:6').some(r => r.id === '4:94'));
  const reverse = graph.routes('knowledge', { startVerseId: '4:94', maxHops: 2 })[0];
  assert.equal(reverse.steps[0].traversal, 'reverse');
  assert.equal(reverse.steps[0].fromProposition.id, 'avoid-unfounded');
  assert.equal(reverse.steps[0].toProposition.id, 'verify-encounter');
  const wholeFamily = graph.routes('knowledge', { limit: 20 });
  assert(wholeFamily.some(route => route.verseIds.includes('2:188')), 'a separate component in the same family remains discoverable after all start propositions are scanned');
  assert(wholeFamily.every(route => route.familyId === 'knowledge'));
});

test('only an empty query opens discovery; a nonempty stopword-only question cannot masquerade as a prepared research route', () => {
  const f = fixture(), graph = createMeaningGraph(f.corpus, f.data);
  assert.equal(graph.search('').length, 2);
  assert.equal(graph.search('   ').length, 2);
  for (const query of ['ne var', 'ayetler', 'ne nedir', '?', 'hangi zaman', 'birisi olan', 'olarak']) {
    assert.deepEqual(graph.search(query), [], query);
    assert.deepEqual(graph.routes(query), [], query);
  }
  assert.equal(graph.search('haber nasıl araştırılmalı')[0].id, 'knowledge');
});

test('negative evaluation examples are not permanent prohibitions against independently reasoned future connections', () => {
  const f = fixture();
  f.pack.relations.push({ ...f.pack.relations[0], id: 'new-contrast', from: 'verify-news', to: 'unity', type: 'contrasted_with', bridgeTr: 'Topluluğun davranışını düzenleyen iki çağrı, haber değerlendirme ile birlikte tutunmanın farklı gerekçeleri bakımından karşılaştırılır.', contributionTr: 'Birinde belirli haber koşulu, diğerinde birlikte tutunma çağrısı görülür; ortak muhatap eşit yükümlülük demek değildir.', differenceTr: 'Araştırma belirli bir haberin zarar riskini ele alırken birlikte tutunma çağrısı ayrılmama yönünü ele alır.' });
  const data = compileMeaning(f.corpus, f.ontologyData, [f.pack]);
  assert(createMeaningGraph(f.corpus, data).relatedVerses('49:6').some(r => r.id === '3:103'));
});

test('only an explicit alignment can share a proposition identity, with its prior scope and evidence retained in RDF', () => {
  const f = fixture(), source = structuredClone(f.pack.propositions[0]);
  source.id = 'alternate-news-reading';
  source.scopeTr = 'Aynı ibarenin eski inceleme notu, belirli haber koşulunu ayrıca korur.';
  source.contextVerseIds = ['17:36'];
  f.pack.propositions.push(source);
  const separate = compileMeaning(f.corpus, f.ontologyData, [f.pack]);
  assert(createMeaningGraph(f.corpus, separate).proposition(source.id), 'same Arabic never aliases itself');
  const reasonTr = 'Aynı haber araştırma önermesinin aynı ibare, konuşmacı, kutupluluk ve şartları iki kayıtta ayrıca denetlendi; önceki kapsam notu korunarak tek kayıt paylaşılıyor.';
  const alignments = { metadata: { id: 'explicit-alignments' }, families: [], propositions: [], relations: [], alignments: [{ from: source.id, to: 'verify-news', status: 'editorial_semantic_alignment', reasonTr }] };
  const data = compileMeaning(f.corpus, f.ontologyData, [f.pack, alignments]);
  const graph = createMeaningGraph(f.corpus, data);
  assert.equal(graph.proposition(source.id), null);
  const target = graph.proposition('verify-news');
  assert(target.alignedFromPropositionIds.includes(source.id));
  assert(target.scopeTr.includes(source.scopeTr));
  assert(target.contextVerseIds.includes('17:36'));
  assert.equal(graph.stats().explicitPropositionAlignments, 1);
  const turtle = graph.exportTurtle({ verseIds: ['49:6'] });
  assert(turtle.includes('aa:EditorialPropositionAlignment'));
  assert(turtle.includes('aa:originalPropositionJson'));
  assert(turtle.includes('aa:automaticIdentityInference false'));
  assert(turtle.includes('aa:alignedFromPropositionId "alternate-news-reading"'));
  assert(!turtle.includes('owl:sameAs'));
  const changed = structuredClone(data); changed.alignments[0].sourceProposition.polarity = 'negative';
  assert.throws(() => createMeaningGraph(f.corpus, changed), /aynı ayet, Arapça ibare, kutupluluk/);
  const lostScope = structuredClone(data); lostScope.propositions.find(p => p.id === 'verify-news').scopeTr = 'Eski kapsamı silen başka bir yeterli uzunlukta metin.';
  assert.throws(() => createMeaningGraph(f.corpus, lostScope), /eski kapsamı, kimliği ve gerekçeyi korumalı/);
});

test('V5 becomes the reading default without promoting V3 drafts or applying their personal rejection ledger', () => {
  const f = fixture(), before = JSON.stringify(f.ontologyData), prior = f.ontologyData.claims.find(c => c.verseId === '49:6');
  const review = appendReview(emptyReviewLog(f.ontologyData), { id: 'personal-reject', claimId: prior.id, action: 'reject', reason: 'Bu V3 taslağı kendi incelememde düzeltilmeli.', createdAt: '2026-12-10T12:00:00.000Z' }, { data: f.ontologyData, corpus: f.corpus });
  const ontology = createOntology(f.corpus, f.ontologyData, { reviewLog: review });
  const atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { ontology, meaningData: f.data });
  assert.equal(atlas.relatedVerses('49:6')[0].layer, 'meaning');
  assert.equal(atlas.relatedVerses('49:6')[0].fromProposition.id, 'verify-news');
  assert(!atlas.relatedVerses('49:6').some(r => r.id === '3:103'));
  assert.equal(atlas.inspectVerse('49:6').meaning.covered, true);
  assert.equal(atlas.inspectVerse('1:1').meaning.covered, false);
  assert.equal(atlas.stats().deepPropositions, 8);
  assert.equal(atlas.stats().deepCoveredVerses, 6);
  assert.equal(atlas.searchMeaning('haber nasıl araştırılmalı')[0].id, 'knowledge');
  assert(atlas.meaningRoutes('knowledge', { startVerseId: '49:6' }).length);
  assert.equal(JSON.stringify(f.ontologyData), before);
});

test('V5 RDF preserves versioned proposition resources, negative predicates and scoped evidence without affirmative shortcuts', () => {
  const f = fixture(), graph = createMeaningGraph(f.corpus, f.data, { ontologyData: f.ontologyData });
  const turtle = graph.exportTurtle({ verseIds: ['49:6', '17:36', '112:3'] });
  assert(turtle.includes('aa:MeaningProposition'));
  assert(turtle.includes('aa:MeaningRelation'));
  assert(turtle.includes('aa:ScopeQualifier'));
  assert(turtle.includes('aa:conditions'));
  assert(turtle.includes('aa:purposes'));
  assert(turtle.includes('aa:polarity "negative"'));
  assert(turtle.includes('aa:automaticLogicalInference false'));
  assert(turtle.includes('aa:contributionTr'));
  assert(turtle.includes('aa:roleConceptId "gives_birth_to"'));
  assert(turtle.includes('aa:roleConceptId "is_born_from"'));
  assert(!/<[^>]*allah>\s+<[^>]*gives_birth_to>/u.test(turtle));
  assert(!turtle.includes('aa:stableId "knowledge-encounter"'));
  assert(turtle.includes(encodeURIComponent(f.data.metadata.snapshotId)));
  const atlas = createAtlas(f.corpus, f.ontologyData, f.atlasData, { meaningData: f.data });
  assert(atlas.exportTurtle({ verseIds: ['49:6', '17:36'] }).includes('aa:MeaningRelation'));
});
