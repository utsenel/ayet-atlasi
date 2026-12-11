/**
 * Âyet Atlası — immutable, Arabic-anchored semantic knowledge graph.
 * This module reads a materialized snapshot. It never discovers a relationship
 * from Turkish translations, word overlap, or browser interaction history.
 */

export const ONTOLOGY_REVIEW_KEY = 'ayet-atlasi:ontology-reviews:v1';
const ACTIONS = new Set(['accept', 'reject', 'flag', 'reset', 'propose']);
const POLARITIES = new Set(['positive', 'negative', 'affirmed', 'negated', 'unspecified']);
const MODALITIES = new Set(['assertion', 'command', 'prohibition', 'question', 'conditional', 'promise', 'warning', 'prayer', 'narrative', 'description', 'invocation', 'request', 'wish', 'supplication', 'classification', 'comparison', 'condition', 'conditional_command', 'conditional_description', 'conditional_prediction', 'conditional_prohibition', 'conditional_warning', 'covenant', 'criticism', 'narration', 'oath', 'obligation', 'prediction', 'purpose', 'reported_advice', 'reported_command', 'reported_question', 'reported_belief', 'reported_speech', 'reported_supplication', 'simile', 'simile_context', 'challenge', 'unspecified']);
const REVIEW_STATUSES = { accept: 'user_accepted', reject: 'user_rejected', flag: 'flagged', reset: 'pending', propose: 'proposed' };
const REVIEW_LABELS = { pending: 'İnceleme bekliyor', user_accepted: 'Kişisel incelemede kabul edildi', user_rejected: 'Kişisel incelemede reddedildi', flagged: 'Düzeltme önerisi var', proposed: 'Kişisel anlam önerisi' };
const COVERAGE_LABELS = { semantic_draft: 'Kısmi anlam taslağı', mentions_only: 'Yalnız kavram adayı', pending: 'Anlam anotasyonu bekliyor' };
const RELATION_LABELS = { semantic_parallel: 'Anlam yapısı karşılaştırması', contextual_comparison: 'Bağlam karşılaştırması', shared_predicate_object: 'Eylem ve nesne ortaklığı', same_subject_predicate: 'Özne ve eylem karşılaştırması' };
const ROLE_LABELS = { subject: 'özne', predicate: 'eylem / yüklem', object: 'nesne / konu', speaker: 'söyleyen', addressee: 'muhatap', asserts: 'anlam iddiası', mentions: 'sözcük adayı', hasClaim: 'anlam taslağı', broader: 'üst kavram' };
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' ? value : '';
const unique = values => [...new Set(values)];
const copy = value => JSON.parse(JSON.stringify(value));
const limited = (value, fallback = 10, max = 100) => Number.isFinite(+value) ? Math.min(max, Math.max(1, Math.floor(+value))) : fallback;
const validId = value => typeof value === 'string' && value.length > 0 && value.length <= 160 && !/[\u0000-\u001f\u007f]/.test(value) && value.trim() === value;
const byVerse = (a, b) => { const [as, aa] = a.split(':').map(Number), [bs, ba] = b.split(':').map(Number); return as - bs || aa - ba; };
const fold = value => text(value).toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[أإآٱ]/g, 'ا');
const snapshotId = data => text(data?.metadata?.snapshotId || data?.metadata?.version);
const sourceHash = data => text(data?.metadata?.arabicSourceHash);

function indexById(records, label) {
  if (!Array.isArray(records)) throw new TypeError(`${label} bir dizi olmalıdır.`);
  const result = new Map();
  for (const record of records) {
    if (!object(record) || !validId(record.id) || result.has(record.id)) throw new TypeError(`${label}: geçersiz veya yinelenen kimlik.`);
    result.set(record.id, record);
  }
  return result;
}

/** JS slice uses UTF-16 code units. Arabic source content is never rewritten. */
export function validateArabicEvidence(evidence, verse) {
  if (!object(evidence) || !verse || typeof verse.arabic !== 'string') return false;
  const { start, end } = evidence;
  return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end > start && end <= verse.arabic.length && typeof evidence.text === 'string' && verse.arabic.slice(start, end) === evidence.text;
}

/** Verify the complete immutable Arabic source, independent of its translation. */
export async function verifyOntologyCorpus(corpus, data) {
  const input = (corpus?.verses || []).map(v => `${v.id}\t${v.arabic}`).join('\n');
  if (!globalThis.crypto?.subtle) throw new Error('Arapça kaynak özeti bu ortamda doğrulanamıyor.');
  const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)));
  const actual = [...bytes].map(x => x.toString(16).padStart(2, '0')).join('');
  if (!sourceHash(data) || actual !== sourceHash(data)) throw new Error('Ontolojinin Arapça kaynak sürümü bu korpusla eşleşmiyor.');
  return { verified: true, arabicSourceHash: actual, verseCount: corpus.verses.length };
}

