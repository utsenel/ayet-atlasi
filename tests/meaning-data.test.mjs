import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { compileMeaning } from '../scripts/build-meaning.mjs';
import { createMeaningGraph } from '../domain/meaning.mjs';
import { createAtlas } from '../domain/atlas.mjs';

const read = async file => JSON.parse(await readFile(new URL(`../data/${file}`, import.meta.url), 'utf8'));
const [corpus, ontologyData, atlasData, tafsirData, data] = await Promise.all(['corpus.json', 'ontology.json', 'semantic-atlas.json', 'tafsir-insights-v4.json', 'meaning-graph.json'].map(read));
const graph = createMeaningGraph(corpus, data, { ontologyData, tafsirData });
const atlas = createAtlas(corpus, ontologyData, atlasData, { tafsirData, meaningData: data });
const verses = new Map(corpus.verses.map(v => [v.id, v]));
const propositions = new Map(data.propositions.map(p => [p.id, p]));
const pair = (a, b) => [a, b].sort().join('|');
const relationsFor = (a, b) => data.relations.filter(r => pair(r.fromVerseId, r.toVerseId) === pair(a, b));

test('the materialized V5 snapshot is deterministic, Arabic-based and preserves the separate V3 review lineage', async () => {
  const files = (await readdir(new URL('../data/meaning-seeds/', import.meta.url))).filter(f => f.endsWith('.json')).sort();
  const packs = await Promise.all(files.map(f => read(`meaning-seeds/${f}`)));
  const rebuilt = compileMeaning(corpus, ontologyData, packs, tafsirData);
  assert.equal(rebuilt.metadata.snapshotId, data.metadata.snapshotId);
  assert.equal(rebuilt.metadata.contentHash, data.metadata.contentHash);
  assert.equal(data.metadata.ontologySnapshotId, ontologyData.metadata.snapshotId);
  const hash = createHash('sha256').update(corpus.verses.map(v => `${v.id}\t${v.arabic}`).join('\n')).digest('hex');
  assert.equal(hash, data.metadata.arabicSourceHash);
  assert.equal(data.metadata.analysisInput, 'original_arabic');
  const translatedPresentation = { ...corpus, verses: corpus.verses.map(v => ({ ...v, translation: 'Türkçe sunum başka bir metin olabilir.' })) };
  assert.equal(compileMeaning(translatedPresentation, ontologyData, packs, tafsirData).metadata.contentHash, data.metadata.contentHash);
});

test('all 6,236 inventory rows report meaning coverage honestly and every scope facet has exact Arabic evidence', () => {
  const stats = graph.stats(), rows = graph.coverage();
  assert.equal(stats.verseInventory, 6236);
  assert.equal(new Set(rows.map(r => r.verseId)).size, 6236);
  assert.equal(stats.deepCoveredVerses, new Set(data.propositions.map(p => p.verseId)).size);
  assert(stats.deepCoveredVerses > 0 && stats.deepCoveredVerses <= 6236);
  assert.equal(stats.scholarlyCompletedVerses, 0);
  assert(rows.every(r => !r.deepComplete));
  assert.equal(stats.deepPropositions, data.propositions.length);
  assert.equal(stats.deepRelations, data.relations.length);
  assert.equal(stats.deepCoveredVerses, data.metadata.counts.deepCoveredVerses);
  assert.equal(graph.proposition('nar-99-8-small-evil').polarityLabelTr, 'Dil bakımından olumlu', 'grammatical affirmation must not sound like moral approval of the described evil');
  function exact(evidence, verseId) {
    assert.equal(evidence.offsetUnit, 'utf16');
    assert.equal(evidence.verseId, verseId);
    assert.equal(verses.get(verseId).arabic.slice(evidence.start, evidence.end), evidence.text);
  }
  for (const proposition of data.propositions) {
    exact(proposition.evidence, proposition.verseId);
    assert.notEqual(graph.proposition(proposition.id).modalityLabelTr, 'Bağlamı tanımlanan önerme', `${proposition.id}: the declared speech act has a specific Turkish presentation label`);
    assert.equal(proposition.expertReviewed, false);
    assert.equal(proposition.status, 'editorial_semantic_draft');
    for (const kind of ['conditions', 'exceptions', 'purposes', 'consequences']) for (const facet of proposition[kind]) {
      const verseId = facet.verseId || proposition.verseId;
      exact(facet.evidence, verseId);
      assert(verseId === proposition.verseId || proposition.contextVerseIds.includes(verseId));
    }
  }
  const uncovered = rows.find(r => !r.covered);
  if (uncovered) {
    assert.equal(graph.inspectVerse(uncovered.verseId).complete, false);
    assert.match(graph.inspectVerse(uncovered.verseId).coverageTr, /henüz hazırlanmadı/);
  } else {
    assert(rows.every(r => r.covered));
    assert.equal(graph.inspectVerse('2:1').complete, false);
  }
});

