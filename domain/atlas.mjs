/**
 * Arabic evidence first, Turkish presentation. This layer ranks materialized
 * relations; it does not invent semantic edges from translation similarity.
 * The large source indexes are cached independently of personal review state.
 */
import { createOntology, validateArabicEvidence } from './ontology.mjs';
import { createMeaningGraph, MEANING_METHOD_NOTE_TR, MEANING_TYPE_LABELS } from './meaning.mjs';

export const ATLAS_METHOD_NOTE_TR = 'Bütün ayetler Arapça kaynak üzerinde analiz envanterine alınır. Dil bulgusu, anlam taslağı ve tefsirde dayanaklı ilişki ayrı düzeylerdir; analizlenmiş olmak ayetin bütün anlamının çözüldüğü anlamına gelmez.';
export const ATLAS_LAYER_LABELS = Object.freeze({ meaning: 'Anlam ilişkisi', tafsir: 'Tefsir dayanağı', analytical: 'Dil ve yapı incelemesi', context: 'Birlikte okuma' });
export const ATLAS_TYPE_LABELS = Object.freeze({
  ...MEANING_TYPE_LABELS,
  quran_explanation: 'Ayeti başka ayetle açıklama', explanation: 'Ayeti başka ayetle açıklama',
  qualification: 'Kapsam ve kayıt karşılaştırması', exception_scope: 'İstisna ve kapsam',
  context_distinction: 'Bağlam farkı', narrative_parallel: 'Aynı kıssanın başka anlatımı',
  purpose: 'Amaç ve sonuç ilişkisi', example: 'İlke ve örnek', source_reference: 'Tefsirde açık atıf',
  semantic_parallel: 'Benzer anlam yapısı', contextual_comparison: 'Bağlam karşılaştırması',
  personal_semantic_comparison: 'Kişisel anlam karşılaştırması', phrase_parallel: 'Benzer Arapça ifade',
  structural_parallel: 'Benzer cümle yapısı', lexical_comparison: 'Kelime ve kullanım karşılaştırması',
  root_comparison: 'Kök ve kullanım karşılaştırması', lemma_parallel: 'Kelimenin başka kullanımı',
  contrast: 'Karşıtlık karşılaştırması', topic_comparison: 'Konu üzerinden inceleme',
  passage_context: 'Birlikte okuma bağlamı', coreference: 'Zamirin göndergesi',
  pronoun_reference: 'Zamirin işaret ettiği kişi veya varlık',
  action_role_comparison: 'Eylem ve rol karşılaştırması', discourse_context: 'Cümlenin okuma bağlamı',
});
const LEVEL_LABELS = { semantic_draft: 'Anlam taslağı var', structural: 'Cümle yapısı incelendi', morphology: 'Arapça dil bilgisi incelendi', unresolved: 'İnceleme noktaları belirlendi' };
const MODALITY_LABELS = { assertion: 'bildirim', command: 'emir', prohibition: 'yasaklama', question: 'soru', conditional: 'şart', promise: 'vaat', warning: 'uyarı', prayer: 'dua', supplication: 'dua', invocation: 'yöneliş', narrative: 'anlatı', narration: 'anlatı', description: 'niteleme', reported_advice: 'aktarılan öğüt', reported_command: 'aktarılan emir', reported_speech: 'aktarılan söz', reported_question: 'aktarılan soru', conditional_description: 'şartlı niteleme', conditional_command: 'şartlı emir', comparison: 'karşılaştırma', oath: 'yemin', prediction: 'gelecek bildirimi', purpose: 'amaç', obligation: 'yükümlülük' };
const SPEECH_LABELS = { imperative: 'Emir yapısı', command: 'Emir yapısı', prohibition: 'Yasaklama', negative: 'Olumsuzlama', negation: 'Olumsuzlama', conditional: 'Şart yapısı', condition: 'Şart yapısı', quotation: 'Aktarılan söz', interrogative: 'Soru yapısı', question: 'Soru yapısı', oath: 'Yemin yapısı', vocative: 'Hitap', narrative: 'Anlatı', assertion: 'Bildirim' };
const ASPECT_LABELS = { PERF: 'tamamlanmış fiil biçimi', IMPF: 'tamamlanmamış fiil biçimi', IMPV: 'emir biçimi' };
const PERSON_LABELS = { '1S': 'birinci tekil kişi', '1P': 'birinci çoğul kişi', '2MS': 'ikinci tekil eril kişi', '2FS': 'ikinci tekil dişil kişi', '2MP': 'ikinci çoğul eril kişi', '2FP': 'ikinci çoğul dişil kişi', '2D': 'ikinci ikil kişi', '3MS': 'üçüncü tekil eril kişi', '3FS': 'üçüncü tekil dişil kişi', '3MP': 'üçüncü çoğul eril kişi', '3FP': 'üçüncü çoğul dişil kişi', '3MD': 'üçüncü ikil eril kişi', '3FD': 'üçüncü ikil dişil kişi' };
const NEGATIVE = new Set(['negative', 'negated']);
const GENERIC_CONCEPTS = new Set(['allah', 'lord', 'people', 'human', 'recipient', 'believers', 'all_creation', 'knowing', 'merciful', 'forgiving', 'wise', 'power', 'hearing', 'sight']);
const GENERAL_VERB_ROOTS = new Set(['قول', 'كون', 'جعل', 'فعل', 'جيا', 'جيء', 'اتي', 'اتى', 'صبح', 'صوب', 'روي', 'راي', 'رأي', 'وجد', 'اخذ', 'أخذ', 'اتي']);
const CHECKED = new Set(['indexed_primary_page_checked', 'primary_page_checked', 'primary_source_checked', 'source_text_checked']);
const QUERY_STOPWORDS = new Set(['ne', 'nedir', 'nedemek', 'demek', 'nelerdir', 'neler', 'nasil', 'nicin', 'neden', 'icin', 'hakkinda', 'ilgili', 'ayet', 'ayetler', 'ayetleri', 'ayeti', 'kuran', 'kuranda', 'kuranin', 'bir', 'bu', 've', 'ile', 'mi', 'mu', 'midir', 'olur', 'olan', 'bana', 'goster', 'bul', 'acikla', 'soyle']);
const indexCache = new WeakMap();
const text = value => typeof value === 'string' ? value : '';
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const unique = values => [...new Set(values)];
const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const arr = value => Array.isArray(value) ? value : [];
const limitOf = (value, fallback = 6, max = 30) => Number.isFinite(+value) ? Math.min(max, Math.max(1, Math.floor(+value))) : fallback;
const fold = value => text(value).toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[أإآٱ]/g, 'ا');
const byVerse = (a, b) => { const aa = a.split(':').map(Number), bb = b.split(':').map(Number); return aa[0] - bb[0] || aa[1] - bb[1]; };
const safeUrl = value => { try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; } catch { return ''; } };
const evidenceLevel = value => ({ semantic_draft: 'semantic', coreference: 'structural', morphology: 'morphological', source_annotation: 'structural' }[value] || value || 'lexical');
const mapById = (rows, label, key = 'id') => {
  const result = new Map();
  for (const row of arr(rows)) {
    if (!object(row) || !text(row[key]) || result.has(row[key])) throw new Error(`${label}: geçersiz veya yinelenen kimlik.`);
    result.set(row[key], row);
  }
  return result;
};

function collectEvidence(value, defaultVerseId, verseMap, out = []) {
  if (Array.isArray(value)) { for (const item of value) collectEvidence(item, defaultVerseId, verseMap, out); return out; }
  if (!object(value)) return out;
  const verseId = value.verseId || defaultVerseId;
  if ('start' in value && 'end' in value && typeof value.text === 'string') {
    if (!validateArabicEvidence(value, verseMap.get(verseId))) throw new Error(`Atlas Arapça dayanağı eşleşmiyor: ${verseId || 'ayet yok'}.`);
    if (value.offsetUnit && value.offsetUnit !== 'utf16') throw new Error('Atlas Arapça dayanağı UTF-16 aralığı kullanmalıdır.');
    out.push({ ...value, verseId, offsetUnit: 'utf16', language: 'ar' });
    return out;
  }
  for (const key of ['evidence', 'arabicEvidence', 'anchors', 'evidenceSpans', 'from', 'to']) if (value[key]) collectEvidence(value[key], verseId, verseMap, out);
  return out;
}

function dedupeEvidence(evidence) {
  const seen = new Set();
  return evidence.filter(item => { const key = `${item.verseId}:${item.start}:${item.end}`; if (seen.has(key)) return false; seen.add(key); return true; });
}

function sourceVerification(sourceEvidence, classification, requestedStatus, sources, documents) {
  const source = sources.get(sourceEvidence?.sourceId), document = documents.get(sourceEvidence?.documentId);
  const checked = CHECKED.has(sourceEvidence?.verification) && (CHECKED.has(document?.verification) || CHECKED.has(document?.status) || CHECKED.has(document?.reviewStatus));
  const url = safeUrl(sourceEvidence?.url), documentUrl = safeUrl(document?.url || document?.sourceUrl);
  const documentMatches = document && (!document.sourceId || document.sourceId === sourceEvidence.sourceId) && url && (url === documentUrl || arr(document.verifiedUrls).some(x => safeUrl(x) === url));
  return { verified: !!(source && documentMatches && checked && requestedStatus === 'source_attributed' && classification?.sourceSupportsRelation === true), source, document, url };
}