export function emptyReviewLog(data) {
  if (!snapshotId(data) || !sourceHash(data)) throw new Error('Ontoloji sürümü ve Arapça kaynak özeti gerekli.');
  return { schemaVersion: 1, snapshotId: snapshotId(data), arabicSourceHash: sourceHash(data), revision: 0, events: [] };
}

function cleanProposal(value, data, { newClaim = false, corpus, verseId } = {}) {
  if (value === undefined) return undefined;
  if (!object(value)) throw new TypeError('Düzeltme önerisi bir nesne olmalıdır.');
  const concepts = new Set((data.concepts || []).map(c => c.id)), predicates = new Set((data.predicates || []).map(p => p.id));
  const result = {};
  for (const key of ['subjectId', 'predicateId', 'objectId']) {
    if (!(key in value)) continue;
    if (value[key] === null && key !== 'predicateId') { result[key] = null; continue; }
    if (!(key === 'predicateId' ? predicates : concepts).has(value[key])) throw new Error(`Bilinmeyen öneri alanı: ${key}.`);
    result[key] = value[key];
  }
  if ('polarity' in value) {
    if (!POLARITIES.has(value.polarity)) throw new Error('Geçersiz olumlama / olumsuzlama önerisi.');
    result.polarity = value.polarity;
  }
  if ('modality' in value) {
    if (!MODALITIES.has(value.modality)) throw new Error('Geçersiz söz edimi önerisi.');
    result.modality = value.modality;
  }
  if ('summaryTr' in value) {
    if (typeof value.summaryTr !== 'string' || value.summaryTr.length > 2000) throw new Error('Düzeltme açıklaması geçersiz.');
    result.summaryTr = value.summaryTr.trim();
  }
  if ('labelTr' in value) {
    if (typeof value.labelTr !== 'string' || value.labelTr.length > 600) throw new Error('Anlam önerisi etiketi geçersiz.');
    result.labelTr = value.labelTr.trim();
  }
  if ('conceptIds' in value) {
    if (!Array.isArray(value.conceptIds) || value.conceptIds.length > 20 || value.conceptIds.some(id => !concepts.has(id))) throw new Error('Anlam önerisinin kavramları geçersiz.');
    result.conceptIds = unique(value.conceptIds);
  }
  if ('contextVerseIds' in value) {
    const verseIds = new Set((corpus?.verses || data.verses || []).map(v => v.id));
    if (!Array.isArray(value.contextVerseIds) || value.contextVerseIds.length > 30 || value.contextVerseIds.some(id => !verseIds.has(id))) throw new Error('Anlam önerisinin bağlam ayetleri geçersiz.');
    result.contextVerseIds = unique(value.contextVerseIds);
  }
  if ('evidence' in value) {
    const original = (corpus?.verses || []).find(v => v.id === verseId);
    if (!validateArabicEvidence(value.evidence, original)) throw new Error('Yeni anlam önerisinin Arapça dayanağı kaynak ayetle eşleşmiyor.');
    result.evidence = { text: value.evidence.text, start: value.evidence.start, end: value.evidence.end, sourceId: original.arabicSourceId || 'tanzil_uthmani' };
  }
  if (newClaim && (!result.labelTr || !result.predicateId || !result.polarity || !result.modality || !result.evidence)) throw new Error('Yeni anlam önerisi için etiket, yüklem, olumlama, söz edimi ve Arapça dayanak gerekli.');
  if (newClaim) {
    result.subjectId ??= null; result.objectId ??= null;
    result.conceptIds = unique([...(result.conceptIds || []), result.subjectId, result.objectId].filter(Boolean));
    result.contextVerseIds ||= [verseId];
  }
  return Object.keys(result).length ? result : undefined;
}

