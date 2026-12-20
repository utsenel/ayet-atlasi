/** V5: explicit, bounded Arabic propositions and warranted reading relations.
 * No edge is inferred from a shared word, role, family, or graph path.
 * This snapshot is independent of the V3 personal review ledger.
 */
import { validateArabicEvidence } from './ontology.mjs';

export const MEANING_METHOD_NOTE_TR = 'Anlam ilişkisi, iki ayetteki sınırlı önermeyi somut bir okuma gerekçesiyle bağlar. Şart, istisna, konuşmacı ve kapsam korunur. Bu kayıtlar editoryal araştırma taslaklarıdır; bir okuma rotası kendiliğinden yeni hüküm üretmez.';
export const MEANING_TYPE_LABELS = Object.freeze({
  explained_by: 'Açıklığa kavuşturulur', specified_by: 'Kapsamı ayrıntılandırılır', conditioned_by: 'Şartıyla birlikte okunur',
  illustrated_by: 'Örneğiyle somutlaşır', supported_by: 'Gerekçesiyle desteklenir', complemented_by: 'Tamamlayıcı yönüyle okunur',
  contrasted_with: 'Karşıt tutum veya bağlamla ayrılır', narrative_resolved_by: 'Anlatının sonraki açıklamasıyla anlam kazanır',
  means_to_goal: 'Araç ve amaç birlikte okunur', cause_to_consequence: 'Sebep ve sonuç birlikte okunur',
  principle_applied_by: 'İlkenin belirli uygulamasıyla okunur', reformulated_by: 'Başka bir açık ifadeyle ele alınır',
});
const FACET_LABELS = { conditions: 'Şart', exceptions: 'İstisna', purposes: 'Amaç', consequences: 'Sonuç' };
const MODALITY_LABELS = {
  hypothetical: 'Varsayımsal bildirim',
  counterfactual: "Karşı-olgusal değerlendirme",
  explanation: "Açıklama",
  reported_warning: "Aktarılan uyarı",
  reported_hope: "Aktarılan ümit",
  evaluation: "Değerlendirme",
  intention: "İrade ve amaç bildirimi",
  procedure: "Usul düzenlemesi",
  eschatological_assertion: "Âhirete ilişkin bildirim",
  commanded_assertion: "Söylenmesi emredilen bildirim",
  conditional_procedure: "Şartlı usul düzenlemesi",
  reported_conditional_assertion: "Aktarılan şartlı bildirim",
  reported_oath: "Aktarılan yemin",
  reported_conditional_command: "Aktarılan şartlı buyruk",
  reported_counterfactual: "Aktarılan varsayımsal bildirim",
  admonition: 'Öğüt ve uyarı', causal_explanation: 'Sebep açıklaması', commanded_declaration: 'Söylenmesi istenen beyan',
  commanded_question: 'Sorulması istenen soru', conditional_condemnation: 'Şarta bağlı kınama', counterfactual_condition: 'Gerçekleşmeyen şartla değerlendirme',
  covenant_command: 'Ahitte yer alan buyruk', metaphorical_assertion: 'Mecazlı bildirim', narrative_assertion: 'Anlatılan olay',
  prohibition_with_exception: 'İstisnalı yasak', purpose_statement: 'Amaç bildirimi', quoted_admonition: 'Aktarılan öğüt',
  quoted_assertion: 'Aktarılan bildirim', quoted_command: 'Aktarılan buyruk', quoted_counterfactual: 'Aktarılan gerçekleşmemiş varsayım',
  quoted_question: 'Aktarılan soru', quoted_rebuke: 'Aktarılan azarlama', quoted_request: 'Aktarılan istek', quoted_warning: 'Aktarılan uyarı', simile: 'Benzetme',
  invocation: 'Adını anarak yönelme', declaration: 'Beyan', textual_observation: 'Metinsel gözlem',
  reported_prayer: 'Aktarılan dua', conditional_challenge: 'Şarta bağlı meydan okuma',
  counterfactual_assertion: 'Gerçekleşmemiş duruma ilişkin bildirim', reported_sanction: 'Aktarılan yaptırım',
  conditional_reported_assertion: 'Şarta bağlı aktarılan bildirim',
  assertion: 'Bildirim', statement: 'Bildirim', description: 'Niteleme', classification: 'Niteleme',
  command: 'Yapılması istenen', prohibition: 'Kaçınılması istenen', bounded_command: 'Sınırı belirtilen istek',
  conditional_command: 'Şarta bağlı istek', conditional_prohibition: 'Şarta bağlı sakındırma', conditional_permission: 'Şarta bağlı izin',
  conditional_description: 'Şarta bağlı niteleme', conditional_assertion: 'Şarta bağlı bildirim', conditional_statement: 'Şarta bağlı bildirim',
  conditional_promise: 'Şarta bağlı vaat', conditional_warning: 'Şarta bağlı uyarı', conditional_argument: 'Şart üzerinden gerekçelendirme',
  promise: 'Vaat', warning: 'Uyarı', comparison: 'Karşılaştırma', question: 'Soru', prayer: 'Dua', supplication: 'Dua',
  narrative: 'Anlatı', narration: 'Anlatı', prediction: 'Gelecek bildirimi', future_assertion: 'Gelecek bildirimi',
  purpose: 'Amaç', oath: 'Yemin', obligation: 'Yükümlülük', condition: 'Şart',
  proclaimed_assertion: 'İlan edilen bildirim', qualified_assertion: 'Kapsamı belirtilen bildirim', qualified_exception: 'Kapsamı belirtilen istisna',
  counterfactual_argument: 'Varsayılan durum üzerinden gerekçelendirme', argument_answer: 'Gerekçeli cevap',
  rhetorical_argument: 'Düşündürmeye yönelten gerekçe', corrective_rebuke: 'Düzeltici uyarı', rebuke: 'Kınama',
  rhetorical_rebuke: 'Düşündürmeye yönelten kınama', parable: 'Temsilî örnek',
  command_with_promise: 'Vaatle birlikte verilen istek', calling_command: 'Çağrı',
  eschatological_prediction: 'Âhirete ilişkin bildirim', conditional_eschatological: 'Şartlı âhiret bildirimi',
  volitional_qualification: 'İrade bakımından sınırlandırma', divine_intention: 'İlâhî irade bildirimi', sign_prediction: 'İşaret bildirimi',
  supplication_specification: 'Duanın belirli isteği', supplication_purpose: 'Duanın amacı', supplication_acknowledgment: 'Duada teslimiyet bildirimi',
  reported_statement: 'Aktarılan bildirim', reported_speech: 'Aktarılan söz', reported_claim: 'Aktarılan iddia', reported_command: 'Aktarılan istek',
  reported_prohibition: 'Aktarılan sakındırma', reported_advice: 'Aktarılan öğüt', reported_assertion: 'Aktarılan bildirim',
  reported_declaration: 'Aktarılan beyan', reported_belief: 'Aktarılan inanç', reported_question: 'Aktarılan soru',
  reported_objection: 'Aktarılan itiraz', reported_evaluation: 'Aktarılan değerlendirme', reported_intention: 'Aktarılan niyet',
  reported_eschatological: 'Aktarılan âhiret sözü', reported_dream: 'Aktarılan rüya', reported_prediction: 'Aktarılan gelecek bildirimi',
  reported_plan: 'Aktarılan tasarı', reported_interpretation: 'Aktarılan açıklama', reported_accusation: 'Aktarılan suçlama',
  reported_harmful_plan: 'Aktarılan zarar tasarısı', reported_request: 'Aktarılan talep', reported_admission: 'Aktarılan kabul',
  reported_pardon: 'Aktarılan bağışlama', reported_argument_step: 'Aktarılan muhakeme adımı', reported_disavowal: 'Aktarılan uzak durma beyanı',
  reported_commitment: 'Aktarılan bağlılık beyanı', reported_justification: 'Aktarılan gerekçe',
  reported_rhetorical_challenge: 'Aktarılan düşündürücü meydan okuma', reported_rhetorical_question: 'Aktarılan düşündürücü soru',
  reported_dream_consultation: 'Aktarılan rüya üzerine danışma', qualified_command: 'Kapsamı belirtilen istek',
  reported_expectation: 'Aktarılan beklenti', supplication_appeal: 'Duada yakarış', corrective_assertion: 'Düzeltici bildirim',
  reported_conditional_prohibition: 'Aktarılan şartlı sakındırma', reported_explanation: 'Aktarılan açıklama',
  reported_acknowledgment: 'Aktarılan kabul', narration_with_purpose: 'Amacı belirtilen anlatı',
  qualified_prohibition: 'Kapsamı belirtilen sakındırma', reported_qualified_assertion: 'Aktarılan kapsamlı bildirim',
  counterfactual_admonition: 'Gösterilmesi beklenen tepki', permission: 'İzin', recommendation: 'Tavsiye',
  condemnatory_description: 'Kınanan tutumun tasviri', approval: 'Olumlu değerlendirme', mediated_command: 'İletilmesi istenen talimat',
  assertion_with_exception: 'İstisnalı bildirim', conditional_encouragement: 'Şarta bağlı teşvik', recounted_command: 'Aktarılan buyruk',
  conditional_consequence: 'Şarta bağlı sonuç', exception: 'İstisna', commendation: 'Övülen davranış', condemnation: 'Kınama',
  description_under_condemnation: 'Kınanan davranışın anlatımı', conditional_obligation: 'Şarta bağlı yükümlülük', boundary_statement: 'Kapsam sınırı',
  exception_with_promise: 'Vaat içeren istisna', time_bounded_command: 'Zaman sınırı bulunan istek', commended_example: 'Övülen örnek',
  command_with_relational_outcome: 'İnsan ilişkilerine etkisi belirtilen istek', restricted_description: 'Kapsamı sınırlı niteleme',
  conditional_limit: 'Şarta bağlı sınır', conditional_commendation: 'Şarta bağlı övgü', normative_boundary: 'Davranış sınırı',
  exemption_from_blame: 'Kınamanın dışında tutma', responsibility_statement: 'Sorumluluk bildirimi',
  emphatic_future_assertion: 'Pekiştirilmiş gelecek bildirimi', rhetorical_assertion: 'Soru yoluyla pekiştirilen bildirim',
  reproachful_question: 'Kınayıcı soru', rhetorical_question: 'Düşündürmeye yönelten soru', reported_desire: 'Aktarılan istek',
  prohibition_until_condition: 'Bir sınıra kadar süren yasak', explicit_exception: 'Açık istisna', exception_description: 'İstisna edilen durum',
  conditional_denial_of_authority: 'Şartlı yetki yokluğu bildirimi', recurrent_assertion: 'Tekrarlanan davranış bildirimi',
  prayer_assertion: 'Dua içinde ikrar', conditional_narrative_assertion: 'Şartıyla aktarılan kıssa bildirimi',
  restriction_until_condition: 'Bir sınıra kadar süren kısıtlama', conditional_obligation_with_exception: 'İstisnalı ve şartlı yükümlülük',
  normative_exclusion: 'Normatif dışlama', conditional_alternative: 'Şarta bağlı alternatif yükümlülük',
  normative_distinction: 'Sorumluluk bakımından ayrım', normative_prescription: 'Normatif düzenleme',
  divine_discretion: 'İlâhî dilemeye bağlı bildirim', reported_normative_comparison: 'Aktarılan normatif karşılaştırma',
  counterfactual_explanation: 'Gerçekleşmeyen seçenek üzerinden açıklama', contrastive_rebuke: 'Karşılaştırmalı uyarı', conditional_reminder: 'Şarta bağlı hatırlatma',
  unspecified: 'Kipi ayrıca incelenmeli',
  narrative_description: 'Anlatısal betimleme', narrative_dialogue: 'Anlatılan diyalog', divine_assertion: 'İlâhî bildirim',
  imperative: 'Emir kipiyle buyruk', reproach: 'Sitem ve azarlama', purpose_assertion: 'Amaç bildiren beyan',
  announcement: 'Duyuru niteliğinde bildirim', narrative_report: 'Anlatılan haber', eschatological_condition: 'Âhirete ilişkin şart',
  rhetorical_exclamation: 'Düşündürmeye yönelten ünlem', assertion_condemnation: 'Kınama içeren bildirim',
  rhetorical_question_exhortation: 'Öğüt içeren düşündürücü soru', quoted_prayer: 'Aktarılan dua', exhortation: 'Öğüt ve teşvik',
  rhetorical_question_condemnation: 'Kınama içeren düşündürücü soru', address: 'Hitap', quoted_speech: 'Aktarılan söz',
  oath_assertion: 'Yeminle pekiştirilen bildirim', quoted_claim: 'Aktarılan iddia', invitation: 'Davet', definition: 'Tanım',
  challenge: 'Meydan okuma', oath_formula: 'Yemin ifadesi', prayer_request: 'Dua talebi', reminder_question: 'Hatırlatıcı soru',
  causal_assertion: 'Sebep bildiren beyan', reported_address: 'Aktarılan hitap', command_with_content: 'İçerikli buyruk',
  reported_condition: 'Aktarılan şart', exception_statement: 'İstisna bildirimi', prophecy: 'Geleceğe dair haber',
  restriction_assertion: 'Sınırlama bildiren beyan', exclamation: 'Ünlem', quoted_dialogue: 'Aktarılan diyalog',
  ruling: 'Hüküm bildirimi', counterfactual_consequence: 'Karşı-olgusal sonuç', mocking_command: 'Alaycı buyruk',
  restriction: 'Sınırlama', reported_oath_assertion: 'Aktarılan yeminli bildirim', quoted_exclamation: 'Aktarılan ünlem',
  commanded_prayer: 'Söylenmesi emredilen dua', reported_purpose: 'Aktarılan amaç', reported_promise: 'Aktarılan vaat',
  counterfactual_wish: 'Karşı-olgusal temenni', conditional_threat: 'Şarta bağlı tehdit', exhortative_question: 'Teşvik edici soru',
  conditional: 'Şartlı ifade', corrective_admonition: 'Düzeltici uyarı', wish: 'Temenni', exception_assertion: 'İstisna içeren bildirim',
  quoted_response: 'Aktarılan yanıt', reported_dialogue: 'Aktarılan diyalog', imperative_irony: 'Alaycı emir ifadesi',
  hypothetical_reported_speech: 'Aktarılan varsayımsal söz', conditional_rhetorical_question: 'Şarta bağlı düşündürücü soru',
  conditional_counterfactual: 'Şarta bağlı karşı-olgusal değerlendirme', possibility: 'İhtimal bildirimi', simile_assertion: 'Benzetmeli bildirim',
  evaluative_assertion: 'Değerlendirme bildiren beyan', definitional_assertion: 'Tanım niteliğinde beyan', rhetorical_command: 'Düşündürmeye yönelten buyruk',
  dialogue_assertion: 'Diyalog içi bildirim', purpose_prohibition: 'Amaç bildiren yasak', hope_promise: 'Ümit veren vaat',
  narrative_reproach: 'Anlatı içinde sitem', eschatological_consequence: 'Âhirete ilişkin sonuç', sworn_assertion: 'Yeminle pekiştirilmiş bildirim',
};
const CHECKED = new Set(['indexed_primary_page_checked', 'primary_page_checked', 'primary_source_checked', 'source_text_checked']);
const THIN_BASES = new Set(['same_word', 'same_root', 'same_lemma', 'same_verb', 'same_subject', 'same_topic', 'shared_verb', 'shared_subject', 'lexical_overlap', 'cosine_similarity', 'morphological_pattern', 'compatible_arabic_claim_roles', 'bounded_action_and_source_role']);
const STOPWORDS = new Set(['ne', 'nedir', 'nelerdir', 'neler', 'nasil', 'neden', 'nicin', 'icin', 'hakkinda', 'ilgili', 'ayet', 'ayetler', 'ayetleri', 'ayeti', 'kuran', 'kuranda', 'kuranin', 'bir', 'bu', 've', 'ile', 'mi', 'mu', 'midir', 'olan', 'bana', 'goster', 'bul', 'acikla', 'soyle', 'var', 'miyim', 'miyiz', 'hangi', 'zaman', 'birisi', 'olarak', 'kim', 'kime']);
const cache = new WeakMap();
const arr = value => Array.isArray(value) ? value : [];
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' ? value : '';
const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const unique = values => [...new Set(values)];
const limitOf = (value, fallback = 6, max = 100) => Number.isFinite(+value) ? Math.max(1, Math.min(max, Math.floor(+value))) : fallback;
const fold = value => text(value).toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[أإآٱ]/g, 'ا');
const byVerse = (a, b) => { const x = a.split(':').map(Number), y = b.split(':').map(Number); return x[0] - y[0] || x[1] - y[1]; };
const pair = (a, b) => [a, b].sort(byVerse).join('|');
const safeUrl = value => { try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : ''; } catch { return ''; } };
const idOf = endpoint => typeof endpoint === 'string' ? endpoint : endpoint?.verseId;
const required = (value, label, minimum = 1) => { if (typeof value !== 'string' || value.trim().length < minimum) throw new Error(`Anlam grafı: ${label} eksik veya yetersiz.`); return value.trim(); };
function indexed(rows, label, key = 'id') {
  if (!Array.isArray(rows)) throw new Error(`Anlam grafı: ${label} dizisi gerekli.`);
  const map = new Map();
  for (const row of rows) {
    if (!object(row) || !text(row[key]) || row[key].length > 240 || map.has(row[key])) throw new Error(`Anlam grafı: ${label} kimliği geçersiz veya yinelenmiş.`);
    map.set(row[key], row);
  }
  return map;
}