function buildIndexes(corpus, ontologyData, atlasData, tafsirData) {
  if (!object(atlasData) || !atlasData.metadata || !text(atlasData.metadata.snapshotId || atlasData.metadata.version)) throw new Error('Sürümlü ayet analiz envanteri gerekli.');
  if (!atlasData.metadata.arabicSourceHash || atlasData.metadata.arabicSourceHash !== ontologyData?.metadata?.arabicSourceHash) throw new Error('Atlas ile ontolojinin Arapça kaynak sürümleri eşleşmiyor.');
  if (tafsirData?.metadata?.arabicSourceHash && tafsirData.metadata.arabicSourceHash !== ontologyData.metadata.arabicSourceHash) throw new Error('Tefsir ilişki dayanakları başka bir Arapça kaynak sürümüne bağlı.');
  const sourceOntologyId = atlasData.metadata.ontologySnapshotId || atlasData.metadata.sourceOntologySnapshotId;
  if (sourceOntologyId && sourceOntologyId !== ontologyData.metadata.snapshotId) throw new Error('Atlas başka bir anlam ontolojisi sürümüne bağlı.');
  const verses = mapById(corpus?.verses, 'Ayetler');
  const analyses = mapById(atlasData.verseAnalyses, 'Ayet analizleri', 'verseId');
  if (analyses.size !== verses.size || [...verses.keys()].some(id => !analyses.has(id))) throw new Error('Atlas analiz envanteri bütün korpus ayetlerini tam bir kez içermelidir.');
  const concepts = mapById(ontologyData.concepts, 'Kavramlar'), claims = mapById(ontologyData.claims, 'Anlam taslakları');
  const sourceInventory = new Map(arr(ontologyData.verses).map(v => [v.id, v]));
  const predicates = mapById(ontologyData.predicates, 'Yüklemler');
  const entities = mapById(atlasData.entities || [], 'Kaynak göndergeleri');
  const passages = mapById(atlasData.passages || [], 'Pasajlar');
  const topics = new Map(concepts);
  for (const topic of arr(atlasData.topics)) {
    if (!topic.id || !topic.labelTr) throw new Error('Atlas konusu için kimlik ve Türkçe ad gerekli.');
    topics.set(topic.id, topic);
  }
  for (const entity of entities.values()) if (!entity.canonicalConceptId || !topics.has(entity.canonicalConceptId)) topics.set(entity.id, { ...entity, labelTr: entity.labelTr || entity.labelAr || 'Kaynakta adlandırılan varlık', kind: 'entity' });
  const sources = new Map(), documents = new Map();
  for (const source of [...arr(corpus.sources), ...arr(atlasData.sources), ...arr(atlasData.metadata.sources), ...arr(tafsirData?.sources)]) if (source.id) sources.set(source.id, source);
  for (const doc of [...arr(atlasData.verifiedDocuments), ...arr(tafsirData?.documents), ...arr(tafsirData?.verifiedDocuments)]) if (doc.id) documents.set(doc.id, doc);
  const conceptVerses = new Map(), topicVerses = new Map(), derivedTopics = new Map();
  const frames = new Map();
  const addMembership = (map, key, id) => { if (!map.has(key)) map.set(key, new Set()); map.get(key).add(id); };
  for (const claim of claims.values()) for (const id of [claim.subjectId, claim.objectId].filter(Boolean)) addMembership(conceptVerses, id, claim.verseId);
  for (const passage of passages.values()) {
    for (const id of arr(passage.verseIds)) if (!verses.has(id)) throw new Error(`Pasajda bilinmeyen ayet: ${id}.`);
    collectEvidence(passage.evidence, passage.verseId, verses);
  }
  for (const analysis of analyses.values()) {
    if (analysis.reviewedComplete === true || analysis.completeMeaning === true) throw new Error('Analiz kapsamı tamamlanmış tefsir/anlam onayı olarak sunulamaz.');
    if (analysis.arabicHash && sourceInventory.get(analysis.verseId)?.arabicHash && analysis.arabicHash !== sourceInventory.get(analysis.verseId).arabicHash) throw new Error(`Atlas ayet kaynak özeti eşleşmiyor: ${analysis.verseId}.`);
    collectEvidence(analysis.anchor, analysis.verseId, verses);
    for (const id of arr(analysis.claimIds)) if (!claims.has(id) || claims.get(id).verseId !== analysis.verseId) throw new Error(`Atlas anlam dayanağı geçersiz: ${id}.`);
    for (const id of arr(analysis.passageIds)) if (!passages.has(id)) throw new Error(`Atlas pasajı bilinmiyor: ${id}.`);
    for (const topic of arr(analysis.topicEvidence)) {
      const id = topic.topicId || topic.conceptId || topic.id;
      if (!id) throw new Error(`Atlas konu kimliği eksik: ${analysis.verseId}.`);
      if (!topics.has(id)) topics.set(id, { id, labelTr: topic.labelTr || topic.labelAr || id, labelAr: topic.labelAr || '', kind: 'topic' });
      const topicAnchors = collectEvidence(topic, analysis.verseId, verses);
      if (!topicAnchors.length && topic.evidenceLevel !== 'context') throw new Error(`Atlas konusunun ayette Arapça dayanağı eksik: ${analysis.verseId}/${id}.`);
      addMembership(topicVerses, id, analysis.verseId);
    }
    for (const item of [...arr(analysis.eventFrames), ...arr(analysis.morphology?.tokens), ...arr(analysis.morphology?.words)]) collectEvidence(item, analysis.verseId, verses);
    for (const frame of arr(analysis.eventFrames)) if (frame.id) { if (frames.has(frame.id)) throw new Error(`Yinelenen cümle yapısı: ${frame.id}.`); frames.set(frame.id, { ...frame, verseId: analysis.verseId }); }
    for (const value of Object.values(analysis.discourse || {})) collectEvidence(value, analysis.verseId, verses);
    const sourceTopics = [];
    for (const reference of arr(analysis.pronounReferences)) {
      const anchors = collectEvidence(reference, analysis.verseId, verses);
      collectEvidence(reference.antecedentEvidence, undefined, verses);
      const entity = entities.get(reference.conceptId);
      if (!entity || !anchors.length || reference.status && reference.status !== 'source_annotation') continue;
      const topicId = entity.canonicalConceptId && topics.has(entity.canonicalConceptId) ? entity.canonicalConceptId : entity.id;
      sourceTopics.push({ topicId, labelTr: entity.labelTr || entity.labelAr, evidenceLevel: 'structural', evidence: anchors, sourceId: 'qurana-0.1', role: 'referent', scopeNoteTr: 'Ayetteki zamirin araştırma anotasyonunda gösterilen göndergesi; ayetin ana konusu olduğu iddiası değildir.' });
      addMembership(topicVerses, topicId, analysis.verseId);
    }
    derivedTopics.set(analysis.verseId, sourceTopics);
  }
  const relations = [], relationMap = new Map(), adjacency = new Map([...verses.keys()].map(id => [id, []]));
  function addRelation(raw, origin = 'atlas') {
    const from = typeof raw.from === 'string' ? raw.from : raw.from?.verseId;
    const to = typeof raw.to === 'string' ? raw.to : raw.to?.verseId;
    if (!raw.id || !verses.has(from) || !verses.has(to) || from === to) throw new Error(`Atlas ilişkisi geçersiz: ${raw.id || 'kimlik yok'}.`);
    if (relationMap.has(raw.id)) {
      const previous = relationMap.get(raw.id);
      if (previous.from === from && previous.to === to) return;
      throw new Error(`Atlas ilişki kimliği çakışıyor: ${raw.id}.`);
    }
    const evidence = [];
    collectEvidence(raw.evidence, undefined, verses, evidence);
    collectEvidence(raw.arabicEvidence, undefined, verses, evidence);
    collectEvidence(raw.from, from, verses, evidence);
    collectEvidence(raw.to, to, verses, evidence);
    collectEvidence(raw.fromEndpoint, from, verses, evidence);
    collectEvidence(raw.toEndpoint, to, verses, evidence);
    const claimIds = arr(raw.claimIds);
    for (const id of claimIds) {
      const claim = claims.get(id);
      if (!claim || ![from, to].includes(claim.verseId)) throw new Error(`Atlas ilişki anlam dayanağı geçersiz: ${id}.`);
      collectEvidence({ ...claim.evidence, verseId: claim.verseId, claimId: id }, claim.verseId, verses, evidence);
    }
    if (!evidence.some(e => e.verseId === from) || !evidence.some(e => e.verseId === to)) throw new Error(`Atlas ilişkisinin iki ayette de Arapça dayanağı olmalıdır: ${raw.id}.`);
    const sourceEvidence = raw.sourceEvidence || (object(raw.evidence) && raw.evidence.documentId ? { ...raw.evidence, summaryTr: raw.evidence.summaryTr || raw.evidence.summary } : null);
    const classification = raw.classification || (origin === 'legacy_tafsir' ? { sourceSupportsRelation: true, formalUsulClaim: false } : {});
    const sourceCheck = sourceVerification(sourceEvidence, classification, raw.status, sources, documents);
    let layer = raw.layer === 'context' || raw.kind === 'passage_context' && raw.status !== 'source_attributed' ? 'context' : 'analytical';
    if (sourceCheck.verified) layer = 'tafsir';
    const type = raw.kind || raw.type || 'contextual_comparison';
    const relationClaims = claimIds.map(id => claims.get(id));
    const conceptIds = unique([...arr(raw.conceptIds), ...arr(raw.topicIds), ...relationClaims.flatMap(c => [c.subjectId, c.objectId]).filter(Boolean)]);
    const level = layer === 'tafsir' ? 'source' : evidenceLevel(raw.evidenceLevel || (origin === 'ontology' || claimIds.length ? 'semantic' : layer === 'context' ? 'context' : 'structural'));
    const whyTr = text(raw.reasonTr || raw.whyTr || sourceEvidence?.summaryTr || sourceEvidence?.summary || raw.labelTr || raw.label);
    if (!whyTr) throw new Error(`Atlas ilişkisinin Türkçe gerekçesi yok: ${raw.id}.`);
    const relation = {
      ...raw, id: raw.id, from, to, type, layer, origin, evidenceLevel: level,
      typeLabelTr: raw.typeLabelTr || ATLAS_TYPE_LABELS[type] || raw.labelTr || raw.label || 'İnceleme ilişkisi',
      whyTr, differenceTr: text(raw.differenceTr), evidence: dedupeEvidence(evidence), claimIds,
      conceptIds, sourceEvidence, sourceVerified: sourceCheck.verified,
      sourceDocument: sourceCheck.document || null, source: sourceCheck.source || null,
      direction: raw.direction || 'comparison', classification,
    };
    relations.push(relation); relationMap.set(relation.id, relation);
    adjacency.get(from).push(relation); adjacency.get(to).push(relation);
  }
  for (const relation of arr(ontologyData.relations)) addRelation(relation, 'ontology');
  for (const relation of arr(atlasData.relations)) addRelation(relation, 'atlas');
  for (const relation of arr(tafsirData?.insights)) addRelation(relation, 'tafsir_insight');
  for (const relation of arr(tafsirData?.legacyRelations)) addRelation(relation, 'legacy_tafsir');
  const degree = new Map([...adjacency].map(([id, edges]) => [id, new Set(edges.map(e => e.from === id ? e.to : e.from)).size]));
  const surahs = new Map(arr(corpus.surahs).map(s => [Number(s.id), s]));
  return { verses, analyses, concepts, predicates, claims, frames, topics, entities, passages, sources, documents, relations, relationMap, adjacency, conceptVerses, topicVerses, derivedTopics, degree, surahs };
}

