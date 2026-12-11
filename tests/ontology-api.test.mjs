/** Cloud review contracts tested with the real SQLite-backed local D1 adapter.
 * The Arabic strings below are synthetic fixtures, not Quran quotations.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createLocalD1} from '../scripts/local-d1.mjs';
import {handleOntologyApi} from '../worker/ontology-api.mjs';
import {createOntology} from '../domain/ontology.mjs';

const ORIGIN = 'https://atlas.test';
const CORPUS = {surahs: [{id: 2, name: 'Deneme'}], verses: [
  {id: '2:1', surah: 2, ayah: 1, arabic: 'ألف باء جيم', translation: 'Sentetik test metni'},
  {id: '2:2', surah: 2, ayah: 2, arabic: 'دال هاء واو', translation: 'İkinci sentetik test metni'},
]};
const HASH = createHash('sha256').update(CORPUS.verses.map(v => `${v.id}\t${v.arabic}`).join('\n')).digest('hex');
const DATA = {
  metadata: {snapshotId: 'test-fixture-v1-' + HASH.slice(0, 12), version: 'test-fixture-v1', arabicSourceHash: HASH},
  concepts: [{id: 'person', labelTr: 'Kişi', parentIds: []}, {id: 'action', labelTr: 'Davranış', parentIds: []}],
  predicates: [{id: 'does', labelTr: 'Yapar'}],
  verses: [{id: '2:1', claimIds: ['claim:2:1:a'], mentionIds: []}, {id: '2:2', claimIds: [], mentionIds: ['mention:2:2:a']}],
  claims: [{id: 'claim:2:1:a', verseId: '2:1', subjectId: 'person', predicateId: 'does', objectId: 'action',
    polarity: 'positive', modality: 'assertion', status: 'editorial_draft', labelTr: 'Sentetik anlam iddiası',
    evidence: {text: 'ألف', start: 0, end: 3, sourceId: 'fixture'}}],
  mentions: [{id: 'mention:2:2:a', verseId: '2:2', conceptId: 'person', status: 'lexical_candidate',
    evidence: {text: 'دال', start: 0, end: 3, sourceId: 'fixture'}}],
  relations: [],
};

function event(id = 'event-a', action = 'accept', extra = {}) {
  return {id, claimId: 'claim:2:1:a', action, reason: 'Test inceleme gerekçesi', createdAt: '2026-12-10T12:00:00.000Z', actor: 'local-user', ...extra};
}
function proposal(id = 'event-proposal', extra = {}) {
  return event(id, 'propose', {claimId: 'user-claim:test-a', verseId: '2:2', proposal: {
    labelTr: 'Kişisel anlam taslağı', subjectId: 'person', predicateId: 'does', objectId: 'action',
    conceptIds: ['person', 'action'], polarity: 'positive', modality: 'assertion', contextVerseIds: ['2:2'],
    evidence: {text: 'دال', start: 0, end: 3},
  }, ...extra});
}
function body(value = event(), revision = 0, data = DATA) {
  return {snapshotId: data.metadata.snapshotId, arabicSourceHash: data.metadata.arabicSourceHash, expectedRevision: revision, event: value};
}
function request(path = '/api/ontology/reviews', {method = 'GET', user = 'user-a', origin = ORIGIN, value, headers = {}} = {}) {
  return new Request(ORIGIN + path, {method, headers: {
    ...(user ? {'oai-authenticated-user-id': user} : {}),
    ...(method === 'POST' && origin ? {Origin: origin} : {}),
    ...(value !== undefined ? {'Content-Type': 'application/json'} : {}), ...headers,
  }, ...(value !== undefined ? {body: typeof value === 'string' ? value : JSON.stringify(value)} : {})});
}
async function call(db, options = {}, data = DATA) {
  const {path, ...rest} = options;
  const response = await handleOntologyApi(request(path, rest), {DB: db}, data, CORPUS);
  return {status: response?.status, value: response ? await response.json() : null, response};
}
function local(t) { const db = createLocalD1(); t.after(() => db.close()); return db; }

test('ontology API rejects missing identity and cross-origin writes without creating records', async t => {
  const db = local(t);
  assert.equal((await call(db, {user: null})).status, 401);
  assert.equal((await call(db, {method: 'POST', origin: 'https://foreign.test', value: body()})).status, 403);
  assert.equal((await call(db, {method: 'POST', origin: null, value: body()})).status, 403);
  assert.equal((await call(db, {method: 'POST', headers: {'Sec-Fetch-Site': 'cross-site'}, value: body()})).status, 403);
  assert.equal((await call(db)).value.revision, 0);
  assert.equal((await call(db, {path: '/api/ontology/status'})).value.availableSnapshots.length, 0);
});

test('ontology API returns explicit storage failure and does not invent a successful local save', async () => {
  const result = await call(null, {method: 'POST', value: body()});
  assert.equal(result.status, 503);
  assert.equal(result.value.error, 'storage_unavailable');
  assert.equal(await handleOntologyApi(request('/data/ontology.json'), {}, DATA, CORPUS), null);
});

test('personal accept, reject and reset append history and never mutate source status or Arabic', async t => {
  const db = local(t), before = JSON.stringify([DATA, CORPUS]);
  for (const [index, action] of ['accept', 'reject', 'reset'].entries()) {
    const saved = await call(db, {method: 'POST', value: body(event('event-' + index, action), index)});
    assert.equal(saved.status, 200);
    assert.equal(saved.value.revision, index + 1);
  }
  const log = (await call(db)).value;
  assert.equal(log.events.length, 3);
  assert.deepEqual(log.events.map(e => e.baseRevision), [0, 1, 2]);
  assert.equal(createOntology(CORPUS, DATA, {reviewLog: log}).verse('2:1').claims[0].reviewStatus, 'pending');
  assert.equal(JSON.stringify([DATA, CORPUS]), before);
  assert.equal(log.storage, 'd1');
});

test('idempotent retry preserves one event; conflicting ID and stale revision cannot overwrite it', async t => {
  const db = local(t);
  const first = await call(db, {method: 'POST', value: body()});
  const retry = await call(db, {method: 'POST', value: body()});
  assert.equal(first.status, 200);
  assert.equal(retry.status, 200);
  assert.equal(retry.value.idempotent, true);
  assert.equal(retry.value.events.length, 1);
  const conflict = await call(db, {method: 'POST', value: body(event('event-a', 'reject'))});
  assert.equal(conflict.status, 409);
  assert.equal(conflict.value.error, 'event_id_conflict');
  const stale = await call(db, {method: 'POST', value: body(event('event-b'))});
  assert.equal(stale.status, 409);
  assert.equal(stale.value.currentRevision, 1);
  assert.equal((await call(db)).value.events.length, 1);
});

test('concurrent optimistic appends commit one event and expose the competing revision', async t => {
  const db = local(t);
  const results = await Promise.all([
    call(db, {method: 'POST', value: body(event('race-a'))}),
    call(db, {method: 'POST', value: body(event('race-b'))}),
  ]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const saved = (await call(db)).value;
  assert.equal(saved.revision, 1);
  assert.equal(saved.events.length, 1);
});

test('a failed D1 batch rolls back stream and event together without false success', async t => {
  const db = local(t);
  const broken = {prepare: db.prepare, batch: statements => {
    if (statements.some(s => s.sql.startsWith('INSERT INTO ontology_review_streams'))) {
      return db.batch([...statements.slice(0, 2), db.prepare('INSERT INTO nonexistent_test_table VALUES (1)'), ...statements.slice(2)]);
    }
    return db.batch(statements);
  }};
  const failed = await call(broken, {method: 'POST', value: body()});
  assert.equal(failed.status, 503);
  assert.equal(failed.value.error, 'storage_error');
  assert.equal(JSON.stringify(failed.value).includes('nonexistent_test_table'), false);
  assert.equal((await call(db)).value.revision, 0);
  assert.equal((await call(db, {path: '/api/ontology/status'})).value.availableSnapshots.length, 0);
});

test('snapshot/source mismatch and lexical-only record review are rejected explicitly', async t => {
  const db = local(t);
  const wrong = body(); wrong.snapshotId = 'different-release';
  assert.equal((await call(db, {method: 'POST', value: wrong})).status, 409);
  const wrongHash = body(); wrongHash.arabicSourceHash = '0'.repeat(64);
  assert.equal((await call(db, {method: 'POST', value: wrongHash})).status, 409);
  assert.equal((await call(db, {method: 'POST', value: body(event('bad-claim', 'accept', {claimId: 'does-not-exist'}))})).status, 422);
  assert.equal((await call(db, {method: 'POST', value: body(event('mention', 'accept', {claimId: 'mention:2:2:a'}))})).status, 422);
  assert.equal((await call(db)).value.revision, 0);
});

test('an Arabic-anchored personal proposal persists, retries idempotently and remains a personal draft', async t => {
  const db = local(t), before = JSON.stringify(DATA);
  const saved = await call(db, {method: 'POST', value: body(proposal())});
  assert.equal(saved.status, 200);
  assert.equal(saved.value.events[0].proposal.evidence.text, CORPUS.verses[1].arabic.slice(0, 3));
  const retry = await call(db, {method: 'POST', value: body(proposal())});
  assert.equal(retry.status, 200);
  assert.equal(retry.value.idempotent, true);
  const accepted = await call(db, {method: 'POST', value: body(event('accept-proposal', 'accept', {claimId: 'user-claim:test-a'}), 1)});
  assert.equal(accepted.status, 200);
  const graph = createOntology(CORPUS, DATA, {reviewLog: accepted.value});
  const claim = graph.verse('2:2').claims.find(c => c.id === 'user-claim:test-a');
  assert.equal(claim.status, 'user_draft');
  assert.equal(claim.reviewStatus, 'user_accepted');
  assert.equal(JSON.stringify(DATA), before);
});

test('proposal evidence, polarity, predicate and role validation reject bad semantic edits', async t => {
  const db = local(t);
  for (const change of [
    {evidence: {text: 'wrong', start: 0, end: 3}},
    {evidence: {text: 'دال', start: 1, end: 4}},
    {polarity: 'certainly-true'}, {predicateId: 'invented-predicate'}, {subjectId: 'invented-person'},
  ]) {
    const value = proposal(); Object.assign(value.proposal, change);
    assert.equal((await call(db, {method: 'POST', value: body(value)})).status, 422);
  }
  assert.equal((await call(db)).value.revision, 0);
});

test('user ledgers are isolated and a new snapshot retains explicit old-version history', async t => {
  const db = local(t);
  await call(db, {method: 'POST', value: body()});
  assert.equal((await call(db, {user: 'user-b'})).value.events.length, 0);
  assert.equal((await call(db, {user: 'user-b', path: '/api/ontology/status'})).value.availableSnapshots.length, 0);
  const v2 = {...DATA, metadata: {...DATA.metadata, snapshotId: 'test-fixture-v2', version: 'test-fixture-v2'}};
  assert.equal((await call(db, {}, v2)).value.revision, 0);
  const historical = await call(db, {path: '/api/ontology/reviews?snapshotId=' + DATA.metadata.snapshotId}, v2);
  assert.equal(historical.status, 200);
  assert.equal(historical.value.historical, true);
  assert.equal(historical.value.events.length, 1);
  assert.equal((await call(db, {method: 'POST', value: body()}, v2)).status, 409);
  assert.equal((await call(db, {user: 'user-b', path: '/api/ontology/reviews?snapshotId=' + DATA.metadata.snapshotId}, v2)).status, 404);
});

test('same snapshot ID cannot silently reuse a different Arabic source hash', async t => {
  const db = local(t);
  await call(db, {method: 'POST', value: body()});
  const changed = {...DATA, metadata: {...DATA.metadata, arabicSourceHash: '0'.repeat(64)}};
  assert.equal((await call(db, {}, changed)).status, 409);
  assert.equal((await call(db, {path: '/api/ontology/status'}, changed)).status, 409);
});

test('request enums, reasons, actor identity, media type and body limits are enforced', async t => {
  const db = local(t);
  for (const extra of [{reason: ''}, {reason: ' '.repeat(10)}, {action: 'source_attributed'}, {actor: 'scholar'}, {createdAt: 'invalid-date'}, {status: 'reviewed'}]) {
    assert.equal((await call(db, {method: 'POST', value: body(event('bad', 'accept', extra))})).status, 422);
  }
  assert.equal((await call(db, {method: 'POST', value: 'invalid'})).status, 400);
  assert.equal((await call(db, {method: 'POST', value: '{}', headers: {'Content-Type': 'text/plain'}})).status, 415);
  assert.equal((await call(db, {method: 'POST', value: 'x'.repeat(33000)})).status, 413);
  assert.equal((await call(db, {method: 'DELETE'})).status, 405);
  assert.equal((await call(db, {path: '/api/ontology/unknown'})).status, 404);
  assert.equal((await call(db)).value.revision, 0);
});

test('review history survives reopening the SQLite-backed D1 adapter', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'atlas-review-'));
  const path = join(directory, 'reviews.sqlite3');
  let db;
  try {
    db = createLocalD1({path});
    assert.equal((await call(db, {method: 'POST', value: body()})).status, 200);
    db.close();
    db = createLocalD1({path});
    const result = await call(db);
    assert.equal(result.value.events[0].id, 'event-a');
    assert.equal(result.value.revision, 1);
    assert.equal(result.response.headers.get('cache-control'), 'private, no-store');
  } finally { db?.close(); rmSync(directory, {recursive: true, force: true}); }
});
