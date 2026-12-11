import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createAtlas } from '../domain/atlas.mjs';

// These tests guard interpretation boundaries in the shipped corpus. They do
// not certify a complete tafsir or replace the cited source's scholarly review.
const read = name => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const corpus = read('corpus.json');
const ontologyData = read('ontology.json');
const atlasData = read('semantic-atlas.json');
const tafsirData = read('tafsir-insights-v4.json');
const verses = new Map(corpus.verses.map(v => [v.id, v]));
const analyses = new Map(atlasData.verseAnalyses.map(a => [a.verseId, a]));
const frames = new Map(atlasData.verseAnalyses.flatMap(a => a.eventFrames.map(f => [f.id, { ...f, verseId: a.verseId }])));
const atlas = createAtlas(corpus, ontologyData, atlasData, { tafsirData });
const sha = text => createHash('sha256').update(text, 'utf8').digest('hex');
const endpointId = endpoint => typeof endpoint === 'string' ? endpoint : endpoint.verseId;

test('curated tafsir attributions retain checked documents and exact original Arabic at both ends', () => {
  const arabicHash = sha(corpus.verses.map(v => `${v.id}\t${v.arabic}`).join('\n'));
  assert.equal(tafsirData.metadata.arabicSourceHash, arabicHash);
  const documents = new Map(tafsirData.verifiedDocuments.map(d => [d.id, d]));
  for (const insight of [...tafsirData.insights, ...tafsirData.legacyRelations]) {
    const result = atlas.explainRelation(insight.id);
    assert(result, insight.id);
    const isAttributed = insight.status === 'source_attributed' && insight.classification.sourceSupportsRelation;
    assert.equal(result.layer === 'tafsir', Boolean(isAttributed), insight.id);
    assert.equal(result.formalUsulClaim, false, insight.id);
    assert(documents.has(insight.sourceEvidence.documentId), insight.id);
    for (const side of ['from', 'to']) {
      const endpoint = typeof insight[side] === 'string' ? insight[`${side}Endpoint`] : insight[side];
      assert(endpoint.verseIds.includes(endpoint.verseId), insight.id);
      assert(endpoint.verseIds.every(id => verses.has(id)), insight.id);
      assert.equal(endpoint.arabicHash, sha(verses.get(endpoint.verseId).arabic), insight.id);
      assert(result.endpoints[side].evidencePanels.length, `${insight.id}/${side}`);
      for (const panel of result.endpoints[side].evidencePanels) {
        assert.equal(panel.verseId, endpoint.verseId);
        assert.equal(verses.get(panel.verseId).arabic.slice(panel.start, panel.end), panel.text);
      }
    }
  }
});

test('3:7 and 39:23 distinguish contextual senses instead of equating a shared word', () => {
  const detail = atlas.explainRelation('tafsir-v4-mutesabih-anlam-farki');
  assert.equal(detail.layer, 'tafsir');
  assert.equal(detail.type, 'context_distinction');
  assert.equal(detail.typeLabelTr, 'Bağlam farkı');
  assert.match(detail.differenceTr, /anlamın açıklığı/);
  assert.match(detail.differenceTr, /birbirine benzemesi ve uyumu/);
  assert.notEqual(detail.differenceTr, detail.scopeNoteTr, 'the actual sense distinction must be visible before the scope note');
  assert.match(detail.evidencePanels.find(p => p.kind === 'source').summaryTr, /aynı kullanılmadığını/);
  const pair = new Set(['3:7', '39:23']);
  const materialized = [...ontologyData.relations, ...atlasData.relations, ...tafsirData.insights];
  for (const relation of materialized.filter(r => pair.has(endpointId(r.from)) && pair.has(endpointId(r.to)))) {
    assert.notEqual(relation.kind || relation.type, 'semantic_parallel', relation.id);
    assert.notEqual(relation.kind || relation.type, 'equivalent', relation.id);
  }
  assert.equal(atlas.explainRelation('tafsir-v4-muhkem-anlam-farki').type, 'context_distinction');
});