function checkedAttribution(relation, tafsirData, fromVerseId, toVerseId) {
  const attribution = relation.sourceAttribution;
  const requested = relation.status === 'source_attributed' || relation.evidenceStatus === 'source_attributed' || attribution;
  if (!requested) return null;
  if (!object(attribution)) throw new Error(`Anlam ilişkisinin kaynak atfı eksik: ${relation.id}.`);
  const entries = [...arr(tafsirData?.insights), ...arr(tafsirData?.legacyRelations)];
  const wantedId = attribution.insightId || attribution.legacyRelationId;
  const entry = entries.find(row => row.id === wantedId);
  const evidence = entry?.sourceEvidence || entry?.evidence;
  const document = arr(tafsirData?.verifiedDocuments).find(row => row.id === evidence?.documentId);
  const source = arr(tafsirData?.sources).find(row => row.id === evidence?.sourceId);
  const url = safeUrl(evidence?.url), docUrl = safeUrl(document?.url || document?.sourceUrl);
  if (!entry || entry.status !== 'source_attributed' || entry.classification?.sourceSupportsRelation !== true || !source || !document || !CHECKED.has(evidence?.verification) || !CHECKED.has(document.verification || document.status || document.reviewStatus) || !url || url !== docUrl || document.sourceId && document.sourceId !== evidence.sourceId || pair(idOf(entry.from), idOf(entry.to)) !== pair(fromVerseId, toVerseId)) throw new Error(`Anlam ilişkisinin atfı denetlenmiş aynı ayet çiftine bağlı değil: ${relation.id}.`);
  for (const key of ['sourceId', 'documentId']) if (attribution[key] && attribution[key] !== evidence[key]) throw new Error(`Anlam ilişkisinin ${key} atfı uyuşmuyor: ${relation.id}.`);
  if (attribution.url && safeUrl(attribution.url) !== url) throw new Error(`Anlam ilişkisinin kaynak adresi uyuşmuyor: ${relation.id}.`);
  return { ...copy(attribution), ...copy(evidence), relationId: entry.id, url, sourceTitleTr: source.title || source.labelTr, authors: copy(source.authors || []), interpretiveDisagreement: copy(entry.interpretiveDisagreement), verification: evidence.verification, attributionScope: 'verified_verse_pair_reference', sourceSupportsFormalType: false, editorialClassification: true, attributionTr: 'Ayet çifti başvurusu kaynakta doğrulandı; önerme ve ilişkinin bu yapılandırılmış açıklaması editoryal modeldir.' };
}