function indexesFor(corpus, ontologyData, atlasData, tafsirData) {
  if (!object(atlasData)) throw new Error('Ayet analiz envanteri gerekli.');
  let entries = indexCache.get(atlasData);
  if (!entries) { entries = []; indexCache.set(atlasData, entries); }
  const cached = entries.find(e => e.corpus === corpus && e.ontologyData === ontologyData && e.tafsirData === tafsirData);
  if (cached) return cached.indexes;
  const indexes = buildIndexes(corpus, ontologyData, atlasData, tafsirData);
  entries.push({ corpus, ontologyData, tafsirData, indexes });
  return indexes;
}

function similarity(a, b) {
  let common = 0;
  for (const feature of a.features) if (b.features.has(feature)) common++;
  const union = a.features.size + b.features.size - common;
  const overlap = union ? common / union : 0;
  const sameGroup = a.group && a.group === b.group ? 0.9 : 0;
  const sameSurah = a.id.split(':')[0] === b.id.split(':')[0] ? 0.05 : 0;
  return Math.min(1, Math.max(overlap, sameGroup) + sameSurah);
}

function discoveryEligibility(relation, index) {
  if (relation.layer === 'tafsir' || relation.origin === 'personal') return { eligible: true };
  const claims = arr(relation.claimIds).map(id => index.claims.get(id)).filter(Boolean);
  if (claims.length && claims.every(c => c.predicateId === 'has_attribute' && GENERIC_CONCEPTS.has(c.objectId))) return { eligible: false, reasonTr: 'Yaygın sıfat ortaklığı araştırma filtresinde korunur.' };
  if (relation.type !== 'action_role_comparison') return { eligible: true };
  const frames = arr(relation.frameIds).map(id => index.frames.get(id)).filter(Boolean);
  if (frames.length < 2) return { eligible: false, reasonTr: 'Eylemin iki uçtaki rol çözümü henüz yeterince özgül değil.' };
  const [a, b] = frames;
  const roleKey = role => role?.entityId || (role?.basis === 'adjacent_case_candidate' && role.labelAr ? `arabic:${fold(role.labelAr)}` : null);
  const sharedRoles = ['subject', 'object'].map(role => roleKey(a[role]) && roleKey(a[role]) === roleKey(b[role]) ? roleKey(a[role]) : null).filter(Boolean);
  const specificRoles = sharedRoles.filter(id => {
    if (id.startsWith('arabic:')) return true;
    const entity = index.entities.get(id);
    return entity && !GENERIC_CONCEPTS.has(entity.canonicalConceptId) && entity.labelTr && !/Kaynakta tanımlanan|İnsanlar|İman edenler|İnkâr edenler/.test(entity.labelTr);
  });
  const generalVerb = frames.some(f => GENERAL_VERB_ROOTS.has(fold(f.rootAr)));
  const untranslated = frames.some(f => !f.labelTr || f.labelTr === 'Arapça fiil');
  const twoSpecificRoles = new Set(sharedRoles).size >= 2 && specificRoles.length > 0;
  if ((generalVerb || untranslated) && !twoSpecificRoles) return { eligible: false, reasonTr: 'Yaygın eylem veya genel gönderge ortaklığı; ayrıntılı dil incelemesinde gösterilir.' };
  return { eligible: true };
}

/** Values are ranking features, never truth probabilities. */
function rankRelation(relation, targetId, index) {
  const cs = relation.claimIds.map(id => index.claims.get(id)).filter(Boolean);
  const predicates = unique(cs.map(c => c.predicateId));
  const semantic = relation.evidenceLevel === 'semantic';
  const morphology = ['morphological', 'lexical'].includes(relation.evidenceLevel);
  const genericAttribute = cs.length > 0 && cs.every(c => c.predicateId === 'has_attribute');
  const specificIds = relation.conceptIds.filter(id => index.topics.has(id) && !GENERIC_CONCEPTS.has(id));
  const frequencies = specificIds.map(id => (index.conceptVerses.get(id)?.size || index.topicVerses.get(id)?.size || 1));
  const maxVerses = Math.max(2, index.verses.size);
  const specificity = frequencies.length ? Math.max(...frequencies.map(n => Math.log(1 + maxVerses / n) / Math.log(1 + maxVerses))) : 0.12;
  const hubPenalty = Math.min(0.16, Math.log2(1 + (index.degree.get(targetId) || 0)) * 0.015);
  const sourceBonus = relation.layer === 'tafsir' ? 1.3 + (relation.origin === 'tafsir_insight' ? 0.05 : 0) : 0;
  const base = relation.type === 'pronoun_reference' ? 0.46 : relation.layer === 'context' ? 0.1 : semantic ? 0.64 : morphology ? 0.35 : 0.55;
  const structuralBonus = ['phrase_parallel', 'structural_parallel', 'narrative_parallel', 'coreference', 'pronoun_reference', 'action_role_comparison'].includes(relation.type) ? 0.08 : 0;
  const sourcePair = cs.filter(c => c.status === 'editorial_draft').length >= 2 ? 0.04 : 0;
  const genericPenalty = genericAttribute && relation.layer !== 'tafsir' ? 0.3 : 0;
  const polysemyPenalty = relation.polysemy === 'unresolved' || relation.senseStatus === 'unresolved' || relation.type === 'root_comparison' ? 0.1 : 0;
  const group = cs.length ? unique(cs.map(c => `${c.predicateId}:${c.objectId || ''}`)).sort().join('|') : relation.groupId || relation.topicId || `${relation.type}:${specificIds.sort().join('|')}`;
  const features = new Set([
    ...specificIds.map(id => `concept:${id}`), ...predicates.map(id => `predicate:${id}`),
    ...cs.map(c => c.context?.narrativeId).filter(Boolean).map(id => `narrative:${id}`),
    `type:${relation.type}`, `level:${relation.evidenceLevel}`,
    ...(relation.sourceEvidence?.documentId ? [`document:${relation.sourceEvidence.documentId}`] : []),
  ]);
  const rankReasonsTr = [];
  if (relation.layer === 'tafsir') rankReasonsTr.push('Denetlenmiş tefsir dayanağı');
  if (specificity > 0.55 && specificIds.length) rankReasonsTr.push('Daha özgül eylem veya konu');
  if (structuralBonus) rankReasonsTr.push('Belirli ifade, yapı veya olay dayanağı');
  if (genericAttribute) rankReasonsTr.push('Yaygın sıfat ortaklığı; önceliği azaltıldı');
  if (polysemyPenalty) rankReasonsTr.push('Kelimenin bağlamdaki anlamı ayrıca çözülmeli');
  return { score: base + sourceBonus + specificity * 0.22 + structuralBonus + sourcePair - hubPenalty - genericPenalty - polysemyPenalty, features, group, rankReasonsTr };
}