test('real knowledge, injustice and narrative connections carry two distinct propositions and a concrete reading gain', () => {
  for (const [from, to] of [['49:6', '24:15'], ['6:82', '31:13'], ['12:4', '12:100'], ['18:71', '18:79']]) {
    const relations = relationsFor(from, to);
    assert(relations.length, `${from} → ${to} has a reasoned proposition relation`);
    for (const relation of relations) {
      const card = graph.explainRelation(relation.id);
      assert.equal(card.layer, 'meaning');
      assert.equal(card.fromProposition.id, relation.fromPropositionId);
      assert.equal(card.toProposition.id, relation.toPropositionId);
      assert.notEqual(card.fromProposition.verseId, card.toProposition.verseId);
      for (const field of ['bridgeTr', 'contributionTr', 'differenceTr', 'scopeTr']) assert(card[field].length >= 15, `${relation.id}/${field}`);
      assert.equal(card.automaticLogicalInference, false);
      assert.equal(card.expertReviewed, false);
      assert(card.evidencePanels.some(p => p.kind === 'arabic' && p.verseId === from));
      assert(card.evidencePanels.some(p => p.kind === 'arabic' && p.verseId === to));
    }
  }
  const ship = relationsFor('18:71', '18:79').map(r => graph.explainRelation(r.id));
  assert(ship.some(r => r.type === 'narrative_resolved_by'));
});

test('main reading cards cannot be filled by morphological role matches or coincidental word cliques', () => {
  for (const verse of corpus.verses) {
    const cards = atlas.relatedVerses(verse.id, { limit: 4 });
    assert(cards.every(card => ['meaning', 'tafsir'].includes(card.layer)), verse.id);
    for (const card of cards) if (card.layer === 'meaning') {
      assert(propositions.has(card.fromProposition.id) && propositions.has(card.toProposition.id));
      assert(card.bridgeTr && card.contributionTr && card.differenceTr && card.scopeTr);
    }
  }
  const main = atlas.relatedVerses('49:6', { limit: 30 });
  assert(!main.some(card => card.id === '3:103'), 'same audience and becoming predicate are not an automatic meaning bridge');
  assert(!main.some(card => card.id === '61:14'), 'a general becoming verb cannot fill the reading graph');
  const research = atlas.relatedVerses('49:6', { layer: 'analytical', limit: 30 });
  assert(research.length, 'language findings remain separately inspectable');
  for (const fixture of data.negativePairs) {
    for (const relation of relationsFor(fixture.fromVerse, fixture.toVerse)) {
      assert.equal(relation.derivation, 'explicit_proposition_bridge', 'a future independent bridge is evaluated on its own warrant');
      assert(relation.bridgeTr && relation.contributionTr && relation.differenceTr && relation.scopeTr);
    }
  }
});

test('real two-hop routes share the exact middle proposition, preserve direction and make no new assertion', () => {
  let twoHopCount = 0;
  for (const family of data.families) {
    const routes = graph.routes(family.id, { maxHops: 2, limit: 20 });
    for (const route of routes) {
      assert(route.hopCount >= 1 && route.hopCount <= 2);
      assert.equal(route.inferredConclusion, null);
      assert.equal(route.automaticLogicalInference, false);
      assert.equal(route.steps.length + 1, route.propositions.length);
      assert.equal(new Set(route.verseIds).size, route.verseIds.length);
      for (let i = 0; i < route.steps.length; i++) {
        const step = route.steps[i], before = route.propositions[i], after = route.propositions[i + 1];
        assert([step.fromProposition.id, step.toProposition.id].includes(before.id));
        assert([step.fromProposition.id, step.toProposition.id].includes(after.id));
        assert.notEqual(before.id, after.id);
        assert.equal(step.traversal, step.fromProposition.id === before.id ? 'forward' : 'reverse');
        assert.equal(step.familyId, family.id);
      }
      if (route.hopCount === 2) {
        twoHopCount++;
        const common = [route.steps[0].fromProposition.id, route.steps[0].toProposition.id].filter(id => [route.steps[1].fromProposition.id, route.steps[1].toProposition.id].includes(id));
        assert.deepEqual(common, [route.propositions[1].id]);
      }
    }
  }
  assert(twoHopCount > 0);
  assert.equal(graph.stats().deepRelations, data.relations.length, 'reading routes never materialize inferred endpoint relations');
});

test('actual source references support only the checked verse pair and cannot bless the whole editorial model', () => {
  const attributed = data.relations.filter(r => r.sourceAttribution);
  assert(attributed.length > 0);
  for (const relation of attributed) {
    const card = graph.explainRelation(relation.id);
    assert.equal(card.status, 'source_attributed');
    assert.equal(card.sourceAttribution.attributionScope, 'verified_verse_pair_reference');
    assert.equal(card.sourceAttribution.sourceSupportsFormalType, false);
    assert.equal(card.fromProposition.sourceStatus, 'editorial_semantic_draft');
    assert.equal(card.toProposition.sourceStatus, 'editorial_semantic_draft');
    assert(card.evidencePanels.some(panel => panel.kind === 'source' && panel.sourceUrl));
    assert.equal(card.formalUsulClaim, false);
  }
  assert.equal(graph.stats().sourceAttributedRelations, attributed.length);
  assert.equal(graph.stats().editorialRelations + attributed.length, data.relations.length);
});