function buildIndex(corpus, data, ontologyData, tafsirData) {
  if (!object(data) || !data.metadata) throw new Error('Sürümlü anlam verisi gerekli.');
  required(data.metadata.snapshotId, 'snapshotId'); required(data.metadata.arabicSourceHash, 'Arapça kaynak özeti');
  if (ontologyData && data.metadata.arabicSourceHash !== ontologyData.metadata.arabicSourceHash) throw new Error('Anlam grafının Arapça kaynak sürümü uyuşmuyor.');
  if (ontologyData && data.metadata.ontologySnapshotId !== ontologyData.metadata.snapshotId) throw new Error('Anlam grafının koruduğu V3 sürümü uyuşmuyor.');
  const verses = indexed(corpus?.verses, 'ayetler'), families = indexed(data.families, 'aileler');
  const propositions = indexed(data.propositions, 'önermeler'), relations = indexed(data.relations, 'ilişkiler');
  const inventory = indexed(data.verseIndex, 'ayet envanteri', 'verseId');
  if (inventory.size !== verses.size || [...verses.keys()].some(id => !inventory.has(id))) throw new Error('Anlam envanteri bütün ayetleri tam bir kez içermelidir.');
  const versePropositions = new Map([...verses.keys()].map(id => [id, []]));
  const verseRelations = new Map([...verses.keys()].map(id => [id, []]));
  const adjacency = new Map([...propositions.keys()].map(id => [id, []]));
  const familyRelations = new Map([...families.keys()].map(id => [id, []]));
  const familyPropositions = new Map([...families.keys()].map(id => [id, []]));
  function anchor(evidence, verseId, label) {
    if (!evidence || evidence.verseId && evidence.verseId !== verseId || evidence.offsetUnit && evidence.offsetUnit !== 'utf16' || !validateArabicEvidence(evidence, verses.get(verseId))) throw new Error(`Anlam grafının özgün Arapça dayanağı eşleşmiyor: ${label}.`);
  }
  for (const family of families.values()) {
    required(family.titleTr, `${family.id}.titleTr`, 4); required(family.questionTr, `${family.id}.questionTr`, 10); required(family.summaryTr, `${family.id}.summaryTr`, 15);
    if (family.formalInference === true) throw new Error('Araştırma ailesi otomatik mantıksal çıkarım sınıfı olamaz.');
    for (const id of arr(family.mainVerseIds)) if (!verses.has(id)) throw new Error(`Araştırma ailesinin ayeti bilinmiyor: ${id}.`);
  }
  for (const proposition of propositions.values()) {
    if (!verses.has(proposition.verseId)) throw new Error(`Önerme ayeti bilinmiyor: ${proposition.id}.`);
    required(proposition.statementTr, `${proposition.id}.statementTr`, 12); required(proposition.scopeTr, `${proposition.id}.scopeTr`, 12);
    if (!proposition.predicate?.id || !proposition.predicate?.labelTr) throw new Error(`Önerme yüklemi eksik: ${proposition.id}.`);
    if (!proposition.speaker?.id || !proposition.speaker?.labelTr) throw new Error(`Önerme konuşmacısı eksik: ${proposition.id}.`);
    if (!['positive', 'negative', 'unmarked'].includes(proposition.polarity) || !text(proposition.modality)) throw new Error(`Önerme kutupluluğu veya kipi eksik: ${proposition.id}.`);
    if (proposition.expertReviewed === true || proposition.status && proposition.status !== 'editorial_semantic_draft') throw new Error('Editoryal önerme kaydı kendiliğinden ilmî onaya yükseltilemez.');
    for (const key of ['actor', 'patient', 'addressee']) if (proposition[key] && (!proposition[key].id || !proposition[key].labelTr)) throw new Error(`Önerme rolü eksik: ${proposition.id}/${key}.`);
    if (!arr(proposition.familyIds).length) throw new Error(`Önerme araştırma ailesi eksik: ${proposition.id}.`);
    for (const id of proposition.familyIds) { if (!families.has(id)) throw new Error(`Önerme ailesi bilinmiyor: ${id}.`); familyPropositions.get(id).push(proposition); }
    for (const id of arr(proposition.contextVerseIds)) if (!verses.has(id)) throw new Error(`Önerme bağlam ayeti bilinmiyor: ${id}.`);
    anchor(proposition.evidence, proposition.verseId, proposition.id);
    for (const kind of Object.keys(FACET_LABELS)) for (const facet of arr(proposition[kind])) {
      required(facet.labelTr, `${proposition.id}.${kind}`, 5);
      const verseId = facet.verseId || proposition.verseId;
      if (verseId !== proposition.verseId && !arr(proposition.contextVerseIds).includes(verseId)) throw new Error(`Önerme nitelik kanıtı belirtilmemiş bağlamdan geliyor: ${proposition.id}.`);
      anchor(facet.evidence, verseId, `${proposition.id}.${kind}`);
    }
    versePropositions.get(proposition.verseId).push(proposition);
  }
  const alignments = [], alignedSources = new Set();
  if (data.alignments !== undefined && !Array.isArray(data.alignments)) throw new Error('Editoryal önerme hizalamaları dizi olmalıdır.');
  const facetSpans = (proposition, kind) => JSON.stringify(arr(proposition[kind]).map(f => ({ labelTr: f.labelTr, verseId: f.verseId || proposition.verseId, start: f.evidence?.start, end: f.evidence?.end })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
  for (const alignment of arr(data.alignments)) {
    const target = propositions.get(alignment.to), source = alignment.sourceProposition;
    if (!target || !object(source) || source.id !== alignment.from || propositions.has(alignment.from) || alignedSources.has(alignment.from)) throw new Error('Editoryal önerme hizalamasının korunmuş uçları geçersiz.');
    if (alignment.status !== 'editorial_semantic_alignment' || alignment.automaticIdentityInference === true || source.expertReviewed === true) throw new Error('Önerme hizalaması açık editoryal kayıt gerektirir; otomatik kimlik eşitliği değildir.');
    required(alignment.reasonTr, 'alignment.reasonTr', 30);
    if (source.verseId !== target.verseId || source.polarity !== target.polarity || source.speaker?.id !== target.speaker?.id || source.evidence?.start !== target.evidence.start || source.evidence?.end !== target.evidence.end || source.evidence?.text !== target.evidence.text) throw new Error('Önerme hizalaması aynı ayet, Arapça ibare, kutupluluk ve konuşmacı gerektirir.');
    anchor(source.evidence, source.verseId, `alignment:${alignment.from}`);
    for (const kind of Object.keys(FACET_LABELS)) if (facetSpans(source, kind) !== facetSpans(target, kind)) throw new Error('Önerme hizalaması farklı kapsam niteliklerini silemez.');
    for (const key of ['familyIds', 'contextVerseIds', 'sourceUrls', 'interpretationNotesTr']) if (arr(source[key]).some(value => !arr(target[key]).includes(value))) throw new Error(`Önerme hizalaması eski ${key} kaydını korumalıdır.`);
    if (!target.scopeTr.includes(source.scopeTr) || !arr(target.alignedFromPropositionIds).includes(alignment.from) || !arr(target.alignmentReasonsTr).includes(alignment.reasonTr)) throw new Error('Önerme hizalaması eski kapsamı, kimliği ve gerekçeyi korumalıdır.');
    alignments.push(copy(alignment)); alignedSources.add(alignment.from);
  }
  for (const proposition of propositions.values()) for (const from of arr(proposition.alignedFromPropositionIds)) if (!alignments.some(a => a.from === from && a.to === proposition.id)) throw new Error('Önerme kimlik yönlendirmesinin açık editoryal kaydı bulunamadı.');
  const cleanRelations = new Map();
  for (const raw of relations.values()) {
    const fromId = raw.fromPropositionId || raw.from, toId = raw.toPropositionId || raw.to;
    const from = propositions.get(fromId), to = propositions.get(toId);
    if (!from || !to || from.verseId === to.verseId) throw new Error(`Anlam bağı iki farklı ayette kayıtlı önerme gerektirir: ${raw.id}.`);
    if (raw.fromVerseId && raw.fromVerseId !== from.verseId || raw.toVerseId && raw.toVerseId !== to.verseId) throw new Error(`Anlam bağının ayet uçları uyuşmuyor: ${raw.id}.`);
    if (!MEANING_TYPE_LABELS[raw.type]) throw new Error(`Desteklenmeyen anlam ilişki türü: ${raw.type}.`);
    for (const key of ['bridgeTr', 'contributionTr', 'differenceTr', 'scopeTr']) required(raw[key], `${raw.id}.${key}`, 15);
    if (new Set([raw.bridgeTr.trim(), raw.contributionTr.trim(), raw.differenceTr.trim()]).size < 3) throw new Error(`Anlam köprüsü, okuma kazancı ve fark ayrı açıklamalar gerektirir: ${raw.id}.`);
    const basis = raw.basis || raw.derivation?.basis || raw.derivation?.method || (typeof raw.derivation === 'string' ? raw.derivation : '');
    if (THIN_BASES.has(basis)) throw new Error(`Yüzey veya dil benzerliği tek başına anlam bağı oluşturamaz: ${raw.id}.`);
    if (raw.automaticLogicalInference === true || raw.expertReviewed === true) throw new Error('Anlam incelemesi otomatik hüküm veya ilmî onay gibi sunulamaz.');
    if (!families.has(raw.familyId) || !from.familyIds.includes(raw.familyId) || !to.familyIds.includes(raw.familyId)) throw new Error(`Anlam ilişkisinin ailesi iki önermede de bulunmalı: ${raw.id}.`);
    for (const evidence of arr(raw.evidence)) {
      if (![from.verseId, to.verseId].includes(evidence.verseId)) throw new Error(`Anlam bağının kanıt ucu uyuşmuyor: ${raw.id}.`);
      anchor(evidence, evidence.verseId, raw.id);
    }
    const sourceAttribution = checkedAttribution(raw, tafsirData, from.verseId, to.verseId);
    const relation = { ...raw, fromPropositionId: fromId, toPropositionId: toId, fromVerseId: from.verseId, toVerseId: to.verseId, sourceAttribution, status: sourceAttribution ? 'source_attributed' : 'editorial_semantic_draft', evidenceStatus: sourceAttribution ? 'source_attributed' : 'editorial_reasoned', automaticLogicalInference: false, expertReviewed: false };
    cleanRelations.set(relation.id, relation); adjacency.get(fromId).push(relation); adjacency.get(toId).push(relation);
    verseRelations.get(from.verseId).push(relation); verseRelations.get(to.verseId).push(relation); familyRelations.get(relation.familyId).push(relation);
  }
  for (const row of inventory.values()) {
    if (row.deepComplete === true || row.expertReviewed === true) throw new Error('Envanterde bulunmak tamamlanmış anlam incelemesi sayılamaz.');
    const actualProps = versePropositions.get(row.verseId).map(p => p.id).sort(), actualRelations = verseRelations.get(row.verseId).map(r => r.id).sort();
    if (JSON.stringify([...arr(row.propositionIds)].sort()) !== JSON.stringify(actualProps) || JSON.stringify([...arr(row.relationIds)].sort()) !== JSON.stringify(actualRelations)) throw new Error(`Anlam envanteri kayıtları eksik veya yanlış: ${row.verseId}.`);
  }
  for (const example of arr(data.negativePairs)) if (!verses.has(example.fromVerse) || !verses.has(example.toVerse) || example.fromVerse === example.toVerse) throw new Error('Anlam değerlendirme örneği ayetleri geçersiz.');
  const surahs = new Map(arr(corpus.surahs).map(row => [Number(row.id), row]));
  const sources = new Map(arr(corpus.sources).map(row => [row.id, row]));
  return { verses, surahs, sources, families, propositions, relations: cleanRelations, inventory, versePropositions, verseRelations, adjacency, familyRelations, familyPropositions, alignments };
}

function indexFor(corpus, data, ontologyData, tafsirData) {
  if (!object(data)) throw new Error('Anlam verisi gerekli.');
  let rows = cache.get(data); if (!rows) { rows = []; cache.set(data, rows); }
  const existing = rows.find(row => row.corpus === corpus && row.ontologyData === ontologyData && row.tafsirData === tafsirData);
  if (existing) return existing.index;
  const index = buildIndex(corpus, data, ontologyData, tafsirData); rows.push({ corpus, ontologyData, tafsirData, index }); return index;
}

export function createMeaningGraph(corpus, data, { ontologyData, tafsirData } = {}) {
  const index = indexFor(corpus, data, ontologyData, tafsirData), snapshotId = data.metadata.snapshotId;
  const verseLabel = id => { const verse = index.verses.get(id); return verse ? `${index.surahs.get(Number(verse.surah || id.split(':')[0]))?.name || id.split(':')[0]} ${verse.ayah || id.split(':')[1]}` : id; };
  function arabicPanel(evidence, labelTr, suffix = '') {
    const verseId = evidence.verseId, source = index.sources.get(evidence.sourceId || index.verses.get(verseId)?.arabicSourceId);
    return { id: `meaning-arabic:${verseId}:${evidence.start}:${evidence.end}:${suffix}`, kind: 'arabic', labelTr: `${verseLabel(verseId)} · ${labelTr}`, verseId, text: evidence.text, start: evidence.start, end: evidence.end, language: 'ar', sourceId: evidence.sourceId || source?.id || 'tanzil', sourceTitleTr: source?.title || 'Özgün Arapça Kur’an metni', sourceUrl: safeUrl(source?.url), evidenceRole: suffix || 'proposition' };
  }
  function propositionPanels(proposition) {
    const panels = [arabicPanel({ ...proposition.evidence, verseId: proposition.verseId }, 'Önermenin dayanağı', proposition.id)];
    for (const [kind, labelTr] of Object.entries(FACET_LABELS)) for (const [i, facet] of arr(proposition[kind]).entries()) panels.push(arabicPanel({ ...facet.evidence, verseId: facet.verseId || proposition.verseId }, `${labelTr}: ${facet.labelTr}`, `${proposition.id}:${kind}:${i}`));
    return panels;
  }
  function enrichedProposition(id) {
    const proposition = index.propositions.get(id); if (!proposition) return null;
    return { ...copy(proposition), verseLabelTr: verseLabel(proposition.verseId), modalityLabelTr: MODALITY_LABELS[proposition.modality] || proposition.modalityLabelTr || 'Bağlamı tanımlanan önerme', polarityLabelTr: proposition.polarity === 'negative' ? 'Dil bakımından olumsuz' : proposition.polarity === 'positive' ? 'Dil bakımından olumlu' : 'Kutupluluk ayrıca incelenmeli', sourceStatus: 'editorial_semantic_draft', expertReviewed: false, meaningSnapshotId: snapshotId, evidencePanels: propositionPanels(proposition) };
  }
  function family(id) {
    const row = index.families.get(id); if (!row) return null;
    const propositions = index.familyPropositions.get(id), relations = index.familyRelations.get(id);
    return { ...copy(row), verseIds: unique(propositions.map(p => p.verseId)).sort(byVerse), propositionIds: propositions.map(p => p.id), relationIds: relations.map(r => r.id), propositionCount: propositions.length, relationCount: relations.length, formalInference: false };
  }
  function connection(id, { focusVerseId, enteredPropositionId } = {}) {
    const relation = index.relations.get(id); if (!relation) return null;
    const from = enrichedProposition(relation.fromPropositionId), to = enrichedProposition(relation.toPropositionId);
    const target = focusVerseId === relation.toVerseId ? relation.fromVerseId : relation.toVerseId;
    const sourceAttribution = copy(relation.sourceAttribution), panels = [...from.evidencePanels, ...to.evidencePanels];
    if (sourceAttribution) panels.push({ id: `meaning-source:${id}`, kind: 'source', labelTr: 'Ayet çifti için tefsir atfı', sourceId: sourceAttribution.sourceId, sourceTitleTr: sourceAttribution.sourceTitleTr, sourceUrl: sourceAttribution.url, authors: sourceAttribution.authors, summaryTr: sourceAttribution.summaryTr || sourceAttribution.summary || relation.sourceSummaryTr || '', locator: sourceAttribution.locator, verificationLabelTr: sourceAttribution.attributionTr, formalUsulClaim: false });
    return { id: target, verse: index.verses.get(target), labelTr: verseLabel(target), relationId: relation.id, relationIds: [relation.id], layer: 'meaning', layerLabelTr: 'Anlam ilişkisi', type: relation.type, typeLabelTr: MEANING_TYPE_LABELS[relation.type], from: relation.fromVerseId, to: relation.toVerseId, direction: 'from_to', fromProposition: from, toProposition: to, sourceProposition: from, targetProposition: to, sourceStatementTr: from.statementTr, targetStatementTr: to.statementTr, whyTr: relation.bridgeTr, bridgeTr: relation.bridgeTr, contributionTr: relation.contributionTr, differenceTr: relation.differenceTr, scopeTr: relation.scopeTr, scopeNoteTr: relation.scopeTr, familyId: relation.familyId, familyTitleTr: index.families.get(relation.familyId).titleTr, questionTr: index.families.get(relation.familyId).questionTr, evidencePanels: panels, evidenceLevel: 'semantic', status: relation.status, statusLabelTr: sourceAttribution ? 'Kaynakta atfı var · anlam modeli editoryal' : 'Gerekçeli editoryal anlam taslağı', sourceAttribution, sourceEvidence: sourceAttribution, interpretiveDisagreement: copy(sourceAttribution?.interpretiveDisagreement || relation.interpretiveDisagreement), sourceUrls: copy(relation.sourceUrls || []), meaningSnapshotId: snapshotId, rankReasonsTr: ['İki sınırlı önerme ve somut okuma kazancı', ...(sourceAttribution ? ['Denetlenmiş ayet çifti atfı'] : [])], expertReviewed: false, formalUsulClaim: false, automaticLogicalInference: false, traversal: enteredPropositionId === relation.toPropositionId ? 'reverse' : 'forward', endpoints: { from: { verse: index.verses.get(from.verseId), labelTr: verseLabel(from.verseId), proposition: from, evidencePanels: from.evidencePanels }, to: { verse: index.verses.get(to.verseId), labelTr: verseLabel(to.verseId), proposition: to, evidencePanels: to.evidencePanels } } };
  }
  function relatedVerses(id, { limit = 6, familyId } = {}) {
    const rows = (index.verseRelations.get(id) || []).filter(r => !familyId || r.familyId === familyId);
    const grouped = new Map();
    for (const relation of rows) {
      const target = relation.fromVerseId === id ? relation.toVerseId : relation.fromVerseId;
      if (!grouped.has(target)) grouped.set(target, []); grouped.get(target).push(relation);
    }
    const result = [...grouped].map(([target, relations]) => {
      relations.sort((a, b) => Number(Boolean(b.sourceAttribution)) - Number(Boolean(a.sourceAttribution)));
      const card = connection(relations[0].id, { focusVerseId: id }); card.relationIds = relations.map(r => r.id); return card;
    });
    return result.sort((a, b) => Number(Boolean(b.sourceAttribution)) - Number(Boolean(a.sourceAttribution))).slice(0, limitOf(limit));
  }
  function inspectVerse(id) {
    if (!index.verses.has(id)) return null;
    const propositions = index.versePropositions.get(id).map(p => enrichedProposition(p.id));
    const connections = index.verseRelations.get(id).map(r => connection(r.id, { focusVerseId: id }));
    const families = unique(propositions.flatMap(p => p.familyIds)).map(family);
    const coverageTr = !propositions.length ? 'Bu ayetin ayrıntılı anlam önermeleri henüz hazırlanmadı.' : !connections.length ? `${propositions.length} sınırlı önerme hazır; ayetler arası gerekçeli anlam bağı henüz kurulmadı.` : `${propositions.length} sınırlı önerme ve ${connections.length} gerekçeli anlam bağı hazır.`;
    return { verseId: id, propositions, connections, families, questionsTr: families.map(f => f.questionTr), coverageTr, covered: propositions.length > 0, connected: connections.length > 0, deepReviewed: false, complete: false, meaningSnapshotId: snapshotId };
  }
  function search(query = '', { limit = 8 } = {}) {
    const q = fold(query).trim(), terms = unique(q.split(/[^\p{L}\p{N}_]+/u).filter(term => term.length > 1 && !STOPWORDS.has(term)));
    if (q && !terms.length) return [];
    const matches = [];
    for (const row of index.families.values()) {
      const title = fold(row.titleTr), searchText = fold(`${row.titleTr} ${row.questionTr} ${row.summaryTr} ${arr(row.searchTermsTr).join(' ')}`);
      const words = searchText.split(/[^\p{L}\p{N}_]+/u);
      const matchedTermsTr = terms.filter(term => words.some(word => word === term || word.length >= 4 && (term.startsWith(word) || word.startsWith(term))));
      const score = row.id === query ? 100 : title === q ? 40 : title.includes(q) && q ? 20 : matchedTermsTr.reduce((n, term) => n + (title.includes(term) ? 5 : 1), 0);
      if (!q || score > 0) matches.push({ ...family(row.id), matchedTermsTr, score });
    }
    return matches.sort((a, b) => b.score - a.score || b.relationCount - a.relationCount).slice(0, limitOf(limit, 8)).map(({ score, ...row }) => row);
  }
  function routes(queryOrFamilyId = '', { startVerseId, maxHops = 2, limit = 3 } = {}) {
    if (startVerseId && !index.verses.has(startVerseId)) return [];
    const familyRows = index.families.has(queryOrFamilyId) ? [family(queryOrFamilyId)] : queryOrFamilyId ? search(queryOrFamilyId, { limit: 3 }) : startVerseId ? inspectVerse(startVerseId).families : search('', { limit: 3 });
    const hopLimit = Math.min(2, limitOf(maxHops, 2, 2)), results = [], seen = new Set();
    for (const currentFamily of familyRows) {
      const sourceProps = index.familyPropositions.get(currentFamily.id);
      const connectedProps = sourceProps.filter(p => index.adjacency.get(p.id).some(r => r.familyId === currentFamily.id));
      const orderedStarts = [...connectedProps].sort((a, b) => {
        const aRank = currentFamily.mainVerseIds?.indexOf(a.verseId), bRank = currentFamily.mainVerseIds?.indexOf(b.verseId);
        return (aRank < 0 || aRank === undefined ? 10000 : aRank) - (bRank < 0 || bRank === undefined ? 10000 : bRank);
      });
      const distinctVerseStarts = [], representedVerses = new Set();
      for (const proposition of orderedStarts) if (!representedVerses.has(proposition.verseId)) { representedVerses.add(proposition.verseId); distinctVerseStarts.push(proposition); }
      // Scan every bounded proposition component in this family before choosing
      // display results. A start-node quota can hide a separate reasoned route.
      const startProps = startVerseId ? connectedProps.filter(p => p.verseId === startVerseId) : [...distinctVerseStarts, ...orderedStarts.filter(p => !distinctVerseStarts.includes(p))];
      for (const start of startProps) {
        const queue = [{ propositionIds: [start.id], relationIds: [], traversals: [] }];
        while (queue.length) {
          const path = queue.shift(), last = path.propositionIds.at(-1);
          if (path.relationIds.length) {
            const forwardKey = path.relationIds.join('|'), reverseKey = [...path.relationIds].reverse().join('|'), key = [forwardKey, reverseKey].sort()[0];
            if (!seen.has(key)) {
              seen.add(key);
              const props = path.propositionIds.map(enrichedProposition), steps = path.relationIds.map((id, i) => connection(id, { focusVerseId: props[i].verseId, enteredPropositionId: props[i].id }));
              results.push({ id: `meaning-route:${currentFamily.id}:${path.relationIds.join('~')}`, familyId: currentFamily.id, titleTr: currentFamily.titleTr, questionTr: currentFamily.questionTr, verseIds: props.map(p => p.verseId), propositions: props, steps, hopCount: steps.length, noticeTr: 'Bu rota ayrı gerekçeli bağlantıları birlikte inceletir. Son uçlar arasında yeni bağ, mantıksal sonuç veya fıkhî hüküm üretmez.', inferredConclusion: null, automaticLogicalInference: false, meaningSnapshotId: snapshotId });
            }
          }
          if (path.relationIds.length >= hopLimit) continue;
          const visitedVerses = new Set(path.propositionIds.map(id => index.propositions.get(id).verseId));
          for (const relation of index.adjacency.get(last)) {
            if (relation.familyId !== currentFamily.id || path.relationIds.includes(relation.id)) continue;
            const next = relation.fromPropositionId === last ? relation.toPropositionId : relation.fromPropositionId;
            if (visitedVerses.has(index.propositions.get(next).verseId)) continue;
            queue.push({ propositionIds: [...path.propositionIds, next], relationIds: [...path.relationIds, relation.id] });
          }
        }
      }
    }
    const ordered = results.sort((a, b) => b.hopCount - a.hopCount || Number(b.steps.some(s => s.sourceAttribution)) - Number(a.steps.some(s => s.sourceAttribution)));
    const selected = [], selectedRelations = [], count = limitOf(limit, 3, 20);
    for (const route of ordered) {
      const relationIds = route.steps.map(step => step.relationId);
      if (selectedRelations.some(ids => relationIds.every(id => ids.has(id)))) continue;
      selected.push(route); selectedRelations.push(new Set(relationIds));
      if (selected.length >= count) break;
    }
    return selected;
  }
  function coverage() {
    return [...index.verses.keys()].map(id => ({ verseId: id, propositionCount: index.versePropositions.get(id).length, relationCount: index.verseRelations.get(id).length, familyIds: unique(index.versePropositions.get(id).flatMap(p => p.familyIds)), covered: index.versePropositions.get(id).length > 0, connected: index.verseRelations.get(id).length > 0, deepComplete: false }));
  }
  const coverageRows = coverage();
  const statistics = { snapshotId, version: data.metadata.version, arabicSourceHash: data.metadata.arabicSourceHash, ontologySnapshotId: data.metadata.ontologySnapshotId, verseInventory: index.verses.size, deepPropositions: index.propositions.size, deepRelations: index.relations.size, deepCoveredVerses: coverageRows.filter(r => r.covered).length, versesWithMeaningRelations: coverageRows.filter(r => r.connected).length, meaningPairs: new Set([...index.relations.values()].map(r => pair(r.fromVerseId, r.toVerseId))).size, families: index.families.size, sourceAttributedRelations: [...index.relations.values()].filter(r => r.sourceAttribution).length, editorialRelations: [...index.relations.values()].filter(r => !r.sourceAttribution).length, explicitPropositionAlignments: index.alignments.length, scholarlyCompletedVerses: 0, automaticLogicalInference: false };

  function exportTurtle({ verseIds } = {}) {
    if (verseIds !== undefined && (!Array.isArray(verseIds) || verseIds.some(id => !index.verses.has(id)))) throw new Error('Anlam RDF ihracı için geçerli ayet kimlikleri gerekli.');
    const selected = new Set(verseIds || index.verses.keys());
    const base = (safeUrl(ontologyData?.metadata?.namespace) || 'https://ayet-atlasi-ugur.suredegu16384.chatgpt.site/ontology/').replace(/\/?$/, '/');
    const iri = (kind, id) => `<${base}${kind}/${encodeURIComponent(id)}>`;
    const propositionIri = id => iri('meaning-proposition', `${snapshotId}:${id}`);
    const relationIri = id => iri('meaning-relation', `${snapshotId}:${id}`);
    const literal = (value, language) => JSON.stringify(typeof value === 'string' ? value : JSON.stringify(value)) + (language ? `@${language}` : '');
    const snapshot = iri('snapshot', snapshotId), lines = [`@prefix aa: <${base}> .\n@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n@prefix prov: <http://www.w3.org/ns/prov#> .\n`];
    const emit = (id, properties) => lines.push(`${id}\n  ${properties.map(([p, o]) => `${p} ${o}`).join(' ;\n  ')} .\n`);
    const evidenceSeen = new Set(), sourceSeen = new Set();
    function sourceResource(sourceId) {
      const source = index.sources.get(sourceId), id = iri('source', sourceId);
      if (!sourceSeen.has(sourceId)) {
        sourceSeen.add(sourceId);
        const properties = [['a', 'aa:Source'], ['aa:sourceId', literal(sourceId)]];
        if (source?.title) properties.push(['rdfs:label', literal(source.title)]);
        if (source?.version) properties.push(['aa:version', literal(source.version)]);
        if (source?.license) properties.push(['aa:license', literal(source.license)]);
        if (source?.notice) properties.push(['aa:rightsNotice', literal(source.notice)]);
        if (safeUrl(source?.url)) properties.push(['rdfs:seeAlso', `<${safeUrl(source.url)}>`]);
        if (safeUrl(source?.licenseUrl)) properties.push(['aa:licenseUrl', `<${safeUrl(source.licenseUrl)}>`]);
        emit(id, properties);
      }
      return id;
    }
    function evidence(e, verseId) {
      const key = `${snapshotId}:${verseId}:${e.start}:${e.end}`, id = iri('meaning-evidence', key);
      if (!evidenceSeen.has(key)) {
        evidenceSeen.add(key);
        const sourceId = e.sourceId || index.verses.get(verseId)?.arabicSourceId || 'tanzil';
        emit(id, [['a', 'aa:ArabicEvidence'], ['aa:inVerse', iri('verse', verseId)], ['aa:arabicEvidence', literal(e.text, 'ar')], ['aa:startUtf16', String(e.start)], ['aa:endUtf16', String(e.end)], ['aa:offsetUnit', literal('utf16')], ['aa:sourceId', literal(sourceId)], ['prov:wasDerivedFrom', sourceResource(sourceId)], ['prov:wasDerivedFrom', snapshot]]);
      }
      return id;
    }
    emit(snapshot, [['a', 'aa:MeaningSnapshot'], ['aa:version', literal(data.metadata.version || snapshotId)], ['aa:contentHash', literal(data.metadata.contentHash || '')], ['aa:arabicSourceHash', literal(data.metadata.arabicSourceHash)], ['aa:analysisInput', literal('original_arabic')], ['aa:compatibleOntologySnapshot', iri('snapshot', data.metadata.ontologySnapshotId)], ['aa:methodNoteTr', literal(MEANING_METHOD_NOTE_TR, 'tr')], ['aa:expertReviewed', 'false'], ['aa:automaticLogicalInference', 'false']]);
    const included = [...index.propositions.values()].filter(p => selected.has(p.verseId)), usedFamilies = new Set();
    for (const proposition of included) {
      const id = propositionIri(proposition.id), properties = [['a', 'aa:MeaningProposition'], ['aa:stableId', literal(proposition.id)], ['aa:inVerse', iri('verse', proposition.verseId)], ['aa:statementTr', literal(proposition.statementTr, 'tr')], ['aa:scopeTr', literal(proposition.scopeTr, 'tr')], ['aa:sourceStatus', literal('editorial_semantic_draft')], ['aa:polarity', literal(proposition.polarity)], ['aa:modality', literal(proposition.modality)], ['aa:expertReviewed', 'false'], ['aa:evidence', evidence(proposition.evidence, proposition.verseId)], ['prov:wasDerivedFrom', snapshot]];
      for (const familyId of proposition.familyIds) { usedFamilies.add(familyId); properties.push(['aa:researchFamily', iri('meaning-family', `${snapshotId}:${familyId}`)]); }
      for (const contextId of arr(proposition.contextVerseIds)) properties.push(['aa:contextVerse', iri('verse', contextId)]);
      for (const key of ['actor', 'predicate', 'patient', 'speaker', 'addressee']) {
        const role = proposition[key]; if (!role) continue;
        const roleIri = iri('meaning-role', `${snapshotId}:${proposition.id}:${key}`), roleProperties = [['a', 'aa:PropositionRole'], ['aa:roleType', literal(key)], ['aa:roleConceptId', literal(role.id)], ['rdfs:label', literal(role.labelTr, 'tr')], ['aa:resolution', literal(role.resolution || (key === 'predicate' ? 'editorial_predicate' : 'unspecified'))]];
        if (role.resolutionNoteTr) roleProperties.push(['aa:resolutionNoteTr', literal(role.resolutionNoteTr, 'tr')]);
        for (const contextId of arr(role.resolutionContextVerseIds)) roleProperties.push(['aa:resolutionContextVerse', iri('verse', contextId)]);
        emit(roleIri, roleProperties); properties.push(['aa:role', roleIri]);
      }
      for (const [kind, title] of Object.entries(FACET_LABELS)) for (const [i, facet] of arr(proposition[kind]).entries()) {
        const facetId = iri('meaning-facet', `${snapshotId}:${proposition.id}:${kind}:${i}`), verseId = facet.verseId || proposition.verseId;
        emit(facetId, [['a', 'aa:ScopeQualifier'], ['aa:scopeKind', literal(kind)], ['rdfs:label', literal(facet.labelTr, 'tr')], ['aa:inVerse', iri('verse', verseId)], ['aa:evidence', evidence(facet.evidence, verseId)], ['prov:wasDerivedFrom', snapshot]]); properties.push([`aa:${kind}`, facetId]);
      }
      for (const note of arr(proposition.interpretationNotesTr)) properties.push(['aa:interpretationNoteTr', literal(note, 'tr')]);
      for (const url of arr(proposition.sourceUrls).map(safeUrl).filter(Boolean)) properties.push(['aa:referenceUrl', `<${url}>`]);
      for (const oldId of arr(proposition.alignedFromPropositionIds)) properties.push(['aa:alignedFromPropositionId', literal(oldId)]);
      for (const reason of arr(proposition.alignmentReasonsTr)) properties.push(['aa:alignmentReasonTr', literal(reason, 'tr')]);
      emit(id, properties);
    }
    for (const alignment of index.alignments) {
      const target = index.propositions.get(alignment.to);
      if (!selected.has(target.verseId)) continue;
      emit(iri('meaning-alignment', `${snapshotId}:${alignment.from}:${alignment.to}`), [['a', 'aa:EditorialPropositionAlignment'], ['aa:fromStableId', literal(alignment.from)], ['aa:toProposition', propositionIri(alignment.to)], ['aa:sourceStatus', literal(alignment.status)], ['aa:reasonTr', literal(alignment.reasonTr, 'tr')], ['aa:canonicalBeforeHash', literal(alignment.canonicalBeforeHash || '')], ['aa:sourcePackId', literal(alignment.sourcePackId || '')], ['aa:originalPropositionJson', literal(alignment.sourceProposition)], ['aa:evidence', evidence(alignment.sourceProposition.evidence, target.verseId)], ['aa:automaticIdentityInference', 'false'], ['prov:wasDerivedFrom', snapshot]]);
    }
    for (const relation of index.relations.values()) {
      if (!selected.has(relation.fromVerseId) || !selected.has(relation.toVerseId)) continue;
      const properties = [['a', 'aa:MeaningRelation'], ['aa:stableId', literal(relation.id)], ['aa:fromProposition', propositionIri(relation.fromPropositionId)], ['aa:toProposition', propositionIri(relation.toPropositionId)], ['aa:from', iri('verse', relation.fromVerseId)], ['aa:to', iri('verse', relation.toVerseId)], ['aa:direction', literal('from_to')], ['aa:relationType', literal(relation.type)], ['aa:bridgeTr', literal(relation.bridgeTr, 'tr')], ['aa:contributionTr', literal(relation.contributionTr, 'tr')], ['aa:differenceTr', literal(relation.differenceTr, 'tr')], ['aa:scopeTr', literal(relation.scopeTr, 'tr')], ['aa:sourceStatus', literal(relation.status)], ['aa:expertReviewed', 'false'], ['aa:automaticLogicalInference', 'false'], ['aa:researchFamily', iri('meaning-family', `${snapshotId}:${relation.familyId}`)], ['prov:wasDerivedFrom', snapshot]];
      if (relation.sourceAttribution) {
        const a = relation.sourceAttribution;
        properties.push(['aa:sourceId', literal(a.sourceId)], ['aa:sourceDocumentId', literal(a.documentId)], ['aa:sourceVerification', literal(a.verification)], ['aa:attributionScope', literal(a.attributionScope)], ['aa:editorialClassification', 'true'], ['aa:sourceSupportsFormalType', 'false'], ['rdfs:seeAlso', `<${a.url}>`]);
        if (a.relationId) properties.push(['aa:sourceRelationId', literal(a.relationId)]);
        if (a.referenceType) properties.push(['aa:sourceReferenceType', literal(a.referenceType)]);
        if (a.summaryTr || a.summary) properties.push(['aa:sourceSummaryTr', literal(a.summaryTr || a.summary, 'tr')]);
        properties.push(['aa:attributionNoteTr', literal(a.attributionTr, 'tr')]);
        if (a.interpretiveDisagreement?.present) properties.push(['aa:hasInterpretiveDisagreement', 'true'], ['aa:interpretiveDisagreementTr', literal(a.interpretiveDisagreement.summaryTr, 'tr')]);
      }
      emit(relationIri(relation.id), properties);
    }
    for (const familyId of usedFamilies) {
      const f = index.families.get(familyId);
      emit(iri('meaning-family', `${snapshotId}:${familyId}`), [['a', 'aa:ResearchFamily'], ['rdfs:label', literal(f.titleTr, 'tr')], ['aa:questionTr', literal(f.questionTr, 'tr')], ['aa:summaryTr', literal(f.summaryTr, 'tr')], ['aa:formalInference', 'false'], ['prov:wasDerivedFrom', snapshot]]);
    }
    return lines.join('\n');
  }
  return { metadata: copy(data.metadata), methodNoteTr: MEANING_METHOD_NOTE_TR, types: MEANING_TYPE_LABELS, proposition: enrichedProposition, relation: connection, explainRelation: connection, relatedVerses, inspectVerse, family, search, routes, summary: id => (index.versePropositions.get(id) || []).slice(0, 2).map(p => p.statementTr).join(' '), coverage: () => copy(coverageRows), stats: () => copy(statistics), exportTurtle };
}