test('exception, abrogation and narrative disagreements remain visible without automatic formal rulings', () => {
  for (const id of ['tafsir-v4-istisna-kapsami', 'tafsir-v4-takva-guc', 'tafsir-v4-yusuf-ruya-sonuc']) {
    const raw = tafsirData.insights.find(r => r.id === id), detail = atlas.explainRelation(id);
    assert.equal(raw.classification.automaticLegalInference, false);
    assert.equal(detail.formalUsulClaim, false);
    assert.equal(detail.interpretiveDisagreement?.present, true, id);
    assert.equal(detail.interpretiveDisagreement.summaryTr, raw.interpretiveDisagreement.summaryTr);
    assert(detail.scopeNoteTr, id);
  }
  assert.equal(atlas.explainRelation('tafsir-v4-istisna-kapsami').type, 'exception_scope');
  assert.notEqual(atlas.explainRelation('tafsir-v4-takva-guc').type, 'abrogation');
});

test('an editorial purpose edge stays an editorial comparison even beside a verified Diyanet page', () => {
  const detail = atlas.explainRelation('tafsir-v4-duvar-amac');
  assert.equal(detail.layer, 'analytical');
  assert.equal(detail.type, 'purpose');
  const source = detail.evidencePanels.find(p => p.kind === 'source');
  assert.equal(new URL(source.sourceUrl).hostname, 'kuran.diyanet.gov.tr');
  assert.match(source.verificationLabelTr, /Editoryal karşılaştırma/);
  assert(!atlas.relatedVerses('18:77', { layer: 'tafsir', limit: 30 }).some(r => r.relationIds.includes(detail.relationId)));
  for (const insight of tafsirData.insights) {
    assert.equal(insight.sourceEvidence.paraphrase, true);
    assert.equal(insight.sourceEvidence.verbatimExcerpt, null);
  }
});

test('a source passage reference never expands into all pairwise verse claims', () => {
  const insight = tafsirData.insights.find(r => r.id === 'tafsir-v4-nuh-ozet-kissa');
  assert(insight.from.verseIds.length > 1 && insight.to.verseIds.length > 1);
  for (const id of [...insight.from.verseIds, ...insight.to.verseIds]) {
    const matching = atlas.relatedVerses(id, { layer: 'tafsir', limit: 30 }).filter(r => r.relationIds.includes(insight.id));
    assert.equal(matching.length, [insight.from.verseId, insight.to.verseId].includes(id) ? 1 : 0, id);
  }
  assert.match(insight.scopeNoteTr, /74/); // The reading range transitions beyond Noah.
});

test('full Quran language analysis never promotes verb frames into completed tafsir', () => {
  assert.equal(atlas.stats().analyzedVerses, corpus.verses.length);
  assert.equal(atlas.stats().completeSemanticVerses, 0);
  const coverage = new Map(atlas.coverage().map(row => [row.id, row]));
  for (const analysis of atlasData.verseAnalyses) {
    assert.equal(analysis.semanticComplete, false, analysis.verseId);
    assert.equal(coverage.get(analysis.verseId).meaningComplete, false);
    if (!analysis.claimIds.length) assert.notEqual(coverage.get(analysis.verseId).analysisLevel, 'semantic_draft');
  }
  // Morphological imperative is a form, not an automatic religious command.
  const request = analyses.get('1:6').eventFrames.find(f => f.kind === 'verb');
  assert.equal(request.modality, 'imperative_form');
  const negated = analyses.get('112:3').eventFrames.filter(f => f.kind === 'verb');
  assert.equal(negated.length, 2);
  assert(negated.every(f => f.polarity === 'negative'));
  assert.deepEqual(new Set(negated.map(f => f.voice)), new Set(['active', 'passive']));
});

test('action-role comparisons keep polarity and grammatical roles separate and disclose context differences', () => {
  const role = (frame, name) => frame[name]?.basis === 'qurana_source_annotation' ? frame[name].entityId : null;
  for (const relation of atlasData.relations.filter(r => r.type === 'action_role_comparison')) {
    const [a, b] = relation.frameIds.map(id => frames.get(id));
    assert(a && b, relation.id);
    assert.deepEqual(new Set([a.verseId, b.verseId]), new Set([relation.from, relation.to]));
    for (const key of ['lemmaId', 'voice', 'modality', 'polarity']) assert.equal(a[key], b[key], `${relation.id}/${key}`);
    assert.equal(role(a, 'subject'), role(b, 'subject'), relation.id);
    assert.equal(role(a, 'object'), role(b, 'object'), relation.id);
    assert(role(a, 'subject') || role(a, 'object'), 'unknown roles alone cannot create a participant match');
    assert.equal(relation.layer, 'analytical');
    assert.notEqual(relation.evidenceLevel, 'semantic');
    if (a.aspect !== b.aspect) assert.match(relation.differenceTr, /biçim|görünüş/, relation.id);
    if (a.contextFlags.conditional !== b.contextFlags.conditional) assert.match(relation.differenceTr, /şart/i, relation.id);
    if (a.contextFlags.quotation !== b.contextFlags.quotation) assert.match(relation.differenceTr, /konuşma|aktarılan/i, relation.id);
  }
});

