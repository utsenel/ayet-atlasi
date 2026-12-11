import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createAtlas } from '../domain/atlas.mjs';

const read = async file => JSON.parse(await readFile(new URL(`../data/${file}`, import.meta.url), 'utf8'));
const [corpus, ontologyData, atlasData, tafsirData] = await Promise.all(['corpus.json', 'ontology.json', 'semantic-atlas.json', 'tafsir-insights-v4.json'].map(read));
const atlas = createAtlas(corpus, ontologyData, atlasData, { tafsirData });
const verses = new Map(corpus.verses.map(v => [v.id, v]));
const analyses = new Map(atlasData.verseAnalyses.map(v => [v.verseId, v]));

test('all 6,236 live analyses render Turkish findings and exact original Arabic evidence without claiming complete interpretation', () => {
  const stats = atlas.stats();
  assert.equal(stats.totalVerses, 6236);
  assert.equal(stats.analyzedVerses, 6236);
  assert.equal(Object.values(stats.analysisLevels).reduce((a, b) => a + b, 0), 6236);
  assert.equal(stats.completeSemanticVerses, 0);
  assert.equal(stats.semanticVerses, ontologyData.metadata.counts.versesWithClaims);
  assert(stats.sourceRelationPairs >= 50);
  for (const source of corpus.verses) {
    const inspected = atlas.inspectVerse(source.id, { limit: 1 });
    assert(inspected.overviewTr, source.id);
    assert(inspected.findings.length, source.id);
    assert.equal(inspected.reviewedComplete, false, source.id);
    assert.equal(inspected.coverage.meaningComplete, false, source.id);
    assert(inspected.evidencePanels.length, source.id);
    for (const panel of inspected.evidencePanels) if (panel.kind === 'arabic') assert.equal(verses.get(panel.verseId).arabic.slice(panel.start, panel.end), panel.text, source.id);
  }
});

test('the reading view rejects generic action-and-group filler while the research layer retains its inspectable evidence', () => {
  const main = atlas.relatedVerses('49:6', { limit: 6 });
  assert(main.some(r => r.id === '17:36'));
  assert(main.some(r => r.id === '49:7'));
  assert(main.some(r => r.id === '4:94'), 'the specific clarification action remains a useful comparison');
  const weakTargets = new Set(['3:165', '61:14', '3:103', '2:209', '33:9', '60:1', '60:10']);
  assert(main.every(r => !weakTargets.has(r.id) || r.layer === 'tafsir'));
  assert(main.length < 6, 'the requested display limit is not a quota to fill');
  const research = atlas.relatedVerses('49:6', { layer: 'analytical', limit: 30 });
  assert(research.some(r => weakTargets.has(r.id) && r.discoveryNoteTr));
  assert(research.filter(r => weakTargets.has(r.id)).every(r => r.evidencePanels.filter(p => p.kind === 'arabic').length >= 2));
});

test('QAC and QurAna findings expose their research sources, grammar markers and untruncated detailed structures', () => {
  const inspected = atlas.inspectVerse('49:6', { allFindings: true, limit: 1 });
  assert(inspected.findings.some(f => f.kind === 'discourse' && f.labelTr === 'Şart'));
  assert(inspected.findings.some(f => f.kind === 'discourse' && f.labelTr.includes('Emir')));
  assert(inspected.findings.some(f => f.kind === 'structure' && f.detailTr.includes('şart')));
  assert(inspected.findings.some(f => f.evidencePanels.some(p => p.kind === 'morphology' && p.sourceId === 'qac-0.4')));
  const longest = atlas.inspectVerse('2:282', { allFindings: true, limit: 1 });
  assert.equal(longest.findings.filter(f => f.kind === 'structure').length, analyses.get('2:282').eventFrames.length);
  assert(longest.findings.filter(f => f.kind === 'structure').length > 5);
  for (const type of ['pronoun_reference', 'action_role_comparison', 'discourse_context']) {
    const raw = atlasData.relations.find(r => r.type === type), detail = atlas.explainRelation(raw.id);
    assert.notEqual(detail.typeLabelTr, 'İnceleme ilişkisi');
    assert(detail.evidencePanels.some(p => p.kind === 'morphology' && p.sourceUrl));
    assert.notEqual(detail.layer, 'tafsir', 'a research annotation is not promoted to a tafsir assertion');
  }
});

test('uncertain scope and upstream annotation disputes stay visible without being promoted to resolved meaning', () => {
  const source = analyses.get('2:186').eventFrames.find(f => f.upstreamIssue);
  assert(source);
  const finding = atlas.inspectVerse('2:186', { allFindings: true }).findings.find(f => f.frameId === source.id);
  assert(finding);
  assert.equal(finding.kind, 'structure');
  assert(finding.evidencePanels.some(p => p.verificationLabelTr?.includes('Tartışmalı')));
  assert(!atlasData.relations.some(r => (r.frameIds || []).includes(source.id)));
  const scoped = atlas.inspectVerse('49:6', { allFindings: true }).findings.filter(f => f.kind === 'structure' && f.detailTr.includes('şart'));
  assert(scoped.length);
  assert(scoped.every(f => f.detailTr.includes('kapsamı ayrıca')));
});

test('V4 RDF export preserves reified frames, evidence offsets, negation and provenance; subset edges stay within selected verses', () => {
  const researchRelation = atlasData.relations.find(r => r.type === 'action_role_comparison');
  const selected = [...new Set(['1:5', '2:172', '6:82', '31:13', '112:3', researchRelation.from, researchRelation.to])];
  const turtle = atlas.exportTurtle({ verseIds: selected });
  assert(turtle.includes('aa:StructuralFrame'));
  assert(turtle.includes('aa:AtlasRelation'));
  assert(turtle.includes('aa:FrameRole'));
  assert(turtle.includes('aa:ArabicEvidence'));
  assert(turtle.includes('aa:originalArabic'));
  assert(turtle.includes('aa:sourceStatus "source_attributed"'));
  assert(turtle.includes('aa:sourceStatus "research_candidate"'));
  assert(turtle.includes('aa:polarity "negative"'));
  assert(turtle.includes('aa:voice "passive"'));
  assert(turtle.includes('aa:polarity "unmarked"'));
  assert(turtle.includes('aa:startUtf16'));
  assert(turtle.includes('aa:meaningComplete false'));
  assert(turtle.includes('aa:sourceVerification "indexed_primary_page_checked"'));
  assert(turtle.includes('licenseNotice'));
  assert(!turtle.includes('/verse/49%3A6>'), 'out-of-subset endpoints are not exported through a relation');
  assert(!turtle.includes('av:49%3A6'), 'compact resource identifiers obey the same subset boundary');
  assert(!/<[^>]*\/concept\/allah>\s+<[^>]*\/predicate\/gives_birth_to>/u.test(turtle), 'a negative frame must not become a direct affirmative fact');
  assert.throws(() => atlas.exportTurtle({ verseIds: ['999:1'] }), /geçerli ayet/);
});
