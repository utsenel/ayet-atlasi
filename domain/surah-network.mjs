/**
 * A navigation index over already recorded verse relations, not a new ontology.
 * Sûre pairs are undirected buckets; each underlying relation keeps its direction,
 * proposition IDs, scope and provenance. No theme, family, root or path adds edges.
 * This pure compiler has no I/O and never modifies its input snapshots.
 */
import { MEANING_TYPE_LABELS } from './meaning.mjs';
import { validateArabicEvidence } from './ontology.mjs';

const CHECKED = new Set(['indexed_primary_page_checked', 'primary_page_checked', 'primary_source_checked', 'source_text_checked']);
const copy = value => structuredClone(value);
const textOrder = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const byVerse = (a, b) => { const x = a.split(':').map(Number), y = b.split(':').map(Number); return x[0] - y[0] || x[1] - y[1]; };
const versePair = (a, b) => [a, b].sort(byVerse).join('|');
const nonempty = (value, label) => {
  if (typeof value !== 'string' || !value.trim() || value.trim() !== value) throw new Error(`Sûre ağı: ${label} eksik veya geçersiz.`);
  return value;
};
const array = (value, label) => {
  if (!Array.isArray(value)) throw new Error(`Sûre ağı: ${label} dizisi gerekli.`);
  return value;
};
const normalizeArabic = text => text.normalize('NFKC').replace(/[\p{M}\u0640\u06E5\u06E6\u06DD\u06DE\u06E9]/gu, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ءا/g, 'ا').replace(/\s+/g, ' ').trim();