export function createAtlas(corpus, ontologyData, atlasData, { ontology: suppliedOntology, tafsirData, meaningData } = {}) {
  const index = indexesFor(corpus, ontologyData, atlasData, tafsirData);
  const ontology = suppliedOntology || createOntology(corpus, ontologyData);
  if (ontology.stats().snapshotId !== ontologyData.metadata.snapshotId) throw new Error('Kişisel inceleme grafı Atlas ontoloji sürümüyle eşleşmiyor.');
  const meaning = meaningData ? createMeaningGraph(corpus, meaningData, { ontologyData, tafsirData }) : null;
  const meaningCoverage = new Map((meaning?.coverage() || []).map(row => [row.verseId, row]));
  const personalRelations = arr(ontology.relations).filter(r => !index.relationMap.has(r.id));
  const personalMap = new Map(), personalAdjacency = new Map();
  for (const raw of personalRelations) {
    const cs = arr(raw.claimIds).map(id => ontology.claim(id)).filter(Boolean);
    if (!cs.some(c => c.verseId === raw.from) || !cs.some(c => c.verseId === raw.to)) continue;
    const relation = { ...raw, origin: 'personal', layer: 'analytical', evidenceLevel: 'semantic', typeLabelTr: ATLAS_TYPE_LABELS[raw.type] || 'Kişisel inceleme', whyTr: raw.reasonTr, differenceTr: '', sourceVerified: false, sourceEvidence: null, evidence: cs.map(c => ({ ...c.evidence, verseId: c.verseId, claimId: c.id })), conceptIds: unique(cs.flatMap(c => [c.subjectId, c.objectId]).filter(Boolean)), direction: 'comparison' };
    personalMap.set(raw.id, relation);
    for (const id of [relation.from, relation.to]) { if (!personalAdjacency.has(id)) personalAdjacency.set(id, []); personalAdjacency.get(id).push(relation); }
  }
  const label = id => { const verse = index.verses.get(id); if (!verse) return id; const surah = index.surahs.get(Number(verse.surah || id.split(':')[0])); return `${surah?.name || id.split(':')[0]} ${verse.ayah || id.split(':')[1]}`; };
  const active = (relation, includeRejected = false) => includeRejected || !arr(relation.claimIds).some(id => ontology.claim(id)?.reviewStatus === 'user_rejected');
  const allFor = id => [...(index.adjacency.get(id) || []), ...(personalAdjacency.get(id) || [])];
  const relationById = id => personalMap.get(id) || index.relationMap.get(id);

  function evidencePanel(evidence, ordinal = 0) {
    const source = index.sources.get(evidence.sourceId) || index.sources.get(index.verses.get(evidence.verseId)?.arabicSourceId);
    return { id: `arabic:${evidence.verseId}:${evidence.start}:${evidence.end}:${ordinal}`, kind: 'arabic', labelTr: `${label(evidence.verseId)} · Arapça dayanak`, verseId: evidence.verseId, text: evidence.text, start: evidence.start, end: evidence.end, language: 'ar', sourceId: evidence.sourceId || source?.id, sourceTitleTr: source?.title || source?.labelTr || 'Özgün Arapça Kur’an metni', sourceUrl: safeUrl(source?.url), claimId: evidence.claimId };
  }

  function panelsFor(relation) {
    const panels = relation.evidence.map(evidencePanel);
    if (relation.sourceEvidence) {
      const source = relation.source || index.sources.get(relation.sourceEvidence.sourceId), document = relation.sourceDocument;
      const checkedLabel = relation.sourceVerified ? document?.recheckedInV4 === false ? 'Önceki sürümde birincil kaynak denetlendi' : 'Birincil kaynak denetlendi' : relation.classification?.sourceSupportsRelation === false ? 'Editoryal karşılaştırma; kaynak ilişkiyi doğrudan kurmuyor' : 'Kaynak ilişkisi henüz doğrulanmadı';
      panels.push({ id: `source:${relation.id}`, kind: 'source', labelTr: 'Tefsir dayanağı', sourceId: relation.sourceEvidence.sourceId, sourceTitleTr: source?.title || source?.labelTr || 'Kaynak belgesi', sourceUrl: safeUrl(relation.sourceEvidence.url), authors: arr(source?.authors), summaryTr: relation.sourceEvidence.summaryTr || relation.sourceEvidence.summary || relation.whyTr, locator: relation.sourceEvidence.locator || document?.locator, verificationLabelTr: checkedLabel, formalUsulClaim: relation.classification?.formalUsulClaim === true });
    }
    panels.push(...researchPanels(relation.provenance, relation.id));
    return panels;
  }

  function researchPanels(provenance, suffix = '') {
    if (!provenance?.sourceId) return [];
    return unique(provenance.sourceId.split('+')).map(id => index.sources.get(id)).filter(Boolean).map(source => ({
      id: `research:${source.id}:${suffix}`, kind: 'morphology', labelTr: source.id.startsWith('qurana') ? 'Zamir araştırması dayanağı' : source.id.startsWith('qac') ? 'Arapça dil bilgisi dayanağı' : 'Okuma yapısı kaynağı',
      sourceId: source.id, sourceTitleTr: source.title || source.labelTr, sourceUrl: safeUrl(source.documentationUrl || source.url),
      authors: arr(source.authors).length ? source.authors : source.author ? [source.author] : [],
      summaryTr: source.id.startsWith('qurana') ? 'Gönderge kaydı, QurAna araştırma anotasyonundan özgün Arapçaya eşleştirilmiştir.' : source.id.startsWith('qac') ? 'Kelime biçimi, kişi, çatı ve edat bilgisi QAC dil bilgisi anotasyonuna dayanır.' : 'Okuma bölümü sınırları kaynak metadatasından alınmıştır.',
      verificationLabelTr: provenance.status === 'upstream_issue' ? 'Tartışmalı kaynak anotasyonu; inceleme gerekli' : provenance.status === 'source_annotation' ? 'Kaynakta kayıtlı araştırma anotasyonu' : 'Kaynak dil verisinden türetilen inceleme önerisi',
      method: provenance.method,
    }));
  }

  function frameDetail(frame) {
    const pieces = [];
    if (ASPECT_LABELS[frame.aspect]) pieces.push(ASPECT_LABELS[frame.aspect]);
    if (frame.voice) pieces.push(frame.voice === 'passive' || frame.voice === 'PASS' ? 'edilgen çatı' : 'etkin çatı');
    if (NEGATIVE.has(frame.polarity)) pieces.push('olumsuzluk işareti');
    const subject = frame.subject || frame.agent;
    if (subject?.labelTr || subject?.labelAr) pieces.push(`Dilbilgisel özne/gönderge: ${subject.labelTr || subject.labelAr}`);
    else if (PERSON_LABELS[frame.person]) pieces.push(PERSON_LABELS[frame.person]);
    if (frame.object?.labelTr || frame.object?.labelAr) pieces.push(`Nesne/gönderge: ${frame.object.labelTr || frame.object.labelAr}`);
    if (frame.contextFlags?.conditional) pieces.push('şart içeren bağlam');
    if (frame.contextFlags?.quotation) pieces.push('aktarılan söz bağlamı');
    if (frame.contextFlags?.conditionalInVerse) pieces.push('ayette şart işareti var; bu fiile kapsamı ayrıca çözülmeli');
    if (frame.contextFlags?.quotationInVerse) pieces.push('ayette aktarılan söz var; konuşmacı kapsamı ayrıca çözülmeli');
    if (frame.upstreamIssue) pieces.push(typeof frame.upstreamIssue === 'string' ? frame.upstreamIssue : frame.upstreamIssue.summaryTr || 'Kaynak anotasyonu ayrıca incelenmeli');
    return pieces.join(' · ');
  }

  function differenceFor(relation) {
    if (relation.differenceTr) return relation.differenceTr;
    const cs = arr(relation.claimIds).map(id => ontology.claim(id)).filter(Boolean);
    const a = cs.find(c => c.verseId === relation.from), b = cs.find(c => c.verseId === relation.to);
    if (a && b) {
      const commands = new Set(['command', 'conditional_command', 'reported_command']);
      const prohibitions = new Set(['prohibition', 'conditional_prohibition']);
      if (commands.has(a.modality) && prohibitions.has(b.modality) || commands.has(b.modality) && prohibitions.has(a.modality)) return 'Bir ayet yapılması isteneni, diğeri kaçınılması isteneni belirtir; eylem ve koşullar ayrı incelenir.';
      if (NEGATIVE.has(a.polarity) !== NEGATIVE.has(b.polarity)) {
        const other = NEGATIVE.has(a.polarity) ? b : a;
        return ['positive', 'affirmed'].includes(other.polarity) ? 'Bir uçta olumlama, diğer uçta olumsuzlama var; iki ifade aynı önerme olarak alınmaz.' : 'Bir uçta olumsuzluk işareti var; diğer uçtaki işaretsizlik otomatik olumlama sayılmaz.';
      }
      if (a.modality !== b.modality) return `${label(a.verseId)} ${MODALITY_LABELS[a.modality] || 'ayrı bir söz edimi'}, ${label(b.verseId)} ${MODALITY_LABELS[b.modality] || 'ayrı bir söz edimi'} içerir.`;
      if (a.context?.speakerId !== b.context?.speakerId || a.context?.addresseeId !== b.context?.addresseeId) return 'Konuşmacı veya muhatap bağlamı farklıdır ya da uçlardan birinde çözülmemiştir.';
      if (a.context?.conditionalPresent || b.context?.conditionalPresent) return 'Şart içeren bağlam korunur; bir ayetteki kayıt diğer ayete kendiliğinden taşınmaz.';
      if (a.subjectId !== b.subjectId) return 'Aynı eylem veya konu farklı öznelerle geçer; kişi ve topluluklar birleştirilmez.';
      if (a.context?.quotationPresent || b.context?.quotationPresent) return 'Aktarılan sözün kime ait olduğu ve anlatının bağlamı ayrı ayrı okunur.';
    }
    if (relation.layer === 'context') return 'Yakınlık, birlikte okuma gerekçesidir; tek başına aynı anlam veya hüküm göstermez.';
    if (['morphological', 'lexical'].includes(relation.evidenceLevel)) return 'Benzer kelime veya dil yapısı farklı bağlamlarda ayrı anlamlar kazanabilir.';
    if (relation.sourceEvidence?.referenceType === 'explicit_passage_reference') return 'Kaynak bir pasajı işaret eder; atıf, pasajdaki her ayet için aynı yorum demek değildir.';
    return relation.scopeNoteTr || 'Benzer yapı, ayetlerin bütün anlamının veya hükmünün aynı olduğu sonucunu vermez.';
  }

  function cardFor(relation, focusVerseId, ranking) {
    const target = relation.from === focusVerseId ? relation.to : relation.from;
    const statusLabelTr = relation.layer === 'tafsir' ? 'Kaynak dayanaklı' : relation.origin === 'personal' ? 'Kişisel öneri' : relation.layer === 'context' ? 'Okuma bağlamı' : ['morphological', 'lexical', 'structural'].includes(relation.evidenceLevel) ? 'Dil üzerinden inceleme' : 'Anlam inceleme önerisi';
    return { id: target, verse: index.verses.get(target), labelTr: label(target), layer: relation.layer, layerLabelTr: ATLAS_LAYER_LABELS[relation.layer], type: relation.type, typeLabelTr: relation.typeLabelTr, whyTr: relation.whyTr, differenceTr: differenceFor(relation), questionTr: relation.readerQuestionTr || relation.derivation?.questionTr || '', evidencePanels: panelsFor(relation), relationId: relation.id, relationIds: [relation.id], rankReasonsTr: ranking?.rankReasonsTr || [], discoveryNoteTr: discoveryEligibility(relation, index).reasonTr || '', statusLabelTr, evidenceLevel: relation.evidenceLevel, from: relation.from, to: relation.to, direction: relation.direction, sourceEvidence: copy(relation.sourceEvidence), provenance: copy(relation.provenance), interpretiveDisagreement: copy(relation.interpretiveDisagreement), formalUsulClaim: relation.classification?.formalUsulClaim === true };
  }

  function relatedVerses(id, { limit = 6, layer = 'all', topicId, familyId, includeRejected = false } = {}) {
    if (!index.verses.has(id)) return [];
    if (meaning && ['all', 'meaning'].includes(layer)) {
      const count = limitOf(limit), cards = meaning.relatedVerses(id, { limit: count, familyId: familyId || (meaning.family(topicId) ? topicId : undefined) });
      if (layer === 'meaning' || cards.length >= count) return cards;
      const shown = new Set(cards.map(card => card.id));
      const sourceCards = relatedVerses(id, { limit: count, layer: 'tafsir', topicId, includeRejected }).filter(card => !shown.has(card.id));
      return [...cards, ...sourceCards].slice(0, count);
    }
    if (layer === 'meaning') return [];
    const candidates = new Map();
    for (const relation of allFor(id)) {
      if (!active(relation, includeRejected) || layer !== 'all' && relation.layer !== layer || topicId && !relation.conceptIds.includes(topicId)) continue;
      if (layer === 'all' && !discoveryEligibility(relation, index).eligible) continue;
      const targetId = relation.from === id ? relation.to : relation.from;
      const ranking = rankRelation(relation, targetId, index);
      const previous = candidates.get(targetId);
      if (!previous) candidates.set(targetId, { id: targetId, relation, relationIds: [relation.id], ...ranking });
      else {
        previous.relationIds.push(relation.id);
        if (ranking.score > previous.score || ranking.score === previous.score && relation.id < previous.relation.id) Object.assign(previous, { relation, ...ranking });
      }
    }
    const selected = [], remaining = [...candidates.values()], count = limitOf(limit);
    while (remaining.length && selected.length < count) {
      let bestIndex = 0, bestScore = -Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const candidate = remaining[i], redundancy = selected.length ? Math.max(...selected.map(s => similarity(candidate, s))) : 0;
        if (layer === 'all' && candidate.relation.layer !== 'tafsir' && selected.filter(s => s.group === candidate.group).length >= 2) continue;
        const diversityPenalty = redundancy * (candidate.relation.layer === 'tafsir' ? 0.2 : 0.36);
        const score = candidate.score - diversityPenalty;
        if (score > bestScore || score === bestScore && byVerse(candidate.id, remaining[bestIndex].id) < 0) { bestScore = score; bestIndex = i; }
      }
      if (!Number.isFinite(bestScore)) break;
      selected.push(remaining.splice(bestIndex, 1)[0]);
    }
    return selected.map((candidate, i) => {
      const card = cardFor(candidate.relation, id, candidate);
      card.relationIds = candidate.relationIds;
      if (i > 0 && selected.slice(0, i).every(s => similarity(candidate, s) < 0.7)) card.rankReasonsTr = [...card.rankReasonsTr, 'Farklı inceleme yönü'];
      return card;
    });
  }

  function levelFor(id) {
    const analysis = index.analyses.get(id), verse = ontology.verse(id);
    if (verse?.claims.some(c => c.reviewStatus !== 'user_rejected')) return 'semantic_draft';
    if (analysis?.analysisLevel === 'semantic_draft') return 'structural';
    return LEVEL_LABELS[analysis?.analysisLevel] ? analysis.analysisLevel : arr(analysis?.eventFrames).length ? 'structural' : analysis?.morphology ? 'morphology' : 'unresolved';
  }

  function topicRows(id) {
    const seen = new Set();
    return [...arr(index.analyses.get(id)?.topicEvidence), ...(index.derivedTopics.get(id) || [])].map(row => {
      const topicId = row.topicId || row.conceptId || row.id, topic = index.topics.get(topicId);
      return { ...topic, id: topicId, evidenceLevel: evidenceLevel(row.evidenceLevel), role: row.role, evidencePanels: collectEvidence(row, id, index.verses).map(evidencePanel), scopeNoteTr: row.scopeNoteTr };
    }).filter(row => { if (seen.has(row.id)) return false; seen.add(row.id); return true; });
  }

  function overview(id) {
    const boundedMeaning = meaning?.summary(id);
    if (boundedMeaning) return boundedMeaning;
    const analysis = index.analyses.get(id), verse = ontology.verse(id);
    const cs = verse.claims.filter(c => c.reviewStatus !== 'user_rejected').sort((a, b) => Number(a.predicateId === 'has_attribute') - Number(b.predicateId === 'has_attribute') || Number(a.status !== 'editorial_draft') - Number(b.status !== 'editorial_draft'));
    if (cs.length) return cs.slice(0, 2).map(c => c.labelTr || c.summaryTr).filter(Boolean).join(' ');
    if (arr(analysis.insightsTr).length) return analysis.insightsTr.slice(0, 2).join(' ');
    const structure = arr(analysis.eventFrames).find(x => x.labelTr || x.summaryTr);
    if (structure) return structure.labelTr || structure.summaryTr;
    if (analysis.overviewTr || analysis.summaryTr) return analysis.overviewTr || analysis.summaryTr;
    const count = analysis.wordCount || analysis.morphology?.wordCount;
    return count ? `Bu ayetin ${count} Arapça kelimesi dil bilgisi yönünden incelendi; anlam kapsamı için aşağıdaki dayanaklar ve açık sorular izlenebilir.` : 'Arapça metnin inceleme alanları kaydedildi; anlam bağlantısı kurmak için ayete özgü dayanak gerekiyor.';
  }

  let cachedCoverage;
  function coverage({ surahId, analysisLevel } = {}) {
    if (!cachedCoverage) {
      const rows = [];
      for (const [id, analysis] of index.analyses) {
      const [surah, ayah] = id.split(':').map(Number), level = levelFor(id);
      const currentClaims = ontology.verse(id).claims.filter(c => c.reviewStatus !== 'user_rejected');
      const relations = allFor(id).filter(r => active(r));
      const deep = meaningCoverage.get(id);
      rows.push({ id, surah, ayah, analyzed: true, analysisLevel: level, analysisLabelTr: LEVEL_LABELS[level], claimCount: currentClaims.length, topicCount: new Set([...arr(analysis.topicEvidence).map(t => t.topicId || t.conceptId || t.id), ...(index.derivedTopics.get(id) || []).map(t => t.topicId)]).size, structuralCount: arr(analysis.eventFrames).length, sourceInsightCount: relations.filter(r => r.layer === 'tafsir').length, relatedCandidateCount: new Set(relations.map(r => r.from === id ? r.to : r.from)).size, hasSupportedRelations: relations.some(r => r.layer !== 'context' || r.type === 'pronoun_reference'), meaningCovered: Boolean(deep?.covered), meaningPropositionCount: deep?.propositionCount || 0, meaningRelationCount: deep?.relationCount || 0, meaningComplete: false });
      }
      cachedCoverage = rows;
    }
    return cachedCoverage.filter(row => (!surahId || +surahId === row.surah) && (!analysisLevel || analysisLevel === row.analysisLevel));
  }

  function inspectVerse(id, options = {}) {
    const verse = ontology.verse(id), analysis = index.analyses.get(id);
    if (!verse || !analysis) return null;
    const currentClaims = verse.claims.filter(c => options.includeRejected || c.reviewStatus !== 'user_rejected');
    const topics = topicRows(id), findings = [];
    for (const claim of currentClaims.slice(0, options.allFindings ? undefined : 8)) findings.push({ kind: 'meaning', labelTr: claim.labelTr || claim.summaryTr || 'Anlam taslağı', detailTr: claim.context?.roleNoteTr || claim.context?.scopeNoteTr || (!/^Bu kayıt|^Arapça cümle kalıbından/.test(claim.scopeNoteTr || '') ? claim.scopeNoteTr : '') || '', evidenceLevel: 'semantic', claimId: claim.id, evidencePanels: [evidencePanel({ ...claim.evidence, verseId: id, claimId: claim.id })] });
    for (const frame of arr(analysis.eventFrames).slice(0, options.allFindings ? undefined : 5)) findings.push({ kind: 'structure', labelTr: frame.labelTr || frame.summaryTr || 'Arapça cümle yapısı', detailTr: frameDetail(frame) || frame.descriptionTr || '', evidenceLevel: evidenceLevel(frame.evidenceLevel || 'structural'), frameId: frame.id, roles: { subject: copy(frame.subject || frame.agent), object: copy(frame.object) }, polarity: frame.polarity, modality: frame.modality, evidencePanels: [...collectEvidence(frame, id, index.verses).map(evidencePanel), ...researchPanels({ sourceId: frame.status === 'source_resolved_roles' ? 'qac-0.4+qurana-0.1' : analysis.morphology?.sourceId || 'qac-0.4', status: frame.status === 'upstream_issue' ? 'upstream_issue' : 'source_annotation' }, frame.id)] });
    const discourse = analysis.discourse || {};
    for (const value of [...arr(discourse.speechActs), ...arr(discourse.markers)].slice(0, options.allFindings ? undefined : 8)) {
      const act = typeof value === 'string' ? { type: value } : value;
      findings.push({ kind: 'discourse', labelTr: act.labelTr || SPEECH_LABELS[act.type || act.kind] || 'Söz edimi göstergesi', detailTr: act.descriptionTr || act.scopeNoteTr || '', evidenceLevel: 'structural', evidencePanels: [...collectEvidence(act, id, index.verses).map(evidencePanel), ...researchPanels({ sourceId: analysis.morphology?.sourceId || 'qac-0.4', status: 'source_annotation' }, `${id}:${act.type || act.kind}`)] });
    }
    if (!findings.length) findings.push({ kind: 'morphology', labelTr: 'Arapça kelime çözümlemesi', detailTr: overview(id), evidenceLevel: 'morphological', evidencePanels: [] });
    const related = relatedVerses(id, options), level = levelFor(id);
    const allRelations = allFor(id).filter(r => active(r, options.includeRejected));
    const relationNoticeTr = related.length ? meaning && (!options.layer || ['all', 'meaning'].includes(options.layer)) ? `${related.length} ayet; önermeye dayalı okuma gerekçesi veya açık tefsir atfıyla birlikte incelenebilir.` : `${related.length} ayet; Arapça dayanak, kaynak ve inceleme çeşitliliğine göre seçildi.` : meaning && (!options.layer || ['all', 'meaning'].includes(options.layer)) ? 'Bu ayet için önermeye dayalı anlam bağlantısı henüz hazırlanmadı. Dil ve bağlam bulguları ayrı incelenebilir.' : options.layer && options.layer !== 'all' ? 'Bu katmanda henüz yeterli dayanaklı ayet ilişkisi bulunmuyor.' : allRelations.length ? 'İlk okumada öne çıkarılacak kadar özgül bağlantı bulunamadı. Dil ve anlam filtresinde mevcut araştırma adaylarını inceleyebilirsin.' : 'Bu ayet için henüz yeterli dayanaklı ayet ilişkisi bulunmuyor; komşu ayetler otomatik anlam ilişkisi sayılmadı.';
    const primaryEvidence = dedupeEvidence([...currentClaims.map(c => ({ ...c.evidence, verseId: id, claimId: c.id })), ...arr(analysis.eventFrames).flatMap(frame => collectEvidence(frame, id, index.verses)), ...arr(analysis.topicEvidence).flatMap(topic => collectEvidence(topic, id, index.verses)), ...collectEvidence(analysis.anchor, id, index.verses)]).slice(0, 12);
    return { id, verse, labelTr: label(id), overviewTr: overview(id), analysisLevel: level, analysisLabelTr: LEVEL_LABELS[level], findings, topics, claims: currentClaims, morphology: analysis.morphology || null, discourse, passages: arr(analysis.passageIds).map(key => index.passages.get(key)), openQuestionsTr: arr(analysis.openQuestionsTr), evidencePanels: primaryEvidence.map(evidencePanel), related, ...(meaning ? { meaning: meaning.inspectVerse(id) } : {}), coverage: { id, analyzed: true, analysisLevel: level, claimCount: currentClaims.length, topicCount: topics.length, sourceInsightCount: allRelations.filter(r => r.layer === 'tafsir').length, relatedCandidateCount: new Set(allRelations.map(r => r.from === id ? r.to : r.from)).size, meaningCovered: Boolean(meaningCoverage.get(id)?.covered), meaningPropositionCount: meaningCoverage.get(id)?.propositionCount || 0, meaningRelationCount: meaningCoverage.get(id)?.relationCount || 0, meaningComplete: false }, reviewedComplete: false, relationNoticeTr };
  }

  function explainRelation(id, { focusVerseId } = {}) {
    const boundedMeaning = meaning?.explainRelation(id, { focusVerseId });
    if (boundedMeaning) return boundedMeaning;
    const relation = relationById(id);
    if (!relation) return null;
    const focus = [relation.from, relation.to].includes(focusVerseId) ? focusVerseId : relation.from;
    const result = cardFor(relation, focus);
    result.endpoints = Object.fromEntries(['from', 'to'].map(key => [key, { verse: index.verses.get(relation[key]), labelTr: label(relation[key]), evidencePanels: relation.evidence.filter(e => e.verseId === relation[key]).map(evidencePanel) }]));
    result.scopeNoteTr = relation.scopeNoteTr || '';
    return result;
  }

  function graph(id, options = {}) {
    if (!index.verses.has(id)) return { focusId: null, nodes: [], edges: [], noticeTr: 'Ayet bulunamadı.' };
    const related = relatedVerses(id, options), ids = [id, ...related.map(r => r.id)];
    const nodes = ids.map(ref => ({ id: `verse:${ref}`, kind: 'verse', verseId: ref, ref, labelTr: label(ref), summaryTr: overview(ref), arabic: index.verses.get(ref).arabic, focus: ref === id, coverage: levelFor(ref) }));
    const edges = related.map(card => ({ id: card.relationId, relationId: card.relationId, from: `verse:${id}`, to: `verse:${card.id}`, sourceFrom: card.from, sourceTo: card.to, type: card.type, layer: card.layer, labelTr: card.typeLabelTr, whyTr: card.whyTr, bridgeTr: card.bridgeTr, contributionTr: card.contributionTr, differenceTr: card.differenceTr, scopeTr: card.scopeTr, fromProposition: card.fromProposition, toProposition: card.toProposition, meaningSnapshotId: card.meaningSnapshotId, evidencePanels: card.evidencePanels }));
    return { focusId: `verse:${id}`, nodes, edges, noticeTr: related.length ? 'Bağlantıları seçerek iki önermeyi, okuma kazancını, farkı ve Arapça dayanağı inceleyebilirsin.' : meaning ? 'Bu ayetin önermeye dayalı anlam bağı henüz hazırlanmadı; dil ve bağlam bulguları ayrı katmandadır.' : 'Bu ayet için yeterli dayanaklı ilişki henüz kaydedilmedi.' };
  }

  function searchTopics(query = '', { limit = 20 } = {}) {
    const q = fold(query);
    const terms = unique(q.split(/[^\p{L}\p{N}_]+/u).filter(t => t.length > 1 && !QUERY_STOPWORDS.has(t)));
    return [...index.topics.values()].map(topic => {
      const label = fold(topic.labelTr), labelWords = label.split(/[^\p{L}\p{N}_]+/u);
      const searchable = fold(`${topic.labelTr} ${topic.labelAr || ''} ${topic.id} ${arr(topic.aliasesTr).join(' ')}`);
      const matches = terms.filter(term => searchable.includes(term));
      const retrievalScore = !q ? 0 : label === q ? 20 : label.includes(q) ? 15 : matches.reduce((sum, term) => sum + (labelWords.includes(term) ? 5 : label.includes(term) ? 3 : 1), 0) + (terms.length && matches.length === terms.length ? 3 : 0);
      return { topic, retrievalScore, matched: !q || !terms.length || matches.length > 0 || searchable.includes(q), verseCount: new Set([...(index.topicVerses.get(topic.id) || []), ...(index.conceptVerses.get(topic.id) || [])]).size };
    }).filter(row => row.matched).sort((a, b) => b.retrievalScore - a.retrievalScore || b.verseCount - a.verseCount || text(a.topic.labelTr).localeCompare(text(b.topic.labelTr), 'tr')).slice(0, limitOf(limit, 20, 200)).map(({ topic, verseCount }) => ({ ...topic, verseCount }));
  }

  function versesForTopic(topicId, { limit = 60, includeContext = false } = {}) {
    if (!index.topics.has(topicId)) return [];
    const ids = new Set([...(index.topicVerses.get(topicId) || []), ...(index.conceptVerses.get(topicId) || [])]);
    for (const claim of arr(ontology.claims)) if (claim.status === 'user_draft' && [claim.subjectId, claim.objectId, ...arr(claim.conceptIds)].includes(topicId)) ids.add(claim.verseId);
    const priority = { semantic: 5, structural: 4, morphological: 3, lexical: 2, context: 1 };
    const rows = [];
    for (const id of ids) {
      const activeClaims = ontology.verse(id).claims.filter(c => c.reviewStatus !== 'user_rejected' && [c.subjectId, c.objectId, ...arr(c.conceptIds)].includes(topicId));
      const topicEvidence = [...arr(index.analyses.get(id)?.topicEvidence), ...(index.derivedTopics.get(id) || [])].filter(row => (row.topicId || row.conceptId || row.id) === topicId && (includeContext || row.evidenceLevel !== 'context'));
      if (!activeClaims.length && !topicEvidence.length) continue;
      const level = activeClaims.length ? 'semantic' : topicEvidence.map(row => evidenceLevel(row.evidenceLevel)).sort((a, b) => (priority[b] || 0) - (priority[a] || 0))[0];
      const evidence = dedupeEvidence([...activeClaims.map(c => ({ ...c.evidence, verseId: id, claimId: c.id })), ...topicEvidence.flatMap(row => collectEvidence(row, id, index.verses))]);
      rows.push({ id, verse: index.verses.get(id), labelTr: label(id), overviewTr: overview(id), evidenceLevel: level, evidencePanels: evidence.map(evidencePanel) });
    }
    return rows.sort((a, b) => (priority[b.evidenceLevel] || 0) - (priority[a.evidenceLevel] || 0) || byVerse(a.id, b.id)).slice(0, limitOf(limit, 60, 6236));
  }

  function stats() {
    const rows = coverage(), relations = [...index.relations, ...personalMap.values()].filter(r => active(r));
    const levels = Object.fromEntries(Object.keys(LEVEL_LABELS).map(level => [level, rows.filter(row => row.analysisLevel === level).length]));
    const sourceRelations = relations.filter(r => r.layer === 'tafsir');
    const deep = meaning?.stats();
    return { snapshotId: atlasData.metadata.snapshotId || atlasData.metadata.version, ontologySnapshotId: ontologyData.metadata.snapshotId, arabicSourceHash: ontologyData.metadata.arabicSourceHash, totalVerses: index.verses.size, analyzedVerses: rows.length, analysisLevels: levels, semanticVerses: levels.semantic_draft, completeSemanticVerses: 0, supportedVerses: rows.filter(r => r.hasSupportedRelations).length, versesWithoutSupportedRelations: rows.filter(r => !r.hasSupportedRelations).length, relations: relations.length, uniqueVersePairs: new Set(relations.map(r => [r.from, r.to].sort(byVerse).join('|'))).size, sourceRelations: sourceRelations.length, sourceRelationPairs: new Set(sourceRelations.map(r => [r.from, r.to].sort(byVerse).join('|'))).size, analyticalRelations: relations.filter(r => r.layer === 'analytical').length, contextRelations: relations.filter(r => r.layer === 'context').length, concepts: index.topics.size, passages: index.passages.size, sourceClaims: ontologyData.claims.length, personalClaims: ontology.stats().userClaims, ...(deep ? { meaning: deep, meaningSnapshotId: deep.snapshotId, deepPropositions: deep.deepPropositions, deepRelations: deep.deepRelations, deepCoveredVerses: deep.deepCoveredVerses, versesWithMeaningRelations: deep.versesWithMeaningRelations, meaningFamilies: deep.families, meaningPairs: deep.meaningPairs } : {}), methodNoteTr: meaning ? MEANING_METHOD_NOTE_TR : ATLAS_METHOD_NOTE_TR };
  }

  /** GraphDB-compatible RDF: frames and edges are resources, never truth shortcuts. */
  function exportTurtle({ verseIds, includeRejected = false } = {}) {
    if (verseIds !== undefined && (!Array.isArray(verseIds) || verseIds.some(id => !index.verses.has(id)))) throw new Error('RDF ihracı için geçerli ayet kimlikleri gerekli.');
    const selected = new Set(verseIds === undefined ? index.verses.keys() : verseIds);
    const namespace = safeUrl(ontologyData.metadata.namespace) || 'https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/ontology/';
    const base = namespace.replace(/\/?$/, '/');
    const prefixes = { verse: 'av', snapshot: 'asn', source: 'aso', evidence: 'ae', frame: 'af', role: 'ar', claim: 'ac', relation: 'arel', 'atlas-relation': 'aar', entity: 'aent', passage: 'ap', analysis: 'aan', marker: 'am', concept: 'acon' };
    const iri = (kind, id) => {
      const local = encodeURIComponent(id);
      return prefixes[kind] && /^[A-Za-z0-9_%:.\-]+$/.test(local) && !local.endsWith('.') ? `${prefixes[kind]}:${local}` : `<${base}${kind}/${local}>`;
    };
    const literal = (value, language) => JSON.stringify(typeof value === 'string' ? value : JSON.stringify(value)) + (language ? `@${language}` : '');
    const snapshotId = atlasData.metadata.snapshotId || atlasData.metadata.version;
    const snapshot = iri('snapshot', snapshotId);
    const lines = [ontology.exportGraph({ format: 'turtle', verseIds: [...selected], includeRejected }), '\n# V4 Arabic structural analysis and attributed reading relations.\n', Object.entries(prefixes).map(([kind, prefix]) => `@prefix ${prefix}: <${base}${kind}/> .`).join('\n')];
    const emit = (resource, properties) => { if (properties.length) lines.push(`${resource}\n  ${properties.map(([p, o]) => `${p} ${o}`).join(' ;\n  ')} .\n`); };
    const evidenceResources = new Set(), usedEntities = new Set(), usedPassages = new Set();
    function evidenceResource(evidence) {
      const key = `${snapshotId}:${evidence.verseId}:${evidence.start}:${evidence.end}`;
      const resource = iri('evidence', key);
      if (!evidenceResources.has(key)) {
        evidenceResources.add(key);
        emit(resource, [
          ['a', 'aa:ArabicEvidence'], ['aa:inVerse', iri('verse', evidence.verseId)],
          ['aa:arabicEvidence', literal(evidence.text, 'ar')], ['aa:startUtf16', String(evidence.start)], ['aa:endUtf16', String(evidence.end)],
          ['aa:offsetUnit', literal('utf16')], ['aa:sourceId', literal(evidence.sourceId || 'tanzil')], ['prov:wasDerivedFrom', snapshot],
        ]);
      }
      return resource;
    }
    function attachEvidence(properties, values, defaultVerseId) {
      for (const evidence of dedupeEvidence(collectEvidence(values, defaultVerseId, index.verses))) if (selected.has(evidence.verseId)) properties.push(['aa:evidence', evidenceResource(evidence)]);
    }
    emit(snapshot, [
      ['a', 'aa:AtlasSnapshot'], ['aa:version', literal(atlasData.metadata.version || snapshotId)],
      ['aa:arabicSourceHash', literal(ontologyData.metadata.arabicSourceHash)], ['aa:analysisInput', literal('arabic_only')],
      ['aa:meaningComplete', 'false'], ['aa:methodNoteTr', literal(ATLAS_METHOD_NOTE_TR, 'tr')],
      ['prov:wasDerivedFrom', iri('snapshot', ontologyData.metadata.snapshotId)],
      ['rdfs:seeAlso', `<${new URL('../data/NOTICE-v4.txt', base).href}>`],
    ]);
    for (const [className, description] of [
      ['StructuralFrame', 'Arapça dil verisinden çıkarılan sınırlı fiil veya isim yapısı; tamamlanmış tefsir iddiası değildir.'],
      ['FrameRole', 'Bir dil yapısındaki kayıtlı veya çözülmemiş rol.'],
      ['AtlasRelation', 'Kaynak, dil yapısı veya bağlam dayanağıyla incelenebilen ayet ilişkisi; ayet eşdeğerliği değildir.'],
      ['ArabicEvidence', 'Değişmeyen kaynak Arapça metinde UTF-16 aralığı.'],
    ]) emit(`aa:${className}`, [['a', 'rdfs:Class'], ['rdfs:comment', literal(description, 'tr')]]);
    for (const source of index.sources.values()) {
      const properties = [['a', 'aa:ResearchSource'], ['rdfs:label', literal(source.title || source.labelTr || source.id)], ['aa:sourceId', literal(source.id)]];
      if (safeUrl(source.url)) properties.push(['rdfs:seeAlso', `<${safeUrl(source.url)}>`]);
      if (source.license) properties.push(['aa:license', literal(source.license)]);
      if (source.notice) properties.push(['aa:licenseNotice', literal(source.notice)]);
      if (source.sourceSha256) properties.push(['aa:sourceHash', literal(source.sourceSha256)]);
      if (source.status) properties.push(['aa:sourceStatus', literal(source.status)]);
      for (const author of arr(source.authors).length ? source.authors : source.author ? [source.author] : []) properties.push(['aa:author', literal(author)]);
      emit(iri('source', source.id), properties);
    }
    for (const id of selected) {
      const analysis = index.analyses.get(id), verse = index.verses.get(id);
      emit(iri('verse', id), [['aa:originalArabic', literal(verse.arabic, 'ar')], ['prov:wasDerivedFrom', iri('source', verse.arabicSourceId || 'tanzil')]]);
      const analysisProperties = [
        ['a', 'aa:VerseAnalysis'], ['aa:inVerse', iri('verse', id)], ['aa:analysisLevel', literal(levelFor(id))],
        ['aa:meaningComplete', 'false'], ['aa:context', literal(analysis.discourse || {})], ['prov:wasDerivedFrom', snapshot],
      ];
      for (const question of arr(analysis.openQuestionsTr)) analysisProperties.push(['aa:openQuestionTr', literal(question, 'tr')]);
      for (const passage of arr(analysis.passageIds)) { usedPassages.add(passage); analysisProperties.push(['aa:readingSection', iri('passage', passage)]); }
      attachEvidence(analysisProperties, analysis.anchor, id);
      for (const frame of arr(analysis.eventFrames)) {
        const frameId = iri('frame', frame.id);
        const properties = [
          ['a', 'aa:StructuralFrame'], ['aa:inVerse', iri('verse', id)], ['aa:frameKind', literal(frame.kind || 'unspecified')],
          ['rdfs:label', literal(frame.labelTr || 'Arapça yapı', 'tr')], ['aa:sourceStatus', literal(frame.status || 'structural_candidate')],
          ['aa:evidenceLevel', literal('structural')], ['aa:meaningComplete', 'false'],
          ['aa:polarity', literal(frame.polarity || 'unmarked')], ['aa:modality', literal(frame.modality || 'unspecified')],
          ['aa:context', literal(frame.contextFlags || {})], ['prov:wasDerivedFrom', snapshot],
          ['prov:wasDerivedFrom', iri('source', analysis.morphology?.sourceId || 'qac-0.4')],
        ];
        if (frame.lemmaAr) properties.push(['aa:lemmaAr', literal(frame.lemmaAr, 'ar')]);
        if (frame.rootAr) properties.push(['aa:rootAr', literal(frame.rootAr, 'ar')]);
        for (const key of ['aspect', 'voice', 'person']) if (frame[key]) properties.push([`aa:${key}`, literal(frame[key])]);
        if (frame.upstreamIssue) properties.push(['aa:upstreamIssue', literal(frame.upstreamIssue)]);
        attachEvidence(properties, frame, id);
        for (const role of ['subject', 'object']) {
          const value = frame[role] || (role === 'subject' ? frame.agent : null);
          if (!value) continue;
          const roleId = iri('role', `${frame.id}:${role}`), roleProperties = [['a', 'aa:FrameRole'], ['aa:roleType', literal(role)], ['aa:basis', literal(value.basis || 'unresolved')]];
          if (value.labelTr || value.labelAr) roleProperties.push(['rdfs:label', literal(value.labelTr || value.labelAr, value.labelTr ? 'tr' : 'ar')]);
          if (value.entityId) { usedEntities.add(value.entityId); roleProperties.push(['aa:entity', iri('entity', value.entityId)]); }
          if (value.person) roleProperties.push(['aa:person', literal(value.person)]);
          if (value.referenceId) roleProperties.push(['aa:sourceReferenceId', literal(value.referenceId)], ['prov:wasDerivedFrom', iri('source', 'qurana-0.1')]);
          if (value.emphasis) roleProperties.push(['aa:emphasis', literal(value.emphasis)]);
          attachEvidence(roleProperties, value, id);
          emit(roleId, roleProperties); properties.push(['aa:role', roleId]);
        }
        for (const claimId of arr(frame.claimIds)) if (includeRejected || ontology.claim(claimId)?.reviewStatus !== 'user_rejected') properties.push(['aa:claimEvidence', iri('claim', claimId)]);
        emit(frameId, properties); analysisProperties.push(['aa:structuralFrame', frameId]);
      }
      for (const [ordinal, marker] of arr(analysis.discourse?.markers).entries()) {
        const markerId = iri('marker', `${id}:${ordinal}`), properties = [['a', 'aa:DiscourseMarker'], ['aa:inVerse', iri('verse', id)], ['aa:markerKind', literal(marker.kind || marker.type || 'unspecified')], ['rdfs:label', literal(marker.labelTr || 'Söz edimi işareti', 'tr')], ['aa:sourceStatus', literal('research_annotation')], ['prov:wasDerivedFrom', iri('source', analysis.morphology?.sourceId || 'qac-0.4')]];
        attachEvidence(properties, marker, id); emit(markerId, properties); analysisProperties.push(['aa:discourseMarker', markerId]);
      }
      emit(iri('analysis', `${snapshotId}:${id}`), analysisProperties);
    }
    for (const relation of [...index.relations, ...personalMap.values()]) {
      if (!selected.has(relation.from) || !selected.has(relation.to) || !active(relation, includeRejected)) continue;
      const properties = [
        ['a', 'aa:AtlasRelation'], ['aa:from', iri('verse', relation.from)], ['aa:to', iri('verse', relation.to)],
        ['aa:relationType', literal(relation.type)], ['aa:layer', literal(relation.layer)], ['aa:evidenceLevel', literal(relation.evidenceLevel)],
        ['aa:sourceStatus', literal(relation.sourceVerified ? 'source_attributed' : relation.origin === 'personal' ? 'user_derived_candidate' : relation.provenance?.status || 'derived_candidate')],
        ['aa:reasonTr', literal(relation.whyTr, 'tr')], ['aa:differenceTr', literal(differenceFor(relation), 'tr')],
        ['aa:direction', literal(relation.direction)], ['aa:formalUsulClaim', 'false'], ['prov:wasDerivedFrom', snapshot],
      ];
      if (relation.origin === 'ontology') properties.push(['prov:wasDerivedFrom', iri('relation', relation.id)]);
      attachEvidence(properties, relation.evidence);
      for (const claimId of arr(relation.claimIds)) properties.push(['aa:claimEvidence', iri('claim', claimId)]);
      for (const frameId of arr(relation.frameIds)) if (index.frames.has(frameId) && selected.has(index.frames.get(frameId).verseId)) properties.push(['aa:frameEvidence', iri('frame', frameId)]);
      for (const sourceId of text(relation.provenance?.sourceId).split('+').filter(Boolean)) properties.push(['prov:wasDerivedFrom', iri('source', sourceId)]);
      if (relation.provenance || relation.derivation) properties.push(['aa:derivation', literal(relation.provenance || relation.derivation)]);
      if (relation.sourceEvidence) {
        properties.push(['prov:wasDerivedFrom', iri('source', relation.sourceEvidence.sourceId)], ['aa:sourceDocumentId', literal(relation.sourceEvidence.documentId || '')], ['aa:sourceVerification', literal(relation.sourceEvidence.verification || 'unverified')]);
        if (safeUrl(relation.sourceEvidence.url)) properties.push(['rdfs:seeAlso', `<${safeUrl(relation.sourceEvidence.url)}>`]);
        if (relation.sourceEvidence.locator) properties.push(['aa:sourceLocator', literal(relation.sourceEvidence.locator)]);
        if (relation.sourceEvidence.summaryTr || relation.sourceEvidence.summary) properties.push(['aa:sourceSummaryTr', literal(relation.sourceEvidence.summaryTr || relation.sourceEvidence.summary, 'tr')]);
      }
      if (relation.interpretiveDisagreement?.present) properties.push(['aa:interpretiveDisagreementTr', literal(relation.interpretiveDisagreement.summaryTr, 'tr')]);
      emit(iri('atlas-relation', relation.id), properties);
    }
    for (const entityId of usedEntities) {
      const entity = index.entities.get(entityId);
      if (!entity) continue;
      const properties = [['a', 'aa:ReferencedEntity'], ['aa:sourceStatus', literal('research_annotation')], ['prov:wasDerivedFrom', iri('source', 'qurana-0.1')]];
      if (entity.labelTr) properties.push(['rdfs:label', literal(entity.labelTr, 'tr')]);
      if (entity.labelAr) properties.push(['rdfs:label', literal(entity.labelAr, 'ar')]);
      if (entity.canonicalConceptId && index.concepts.has(entity.canonicalConceptId)) properties.push(['skos:closeMatch', iri('concept', entity.canonicalConceptId)]);
      emit(iri('entity', entityId), properties);
    }
    for (const passageId of usedPassages) {
      const passage = index.passages.get(passageId), properties = [['a', 'aa:ReadingSection'], ['rdfs:label', literal(passage.labelTr || passageId, 'tr')], ['aa:sourceStatus', literal(passage.status || 'source_structure')]];
      for (const id of arr(passage.verseIds)) if (selected.has(id)) properties.push(['aa:containsVerse', iri('verse', id)]);
      if (passage.sourceId) properties.push(['prov:wasDerivedFrom', iri('source', passage.sourceId)]);
      if (passage.scopeNoteTr) properties.push(['aa:scopeNoteTr', literal(passage.scopeNoteTr, 'tr')]);
      emit(iri('passage', passageId), properties);
    }
    if (meaning) lines.push('\n# V5 bounded Arabic propositions and warranted reading relations.\n', meaning.exportTurtle({ verseIds: [...selected] }));
    return lines.join('\n');
  }

  return { metadata: { ...copy(atlasData.metadata), ...(meaning ? { meaningSnapshotId: meaning.metadata.snapshotId } : {}) }, methodNoteTr: meaning ? MEANING_METHOD_NOTE_TR : ATLAS_METHOD_NOTE_TR, meaning, inspectVerse, relatedVerses, explainRelation, graph, coverage, stats, searchTopics, versesForTopic, searchMeaning: (query, options) => meaning?.search(query, options) || [], meaningRoutes: (query, options) => meaning?.routes(query, options) || [], exportTurtle, topic: id => index.topics.get(id) || null, layers: ATLAS_LAYER_LABELS, types: ATLAS_TYPE_LABELS };
}
