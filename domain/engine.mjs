/**
 * Âyet Atlası — deterministic, browser-independent research graph.
 * Original source text is never normalized in-place. Search normalization and
 * candidate relationships are separate derived indexes, not religious claims.
 */

const TURKISH_FOLD = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
const SEARCH_STOP = new Set(('ve veya ile bir bu su o da de ki icin gibi daha en her hep hem ise ama fakat ancak olarak olan olur olmak oldu olmadi nasil neden nedir ne hangi kim kac mi mu mıdır midir bana bize anlat acikla aciklama goster bul getir ver ayet ayetler ayetleri ayette ayetin ayetlerle sure suresi surede kuran kur an kerim hakkinda konusunda ilgili arasinda iliski iliskisi').split(' '));
const GRAPH_STOP = new Set([...SEARCH_STOP, ...('allah allahin allaha rab rabbi rabbim rabbin rabbiniz rabbimiz rabbine rablerine dedi der deki diye onun onlar onlara onlari onlarin sizin siz size sizi biz bizi bizim bize sen sana seni benim ben buna bunlar bunlari bunlara bunlarin kendi kendileri kendine birsey hic cok az sonra once simdi olsun olacak olanlar eder edin ettik etti edilen edilir ey eger kadar uzerine icinde katinda boyle iste bizden sizden ondan yerde sizleri kendilerine var yok degil sana ona هل في من إلى الى على عن ان إن انا إنا أن وما ما لا لم لن الذين الذي التي هذا ذلك تلك هذه هم هن هو هي نحن أنتم لكم له بها به بما والله الله بسم الرحمن الرحيم يا ايها أيها كل كان كانوا قال وقال قل قد اذ إذا فيه فيها عليهم لهم ولا فلا ثم هو به الَّذِينَ').split(' ').map(normalizeText)]);
const ANALYTIC_STOP = new Set(('iman eden edenler imanlarina gelip gecmis hakkiyla suphe yaptiklariniz yaptiklarinizdan haberdardir bilendir esirgeyendir esirgeyen bagislayan lutfu genis herseyi onlardir olanlar vardir elbette yaninda dogru yola umulur korunursunuz yine cunku olacak olursunuz etmek etmez etsin yapılan yapilan yaptiklarini yaptiginiz yaptigi ثم فان وان انما اولئك ءامنوا امنوا يايها ولقد ولئن انهم انكم كنا لنا مع لعل لعلكم الذين والذين عليكم منهم عليكم ذلك الذي عليم حكيم غفور رحيم والله وهم وهو انه وانهم انهم قبلكم منكم الغفور الرحيم العليم الحكيم خبيرا خبير تعلمون تعملون وسع يشاء').split(' ').map(normalizeText));
const SUFFIXES = ['larindan', 'lerinden', 'larinin', 'lerinin', 'larina', 'lerine', 'larimi', 'lerimi', 'larini', 'lerini', 'lardan', 'lerden', 'larin', 'lerin', 'daki', 'deki', 'dan', 'den', 'lar', 'ler', 'nin', 'nun', 'nın', 'nün', 'ini', 'unu', 'imiz', 'iniz'];
const STEM_EXCEPTIONS = new Map([
  ['zulum', 'zulm'], ['zulmu', 'zulm'], ['zulme', 'zulm'], ['zulmun', 'zulm'],
  ['sabir', 'sabr'], ['sabri', 'sabr'], ['sabra', 'sabr'], ['sabrin', 'sabr'],
  ['hakka', 'hak'], ['hakki', 'hak'], ['hakkin', 'hak'],
]);
const SEARCH_EXPANSIONS = {
  adalet: ['adalet', 'adil', 'adaletli'],
  sabir: ['sabir', 'sabr', 'sabret', 'sabreden', 'sabredin'],
  merhamet: ['merhamet', 'rahmet', 'merhametli'],
  rahmet: ['rahmet', 'merhamet'],
  zulum: ['zulum', 'zulm', 'zalim', 'zulmet'],
  dua: ['dua', 'yakar', 'yalvar'],
  infak: ['infak', 'harcayin', 'harcayan', 'sadaka'],
  bilgi: ['bilgi', 'ilim', 'bilmek'],
  tevhit: ['tevhid', 'tevhit', 'birligi'],
};
const SEARCH_TOPICS = [
  {
    title: 'Örtünme ve tesettür',
    terms: ['örtünme', 'örtünmek', 'örtünmesi', 'tesettür', 'başörtüsü', 'baş örtüsü', 'başını örtmek', 'kadınların örtünmesi', 'örtünme ve tesettür', 'dış örtü', 'cilbab', 'cilbâb'],
    passages: [
      ['24:31', 'Başörtüsünün yaka üzerine örtülmesi ve ziynetin gösterilmesi aynı ayette ele alınır.'],
      ['33:59', 'Dış örtü ifadesi ve tanınma, incitilmeme bağlamı.'],
      ['24:60', 'Evlenme ümidi kalmamış yaşlı kadınların üstlüklerine ilişkin ifade ve şartı.'],
      ['24:30', 'Önceki ayette erkeklerin bakış ve iffetine ilişkin yakın bağlam.'],
    ],
  },
  {
    title: 'Kalbin örtülmesi',
    terms: ['kalbin örtüsü', 'kalplerin örtüsü', 'kalbin örtülmesi', 'kalbe perde', 'kalplerin mühürlenmesi', 'kalp mührü'],
    passages: [
      ['6:25', 'Anlamayı engelleyen kalp örtüsü ve işitme ifadesi.'],
      ['17:46', 'Kur’an okunurken kalplerin üzerindeki örtü ve kulaklardaki ağırlık.'],
      ['41:5', 'Muhatapların kalplerini örtülü diye nitelemesi.'],
      ['2:7', 'Kalp ve işitme için mühür, gözler için perde ifadesi.'],
    ],
  },
  {
    title: 'Abdest ve teyemmüm',
    terms: ['abdest', 'namaz abdesti', 'boy abdesti', 'gusül', 'gusul', 'teyemmüm', 'abdest ve teyemmüm'],
    passages: [
      ['5:6', 'Namaza hazırlık, yıkanma ve su bulunamadığında teyemmüm.'],
      ['4:43', 'Namaza yaklaşma ve su bulunamadığında teyemmümün bağlamı.'],
    ],
  },
  {
    title: 'Oruç',
    terms: ['oruç', 'oruç tutmak', 'ramazan orucu', 'oruç ayetleri', 'imsak oruç'],
    passages: [
      ['2:183', 'Oruç yükümlülüğü ve ayette belirtilen amacı.'],
      ['2:184', 'Sayılı günler, hastalık, yolculuk ve fidye bağlamı.'],
      ['2:185', 'Ramazan ayı ve kolaylık vurgusu.'],
      ['2:187', 'Oruç gecesi ve günün başlangıç ve bitiş sınırları.'],
    ],
  },
  {
    title: 'Faiz ve borç',
    terms: ['faiz', 'ribâ', 'faiz yasağı', 'faiz ve borç', 'faiz haram'],
    passages: [
      ['2:275', 'Alışveriş ile faiz arasında ayette kurulan ayrım.'],
      ['2:278', 'Faizden geri kalanın terk edilmesi çağrısı.'],
      ['2:279', 'Ana para ve haksızlık etmeme ifadesi.'],
      ['2:280', 'Darlık içindeki borçluya süre tanınması.'],
      ['3:130', 'Kat kat artırılmış faiz ifadesinin geçtiği ayet.'],
    ],
  },
  {
    title: 'İstişare ve danışma',
    terms: ['istişare', 'müşavere', 'danışma', 'istişare ve danışma'],
    passages: [
      ['42:38', 'Ortak işlerin danışma ile yürütülmesi.'],
      ['3:159', 'Danışmanın karar ve Allah’a güvenme ile birlikte anılması.'],
    ],
  },
];