/** Strict import. A mismatched ledger is quarantined, never silently rebased. */
export function validateReviewLog(log, { data, corpus } = {}) {
  const empty = emptyReviewLog(data);
  if (!object(log) || log.schemaVersion !== 1 || !Array.isArray(log.events)) throw new TypeError('Geçersiz ontoloji inceleme dosyası.');
  if (log.snapshotId !== empty.snapshotId || log.arabicSourceHash !== empty.arabicSourceHash) throw new Error('İncelemeler başka bir ontoloji veya Arapça kaynak sürümüne ait. Önce sürüm eşleştirmesi gerekir.');
  if (log.events.length > 10000 || !Number.isInteger(log.revision) || log.revision !== log.events.length) throw new Error('İnceleme geçmişi sırası veya boyutu geçersiz.');
  const claims = new Set((data.claims || []).map(c => c.id)), ids = new Set();
  const events = log.events.map((event, index) => {
    if (!object(event) || !validId(event.id) || ids.has(event.id) || !ACTIONS.has(event.action)) throw new Error('Geçersiz veya yinelenen inceleme olayı.');
    const proposed = event.action === 'propose';
    if (proposed ? !validId(event.claimId) || !event.claimId.startsWith('user-claim:') || claims.has(event.claimId) : !claims.has(event.claimId)) throw new Error('Geçersiz veya bilinmeyen anlam kaydına ait inceleme olayı.');
    if (proposed && !(corpus?.verses || []).some(v => v.id === event.verseId)) throw new Error('Yeni anlam önerisi için korpusta bulunan bir ayet gerekli.');
    if (event.baseRevision !== undefined && event.baseRevision !== index) throw new Error('İnceleme olayı önceki revizyonla eşleşmiyor.');
    if (event.reason !== undefined && (typeof event.reason !== 'string' || event.reason.length > 5000)) throw new Error('İnceleme gerekçesi geçersiz.');
    const reason = text(event.reason).trim();
    if (!reason) throw new Error('Her inceleme işlemi için gerekçe yazılmalıdır.');
    const parsed = typeof event.createdAt === 'string' ? Date.parse(event.createdAt) : NaN;
    if (!Number.isFinite(parsed)) throw new Error('İnceleme tarihi geçersiz.');
    const proposal = cleanProposal(event.proposal, data, { newClaim: proposed, corpus, verseId: event.verseId || (data.claims || []).find(c => c.id === event.claimId)?.verseId });
    if (proposal && !['flag', 'propose'].includes(event.action)) throw new Error('Düzeltme önerisi yalnız öneri veya işaretleme olayına eklenebilir.');
    if (proposed && !proposal) throw new Error('Yeni anlam önerisinin içeriği eksik.');
    if (proposed) claims.add(event.claimId);
    ids.add(event.id);
    return { id: event.id, claimId: event.claimId, ...(proposed ? { verseId: event.verseId } : {}), action: event.action, reason, createdAt: new Date(parsed).toISOString(), actor: 'local-user', baseRevision: index, ...(proposal ? { proposal } : {}) };
  });
  return { ...empty, revision: events.length, events };
}

/** Append-only: reset appends an event rather than erasing an earlier decision. */
export function appendReview(log, event, { data, corpus, expectedRevision } = {}) {
  const current = validateReviewLog(log, { data, corpus });
  const expected = expectedRevision ?? event?.baseRevision ?? current.revision;
  if (expected !== current.revision) throw new Error('İnceleme sürümü değişti. Güncel kayıtları yükleyip yeniden dene.');
  return validateReviewLog({ ...current, revision: current.revision + 1, events: [...current.events, { ...event, createdAt: event?.createdAt || new Date().toISOString(), baseRevision: current.revision }] }, { data, corpus });
}

export function loadReviewLog(storage, { data, corpus } = {}) {
  const log = emptyReviewLog(data);
  let raw;
  try { raw = storage?.getItem(ONTOLOGY_REVIEW_KEY); } catch { return { log, warning: 'Cihazdaki inceleme geçmişi okunamadı.', staleLog: null }; }
  if (!raw) return { log, warning: '', staleLog: null };
  let parsed;
  try { parsed = JSON.parse(raw); return { log: validateReviewLog(parsed, { data, corpus }), warning: '', staleLog: null }; }
  catch (error) { return { log, warning: error.message || 'İnceleme geçmişi bu sürüme uygulanamadı.', staleLog: parsed ?? raw }; }
}

/** A failed write leaves both the old snapshot and caller state intact. */
export function persistReviewLog(storage, next, { data, corpus } = {}) {
  if (!storage || typeof storage.setItem !== 'function') throw new Error('Cihaz inceleme depolamasına erişilemiyor.');
  const clean = validateReviewLog(next, { data, corpus });
  storage.setItem(ONTOLOGY_REVIEW_KEY, JSON.stringify(clean));
  return clean;
}

