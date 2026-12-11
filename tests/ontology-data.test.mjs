import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createOntology, verifyOntologyCorpus, validateArabicEvidence } from '../domain/ontology.mjs';
import { compileOntology } from '../scripts/build-ontology.mjs';
import { normalizeArabic } from '../scripts/ontology-extract.mjs';

const read = async name => JSON.parse(await readFile(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const [corpus, data, catalog, seeds, shortSurahs] = await Promise.all([
  read('corpus.json'), read('ontology.json'), read('ontology-concepts.json'),
  read('ontology-seeds.json'), read('ontology-seeds-short-surahs.json'),
]);
const sha256 = value => createHash('sha256').update(value, 'utf8').digest('hex');
// Changing the source requires an intentional source-version migration. A new
// Turkish presentation or ontology annotation must not change these Arabic bytes.
const ARABIC_SOURCE_SHA256 = 'ec9057e1788618c66ba28918f62900365aceee0bb1b01c802086961612beeba2';
const corpusVerses = new Map(corpus.verses.map(v => [v.id, v]));
const inventory = new Map(data.verses.map(v => [v.id, v]));
const claims = new Map(data.claims.map(c => [c.id, c]));
const mentions = new Map(data.mentions.map(m => [m.id, m]));
const concepts = new Set(data.concepts.map(c => c.id));
const predicates = new Set(data.predicates.map(p => p.id));
const ontology = createOntology(corpus, data);
const claimsFor = id => data.claims.filter(c => c.verseId === id);

function contentHash(snapshot) {
  const { concepts, predicates, verses, claims, mentions, relations } = snapshot;
  return sha256(JSON.stringify({ concepts, predicates, verses, claims, mentions, relations }));
}

test('canonical inventory contains all 6,236 uniquely ordered verses and preserves the original Arabic hashes', async () => {
  assert.equal(corpus.verses.length, 6236);
  assert.equal(corpus.surahs.length, 114);
  assert.equal(corpusVerses.size, 6236);
  assert.equal(inventory.size, 6236);
  assert.deepEqual(data.verses.map(v => v.id), corpus.verses.map(v => v.id));
  assert.deepEqual(corpus.surahs.map(s => s.id), Array.from({ length: 114 }, (_, i) => i + 1));
  for (const surah of corpus.surahs) {
    assert.deepEqual(corpus.verses.filter(v => Number(v.id.split(':')[0]) === surah.id).map(v => v.id),
      Array.from({ length: surah.verseCount }, (_, i) => `${surah.id}:${i + 1}`));
  }
  assert.equal(sha256(corpus.verses.map(v => `${v.id}\t${v.arabic}`).join('\n')), ARABIC_SOURCE_SHA256);
  assert.equal(data.metadata.arabicSourceHash, ARABIC_SOURCE_SHA256);
  assert.equal(data.metadata.sourceHash, ARABIC_SOURCE_SHA256);
  assert.equal((await verifyOntologyCorpus(corpus, data)).verified, true);
  for (const verse of data.verses) assert.equal(verse.arabicHash, sha256(corpusVerses.get(verse.id).arabic), verse.id);
});

test('every semantic claim and lexical mention has an exact original Arabic anchor and valid typed references', () => {
  assert.equal(claims.size, data.claims.length);
  assert.equal(mentions.size, data.mentions.length);
  assert.equal(concepts.size, data.concepts.length);
  assert.equal(predicates.size, data.predicates.length);
  for (const row of [...data.claims, ...data.mentions]) {
    const verse = corpusVerses.get(row.verseId), entry = inventory.get(row.verseId);
    assert(verse, `${row.id}: missing verse`);
    assert.equal(validateArabicEvidence(row.evidence, verse), true, row.id);
    assert.equal(row.evidence.offsetUnit, 'utf16', row.id);
    assert.equal(row.evidence.language, 'ar', row.id);
    assert.equal(row.evidence.sourceId, data.metadata.arabicSourceId, row.id);
    assert(row.evidence.start >= entry.excludedPrefixLength, `${row.id}: copied bismillah prefix cannot supply evidence`);
    assert.match(row.evidence.text, /\p{Script=Arabic}/u, row.id);
    assert.equal(typeof row.scopeNoteTr, 'string', row.id);
    assert(row.scopeNoteTr.length > 10, row.id);
  }
  for (const claim of data.claims) {
    assert(predicates.has(claim.predicateId), claim.id);
    for (const id of [claim.subjectId, claim.objectId, claim.context?.speakerId, claim.context?.addresseeId].filter(Boolean)) assert(concepts.has(id), claim.id);
    for (const id of claim.context?.contextVerseIds || []) assert(corpusVerses.has(id), claim.id);
    assert(['editorial_draft', 'rule_candidate', 'needs_review'].includes(claim.status), claim.id);
    assert(['positive', 'negative', 'affirmed', 'negated', 'unspecified'].includes(claim.polarity), claim.id);
    assert.equal(typeof claim.labelTr, 'string', claim.id);
    assert(claim.modality, claim.id);
    assert(!('translation' in claim), 'Turkish meal cannot become Arabic evidence');
  }
  for (const mention of data.mentions) {
    assert(concepts.has(mention.conceptId), mention.id);
    assert.equal(mention.status, 'lexical_candidate');
    assert(!claims.has(mention.id), mention.id);
  }
});

test('coverage accounts for every verse without calling partial annotations or lexical mentions complete', () => {
  const stats = ontology.stats(), counts = data.metadata.counts;
  assert.equal(stats.totalVerses, 6236);
  assert.equal(stats.completeSemanticVerses, 0);
  assert.equal(counts.fullyReviewedVerses, 0);
  assert.equal(stats.semanticVerses + stats.mentionsOnly + stats.pendingVerses, 6236);
  assert(stats.semanticVerses > 0 && stats.semanticVerses < 6236);
  assert(stats.mentionsOnly > 0 && stats.pendingVerses > 0);
  assert.equal(counts.versesWithClaims, stats.semanticVerses);
  assert.equal(counts.versesMentionsOnly, stats.mentionsOnly);
  assert.equal(counts.versesPending, stats.pendingVerses);
  assert.equal(counts.claims, data.claims.length);
  assert.equal(counts.editorialClaims, data.claims.filter(c => c.status === 'editorial_draft').length);
  assert.equal(counts.ruleClaims, data.claims.filter(c => c.status === 'rule_candidate').length);
  assert.equal(counts.mentions, data.mentions.length);
  assert.equal(counts.relations, data.relations.length);
  const seenClaims = [], seenMentions = [];
  for (const entry of data.verses) {
    assert.equal(entry.complete, false, entry.id);
    const expected = entry.claimIds.length ? 'semantic_draft' : entry.mentionIds.length ? 'mentions_only' : 'pending';
    assert.equal(entry.coverage, expected, entry.id);
    assert.equal(entry.partialSemantic, entry.claimIds.length > 0, entry.id);
    assert.equal(ontology.verse(entry.id).coverage, expected, entry.id);
    assert.equal(ontology.verse(entry.id).partial, true, entry.id);
    for (const id of entry.claimIds) assert.equal(claims.get(id)?.verseId, entry.id, id);
    for (const id of entry.mentionIds) assert.equal(mentions.get(id)?.verseId, entry.id, id);
    seenClaims.push(...entry.claimIds); seenMentions.push(...entry.mentionIds);
  }
  assert.deepEqual(seenClaims.sort(), [...claims.keys()].sort());
  assert.deepEqual(seenMentions.sort(), [...mentions.keys()].sort());
  assert.equal(data.surahCoverage.length, 114);
  assert.equal(data.surahCoverage.reduce((sum, s) => sum + s.verseCount, 0), 6236);
  assert.equal(data.surahCoverage.reduce((sum, s) => sum + s.semanticDraft, 0), stats.semanticVerses);
  assert.equal(data.surahCoverage.reduce((sum, s) => sum + s.mentionsOnly, 0), stats.mentionsOnly);
  assert.equal(data.surahCoverage.reduce((sum, s) => sum + s.pending, 0), stats.pendingVerses);
  assert.equal(data.surahCoverage.reduce((sum, s) => sum + s.claimCount, 0), data.claims.length);
});

test('materialized verse edges cite semantic claims on both endpoints, never lexical mentions', () => {
  assert.equal(new Set(data.relations.map(r => r.id)).size, data.relations.length);
  for (const relation of data.relations) {
    assert.notEqual(relation.from, relation.to, relation.id);
    assert(corpusVerses.has(relation.from) && corpusVerses.has(relation.to), relation.id);
    assert(relation.claimIds.length >= 2, relation.id);
    const supportingClaims = relation.claimIds.map(id => {
      assert(!mentions.has(id), `${relation.id}: lexical evidence cannot justify a semantic edge`);
      assert(claims.has(id), `${relation.id}: missing semantic evidence ${id}`);
      return claims.get(id);
    });
    assert(supportingClaims.some(c => c.verseId === relation.from), relation.id);
    assert(supportingClaims.some(c => c.verseId === relation.to), relation.id);
    assert.equal(relation.status, 'derived_candidate', relation.id);
    assert(relation.reasonTr.length > 20, relation.id);
    assert(relation.derivation.method && relation.derivation.version, relation.id);
    assert(relation.scopeNoteTr.length > 20, relation.id);
  }
  const mentionOnly = data.verses.filter(v => v.coverage === 'mentions_only');
  const endpoints = new Set(data.relations.flatMap(r => [r.from, r.to]));
  for (const verse of mentionOnly) {
    assert(!endpoints.has(verse.id), verse.id);
    assert.deepEqual(ontology.relatedVerses(verse.id), [], verse.id);
  }
  const sample = mentionOnly.find(v => v.mentionIds.length > 1);
  assert(sample);
  assert.equal(ontology.semanticGraph(sample.id).edges.length, 0);
  assert(ontology.semanticGraph(sample.id, { includeMentions: true }).edges.every(e => e.type === 'mentions'));
});

test('automatic comparisons preserve polarity, modality and discourse context; editorial bridges stay explicit', () => {
  const genericRoles = new Set(['recipient', 'people', 'human', 'believers', 'praying_people', 'human_worshippers', 'unmixed_believers']);
  let bridges = 0, contextual = 0, parallels = 0, quotedComparisons = 0;
  for (const relation of data.relations) {
    const [a, b] = relation.claimIds.map(id => claims.get(id));
    if (relation.derivation.method === 'editorial_claim_bridge') {
      bridges++;
      assert.equal(relation.type, 'contextual_comparison', relation.id);
      assert.equal(a.status, 'editorial_draft', relation.id);
      assert.equal(b.status, 'editorial_draft', relation.id);
      assert(relation.derivation.questionTr?.length > 10, relation.id);
      continue;
    }
    assert.equal(a.predicateId, b.predicateId, relation.id);
    assert(a.objectId, relation.id);
    assert.equal(a.objectId, b.objectId, relation.id);
    assert.equal(a.polarity, b.polarity, `${relation.id}: opposite statements cannot be collapsed`);
    assert.equal(a.modality, b.modality, `${relation.id}: command, report and assertion cannot be collapsed`);
    const sameNarrative = a.context.narrativeId && a.context.narrativeId === b.context.narrativeId;
    if (relation.type === 'semantic_parallel') {
      parallels++;
      assert(a.subjectId, relation.id);
      assert.equal(a.subjectId, b.subjectId, relation.id);
      assert(!genericRoles.has(a.subjectId), `${relation.id}: a generic addressee is not one resolved agent`);
      if (!sameNarrative) {
        assert.equal(a.context.quotationPresent, false, relation.id);
        assert.equal(b.context.quotationPresent, false, relation.id);
        assert.equal(a.context.conditionalPresent, false, relation.id);
        assert.equal(b.context.conditionalPresent, false, relation.id);
        assert.equal(a.context.scope, b.context.scope, `${relation.id}: different discourse scope`);
        assert.equal(a.context.speakerId, b.context.speakerId, `${relation.id}: different speaker`);
        assert.equal(a.context.addresseeId, b.context.addresseeId, `${relation.id}: different addressee`);
      }
    } else {
      contextual++;
      assert.equal(relation.type, 'contextual_comparison', relation.id);
      if (a.context.quotationPresent || b.context.quotationPresent) quotedComparisons++;
    }
  }
  assert(bridges > 0 && contextual > 0 && parallels > 0 && quotedComparisons > 0);
});

test('semantic regressions preserve negation, active/passive roles and qualified-group restrictions', () => {
  const birth = claimsFor('112:3').filter(c => c.status === 'editorial_draft');
  const active = birth.find(c => c.predicateId === 'gives_birth_to');
  const passive = birth.find(c => c.predicateId === 'is_born_from');
  assert(active && passive);
  assert.equal(active.polarity, 'negative');
  assert.equal(passive.polarity, 'negative');
  assert.equal(normalizeArabic(active.evidence.text), 'لم يلد');
  assert.equal(normalizeArabic(passive.evidence.text), 'لم يولد');
  assert.notEqual(active.id, passive.id);

  const security = claimsFor('6:82').find(c => c.predicateId === 'receives' && c.objectId === 'security');
  const mixing = claimsFor('6:82').find(c => c.predicateId === 'mixes');
  assert(security && mixing);
  assert.equal(security.subjectId, 'unmixed_believers');
  assert.equal(security.context.scope, 'qualified_group');
  assert.equal(security.modality, 'conditional_description');
  assert.equal(mixing.subjectId, security.subjectId);
  assert.equal(mixing.polarity, 'negative');
  assert.match(normalizeArabic(security.evidence.text), /لم يلبسوا/);

  const classification = claimsFor('31:13').find(c => c.subjectId === 'polytheism' && c.objectId === 'injustice');
  assert(classification);
  assert.equal(classification.predicateId, 'is_characterized_as');
  assert.equal(classification.context.speakerId, 'luqman');
  assert.equal(classification.modality, 'reported_advice');
  assert(!claimsFor('31:13').some(c => c.predicateId === 'is_equivalent_to'));
  assert(claimsFor('107:7').some(c => c.objectId === 'assistance_small'));
  assert(!claimsFor('1:5').some(c => c.objectId === 'assistance_small'));
});

test('lexical normalization does not turn past-tense almsgiving into an imperative claim', () => {
  const verse = corpusVerses.get('2:277');
  assert.match(verse.arabic, /ءَاتَوُا/);
  assert(!claimsFor('2:277').some(c => c.status === 'rule_candidate' && c.predicateId === 'gives' && c.modality === 'command'));
  const command = claimsFor('2:43').find(c => c.predicateId === 'gives' && c.modality === 'command');
  assert(command, 'a real imperative remains available');
  assert.match(command.evidence.text, /ءَاتُوا/);
});

test('snapshot identity is content-derived and rebuilding with different Turkish text leaves the Arabic graph unchanged', () => {
  assert.equal(data.metadata.ontologyHash, contentHash(data));
  assert.equal(data.metadata.snapshotId, `${data.metadata.version}-${data.metadata.ontologyHash.slice(0, 16)}`);
  assert.equal(data.metadata.extractionInput, 'arabic_only');
  assert.equal(data.metadata.presentationLanguage, 'tr');
  const translatedDifferently = { verses: corpus.verses.map(({ id, arabic, arabicBismillahIncluded, arabicBismillahPrefix }) => ({
    id, arabic, arabicBismillahIncluded, arabicBismillahPrefix,
    translation: `Sunum metni değişti: ${id}. Adalet, sabır, merhamet.`,
  })) };
  const rebuilt = compileOntology(translatedDifferently, catalog, seeds, [shortSurahs]);
  assert.equal(rebuilt.metadata.ontologyHash, data.metadata.ontologyHash);
  assert.equal(rebuilt.metadata.snapshotId, data.metadata.snapshotId);
  assert.equal(rebuilt.metadata.arabicSourceHash, data.metadata.arabicSourceHash);
  assert.deepEqual(rebuilt.metadata.counts, data.metadata.counts);
  const changedClaim = structuredClone(data);
  changedClaim.claims[0].labelTr += ' Kişisel açıklama değişikliği.';
  assert.notEqual(contentHash(changedClaim), data.metadata.ontologyHash, 'a semantic annotation edit must produce a different snapshot');
});
