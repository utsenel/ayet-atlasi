import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorkspace, validateWorkspace, persistWorkspace, WORKSPACE_KEY } from '../domain/workspace.mjs';

class MemoryStorage {
  values = new Map(); writes = 0; fail = false;
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { if (this.fail) throw new Error('QuotaExceededError'); this.values.set(key, String(value)); this.writes++; }
}
const isVerse = id => ['6:82', '31:13', '2:187'].includes(id);
const note = { id: 'note-1', title: 'Çalışma', body: 'Kendi yorumum', refs: ['6:82'], type: 'tefsir', sourceTitle: 'Kaynak', sourceUrl: 'https://example.org/source', sourcePassage: 'Kaynak pasajı', updatedAt: '2026-12-10T12:00:00Z' };
const relation = { id: 'personal-1', from: '6:82', to: '31:13', label: 'İlişki', status: 'candidate', evidence: { summary: 'Çalışma gerekçem', url: 'https://example.org/source' } };

test('malformed legacy entries and invalid stored references cannot reach navigation', () => {
  const storage = new MemoryStorage();
  storage.setItem('ayet-atlasi:notes', JSON.stringify([null, [], { ...note, refs: ['999:999', '6:82', '6:82', {}, '31:13'] }, { title: 'IDsiz', refs: ['6:82'] }]));
  storage.setItem('ayet-atlasi:bookmarks', JSON.stringify(['999:999', null, '6:82', '6:82']));
  storage.setItem('ayet-atlasi:relations', JSON.stringify([null, relation, { ...relation, id: 'bad', from: '999:999' }]));
  const state = loadWorkspace(storage, { isVerse });
  assert.equal(state.notes.length, 1);
  assert.deepEqual(state.notes[0].refs, ['6:82', '31:13']);
  assert.deepEqual(state.bookmarks, ['6:82']);
  assert.equal(state.relations.length, 1);
});

test('new snapshot wins, including intentionally empty lists, without resurrecting legacy notes', () => {
  const storage = new MemoryStorage();
  storage.setItem('ayet-atlasi:notes', JSON.stringify([note]));
  storage.setItem(WORKSPACE_KEY, JSON.stringify({ schemaVersion: 1, notes: [], bookmarks: [], relations: [] }));
  const writes = storage.writes;
  assert.deepEqual(loadWorkspace(storage, { isVerse }), { notes: [], bookmarks: [], relations: [] });
  assert.equal(storage.writes, writes, 'loading must not mutate storage');
});

test('candidate promotion and unsafe URLs are removed from imported personal relations', () => {
  const state = validateWorkspace({ notes: [{ ...note, sourceUrl: 'javascript:alert(1)' }], relations: [{ ...relation, status: 'reviewed', type: 'source_reference', evidence: { sourceId: 'bukhari', url: 'data:text/html,bad', summary: 'Benim notum', locator: 'Sahih' } }] }, { isVerse });
  assert.equal(state.notes[0].sourceUrl, '');
  assert.equal(state.relations[0].id, relation.id);
  assert.equal(state.relations[0].status, 'candidate');
  assert.equal(state.relations[0].type, 'personal');
  assert.equal(state.relations[0].evidence.sourceId, 'personal-notebook');
  assert.equal(state.relations[0].evidence.url, '');
  assert.equal(state.relations[0].evidence.locator, 'Kişisel araştırma kaydı');
});

test('quota failure preserves previous snapshot, makes no partial writes and does not mutate input', () => {
  const storage = new MemoryStorage();
  persistWorkspace(storage, { notes: [note], bookmarks: ['6:82'], relations: [] });
  const previous = storage.getItem(WORKSPACE_KEY), writes = storage.writes;
  const next = { notes: [{ ...note, id: 'note-2' }], bookmarks: ['31:13'], relations: [relation] };
  const original = JSON.stringify(next);
  storage.fail = true;
  assert.throws(() => persistWorkspace(storage, next), /QuotaExceededError/);
  assert.equal(storage.getItem(WORKSPACE_KEY), previous);
  assert.equal(storage.writes, writes);
  assert.equal(JSON.stringify(next), original);
});

test('successful persistence writes exactly once and returns a sanitized independent snapshot', () => {
  const storage = new MemoryStorage();
  const next = { notes: [note], bookmarks: ['6:82', '6:82'], relations: [relation] };
  const result = persistWorkspace(storage, next);
  assert.equal(storage.writes, 1);
  assert.deepEqual(result.bookmarks, ['6:82']);
  assert.notEqual(result.notes[0], note);
  assert.equal(JSON.parse(storage.getItem(WORKSPACE_KEY)).schemaVersion, 1);
  assert.deepEqual(loadWorkspace(storage, { isVerse }), result);
});

test('invalid reference cleanup retains valuable note text; IDs remain stable and duplicates resolve', () => {
  const state = validateWorkspace({ notes: [note, { ...note, body: 'Güncellenmiş', refs: ['99:999'] }, { ...note, id: '', body: 'Geçersiz' }], bookmarks: [], relations: [{ ...relation, from: '6:82', to: '6:82' }] }, { isVerse });
  assert.equal(state.notes.length, 1);
  assert.equal(state.notes[0].id, 'note-1');
  assert.equal(state.notes[0].body, 'Güncellenmiş');
  assert.deepEqual(state.notes[0].refs, []);
  assert.deepEqual(state.relations, []);
});

test('unavailable or malformed storage reads safely but failed writes are never concealed', () => {
  assert.deepEqual(loadWorkspace({ getItem() { throw new Error('blocked'); } }, { isVerse }), { notes: [], bookmarks: [], relations: [] });
  const storage = new MemoryStorage();
  storage.setItem(WORKSPACE_KEY, '{invalid');
  storage.setItem('ayet-atlasi:notes', JSON.stringify([note]));
  assert.equal(loadWorkspace(storage, { isVerse }).notes.length, 1);
  assert.throws(() => persistWorkspace(null, {}), /erişilemiyor/);
});

test('record and text caps bound backup imports', () => {
  const notes = Array.from({ length: 510 }, (_, i) => ({ ...note, id: `n-${i}`, title: 'a'.repeat(200), body: 'b'.repeat(21000) }));
  const state = validateWorkspace({ notes, relations: [{ ...relation, label: 'c'.repeat(200), evidence: { summary: 'd'.repeat(6000) } }] }, { isVerse });
  assert.equal(state.notes.length, 500);
  assert.equal(state.notes[0].title.length, 150);
  assert.equal(state.notes[0].body.length, 20000);
  assert.equal(state.relations[0].label.length, 160);
  assert.equal(state.relations[0].evidence.summary.length, 5000);
});