export function createOntology(corpus, data, { reviewLog } = {}) {
  if (!object(data) || !data.metadata || !snapshotId(data) || !sourceHash(data)) throw new TypeError('Sürümlü ontoloji verisi gerekli.');
  const verseMap = indexById(corpus?.verses, 'Ayetler');
  const concepts = (data.concepts || []).map(copy), predicates = (data.predicates || []).map(copy);
  const conceptMap = indexById(concepts, 'Kavramlar'), predicateMap = indexById(predicates, 'Yüklemler');
  const verseRecords = indexById(data.verses || [], 'Ayet kapsamı');
  if (verseRecords.size !== verseMap.size || [...verseMap.keys()].some(id => !verseRecords.has(id))) throw new Error('Ontoloji ayet envanteri Arapça korpusla aynı olmalıdır.');
  for (const concept of concepts) {
    if (!text(concept.labelTr)) throw new Error(`Türkçe kavram etiketi yok: ${concept.id}.`);
    for (const parent of concept.parentIds || []) if (!conceptMap.has(parent) || parent === concept.id) throw new Error(`Geçersiz üst kavram: ${concept.id}.`);
  }
  for (const predicate of predicates) if (!text(predicate.labelTr)) throw new Error(`Türkçe yüklem etiketi yok: ${predicate.id}.`);
  const baseClaims = (data.claims || []).map(copy), claimMap = indexById(baseClaims, 'Anlam iddiaları');
  for (const claim of baseClaims) {
    if (!verseMap.has(claim.verseId) || !validateArabicEvidence(claim.evidence, verseMap.get(claim.verseId))) throw new Error(`Arapça anlam dayanağı eşleşmiyor: ${claim.id}.`);
    if (!predicateMap.has(claim.predicateId)) throw new Error(`Bilinmeyen yüklem: ${claim.id}.`);
    for (const key of ['subjectId', 'objectId']) if (claim[key] != null && !conceptMap.has(claim[key])) throw new Error(`Bilinmeyen anlam rolü: ${claim.id}/${key}.`);
    if (!['editorial_draft', 'rule_candidate', 'needs_review'].includes(claim.status)) throw new Error(`Desteklenmeyen anlam iddiası statüsü: ${claim.id}.`);
  }
  const mentions = (data.mentions || []).map(copy), mentionMap = indexById(mentions, 'Sözcük adayları');
  for (const mention of mentions) if (!conceptMap.has(mention.conceptId) || !validateArabicEvidence(mention.evidence, verseMap.get(mention.verseId))) throw new Error(`Arapça sözcük dayanağı eşleşmiyor: ${mention.id}.`);
  const relations = (data.relations || []).map(copy), relationMap = indexById(relations, 'Kalıcı anlam ilişkileri');
  for (const relation of relations) {
    if (!verseMap.has(relation.from) || !verseMap.has(relation.to) || relation.from === relation.to || !Array.isArray(relation.claimIds) || relation.claimIds.length < 2) throw new Error(`Geçersiz anlam ilişkisi: ${relation.id}.`);
    const evidenceVerses = new Set();
    for (const id of relation.claimIds) {
      const claim = claimMap.get(id);
      if (!claim || ![relation.from, relation.to].includes(claim.verseId)) throw new Error(`İlişkinin anlam dayanağı eksik: ${relation.id}.`);
      evidenceVerses.add(claim.verseId);
    }
    if (evidenceVerses.size !== 2) throw new Error(`İlişkinin iki ayette dayanağı olmalıdır: ${relation.id}.`);
    if ((relation.conceptIds || []).some(id => !conceptMap.has(id))) throw new Error(`İlişki kavramı bilinmiyor: ${relation.id}.`);
    if (!text(relation.reasonTr)) throw new Error(`İlişki gerekçesi yok: ${relation.id}.`);
  }
  const sourceClaimCount = baseClaims.length, sourceRelationCount = relations.length;
  const log = reviewLog ? validateReviewLog(reviewLog, { data, corpus }) : emptyReviewLog(data);
  for (const event of log.events.filter(e => e.action === 'propose')) {
    const p = event.proposal;
    const claim = { id: event.claimId, verseId: event.verseId, subjectId: p.subjectId, predicateId: p.predicateId, objectId: p.objectId, conceptIds: p.conceptIds, polarity: p.polarity, modality: p.modality, labelTr: p.labelTr, summaryTr: p.summaryTr || p.labelTr, evidence: p.evidence, context: { contextVerseIds: p.contextVerseIds, speakerId: null, addresseeId: null, scope: 'user_supplied' }, status: 'user_draft', method: 'personal_structured_annotation', reviewEventId: event.id };
    baseClaims.push(claim); claimMap.set(claim.id, claim);
  }
  const decisions = new Map();
  for (const event of log.events) decisions.set(event.claimId, event);
  const claims = baseClaims.map(claim => {
    const event = decisions.get(claim.id), reviewStatus = REVIEW_STATUSES[event?.action] || 'pending';
    return { ...claim, sourceStatus: claim.status, reviewStatus, reviewLabelTr: REVIEW_LABELS[reviewStatus], reviewReason: event?.reason || '', ...(event?.action === 'flag' && event.proposal ? { proposedCorrection: event.proposal } : {}), subject: conceptMap.get(claim.subjectId) || null, predicate: predicateMap.get(claim.predicateId) || null, object: conceptMap.get(claim.objectId) || null };
  });
  const enrichedClaimMap = new Map(claims.map(c => [c.id, c]));
  // The source snapshot stays immutable. New personal claims can immediately
  // form explicitly personal comparisons from typed roles, never word overlap.
  const semanticGroups = new Map();
  const semanticSignature = c => c.objectId && !['mentions', 'says', 'addresses'].includes(c.predicateId) ? [c.predicateId, c.objectId, c.polarity || 'unspecified', c.modality || 'unspecified'].join('|') : null;
  for (const c of claims) { const key = semanticSignature(c); if (key) { if (!semanticGroups.has(key)) semanticGroups.set(key, []); semanticGroups.get(key).push(c); } }
  const personalPairs = new Set();
  for (const claim of claims.filter(c => c.status === 'user_draft')) {
    const key = semanticSignature(claim); if (!key) continue;
    const peers = (semanticGroups.get(key) || []).filter(other => other.verseId !== claim.verseId).sort((a, b) => byVerse(a.verseId, b.verseId) || a.id.localeCompare(b.id)).slice(0, 8);
    for (const other of peers) {
      const pair = [claim.id, other.id].sort().join('|'); if (personalPairs.has(pair)) continue; personalPairs.add(pair);
      const relation = { id: `personal:${pair}`, from: claim.verseId, to: other.verseId, type: 'personal_semantic_comparison', status: 'user_derived_candidate', claimIds: [claim.id, other.id], conceptIds: unique([claim.objectId, ...(claim.subjectId && claim.subjectId === other.subjectId ? [claim.subjectId] : [])]), reasonTr: `Kişisel anlam önerisindeki “${predicateMap.get(claim.predicateId)?.labelTr}” yüklemi ve “${conceptMap.get(claim.objectId)?.labelTr}” nesnesi, aynı olumlama ve söz edimiyle bu ayette de anotasyonlanmış. Bu kişisel karşılaştırma, iki bağlamın aynı hükmü taşıdığını göstermez.`, derivation: { method: 'personal_typed_role_match', version: '1', reviewRevision: log.revision } };
      relations.push(relation); relationMap.set(relation.id, relation);
    }
  }
  const verseClaims = new Map(), verseMentions = new Map(), adjacency = new Map(), conceptClaims = new Map();
  const push = (map, key, value) => { if (!map.has(key)) map.set(key, []); map.get(key).push(value); };
  for (const claim of claims) {
    push(verseClaims, claim.verseId, claim);
    for (const id of unique([claim.subjectId, claim.objectId].filter(Boolean))) push(conceptClaims, id, claim);
  }
  for (const mention of mentions) push(verseMentions, mention.verseId, mention);
  for (const relation of relations) { push(adjacency, relation.from, relation); push(adjacency, relation.to, relation); }
  const isRejected = id => enrichedClaimMap.get(id)?.reviewStatus === 'user_rejected';
  const visibleRelation = (relation, includeRejected) => includeRejected || !relation.claimIds.some(isRejected);
  const surahMap = new Map((corpus.surahs || []).map(s => [+s.id, s]));
  const verseLabel = id => { const v = verseMap.get(id); return v ? `${surahMap.get(+v.surah)?.name || v.surah} ${v.ayah}` : id; };

  function verse(id) {
    const original = verseMap.get(id);
    if (!original) return null;
    const ownClaims = verseClaims.get(id) || [], ownMentions = verseMentions.get(id) || [];
    const coverage = ownClaims.length ? 'semantic_draft' : ownMentions.length ? 'mentions_only' : 'pending';
    return { ...original, ontology: verseRecords.get(id), coverage, coverageLabelTr: COVERAGE_LABELS[coverage], partial: true, claims: ownClaims, mentions: ownMentions, reviewCounts: ownClaims.reduce((out, c) => ({ ...out, [c.reviewStatus]: (out[c.reviewStatus] || 0) + 1 }), {}) };
  }

  function relatedVerses(id, { limit = 10, conceptId, includeRejected = false, types } = {}) {
    const grouped = new Map();
    for (const relation of adjacency.get(id) || []) {
      if (!visibleRelation(relation, includeRejected) || conceptId && !(relation.conceptIds || []).includes(conceptId) || Array.isArray(types) && !types.includes(relation.type)) continue;
      const other = relation.from === id ? relation.to : relation.from;
      if (!grouped.has(other)) grouped.set(other, []);
      grouped.get(other).push(relation);
    }
    return [...grouped].map(([other, edges]) => ({ id: other, verse: verse(other), relations: edges, concepts: unique(edges.flatMap(e => e.conceptIds || [])).map(id => conceptMap.get(id)), reasonTr: edges.map(e => e.reasonTr).join(' '), labelTr: verseLabel(other) })).sort((a, b) => b.relations.length - a.relations.length || byVerse(a.id, b.id)).slice(0, limited(limit));
  }

  function semanticGraph(id, { includeRelated = true, limit = 6, includeRejected = false, includeMentions = false } = {}) {
    const focusVerse = verse(id);
    if (!focusVerse) return { focus: null, nodes: [], edges: [] };
    const nodes = new Map(), edges = new Map();
    const addNode = node => nodes.set(node.id, node), addEdge = edge => edges.set(edge.id, edge);
    const addConcept = conceptId => {
      const concept = conceptMap.get(conceptId); if (!concept) return;
      addNode({ ...concept, id: `concept:${concept.id}`, conceptId: concept.id, kind: concept.kind === 'entity' || concept.kind === 'person' || concept.kind === 'place' ? 'entity' : 'concept' });
    };
    const addVerse = (verseId, selectedClaims) => {
      const v = verse(verseId); addNode({ id: `verse:${v.id}`, kind: 'verse', ref: v.id, labelTr: verseLabel(v.id), arabic: v.arabic, coverage: v.coverage, focus: v.id === id });
      for (const claim of selectedClaims.filter(c => includeRejected || c.reviewStatus !== 'user_rejected')) {
        const claimNode = `claim:${claim.id}`;
        addNode({ id: claimNode, kind: 'claim', claimId: claim.id, labelTr: claim.summaryTr || claim.labelTr || claim.predicate?.labelTr || 'Anlam taslağı', sourceStatus: claim.sourceStatus, reviewStatus: claim.reviewStatus, evidence: claim.evidence, polarity: claim.polarity, modality: claim.modality });
        addEdge({ id: `claim:${claim.id}:verse`, from: `verse:${v.id}`, to: claimNode, type: 'hasClaim', labelTr: ROLE_LABELS.hasClaim, claimId: claim.id });
        for (const [role, conceptId] of [['subject', claim.subjectId], ['object', claim.objectId]]) if (conceptId) { addConcept(conceptId); addEdge({ id: `${claim.id}:${role}`, from: claimNode, to: `concept:${conceptId}`, type: role, labelTr: ROLE_LABELS[role], claimId: claim.id }); }
        const predicate = predicateMap.get(claim.predicateId);
        addNode({ ...predicate, id: `predicate:${predicate.id}`, predicateId: predicate.id, kind: 'predicate' });
        addEdge({ id: `${claim.id}:predicate`, from: claimNode, to: `predicate:${predicate.id}`, type: 'predicate', labelTr: ROLE_LABELS.predicate, claimId: claim.id });
      }
    };
    addVerse(id, focusVerse.claims);
    if (includeRelated) for (const related of relatedVerses(id, { limit, includeRejected })) {
      const relatedClaimIds = new Set(related.relations.flatMap(r => r.claimIds));
      addVerse(related.id, related.verse.claims.filter(c => relatedClaimIds.has(c.id)));
      for (const relation of related.relations) addEdge({ ...relation, id: `relation:${relation.id}`, from: `verse:${relation.from}`, to: `verse:${relation.to}`, type: relation.type, labelTr: RELATION_LABELS[relation.type] || 'Anlam incelemesi', relationId: relation.id });
    }
    if (includeMentions) for (const mention of focusVerse.mentions) { addConcept(mention.conceptId); addEdge({ id: `mention:${mention.id}`, from: `verse:${id}`, to: `concept:${mention.conceptId}`, type: 'mentions', labelTr: ROLE_LABELS.mentions, mentionId: mention.id, status: 'lexical_candidate', evidence: mention.evidence }); }
    return { focus: `verse:${id}`, nodes: [...nodes.values()], edges: [...edges.values()] };
  }

  function searchConcepts(query, { limit = 30 } = {}) {
    const q = fold(query).trim();
    return concepts.filter(c => !q || fold([c.labelTr, c.labelAr, c.id, ...(c.aliasesTr || [])].join(' ')).includes(q)).map(c => ({ ...c, semanticVerseCount: new Set((conceptClaims.get(c.id) || []).map(x => x.verseId)).size, claimCount: (conceptClaims.get(c.id) || []).length })).sort((a, b) => b.semanticVerseCount - a.semanticVerseCount || a.labelTr.localeCompare(b.labelTr, 'tr')).slice(0, limited(limit, 30, 1000));
  }

  function stats() {
    const semanticVerses = verseClaims.size, mentionVerses = verseMentions.size, mentionsOnly = [...verseMentions.keys()].filter(id => !verseClaims.has(id)).length;
    return { snapshotId: snapshotId(data), version: data.metadata.version, arabicSourceHash: sourceHash(data), totalVerses: verseMap.size, semanticVerses, mentionsOnly, pendingVerses: verseMap.size - semanticVerses - mentionsOnly, mentionVerses, concepts: concepts.length, predicates: predicates.length, claims: claims.length, sourceClaims: sourceClaimCount, userClaims: claims.length - sourceClaimCount, mentions: mentions.length, relations: relations.length, sourceRelations: sourceRelationCount, personalRelations: relations.length - sourceRelationCount, visibleRelations: relations.filter(r => visibleRelation(r, false)).length, acceptedClaims: claims.filter(c => c.reviewStatus === 'user_accepted').length, rejectedClaims: claims.filter(c => c.reviewStatus === 'user_rejected').length, flaggedClaims: claims.filter(c => c.reviewStatus === 'flagged').length, reviewedClaims: claims.filter(c => !['pending', 'proposed'].includes(c.reviewStatus)).length, reviewRevision: log.revision, completeSemanticVerses: 0, extractionInput: 'arabic_only', materialized: true };
  }

  function exportGraph({ format = 'json', verseIds, includeRejected = false } = {}) {
    const selected = verseIds ? new Set(verseIds.filter(id => verseMap.has(id))) : new Set(verseMap.keys());
    const exportedClaims = claims.filter(c => selected.has(c.verseId) && (includeRejected || c.reviewStatus !== 'user_rejected')).map(({ subject, predicate, object, ...claim }) => claim);
    const claimIds = new Set(exportedClaims.map(c => c.id));
    const value = { metadata: { ...data.metadata, exportType: 'semantic_snapshot', completeSemanticAnnotation: false }, concepts, predicates, verses: [...selected].sort(byVerse).map(id => ({ ...verseRecords.get(id), coverage: verse(id).coverage, partial: true })), claims: exportedClaims, mentions: mentions.filter(m => selected.has(m.verseId)), relations: relations.filter(r => selected.has(r.from) && selected.has(r.to) && r.claimIds.every(id => claimIds.has(id))), reviewLog: log };
    if (format === 'json') return JSON.stringify(value, null, 2);
    const base = /^https?:\/\//.test(data.metadata.namespace || '') ? data.metadata.namespace.replace(/\/?$/, '/') : 'https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/ontology/';
    const iri = (kind, id) => `${base}${kind}/${encodeURIComponent(id)}`;
    const resource = (kind, id) => ({ '@id': iri(kind, id) });
    const graph = [];
    graph.push({ '@id': iri('snapshot', snapshotId(data)), '@type': 'aa:Snapshot', 'aa:version': data.metadata.version, 'aa:arabicSourceHash': sourceHash(data), 'aa:extractionInput': 'arabic_only' });
    for (const c of concepts) graph.push({ '@id': iri('concept', c.id), '@type': 'skos:Concept', 'skos:prefLabel': [{ '@value': c.labelTr, '@language': 'tr' }, ...(c.labelAr ? [{ '@value': c.labelAr, '@language': 'ar' }] : [])], 'aa:kind': c.kind || 'concept', 'skos:broader': (c.parentIds || []).map(id => resource('concept', id)) });
    for (const p of predicates) graph.push({ '@id': iri('predicate', p.id), '@type': 'aa:Predicate', 'rdfs:label': { '@value': p.labelTr, '@language': 'tr' } });
    for (const v of value.verses) graph.push({ '@id': iri('verse', v.id), '@type': 'aa:Verse', 'aa:verseId': v.id, 'aa:coverage': v.coverage, ...(v.arabicHash ? { 'aa:arabicHash': v.arabicHash } : {}) });
    for (const c of value.claims) graph.push({ '@id': iri('claim', c.id), '@type': 'aa:SemanticClaim', 'aa:inVerse': resource('verse', c.verseId), ...(c.subjectId ? { 'rdf:subject': resource('concept', c.subjectId) } : {}), 'rdf:predicate': resource('predicate', c.predicateId), ...(c.objectId ? { 'rdf:object': resource('concept', c.objectId) } : {}), 'aa:sourceStatus': c.status, 'aa:reviewStatus': c.reviewStatus, 'aa:polarity': c.polarity || 'unspecified', 'aa:modality': c.modality || 'unspecified', 'aa:context': JSON.stringify(c.context || {}), 'aa:arabicEvidence': { '@value': c.evidence.text, '@language': 'ar' }, 'aa:startUtf16': c.evidence.start, 'aa:endUtf16': c.evidence.end, 'aa:sourceId': c.evidence.sourceId || 'tanzil_uthmani', 'prov:wasDerivedFrom': resource('snapshot', snapshotId(data)), 'aa:summaryTr': c.summaryTr || c.labelTr || '' });
    for (const m of value.mentions) graph.push({ '@id': iri('mention', m.id), '@type': 'aa:LexicalCandidate', 'aa:inVerse': resource('verse', m.verseId), 'aa:concept': resource('concept', m.conceptId), 'aa:arabicEvidence': { '@value': m.evidence.text, '@language': 'ar' }, 'aa:startUtf16': m.evidence.start, 'aa:endUtf16': m.evidence.end, 'aa:status': 'lexical_candidate' });
    for (const r of value.relations) graph.push({ '@id': iri('relation', r.id), '@type': 'aa:SemanticRelation', 'aa:from': resource('verse', r.from), 'aa:to': resource('verse', r.to), 'aa:relationType': r.type, 'aa:claimEvidence': r.claimIds.map(id => resource('claim', id)), 'aa:concept': (r.conceptIds || []).map(id => resource('concept', id)), 'aa:reasonTr': r.reasonTr, 'aa:status': r.status || 'derived_candidate', 'aa:derivation': JSON.stringify(r.derivation || {}) });
    for (const e of log.events.filter(e => claimIds.has(e.claimId))) graph.push({ '@id': iri('review', e.id), '@type': 'aa:PersonalReview', 'aa:claim': resource('claim', e.claimId), 'aa:action': e.action, 'aa:reason': e.reason, 'aa:actor': 'local-user', 'aa:createdAt': e.createdAt, 'aa:baseRevision': e.baseRevision, ...(e.proposal ? { 'aa:proposal': JSON.stringify(e.proposal) } : {}) });
    const context = { aa: base, rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#', rdfs: 'http://www.w3.org/2000/01/rdf-schema#', skos: 'http://www.w3.org/2004/02/skos/core#', prov: 'http://www.w3.org/ns/prov#' };
    if (format === 'jsonld') return JSON.stringify({ '@context': context, '@graph': graph }, null, 2);
    if (format !== 'turtle') throw new Error('Desteklenmeyen ontoloji dışa aktarım biçimi.');
    const literal = item => typeof item === 'number' ? String(item) : object(item) && item['@id'] ? `<${item['@id']}>` : object(item) && '@value' in item ? `${JSON.stringify(item['@value'])}${item['@language'] ? '@' + item['@language'] : ''}` : JSON.stringify(String(item));
    const statements = [];
    for (const node of graph) for (const [property, item] of Object.entries(node)) {
      if (property === '@id') continue;
      const values = Array.isArray(item) ? item : [item];
      for (const v of values) statements.push(`<${node['@id']}> ${property === '@type' ? 'a' : property} ${property === '@type' ? v : literal(v)} .`);
    }
    return Object.entries(context).map(([prefix, uri]) => `@prefix ${prefix}: <${uri}> .`).join('\n') + '\n\n' + statements.join('\n') + '\n';
  }

  return { metadata: copy(data.metadata), concepts, predicates, claims, mentions, relations, reviewLog: log, verse, claim: id => enrichedClaimMap.get(id) || null, concept: id => conceptMap.get(id) || null, predicate: id => predicateMap.get(id) || null, relation: id => relationMap.get(id) || null, relatedVerses, semanticGraph, searchConcepts, stats, exportGraph, verseIds: [...verseMap.keys()], versesForConcept: (id, { semanticOnly = true } = {}) => unique([...(conceptClaims.get(id) || []).map(c => c.verseId), ...(!semanticOnly ? mentions.filter(m => m.conceptId === id).map(m => m.verseId) : [])]).sort(byVerse).map(verse) };
}
