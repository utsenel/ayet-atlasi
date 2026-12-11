/** Local research data. One snapshot write provides an atomic persistence boundary. */
export const WORKSPACE_KEY = 'ayet-atlasi:workspace';
const LEGACY_PREFIX = 'ayet-atlasi:';
const NOTE_TYPES = new Set(['general', 'tefsir', 'hadis', 'comparison']);
const emptyWorkspace = () => ({ notes: [], bookmarks: [], relations: [] });
const text = (value, max) => typeof value === 'string' ? value.slice(0, max) : '';
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const validId = value => typeof value === 'string' && value.length > 0 && value.length <= 100 && value.trim() === value && !/[\u0000-\u001f\u007f]/.test(value);
const syntacticVerse = id => {
  if (typeof id !== 'string') return false;
  const match = id.match(/^([1-9]\d{0,2}):([1-9]\d{0,2})$/);
  return !!match && +match[1] <= 114 && +match[2] <= 286;
};
const url = value => {
  if (typeof value !== 'string' || value.length > 2000) return '';
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch { return ''; }
};
function validator(predicate) {
  return id => {
    if (!syntacticVerse(id)) return false;
    try { return Boolean(predicate(id)); } catch { return false; }
  };
}
const unique = items => [...new Set(items)];
const list = (value, maximum) => Array.isArray(value) ? value.slice(0, maximum) : [];

/**
 * Sanitize a workspace or a previously checked backup wrapper.
 * isVerse must check the loaded corpus when accepting imported records.
 * Invalid references are removed without discarding the note's text.
 * Unknown fields are omitted; personal relations can never become source claims.
 */
export function validateWorkspace(data, { isVerse = syntacticVerse } = {}) {
  if (!object(data)) return emptyWorkspace();
  const acceptsVerse = validator(typeof isVerse === 'function' ? isVerse : syntacticVerse);
  const notes = new Map();
  for (const value of list(data.notes, 500)) {
    if (!object(value) || !validId(value.id) || typeof value.title !== 'string' || !Array.isArray(value.refs)) continue;
    const title = value.title.trim().slice(0, 150);
    if (!title) continue;
    const parsedDate = typeof value.updatedAt === 'string' ? Date.parse(value.updatedAt) : NaN;
    notes.set(value.id, {
      id: value.id,
      title,
      body: text(value.body, 20000),
      refs: unique(value.refs.filter(acceptsVerse)).slice(0, 50),
      type: NOTE_TYPES.has(value.type) ? value.type : 'general',
      sourceTitle: text(value.sourceTitle, 300),
      sourceUrl: url(value.sourceUrl),
      sourcePassage: text(value.sourcePassage, 20000),
      updatedAt: Number.isFinite(parsedDate) ? new Date(parsedDate).toISOString() : new Date().toISOString(),
    });
  }
  const bookmarks = unique(list(data.bookmarks, 6236).filter(acceptsVerse));
  const relations = new Map();
  for (const value of list(data.relations, 1000)) {
    if (!object(value) || !validId(value.id) || !acceptsVerse(value.from) || !acceptsVerse(value.to) || value.from === value.to) continue;
    const evidence = object(value.evidence) ? value.evidence : {};
    relations.set(value.id, {
      id: value.id,
      from: value.from,
      to: value.to,
      type: 'personal',
      label: text(value.label, 160).trim() || 'Kişisel ilişki',
      status: 'candidate',
      evidence: {
        sourceId: 'personal-notebook',
        url: url(evidence.url),
        summary: text(evidence.summary, 5000),
        locator: 'Kişisel araştırma kaydı',
      },
    });
  }
  return { notes: [...notes.values()], bookmarks, relations: [...relations.values()] };
}

function readJSON(storage, key) {
  try {
    const serialized = storage?.getItem(key);
    return serialized == null ? undefined : JSON.parse(serialized);
  } catch { return undefined; }
}

/** Read one snapshot; only absent/unreadable snapshots use legacy keys. No writes. */
export function loadWorkspace(storage, options = {}) {
  const snapshot = readJSON(storage, WORKSPACE_KEY);
  if (object(snapshot)) return validateWorkspace(snapshot, options);
  return validateWorkspace({
    notes: readJSON(storage, LEGACY_PREFIX + 'notes'),
    bookmarks: readJSON(storage, LEGACY_PREFIX + 'bookmarks'),
    relations: readJSON(storage, LEGACY_PREFIX + 'relations'),
  }, options);
}

/**
 * The caller validates corpus membership before this structural validation.
 * Web Storage's single setItem is atomic: failed writes leave the old value.
 * Throws on unavailable storage or quota failure. Does not mutate next.
 * Assign the returned object to UI state only after this function succeeds.
 */
export function persistWorkspace(storage, next) {
  if (!storage || typeof storage.setItem !== 'function') throw new Error('Cihaz depolamasına erişilemiyor.');
  const validated = validateWorkspace(next);
  const serialized = JSON.stringify({ schemaVersion: 1, ...validated });
  storage.setItem(WORKSPACE_KEY, serialized);
  return validated;
}