test('QAC and QurAna relations expose their annotation sources without a tafsir label', () => {
  for (const type of ['pronoun_reference', 'action_role_comparison', 'discourse_context']) {
    const raw = atlasData.relations.find(r => r.type === type);
    assert(raw, type);
    const detail = atlas.explainRelation(raw.id);
    assert.notEqual(detail.layer, 'tafsir');
    assert.notEqual(detail.typeLabelTr, 'İnceleme ilişkisi', type);
    const sources = detail.evidencePanels.filter(p => p.kind !== 'arabic');
    assert(sources.length, `${type}: the Arabic text source alone does not credit the linguistic annotation`);
    assert(sources.some(p => /QurAna|Quranic Arabic Corpus/.test(p.sourceTitleTr)), type);
    assert(sources.every(p => p.labelTr !== 'Tefsir dayanağı'), type);
    assert(sources.every(p => p.sourceUrl && /^https?:/.test(p.sourceUrl)), type);
  }
});

test('plural and dual subject suffixes never become the object of their own verb', () => {
  const cases = [
    ['2:3', 2, 'qurana:3', null],       // يؤمنون: the people who have taqwa believe.
    ['2:3', 7, 'qurana:1', 'qurana:3'], // رزقنٰهم: first-person subject and third-person object.
    ['2:125', 17, 'qurana:77', null],   // طهرا: Abraham and Ishmael are addressed.
    ['7:19', 6, 'qurana:22', null],     // فكلا: Adam and his spouse are addressed.
    ['12:37', 5, 'qurana:910', 'qurana:391'], // Passive grammatical subject, separate object suffix.
  ];
  for (const [id, word, subject, object] of cases) {
    const frame = analyses.get(id).eventFrames.find(f => f.kind === 'verb' && f.wordIndex === word);
    assert(frame, `${id}:${word}`);
    assert.equal(frame.subject?.entityId, subject, `${id}:${word} grammatical subject`);
    assert.equal(frame.object?.entityId ?? null, object, `${id}:${word} object`);
  }
  assert.equal(analyses.get('12:37').eventFrames.find(f => f.wordIndex === 5).voice, 'passive');
});

test('documented upstream annotation disputes stay inspectable but cannot create role or verse assertions', () => {
  const contestedFrame = frames.get('vf-2-186-11-1');
  assert.equal(contestedFrame.status, 'upstream_issue');
  assert.equal(contestedFrame.modality, 'unresolved');
  assert.equal(contestedFrame.subject, null);
  assert.equal(contestedFrame.object, null);
  assert(contestedFrame.sourceAnnotation, 'the disputed source reading must remain traceable');
  assert(!atlasData.relations.some(r => r.frameIds?.includes(contestedFrame.id)));
  const finding = atlas.inspectVerse('2:186').findings.find(f => f.frameId === contestedFrame.id);
  assert.equal(finding.kind, 'structure');
  assert.match(finding.detailTr, /Tartışmalı/);
  assert(finding.evidencePanels.some(p => /inceleme gerekli/.test(p.verificationLabelTr || '')));

  const disputedPronouns = ['qurana-pron-12-37-50695', 'qurana-pron-12-37-50696', 'qurana-pron-12-37-50714'];
  const analysis = analyses.get('12:37');
  for (const id of disputedPronouns) {
    const pronoun = analysis.pronounReferences.find(p => p.id === id);
    assert.equal(pronoun.status, 'source_annotation_contested');
    assert(pronoun.upstreamIssue?.url, id);
    assert(!analysis.eventFrames.some(f => f.subject?.referenceId === id || f.object?.referenceId === id));
    assert(!atlasData.relations.some(r => r.provenance?.referenceId === id));
  }
  assert(atlas.inspectVerse('12:37').openQuestionsTr.some(line => /uyuşmazlık/.test(line)));
});