function asText(value) { return typeof value === 'string' ? value : value == null ? '' : String(value); }
const unique = values => [...new Set(values)];
const clamp = (value, fallback, max) => Number.isFinite(Number(value)) ? Math.max(1, Math.min(max, Math.floor(Number(value)))) : fallback;
const edgeKey = (a, b) => [a, b].sort().join('|');
const isVerseId = value => /^\d{1,3}:\d{1,3}$/.test(asText(value));
const trusted = edge => edge.status === 'source_attributed' || edge.status === 'reviewed';
const httpUrl = value => { try { const u = new URL(asText(value)); return ['http:', 'https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };

export function normalizeText(value) {
  return asText(value).toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, c => TURKISH_FOLD[c])
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
    .replace(/[‘’ʿʾʼ'`]/g, '').replace(/\s+/g, ' ').trim();
}

function stem(term) {
  if (STEM_EXCEPTIONS.has(term)) return STEM_EXCEPTIONS.get(term);
  if (!/^[a-z]+$/.test(term)) return term;
  for (const suffix of SUFFIXES) {
    if (term.endsWith(suffix) && term.length - suffix.length >= 4) return term.slice(0, -suffix.length);
  }
  return term;
}

export function tokenize(value, { graph = false, keepStopWords = false } = {}) {
  const words = normalizeText(value).match(/[\p{L}\p{N}]+/gu) || [];
  const stops = graph ? GRAPH_STOP : SEARCH_STOP;
  return unique(words.filter(word => word.length >= 2 && (keepStopWords || !stops.has(word))).map(stem).filter(word => keepStopWords || !graph || (!stops.has(word) && !ANALYTIC_STOP.has(word))));
}

const topicsByQuery = new Map(SEARCH_TOPICS.flatMap(topic => topic.terms.map(term => [tokenize(term).join(' '), topic])));
const topicQueryFillers = new Set(['kuranda','konusu','var','seyler','delili','delil']);

function cleanEvidence(value = {}, fallback = {}) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    sourceId: asText(source.sourceId || fallback.sourceId),
    url: httpUrl(source.url || fallback.url),
    locator: asText(source.locator || fallback.locator),
    summary: asText(source.summary || fallback.summary),
    ...(source.quote ? { quote: asText(source.quote) } : {}),
    ...Object.fromEntries(['documentId', 'sourceRange', 'targetRange', 'referenceScope', 'scopeNote', 'verification', 'retrievedAt', 'method', 'language', 'originalPhrase', 'normalizedPhrase', 'wordCount', 'sharedWords'].filter(key => source[key] !== undefined).map(key => [key, source[key]])),
  };
}

function safeRelation(edge, index) {
  edge = edge && typeof edge === 'object' && !Array.isArray(edge) ? edge : {};
  const evidence = cleanEvidence(edge.evidence, edge);
  const requestedStatus = edge.status || 'candidate';
  // Imported assertions without provenance cannot become verified evidence.
  const personal = edge.type === 'personal' || evidence.sourceId === 'personal-notebook';
  const status = !personal && ['source_attributed', 'reviewed'].includes(requestedStatus) && (evidence.sourceId || evidence.url)
    ? requestedStatus : 'candidate';
  return {
    ...edge,
    id: asText(edge.id || `relation-${index}`),
    from: asText(edge.from), to: asText(edge.to),
    type: asText(edge.type || 'theme'), label: asText(edge.label || 'İlişki'),
    status, evidence,
  };
}

/** Labels describe the kind of evidence, not a probability of religious truth. */
function describeRelation(edge) {
  const isHadith = !isVerseId(edge.from) || !isVerseId(edge.to);
  const personal = edge.type === 'personal' || edge.evidence?.sourceId === 'personal-notebook';
  const family = personal ? 'personal' : isHadith ? 'hadith' : trusted(edge) ? 'tafsir' : 'analytic';
  const analysisKind = personal ? 'personal' : trusted(edge) ? null
    : ['phrase', 'expression', 'text_repetition'].includes(edge.type) ? 'phrase'
      : ['sequence', 'context', 'adjacent'].includes(edge.type) ? 'sequence'
        : edge.type === 'lexical' ? 'lexical' : 'theme';
  const evidenceType = personal ? 'personal_note' : trusted(edge) ? 'source_citation'
    : analysisKind === 'phrase' ? 'text_pattern' : analysisKind === 'sequence' ? 'sequence_position'
      : analysisKind === 'lexical' ? 'text_overlap' : 'editorial_comparison';
  const evidenceLabel = {
    source_citation: 'Kaynakta açık atıf', editorial_comparison: 'Tematik inceleme',
    text_pattern: 'Ortak ifade', text_overlap: 'Ayırt edici sözcükler',
    sequence_position: 'Bağlam komşuluğu', personal_note: 'Kişisel çalışma',
  }[evidenceType];
  const scopeNote = {
    source_citation: 'Kaynakta kurulan atıf gösterilir. Bu, ayetlerin bütün anlam veya hükümlerinin aynı olduğu iddiası değildir.',
    editorial_comparison: 'Editoryal araştırma önerisidir. Ortak konu, farklı bağlamların aynı hükmü taşıdığını göstermez.',
    text_pattern: 'Sözel örüntü eşleşmesi gösterilir; tek başına anlam, hüküm veya tarihsel bağlam eşitliği değildir.',
    text_overlap: 'Metinsel yakınlık inceleme için önerilir. Aynı konunun işlendiği ayrıca değerlendirilmelidir.',
    sequence_position: 'Ayetlerin metindeki sırası gösterilir. Ardışıklık tek başına tefsir ilişkisi sayılmaz.',
    personal_note: 'Kullanıcının araştırma ilişkisidir; yayımlanmış kaynak atfı veya uzman onayı değildir.',
  }[evidenceType];
  return { ...edge, family, analysisKind, evidenceType, evidenceLabel,
    conclusionStrength: evidenceType, scopeNote: edge.scopeNote || edge.evidence?.scopeNote || scopeNote };
}

function analysisOptions(options = {}) {
  return { perspective: ['tafsir', 'analytic'].includes(options.perspective) ? options.perspective : 'all',
    analysisKind: ['theme', 'phrase', 'lexical', 'sequence', 'personal'].includes(options.analysisKind) ? options.analysisKind : 'all',
    includeContext: options.includeContext === undefined ? options.analysisKind === 'sequence' : options.includeContext === true,
    includeAutomatic: options.includeAutomatic !== false };
}
function matchesPerspective(edge, options) {
  if (options.perspective === 'tafsir' && !(trusted(edge) && ['tafsir', 'hadith'].includes(edge.family))) return false;
  if (options.perspective === 'analytic' && trusted(edge)) return false;
  if (options.analysisKind !== 'all' && edge.analysisKind !== options.analysisKind) return false;
  return true;
}
function matchesNodeMode(edge, mode = 'all') {
  const fromVerse = isVerseId(edge.from), toVerse = isVerseId(edge.to);
  if (mode === 'verses') return fromVerse && toVerse;
  if (mode === 'hadith') return fromVerse !== toVerse;
  return true;
}
function relationRank(edge) {
  if (trusted(edge)) return 0;
  if (edge.family === 'personal') return 2;
  if (edge.evidenceType === 'editorial_comparison') return 1;
  if (edge.evidenceType === 'text_pattern') return 3;
  if (edge.evidenceType === 'sequence_position') return 4;
  return 5;
}
const relationSort = (a, b) => relationRank(a) - relationRank(b) || (b.score || 0) - (a.score || 0) || a.id.localeCompare(b.id);

/** Returns an engine with immutable source records and derived search indexes. */
export function createEngine(corpus = {}, relationData = {}) {
  if (!Array.isArray(corpus.verses)) throw new TypeError('corpus.verses bir dizi olmalıdır.');
  const verses = corpus.verses.map(record => ({ ...record, id: asText(record.id || `${record.surah}:${record.ayah}`), arabic: asText(record.arabic), translation: asText(record.translation) }));
  const byId = new Map();
  for (const verse of verses) {
    if (!isVerseId(verse.id)) throw new TypeError(`Geçersiz ayet kimliği: ${verse.id}`);
    if (byId.has(verse.id)) throw new TypeError(`Yinelenen ayet kimliği: ${verse.id}`);
    byId.set(verse.id, verse);
  }
  const surahs = (corpus.surahs || []).map(s => ({ ...s, id: Number(s.id) }));
  const surahMap = new Map(surahs.map(s => [s.id, s]));
  const sources = unique([...(corpus.sources || []), ...(relationData.sources || [])].map(s => JSON.stringify(s))).map(s => JSON.parse(s));
  const sourceMap = new Map(sources.map(s => [asText(s.id), s]));
  const hadiths = (relationData.hadiths || []).map(h => ({ ...h, id: asText(h.id), verseIds: unique((h.verseIds || []).map(asText)).filter(id => byId.has(id)) })).filter(h => h.id && !byId.has(h.id));
  const hadithMap = new Map(hadiths.map(h => [h.id, h]));
  const validNode = id => byId.has(id) || hadithMap.has(id);
  const importedRelations = (relationData.relations || []).map(safeRelation).map(describeRelation);
  const rejectedRelations = importedRelations.filter(e => !validNode(e.from) || !validNode(e.to) || e.from === e.to);
  const relations = importedRelations.filter(e => validNode(e.from) && validNode(e.to) && e.from !== e.to);
  const knownPairs = new Set(relations.map(e => edgeKey(e.from, e.to)));
  for (const hadith of hadiths) {
    for (const id of hadith.verseIds) {
      if (knownPairs.has(edgeKey(hadith.id, id))) continue;
      const verseLink = (hadith.verseLinks || []).find(link => asText(link.verseId) === id);
      const evidence = cleanEvidence(verseLink?.evidence || hadith.verseEvidence?.[id] || hadith.evidence, {
        sourceId: hadith.sourceId, url: hadith.url,
        locator: [hadith.collection, hadith.number].filter(Boolean).join(' '),
        summary: hadith.description || hadith.summary || hadith.title,
      });
      relations.push(describeRelation(safeRelation({
        id: `hadith-${hadith.id}-${id}`, from: id, to: hadith.id,
        type: 'hadith_reference', label: 'Hadis bağlantısı',
        status: verseLink?.status || hadith.relationStatus || 'candidate', evidence,
      }, relations.length)));
    }
  }
  const adjacency = new Map();
  for (const edge of relations) {
    for (const id of [edge.from, edge.to]) {
      if (!adjacency.has(id)) adjacency.set(id, []);
      adjacency.get(id).push(edge);
    }
  }
  const termIndex = new Map();
  const graphIndex = new Map();
  const graphTerms = new Map();
  const languageDocs = new Map();
  const languageIndex = { tr: new Map(), ar: new Map() };
  const normalized = new Map();
  for (const v of verses) {
    const text = `${v.translation} ${v.arabic}`;
    normalized.set(v.id, normalizeText(text));
    const tokens = tokenize(text, { keepStopWords: true });
    for (const term of tokens) {
      if (!termIndex.has(term)) termIndex.set(term, new Set());
      termIndex.get(term).add(v.id);
    }
    const terms = new Set(tokenize(text, { graph: true }).filter(t => t.length >= 3));
    graphTerms.set(v.id, terms);
    const languageRecord = {};
    for (const [language, sourceText] of [['tr', v.translation], ['ar', v.arabic]]) {
      const rawWords = normalizeText(sourceText).match(/[\p{L}\p{N}]+/gu) || [];
      const originalWords = asText(sourceText).match(/[\p{L}\p{M}\p{N}]+(?:['‘’][\p{L}\p{M}\p{N}]+)*/gu) || [];
      const contentTerms = new Set(tokenize(sourceText, { graph: true }).filter(t => t.length >= 3));
      const display = new Map();
      for (const word of originalWords) { const term = stem(normalizeText(word)); if (contentTerms.has(term) && !display.has(term)) display.set(term, word); }
      languageRecord[language] = { words: rawWords, originalWords, terms: contentTerms, display };
      for (const term of contentTerms) {
        if (!languageIndex[language].has(term)) languageIndex[language].set(term, new Set());
        languageIndex[language].get(term).add(v.id);
      }
    }
    languageDocs.set(v.id, languageRecord);
    for (const term of terms) {
      if (!graphIndex.has(term)) graphIndex.set(term, new Set());
      graphIndex.get(term).add(v.id);
    }
  }
  const lexicalCache = new Map();
  const generatedCandidates = new Map();
  const aliases = [];
  for (const s of surahs) {
    for (const name of [s.name, s.nameArabic, s.englishName, ...(s.aliases || [])]) {
      const normalizedName = normalizeText(name).replace(/\b(suresi|surah|sure|sura)\b/g, '').trim();
      if (normalizedName.length >= 2) aliases.push({ alias: normalizedName, id: s.id });
    }
  }
  aliases.sort((a, b) => b.alias.length - a.alias.length);

  function node(id) {
    const record = byId.get(asText(id)) || hadithMap.get(asText(id));
    return record ? { ...record, kind: byId.has(asText(id)) ? 'verse' : 'hadith' } : null;
  }

  function parseReferences(query) {
    const raw = asText(query).slice(0, 1000);
    const ids = [];
    let matched = false;
    for (const match of raw.matchAll(/\b(\d{1,3})\s*[:/]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\b/g)) {
      matched = true;
      const start = Number(match[2]), end = Math.min(Number(match[3] || start), start + 40);
      for (let a = start; a <= end; a++) ids.push(`${Number(match[1])}:${a}`);
    }
    if (!matched) {
      const normalizedQuery = normalizeText(raw);
      for (const { alias, id } of aliases) {
        const start = normalizedQuery.indexOf(alias);
        if (start < 0) continue;
        const preceding = normalizedQuery[start - 1];
        const after = normalizedQuery.slice(start + alias.length);
        if (preceding && /[\p{L}\p{N}]/u.test(preceding)) continue;
        const number = after.match(/^\s*(?:(?:sure|suresi|ayet|ayeti)\s*)*(\d{1,3})\b/);
        if (number) { matched = true; ids.push(`${id}:${Number(number[1])}`); break; }
      }
    }
    return { ids: unique(ids).filter(id => byId.has(id)), requested: unique(ids), matched };
  }

  function search(query, { limit = 12, source } = {}) {
    limit = clamp(limit, 12, 100);
    const input = asText(query).trim().slice(0, 500);
    if (!input) return [];
    const resolved = parseReferences(input);
    if (resolved.matched) {
      return resolved.ids.map(id => ({ ...byId.get(id), score: 100, matchedTerms: [id], matchType: 'reference' }))
        .filter(v => !source || source === 'all' || v.translationSourceId === source || v.arabicSourceId === source).slice(0, limit);
    }
    const normalizedQuery = normalizeText(input);
    const wholeSurah = aliases.find(a => a.alias === normalizedQuery || `${a.alias} suresi` === normalizedQuery);
    if (wholeSurah) return verses.filter(v => Number(v.surah) === wholeSurah.id)
      .filter(v => !source || source === 'all' || v.translationSourceId === source || v.arabicSourceId === source).slice(0, limit)
      .map(v => ({ ...v, score: 60, matchedTerms: [wholeSurah.alias], matchType: 'surah' }));
    const queryTokens = tokenize(input);
    if (!queryTokens.length) return [];
    const topic = topicsByQuery.get(queryTokens.filter(term => !topicQueryFillers.has(term)).join(' '));
    if (topic) {
      const passages = topic.passages.flatMap(([id, topicReason]) => {
        const verse = byId.get(id);
        if (!verse || (source && source !== 'all' && verse.translationSourceId !== source && verse.arabicSourceId !== source)) return [];
        return [{ ...verse, score: 95, matchedTerms: queryTokens, matchType: 'topic', topicTitle: topic.title, topicReason }];
      });
      if (passages.length) return passages.slice(0, limit);
    }
    const terms = new Map(queryTokens.map(t => [t, 1]));
    const expansions = [];
    for (const rawToken of normalizeText(input).split(/\s+/)) {
      for (const extra of SEARCH_EXPANSIONS[rawToken] || []) {
        const token = stem(extra);
        if (!terms.has(token)) { terms.set(token, 0.52); expansions.push(extra); }
      }
    }
    const scores = new Map();
    for (const [term, weight] of terms) {
      let matching = termIndex.get(term);
      if (!matching && term.length >= 4 && /^[a-z]+$/.test(term)) {
        // Conservative suffix matching supports Turkish inflection, not arbitrary substrings.
        matching = new Set();
        for (const [indexed, ids] of termIndex) {
          if (indexed.startsWith(term) && indexed.length - term.length <= 5) ids.forEach(id => matching.add(id));
        }
      }
      if (!matching?.size) continue;
      const idf = Math.log(1 + verses.length / (1 + matching.size));
      for (const id of matching) {
        const verse = byId.get(id);
        if (source && source !== 'all' && verse.translationSourceId !== source && verse.arabicSourceId !== source) continue;
        const item = scores.get(id) || { score: 0, matchedTerms: [], exactMatches: 0 };
        item.score += weight * (1 + idf);
        item.matchedTerms.push(term);
        if (weight === 1) item.exactMatches++;
        scores.set(id, item);
      }
    }
    const hits = [...scores].map(([id, match]) => {
      let score = match.score * (1 + match.exactMatches / queryTokens.length);
      if (normalizedQuery.length >= 4 && normalized.get(id).includes(normalizedQuery)) score += 8;
      return { ...byId.get(id), ...match, score: Number(score.toFixed(3)), matchedTerms: unique(match.matchedTerms), expandedTerms: expansions, matchType: 'text' };
    });
    return hits.sort((a, b) => b.score - a.score || Number(a.surah) - Number(b.surah) || Number(a.ayah) - Number(b.ayah)).slice(0, limit);
  }

  function strongestPhrase(left, right, language) {
    const index = new Map();
    for (let j = 0; j < right.words.length; j++) {
      if (!index.has(right.words[j])) index.set(right.words[j], []);
      index.get(right.words[j]).push(j);
    }
    let best = null;
    for (let i = 0; i < left.words.length; i++) for (const j of index.get(left.words[i]) || []) {
      let length = 0;
      while (i + length < left.words.length && j + length < right.words.length && left.words[i + length] === right.words[j + length] && length < 14) length++;
      if (length < 2) continue;
      const phraseWords = left.words.slice(i, i + length);
      const phraseTerms = tokenize(phraseWords.join(' '), { graph: true });
      const informative = phraseTerms.filter(term => {
        const count = languageIndex[language].get(term)?.size || 0;
        return count > 0 && count <= Math.max(4, verses.length * 0.035);
      });
      // At least two discriminative content terms. A repeated address or
      // closing formula alone cannot create a semantic-looking relationship.
      if (informative.length < 2) continue;
      const coverage = length / Math.max(1, Math.min(left.words.length, right.words.length));
      const longCoverage = length / Math.max(1, Math.max(left.words.length, right.words.length));
      const distinctiveTerms = informative.filter(term => (languageIndex[language].get(term)?.size || 0) <= Math.max(2, verses.length * 0.002));
      if (longCoverage < 0.16 && distinctiveTerms.length < 2) continue;
      if (coverage < 0.30 && !(length >= 4 && informative.length >= 3 && coverage >= 0.18)) continue;
      const value = { words: phraseWords, display: left.originalWords.slice(i, i + length).join(' '), terms: informative, length,
        coverage: length / Math.max(1, Math.min(left.words.length, right.words.length)) };
      if (!best || value.length > best.length || value.length === best.length && value.coverage > best.coverage) best = value;
    }
    return best;
  }

  function lexicalNeighbors(id, limit = 8) {
    if (!byId.has(id)) return [];
    if (!lexicalCache.has(id)) {
      const perPair = new Map();
      for (const language of ['tr', 'ar']) {
        const source = languageDocs.get(id)[language], index = languageIndex[language], matches = new Map();
        const informative = [...source.terms].filter(term => (index.get(term)?.size || 0) <= Math.max(4, verses.length * 0.035));
        for (const term of informative) for (const other of index.get(term) || []) {
          if (other === id) continue;
          const shared = matches.get(other) || [];
          shared.push(term); matches.set(other, shared);
        }
        for (const [other, shared] of matches) {
          if (shared.length < 2) continue;
          const target = languageDocs.get(other)[language];
          const targetTerms = [...target.terms].filter(term => (index.get(term)?.size || 0) <= Math.max(4, verses.length * 0.035));
          const idf = term => Math.log((verses.length + 1) / ((index.get(term)?.size || 0) + 1)) + 1;
          const weight = shared.reduce((sum, term) => sum + idf(term), 0);
          const sourceWeight = informative.reduce((sum, term) => sum + idf(term), 0);
          const targetWeight = targetTerms.reduce((sum, term) => sum + idf(term), 0);
          const coverage = weight / Math.max(1, Math.min(sourceWeight, targetWeight));
          const cosine = weight / Math.sqrt(Math.max(1, sourceWeight * targetWeight));
          const phrase = strongestPhrase(source, target, language);
          // Pure overlap requires more than a bilingual pair of the same idea.
          // Each language must pass independently; their weights are never summed.
          const overlapAccepted = shared.length >= 3 && coverage >= 0.55 && cosine >= 0.36;
          if (!phrase && !overlapAccepted) continue;
          if (!phrase && knownPairs.has(edgeKey(id, other))) continue;
          const type = phrase ? 'phrase' : 'lexical';
          const [from, to] = [id, other].sort();
          const chosenTerms = phrase ? phrase.terms : shared;
          const displayTerms = chosenTerms.map(term => source.display.get(term) || term);
          const exactArabicRepetition = language === 'ar' && source.words.join(' ') === target.words.join(' ');
          const score = (exactArabicRepetition ? 100 : 0) + (phrase ? 8 + Math.min(phrase.length, 10) / 2 : 0) + 2 * cosine + coverage;
          const languageName = language === 'tr' ? 'Türkçe meal' : 'Arapça metin';
          const phraseText = phrase?.words.join(' ') || '';
          const phraseDisplay = phrase?.display || phraseText;
          const summary = phrase
            ? `${languageName} karşılaştırmasında ortak ifade: “${phraseDisplay}”. ${phrase.length} sözcüklük metinsel örüntü; anlam veya hüküm eşitliği iddiası değildir.`
            : `${languageName} içinde ayırt edici ortak sözcükler: ${displayTerms.slice(0, 6).join(', ')}. Genel hitaplar elenmiş, sözcüklerin korpustaki yaygınlığı azaltıcı ağırlık olarak kullanılmıştır; bağlam ayrıca incelenmelidir.`;
          const edge = describeRelation({
            id: `${type}-${from}-${to}-${language}`, from, to, type, status: 'candidate',
            label: exactArabicRepetition ? 'Arapça metin tekrarı' : phrase ? 'Tekrarlanan ifade' : 'Ayırt edici sözcük yakınlığı',
            patternClass: exactArabicRepetition ? 'exact_arabic_repetition' : phrase ? 'shared_phrase' : 'term_overlap',
            score: Number(score.toFixed(4)), sharedTerms: chosenTerms, sharedTermsDisplay: displayTerms,
            language, sharedPhrase: phraseText, sharedPhraseDisplay: phraseDisplay, method: phrase ? 'contiguous_phrase_v2' : 'monolingual_idf_overlap_v2',
            evidence: { sourceId: language === 'tr' ? byId.get(id).translationSourceId || 'derived-analysis-v2' : byId.get(id).arabicSourceId || 'derived-analysis-v2',
              url: '', locator: `${from}; ${to}`, summary, method: phrase ? 'contiguous_phrase_v2' : 'monolingual_idf_overlap_v2',
              language, originalPhrase: phraseDisplay, normalizedPhrase: phraseText, wordCount: phrase?.length || 0, sharedWords: displayTerms },
          });
          const key = edgeKey(id, other), prior = perPair.get(key);
          if (!prior || relationSort(edge, prior) < 0) perPair.set(key, edge);
        }
      }
      const candidates = [...perPair.values()].sort(relationSort);
      lexicalCache.set(id, candidates.slice(0, 12));
    }
    const result = lexicalCache.get(id).slice(0, limit);
    result.forEach(e => generatedCandidates.set(e.id, e));
    return result;
  }

  function sequenceNeighbors(id) {
    const verse = byId.get(id);
    if (!verse) return [];
    const result = [];
    for (const ayah of [Number(verse.ayah) - 1, Number(verse.ayah) + 1]) {
      const other = `${verse.surah}:${ayah}`;
      if (!byId.has(other)) continue;
      const [from, to] = Number(verse.ayah) < ayah ? [id, other] : [other, id];
      const edge = describeRelation({ id: `sequence-${from}-${to}`, from, to,
        type: 'sequence', status: 'candidate', label: 'Ardışık ayetler',
        method: 'canonical_verse_order', evidence: { sourceId: verse.arabicSourceId || 'corpus-order', url: '',
          locator: `${from} → ${to}`, summary: 'Aynı sûrede birbiri ardınca gelen ayetlerdir. Önceki ve sonraki bağlamı okumak için gösterilir; içerik eşitliği veya müfessir atfı değildir.',
          method: 'canonical_verse_order' } });
      generatedCandidates.set(edge.id, edge); result.push(edge);
    }
    return result;
  }

  function incident(id, includeCandidates = false, options = {}) {
    const filters = analysisOptions(options);
    const stored = (adjacency.get(id) || []).filter(e => includeCandidates || trusted(e));
    const derived = includeCandidates && filters.includeAutomatic && filters.perspective !== 'tafsir' && filters.analysisKind !== 'theme' && filters.analysisKind !== 'sequence'
      ? lexicalNeighbors(id) : [];
    const sequence = includeCandidates && filters.includeContext && filters.perspective !== 'tafsir' ? sequenceNeighbors(id) : [];
    return [...stored, ...derived, ...sequence].filter(e => matchesPerspective(e, filters)).sort(relationSort);
  }

  function neighbors(id, { mode = 'all', limit = 12, includeCandidates = true, ...options } = {}) {
    id = asText(id); limit = clamp(limit, 12, 80);
    const filters = analysisOptions(options);
    const center = node(id);
    if (!center) return { center: null, nodes: [], edges: [], total: 0, generatedCandidates: 0, groups: {} };
    const all = incident(id, includeCandidates, filters).filter(e => {
      const other = e.from === id ? e.to : e.from;
      return mode === 'verses' ? byId.has(other) : mode === 'hadith' ? hadithMap.has(other) : true;
    }).sort(relationSort);
    const selectedIds = unique(all.map(e => e.from === id ? e.to : e.from)).slice(0, limit);
    const selected = new Set([id, ...selectedIds]);
    const edgeMap = new Map(all.filter(e => selected.has(e.from) && selected.has(e.to)).map(e => [e.id, e]));
    for (const edge of relations) {
      if (selected.has(edge.from) && selected.has(edge.to) && (includeCandidates || trusted(edge)) && matchesPerspective(edge, filters)) edgeMap.set(edge.id, edge);
    }
    const edges = [...edgeMap.values()].sort(relationSort);
    return { center, nodes: [center, ...selectedIds.map(node)], edges,
      total: unique(all.map(e => e.from === id ? e.to : e.from)).length,
      generatedCandidates: edges.filter(e => ['text_pattern', 'text_overlap', 'sequence_position'].includes(e.evidenceType)).length,
      groups: Object.fromEntries(['tafsir', 'analytic', 'hadith', 'personal'].map(family => [family, edges.filter(e => e.family === family).length])),
      perspective: filters.perspective, analysisKind: filters.analysisKind,
    };
  }

  function path(from, to, { includeCandidates = false, maxDepth = 6, ...options } = {}) {
    from = asText(from); to = asText(to); maxDepth = clamp(maxDepth, 6, 12);
    if (!validNode(from) || !validNode(to)) return { found: false, nodes: [], edges: [], distance: null, reason: 'invalid_reference' };
    if (from === to) return { found: true, nodes: [node(from)], edges: [], distance: 0, reason: null };
    const previous = new Map([[from, null]]), queue = [{ id: from, depth: 0 }];
    const budget = includeCandidates ? 800 : 12000;
    let cursor = 0, depthLimited = false;
    while (cursor < queue.length && previous.size <= budget) {
      const current = queue[cursor++];
      if (current.depth >= maxDepth) { depthLimited = true; continue; }
      for (const edge of incident(current.id, includeCandidates, options)) {
        if (!matchesNodeMode(edge, options.mode)) continue;
        const next = edge.from === current.id ? edge.to : edge.from;
        if (previous.has(next)) continue;
        previous.set(next, { id: current.id, edge });
        if (next === to) {
          const nodes = [node(to)], edges = [];
          let walk = to;
          while (walk !== from) {
            const step = previous.get(walk); edges.unshift(step.edge); nodes.unshift(node(step.id)); walk = step.id;
          }
          return { found: true, nodes, edges, distance: edges.length, reason: null, includesCandidates: edges.some(e => !trusted(e)), includesSequence: edges.some(e => e.analysisKind === 'sequence'), interpretation: 'research_path_only' };
        }
        queue.push({ id: next, depth: current.depth + 1 });
      }
    }
    return { found: false, nodes: [], edges: [], distance: null, reason: previous.size > budget ? 'search_limit' : depthLimited ? 'depth_limit' : 'not_in_current_graph' };
  }

  function compare(ids) {
    const selected = unique((Array.isArray(ids) ? ids : []).map(asText)).filter(id => byId.has(id)).slice(0, 8);
    const selectedSet = new Set(selected);
    const common = selected.length ? [...graphTerms.get(selected[0])].filter(term => selected.every(id => graphTerms.get(id).has(term))) : [];
    const sharedMap = new Map();
    for (const id of selected) for (const edge of incident(id, false)) {
      const other = edge.from === id ? edge.to : edge.from;
      if (selectedSet.has(other)) continue;
      if (!sharedMap.has(other)) sharedMap.set(other, new Set());
      sharedMap.get(other).add(id);
    }
    const sharedPhrases = [];
    for (let i = 0; i < selected.length; i++) for (let j = i + 1; j < selected.length; j++) {
      const from = selected[i], to = selected[j];
      for (const language of ['tr', 'ar']) {
        const phrase = strongestPhrase(languageDocs.get(from)[language], languageDocs.get(to)[language], language);
        if (phrase) sharedPhrases.push({ from, to, language, text: phrase.display || phrase.words.join(' '),
          normalized: phrase.words.join(' '), wordCount: phrase.length,
          scopeNote: 'Sözel örüntü eşleşmesi; anlam veya hüküm eşitliği değildir.' });
      }
    }
    const comparisonRelations = new Map(relations.filter(e => selectedSet.has(e.from) && selectedSet.has(e.to)).map(e => [e.id, e]));
    for (const id of selected) for (const edge of lexicalNeighbors(id, 12)) {
      if (selectedSet.has(edge.from) && selectedSet.has(edge.to)) comparisonRelations.set(edge.id, edge);
    }
    return {
      verses: selected.map(id => byId.get(id)), sharedTerms: common.slice(0, 30), sharedPhrases,
      relations: [...comparisonRelations.values()].sort(relationSort),
      commonNeighbors: [...sharedMap].filter(([, matching]) => matching.size > 1).map(([id, matching]) => ({ ...node(id), connectedTo: [...matching] })),
    };
  }

  function citationFor(record, kind = 'verse') {
    if (kind === 'hadith') {
      const source = sourceMap.get(record.sourceId);
      return { id: record.id, kind, label: [record.collection, record.number].filter(Boolean).join(' ') || record.title, sourceId: record.sourceId || '', sourceTitle: source?.title || record.collection || '', url: httpUrl(record.url || source?.url) };
    }
    const source = sourceMap.get(record.translationSourceId);
    const surah = surahMap.get(Number(record.surah));
    return { id: record.id, kind, label: `${surah?.name || record.surah} ${record.id}`, sourceId: record.translationSourceId || '', sourceTitle: source?.title || '', url: httpUrl(record.url) || `https://quran.com/${record.surah}/${record.ayah}` };
  }

  function answer(question, { includeCandidates = false, ...options } = {}) {
    const input = asText(question).trim().slice(0, 500);
    const hits = search(input, { limit: 4 });
    if (!hits.length) return {
      status: 'no_evidence', question: input,
      summary: 'Bu sorgu için mevcut metinlerde yeterli eşleşme bulunamadı. Bir ayet numarası veya daha belirgin bir kavramla arama yapabilirsiniz.',
      verses: [], hadiths: [], relations: [], citations: [], sections: [], engine: 'extractive',
      notice: 'Sonuç bulunmaması, konu hakkında ayet veya ilişki olmadığı anlamına gelmez.',
    };
    const pickedVerses = new Map(hits.map(v => [v.id, byId.get(v.id)]));
    const pickedHadiths = new Map(), pickedRelations = new Map();
    for (const hit of hits) {
      const graph = neighbors(hit.id, { ...options, includeCandidates, limit: 4 });
      for (const edge of graph.edges) {
        pickedRelations.set(edge.id, edge);
        const other = edge.from === hit.id ? edge.to : edge.from;
        if (hadithMap.has(other) && pickedHadiths.size < 4) pickedHadiths.set(other, hadithMap.get(other));
        if (byId.has(other) && pickedVerses.size < 8) pickedVerses.set(other, byId.get(other));
      }
    }
    const foundVerses = [...pickedVerses.values()], foundHadiths = [...pickedHadiths.values()];
    const allowedIds = new Set([...pickedVerses.keys(), ...pickedHadiths.keys()]);
    const foundRelations = [...pickedRelations.values()].filter(e => allowedIds.has(e.from) && allowedIds.has(e.to));
    const citations = [...foundVerses.map(v => citationFor(v)), ...foundHadiths.map(h => citationFor(h, 'hadith'))];
    const sections = foundVerses.map(v => ({ title: citationFor(v).label, text: v.translation || v.arabic, kind: 'verse', verseIds: [v.id], hadithIds: [], citations: [citationFor(v)] }));
    for (const h of foundHadiths) sections.push({ title: h.title || citationFor(h, 'hadith').label, text: h.translation || h.summary || h.description || '', kind: h.translation ? 'hadith' : 'reference_summary', verseIds: h.verseIds, hadithIds: [h.id], citations: [citationFor(h, 'hadith')] });
    return {
      status: 'supported', question: input,
      summary: `${foundVerses.length} ayet${foundHadiths.length ? ` ve ${foundHadiths.length} hadis kaydı` : ''} bulundu. Kaynak pasajları ve kayıtlı bağlantıları aşağıda birlikte inceleyebilirsiniz.`,
      verses: foundVerses, hadiths: foundHadiths, relations: foundRelations, citations, sections, engine: 'extractive',
      notice: 'Kaynak derlemesi · Metin araması ve kayıtlı ilişkiler kullanılır. Aday bağlantılar ayrıca işaretlenir; pasajların bağlamı kaynağından incelenmelidir.',
    };
  }

  function stats() {
    const sourceRelations = relations.filter(trusted).length;
    const candidateRelations = relations.length - sourceRelations;
    return {
      verses: verses.length, surahs: surahs.length, hadiths: hadiths.length, sources: sourceMap.size,
      relations: relations.length, sourceRelations, candidateRelations,
      explicitRelations: sourceRelations, suggestedRelations: candidateRelations,
      verseVerseRelations: relations.filter(e => byId.has(e.from) && byId.has(e.to)).length,
      verseHadithRelations: relations.filter(e => byId.has(e.from) !== byId.has(e.to)).length,
      generatedCandidates: generatedCandidates.size, rejectedRelations: rejectedRelations.length,
      searchTerms: termIndex.size, lexicalIndex: true, analysisVersion: '2',
      relationFamilies: Object.fromEntries(['tafsir', 'analytic', 'hadith', 'personal'].map(family => [family, relations.filter(e => e.family === family).length])),
    };
  }

  function exportGraph({ format = 'jsonld', verseIds, includeCandidates = false, includeText = false, ...options } = {}) {
    const selectedVerses = Array.isArray(verseIds) ? unique(verseIds.map(asText)).filter(id => byId.has(id)) : verses.map(v => v.id);
    const selected = new Set(selectedVerses);
    const selectedHadiths = options.mode === 'verses' ? [] : hadiths.filter(h => h.verseIds.some(id => selected.has(id)));
    selectedHadiths.forEach(h => selected.add(h.id));
    const filters = analysisOptions(options);
    const derivedForExport = includeCandidates ? [...generatedCandidates.values()].filter(e => e.analysisKind === 'sequence' ? filters.includeContext : filters.includeAutomatic) : [];
    const exportedRelations = [...relations, ...derivedForExport]
      .filter(e => selected.has(e.from) && selected.has(e.to) && (includeCandidates || trusted(e)) && matchesPerspective(e, filters) && matchesNodeMode(e, options.mode));
    const nid = id => `urn:ayat-atlasi:${byId.has(id) ? 'verse' : 'hadith'}:${encodeURIComponent(id)}`;
    const sid = id => `urn:ayat-atlasi:source:${encodeURIComponent(id)}`;
    const records = selectedVerses.map(id => {
      const v = byId.get(id);
      return { '@id': nid(id), '@type': 'aa:Verse', 'aa:reference': id, 'aa:surah': Number(v.surah), 'aa:ayah': Number(v.ayah),
        ...(includeText ? { 'aa:arabic': { '@value': v.arabic, '@language': 'ar' }, 'aa:translation': { '@value': v.translation, '@language': 'tr' } } : {}),
        ...(v.translationSourceId ? { 'prov:wasDerivedFrom': { '@id': sid(v.translationSourceId) } } : {}),
      };
    });
    for (const h of selectedHadiths) records.push({ '@id': nid(h.id), '@type': 'aa:HadithRecord', 'aa:reference': h.id, 'rdfs:label': asText(h.title), 'aa:collection': asText(h.collection), 'aa:number': asText(h.number),
      ...(includeText && h.translation ? { 'aa:translation': { '@value': h.translation, '@language': 'tr' } } : {}),
      ...(h.sourceId ? { 'prov:wasDerivedFrom': { '@id': sid(h.sourceId) } } : {}),
    });
    for (const edge of exportedRelations) records.push({
      '@id': `urn:ayat-atlasi:assertion:${encodeURIComponent(edge.id)}`, '@type': 'aa:RelationAssertion',
      'aa:subject': { '@id': nid(edge.from) }, 'aa:object': { '@id': nid(edge.to) },
      'aa:predicate': { '@id': `https://ayat-atlasi.example/ontology/${encodeURIComponent(edge.type)}` },
      'rdfs:label': edge.label, 'aa:status': edge.status, 'aa:locator': edge.evidence.locator, 'aa:evidenceSummary': edge.evidence.summary,
      'aa:family': edge.family, 'aa:evidenceType': edge.evidenceType, 'aa:scopeNote': edge.scopeNote,
      ...(edge.analysisKind ? { 'aa:analysisKind': edge.analysisKind } : {}),
      ...(edge.direction ? { 'aa:direction': asText(edge.direction) } : {}),
      ...(edge.relationSubtype ? { 'aa:relationSubtype': asText(edge.relationSubtype) } : {}),
      ...Object.fromEntries(['documentId', 'sourceRange', 'targetRange', 'referenceScope', 'verification', 'retrievedAt', 'method', 'language'].filter(key => edge.evidence[key] !== undefined).map(key => ['aa:' + key, typeof edge.evidence[key] === 'object' ? JSON.stringify(edge.evidence[key]) : edge.evidence[key]])),
      ...(edge.evidence.sourceId ? { 'prov:wasDerivedFrom': { '@id': sid(edge.evidence.sourceId) } } : {}),
      ...(edge.evidence.url ? { 'rdfs:seeAlso': { '@id': edge.evidence.url } } : {}),
    });
    for (const source of sources) records.push({ '@id': sid(source.id), '@type': 'prov:Entity', 'rdfs:label': asText(source.title), 'aa:license': asText(source.license), 'aa:version': asText(source.version), ...(httpUrl(source.url) ? { 'rdfs:seeAlso': { '@id': httpUrl(source.url) } } : {}) });
    if (includeCandidates && generatedCandidates.size) records.push({ '@id': sid('derived-analysis-v2'), '@type': 'prov:Entity', 'rdfs:label': 'Âyet Atlası dil bazında ifade ve bağlam analizi', 'aa:version': '2', 'aa:status': 'candidate' });
    const document = {
      '@context': { aa: 'https://ayat-atlasi.example/ontology/', prov: 'http://www.w3.org/ns/prov#', rdfs: 'http://www.w3.org/2000/01/rdf-schema#' },
      '@graph': records,
    };
    if (format === 'jsonld') return JSON.stringify(document, null, 2);
    if (format === 'json') return JSON.stringify({ format: 'ayat-atlasi-graph-v1', includesOriginalText: includeText, verses: selectedVerses.map(id => includeText ? byId.get(id) : { id, surah: byId.get(id).surah, ayah: byId.get(id).ayah }), hadiths: selectedHadiths.map(h => includeText ? h : { id: h.id, collection: h.collection, number: h.number, url: h.url }), relations: exportedRelations, sources }, null, 2);
    if (format !== 'turtle') throw new TypeError('Desteklenen biçimler: jsonld, turtle, json.');
    const lit = value => JSON.stringify(asText(value)).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const iri = value => `<${asText(value).replace(/[<>"{}|^`\\\s]/g, c => encodeURIComponent(c))}>`;
    const object = value => {
      if (value && typeof value === 'object' && value['@id']) return iri(value['@id']);
      if (value && typeof value === 'object' && '@value' in value) return `${lit(value['@value'])}${value['@language'] ? '@' + value['@language'] : ''}`;
      if (typeof value === 'number' && Number.isFinite(value)) return String(value);
      return lit(value);
    };
    const header = '@prefix aa: <https://ayat-atlasi.example/ontology/> .\n@prefix prov: <http://www.w3.org/ns/prov#> .\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n\n';
    return header + records.map(record => {
      const fields = Object.entries(record).filter(([key]) => key !== '@id').map(([key, value]) => `${key === '@type' ? 'a' : key} ${key === '@type' ? value : object(value)}`);
      return `${iri(record['@id'])}\n  ${fields.join(' ;\n  ')} .`;
    }).join('\n\n') + '\n';
  }

  return {
    verses, surahs, sources, relations, hadiths,
    verse: id => byId.get(asText(id)) || null,
    hadith: id => hadithMap.get(asText(id)) || null,
    source: id => sourceMap.get(asText(id)) || null,
    relation: id => relations.find(edge => edge.id === asText(id)) || generatedCandidates.get(asText(id)) || null,
    surah: id => surahMap.get(Number(id)) || null,
    resolveReference: query => parseReferences(query),
    search, neighbors, path, compare, answer, stats, exportGraph,
  };
}