function checkedSource(relation) {
  const claimed = relation.status === 'source_attributed' || relation.evidenceStatus === 'source_attributed';
  if (!claimed) return false; // A source URL, pack note or attribution-shaped object alone is insufficient.
  const a = relation.sourceAttribution;
  if (!a || a.sourceSupportsRelation !== true || !a.sourceId || !a.documentId || !CHECKED.has(a.verification)) {
    throw new Error(`Sûre ağı: doğrulanmış ilişki atfı eksik: ${relation.id}.`);
  }
  let url;
  try { url = new URL(a.url); } catch { throw new Error(`Sûre ağı: kaynak atıf URL’si geçersiz: ${relation.id}.`); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error(`Sûre ağı: kaynak atıf URL’si geçersiz: ${relation.id}.`);
  return true; // Verification itself belongs to the meaning/source compiler, not this aggregation.
}

function assertAnchor(evidence, verse, label) {
  if (!validateArabicEvidence(evidence, verse) || evidence.verseId && evidence.verseId !== verse.id || evidence.offsetUnit && evidence.offsetUnit !== 'utf16') {
    throw new Error(`Sûre ağı: özgün Arapça dayanağı eşleşmiyor: ${label}.`);
  }
}

// Seed patterns are retained, not relabelled as compiled source evidence. This
// check only prevents a nonexistent/ambiguous Arabic endpoint entering the map.
function assertPattern(pattern, occurrence, verse, label) {
  nonempty(pattern, `${label}.patternAr`);
  const prefix = verse.arabicBismillahIncluded && verse.arabicBismillahPrefix && verse.arabic.startsWith(verse.arabicBismillahPrefix) ? verse.arabicBismillahPrefix.length : 0;
  const source = normalizeArabic(verse.arabic.slice(prefix)), query = normalizeArabic(pattern), hits = [];
  if (!query) throw new Error(`Sûre ağı: boş Arapça ibare: ${label}.`);
  for (let pos = source.indexOf(query); pos >= 0; pos = source.indexOf(query, pos + 1)) {
    const before = source[pos - 1] || '', after = source[pos + query.length] || '';
    if ((!before || before === ' ' || (['و', 'ف'].includes(before) && (pos < 2 || source[pos - 2] === ' '))) && (!after || after === ' ')) hits.push(pos);
  }
  if (!hits.length) throw new Error(`Sûre ağı: Arapça ibare bulunamadı: ${label}.`);
  if (hits.length > 1 && occurrence === undefined) throw new Error(`Sûre ağı: tekrar konumu gerekli: ${label}.`);
  const index = occurrence === undefined ? 0 : occurrence;
  if (!Number.isInteger(index) || index < 0 || hits[index] === undefined) throw new Error(`Sûre ağı: geçersiz tekrar konumu: ${label}.`);
}

function bucket() {
  return { meaning: [], analytical: [], meaningPairs: new Set(), analyticalPairs: new Set(), allPairs: new Set() };
}
function addToBucket(target, relation) {
  target[relation.layer].push(relation);
  const pair = versePair(relation.fromVerseId, relation.toVerseId);
  target[`${relation.layer}Pairs`].add(pair); target.allPairs.add(pair);
}
function bucketCounts(target) {
  return {
    meaningCount: target.meaning.length, analyticalCount: target.analytical.length,
    meaningVersePairs: target.meaningPairs.size, analyticalVersePairs: target.analyticalPairs.size, versePairCount: target.allPairs.size,
    sourceAttributedMeaningCount: target.meaning.filter(r => r.sourceBacked).length,
    sourceAttributedAnalyticalCount: target.analytical.filter(r => r.sourceBacked).length,
  };
}
const relationOrder = (a, b) => textOrder(a.layer, b.layer) || textOrder(a.id, b.id);
function samplesFor(target) {
  const rank = (a, b) => Number(b.sourceBacked) - Number(a.sourceBacked) || byVerse(a.fromVerseId, b.fromVerseId) || byVerse(a.toVerseId, b.toVerseId) || textOrder(a.id, b.id);
  const meaning = [...target.meaning].sort(rank), analytical = [...target.analytical].sort(rank), selected = [];
  // Keep both layers discoverable when present; the rest is available by ID.
  for (let i = 0; selected.length < 6 && (i < meaning.length || i < analytical.length); i++) {
    if (meaning[i]) selected.push(meaning[i]);
    if (analytical[i] && selected.length < 6) selected.push(analytical[i]);
  }
  return selected.map(r => ({ id: r.id, layer: r.layer, fromVerseId: r.fromVerseId, toVerseId: r.toVerseId, type: r.type, typeLabelTr: r.typeLabelTr, bridgeTr: r.bridgeTr, status: r.status, sourceBacked: r.sourceBacked }));
}

/**
 * @param {object} corpus Complete 114-sûre corpus, with immutable Arabic verses.
 * @param {object} meaning Compiled meaning snapshot (propositions + relations).
 * @param {object[]} analyticalPacks All selected seed packs, including nisa-analytical.
 * @returns {object} Stable navigation index; no time stamps or inferred links.
 *
 * meaningCount/analyticalCount count records. *VersePairs count unordered,
 * distinct verse pairs within each layer; versePairCount deduplicates both layers.
 * intraSurah counts distinct verses in one sûre. Same-verse records are separate.
 * All records remain in relations; only interSurah records form pairs/graph edges.
 */
export function compileSurahNetwork(corpus, meaning, analyticalPacks) {
  const sourceSurahs = array(corpus?.surahs, 'sûre'), sourceVerses = array(corpus?.verses, 'ayet');
  const surahs = new Map(), verses = new Map(), props = new Map(), ids = new Set(), packIds = new Set();
  if (sourceSurahs.length !== 114) throw new Error('Sûre ağı: tam 114 sûre envanteri gerekli.');
  for (const s of sourceSurahs) {
    if (!Number.isInteger(s.id) || s.id < 1 || s.id > 114 || surahs.has(s.id) || !Number.isInteger(s.verseCount) || s.verseCount < 1) throw new Error('Sûre ağı: geçersiz veya yinelenen sûre.');
    nonempty(s.name, `sûre ${s.id} adı`); surahs.set(s.id, s);
  }
  const verseCounts = new Map([...surahs.keys()].map(id => [id, 0]));
  for (const v of sourceVerses) {
    if (!surahs.has(v.surah) || !Number.isInteger(v.ayah) || v.ayah < 1 || v.ayah > surahs.get(v.surah).verseCount || v.id !== `${v.surah}:${v.ayah}` || verses.has(v.id)) throw new Error(`Sûre ağı: geçersiz veya yinelenen ayet: ${v.id}.`);
    nonempty(v.arabic, `${v.id} Arapça metni`); verses.set(v.id, v); verseCounts.set(v.surah, verseCounts.get(v.surah) + 1);
  }
  for (const s of surahs.values()) if (verseCounts.get(s.id) !== s.verseCount) throw new Error(`Sûre ağı: sûre ayet sayısı uyuşmuyor: ${s.id}.`);
  for (const p of array(meaning?.propositions, 'önerme')) {
    nonempty(p.id, 'önerme kimliği');
    if (props.has(p.id) || !verses.has(p.verseId)) throw new Error(`Sûre ağı: geçersiz veya yinelenen önerme: ${p.id}.`);
    props.set(p.id, p);
  }
  const relations = [];
  function record(r, layer, fromVerseId, toVerseId, sourcePackId, extra = {}) {
    nonempty(r.id, 'ilişki kimliği');
    if (ids.has(r.id)) throw new Error(`Sûre ağı: yinelenen ilişki kimliği: ${r.id}.`);
    ids.add(r.id);
    if (!verses.has(fromVerseId) || !verses.has(toVerseId)) throw new Error(`Sûre ağı: bilinmeyen ilişki ayeti: ${r.id}.`);
    for (const key of ['type', 'bridgeTr', 'contributionTr', 'differenceTr', 'scopeTr']) nonempty(r[key], `${r.id}.${key}`);
    if (r.automaticLogicalInference === true) throw new Error(`Sûre ağı: otomatik çıkarım kaydı kabul edilmez: ${r.id}.`);
    const a = verses.get(fromVerseId).surah, b = verses.get(toVerseId).surah;
    const scope = fromVerseId === toVerseId ? 'same_verse' : a === b ? 'intra_surah' : 'inter_surah';
    const status = r.status || (layer === 'meaning' ? 'editorial_semantic_draft' : 'editorial_analytical_draft');
    const typeLabelTr = layer === 'meaning' ? MEANING_TYPE_LABELS[r.type] : r.typeLabelTr;
    nonempty(typeLabelTr, `${r.id}.typeLabelTr`);
    relations.push({
      id: r.id, layer, fromVerseId, toVerseId, fromSurahId: a, toSurahId: b,
      pairId: scope === 'inter_surah' ? `${Math.min(a, b)}-${Math.max(a, b)}` : null, scope,
      type: r.type, typeLabelTr, bridgeTr: r.bridgeTr, contributionTr: r.contributionTr, differenceTr: r.differenceTr, scopeTr: r.scopeTr,
      status, evidenceStatus: r.evidenceStatus || null, sourceBacked: checkedSource(r), sourcePackId,
      sourceUrls: copy(r.sourceUrls || []), sourceAttribution: copy(r.sourceAttribution || null), sourceSummaryTr: r.sourceSummaryTr || '',
      expertReviewed: r.expertReviewed === true, automaticLogicalInference: false,
      ...(r.contentHash ? { contentHash: r.contentHash } : {}),
      ...(r.provenance ? { provenance: copy(r.provenance) } : {}),
      ...(r.origin ? { origin: r.origin } : {}),
      ...(r.derivation ? { derivation: copy(r.derivation) } : {}),
      ...(r.direction ? { direction: r.direction } : {}),
      ...extra,
    });
  }
  for (const r of array(meaning?.relations, 'anlam ilişkisi')) {
    const fromId = r.fromPropositionId || r.from, toId = r.toPropositionId || r.to;
    const from = props.get(fromId), to = props.get(toId);
    if (!from || !to || r.from && r.from !== fromId || r.to && r.to !== toId) throw new Error(`Sûre ağı: önerme ucu bulunamadı veya uyuşmuyor: ${r.id}.`);
    if (r.fromVerseId && r.fromVerseId !== from.verseId || r.toVerseId && r.toVerseId !== to.verseId) throw new Error(`Sûre ağı: ayet ve önerme ucu uyuşmuyor: ${r.id}.`);
    assertAnchor(from.evidence, verses.get(from.verseId), `${r.id}.from`); assertAnchor(to.evidence, verses.get(to.verseId), `${r.id}.to`);
    record(r, 'meaning', from.verseId, to.verseId, r.sourcePackId || null, {
      fromPropositionId: fromId, toPropositionId: toId, familyId: r.familyId || null,
      fromStatementTr: from.statementTr, toStatementTr: to.statementTr,
      fromEvidence: copy(from.evidence), toEvidence: copy(to.evidence),
      ...(r.originalPropositionRefs ? { originalPropositionRefs: copy(r.originalPropositionRefs) } : {}),
    });
  }
  for (const pack of array(analyticalPacks, 'analitik paket')) {
    const id = nonempty(pack?.metadata?.id, 'analitik paket kimliği');
    if (packIds.has(id)) throw new Error(`Sûre ağı: yinelenen analitik paket: ${id}.`); packIds.add(id);
    for (const r of array(pack.relations, `${id} analitik ilişki`)) {
      const extra = {};
      for (const side of ['from', 'to']) {
        const verse = verses.get(r[`${side}VerseId`]);
        if (!verse) throw new Error(`Sûre ağı: bilinmeyen ilişki ayeti: ${r.id}.`);
        const pattern = r[`${side}PatternAr`], evidence = r[`${side}Evidence`];
        if (pattern !== undefined) {
          assertPattern(pattern, r[`${side}Occurrence`], verse, `${r.id}.${side}`); extra[`${side}PatternAr`] = pattern;
          if (r[`${side}Occurrence`] !== undefined) extra[`${side}Occurrence`] = r[`${side}Occurrence`];
        } else if (!evidence) throw new Error(`Sûre ağı: analitik Arapça dayanağı eksik: ${r.id}.${side}.`);
        if (evidence) { assertAnchor(evidence, verse, `${r.id}.${side}`); extra[`${side}Evidence`] = copy(evidence); }
      }
      record(r, 'analytical', r.fromVerseId, r.toVerseId, r.sourcePackId || id, extra);
    }
  }
  relations.sort(relationOrder);
  const pairBuckets = new Map(), intra = new Map(), same = new Map(), neighbours = new Map(), totals = { inter_surah: bucket(), intra_surah: bucket(), same_verse: bucket() };
  for (const id of surahs.keys()) { intra.set(id, bucket()); same.set(id, bucket()); neighbours.set(id, new Set()); }
  for (const r of relations) {
    addToBucket(totals[r.scope], r);
    if (r.scope === 'inter_surah') {
      if (!pairBuckets.has(r.pairId)) pairBuckets.set(r.pairId, bucket()); addToBucket(pairBuckets.get(r.pairId), r);
      neighbours.get(r.fromSurahId).add(r.toSurahId); neighbours.get(r.toSurahId).add(r.fromSurahId);
    } else addToBucket((r.scope === 'same_verse' ? same : intra).get(r.fromSurahId), r);
  }
  const pairs = [...pairBuckets].map(([id, b]) => {
    const [fromSurahId, toSurahId] = id.split('-').map(Number);
    return { id, fromSurahId, toSurahId, ...bucketCounts(b), relationIds: [...b.meaning, ...b.analytical].sort(relationOrder).map(r => r.id), samples: samplesFor(b) };
  }).sort((a, b) => a.fromSurahId - b.fromSurahId || a.toSurahId - b.toSurahId);
  const intraSurah = [...surahs.keys()].sort((a, b) => a - b).map(surahId => ({ surahId, ...bucketCounts(intra.get(surahId)), sameVerse: bucketCounts(same.get(surahId)) }));
  const nodes = [...surahs.values()].sort((a, b) => a.id - b.id).map(s => {
    const own = pairs.filter(p => p.fromSurahId === s.id || p.toSurahId === s.id);
    return { id: s.id, name: s.name, verseCount: s.verseCount, ...(s.nameArabic ? { nameArabic: s.nameArabic } : {}),
      connectedSurahs: neighbours.get(s.id).size, meaningCount: own.reduce((n, p) => n + p.meaningCount, 0), analyticalCount: own.reduce((n, p) => n + p.analyticalCount, 0),
      sourceAttributedMeaningCount: own.reduce((n, p) => n + p.sourceAttributedMeaningCount, 0), sourceAttributedAnalyticalCount: own.reduce((n, p) => n + p.sourceAttributedAnalyticalCount, 0),
    };
  });
  return {
    metadata: {
      schemaVersion: '1.0.0', derivation: 'aggregation_of_recorded_verse_relations', presentationLanguage: 'tr',
      meaningSnapshotId: meaning.metadata?.snapshotId || null, arabicSourceHash: meaning.metadata?.arabicSourceHash || null,
      analyticalPackIds: [...packIds].sort(textOrder), automaticLogicalInference: false,
      analyticalSourcePackIds: [...new Set(relations.filter(r => r.layer === 'analytical').map(r => r.sourcePackId))].sort(textOrder),
      methodTr: 'Sûre çizgileri kayıtlı ayetler arası ilişkileri toplar; yeni anlam veya hüküm üretmez. Çizgi iki sûreyi bütünüyle eş anlamlı yapmaz.',
      counts: { surahs: nodes.length, verses: verses.size, surahPairs: pairs.length, connectedSurahs: nodes.filter(n => n.connectedSurahs > 0).length,
        relations: relations.length, meaningRelations: relations.filter(r => r.layer === 'meaning').length, analyticalRelations: relations.filter(r => r.layer === 'analytical').length,
        sourceAttributedMeaningRelations: relations.filter(r => r.layer === 'meaning' && r.sourceBacked).length, sourceAttributedAnalyticalRelations: relations.filter(r => r.layer === 'analytical' && r.sourceBacked).length,
        interSurah: bucketCounts(totals.inter_surah), intraSurah: bucketCounts(totals.intra_surah), sameVerse: bucketCounts(totals.same_verse),
      },
    },
    surahs: nodes, pairs, intraSurah, relations,
  };
}
