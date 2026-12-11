/**
 * Authenticated, append-only personal review ledger for a compiled Arabic KG.
 * The immutable ontology snapshot is never modified by these endpoints.
 * D1 migrations are applied at deployment, never from a request handler.
 */
import {appendReview, validateReviewLog} from '../domain/ontology.mjs';

const MAX_BODY_BYTES = 32768;
const MAX_EVENTS = 10000;
const ID = /^[A-Za-z0-9][A-Za-z0-9:_./-]{0,199}$/;
const POST_FIELDS = new Set(['snapshotId', 'arabicSourceHash', 'expectedRevision', 'event']);
const EVENT_FIELDS = new Set(['id', 'claimId', 'verseId', 'action', 'reason', 'createdAt', 'actor', 'baseRevision', 'proposal']);
const ACTIONS = new Set(['accept', 'reject', 'flag', 'reset', 'propose']);

const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), {
  status,
  headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store',
    'Vary': 'Origin, oai-authenticated-user-id', 'X-Content-Type-Options': 'nosniff', ...headers},
});

class ApiError extends Error {
  constructor(status, code, message, extra = {}) { super(message); this.status = status; this.code = code; this.extra = extra; }
}

function object(value) { return value && typeof value === 'object' && !Array.isArray(value); }
function fail(status, code, message, extra) { throw new ApiError(status, code, message, extra); }
function checkedId(value, label) {
  if (typeof value !== 'string' || !ID.test(value)) fail(422, 'invalid_id', `${label} kimliği geçersiz.`);
  return value;
}
function sameJson(a, b) {
  const canonical = value => Array.isArray(value) ? value.map(canonical) : object(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

async function readJson(request) {
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') fail(415, 'json_required', 'İstek application/json biçiminde olmalıdır.');
  const declared = Number(request.headers.get('content-length'));
  if (declared > MAX_BODY_BYTES) fail(413, 'body_too_large', 'İstek boyutu sınırı aşıldı.');
  if (!request.body) fail(400, 'empty_body', 'İstek gövdesi boş.');
  const reader = request.body.getReader(), chunks = [];
  let total = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) { await reader.cancel(); fail(413, 'body_too_large', 'İstek boyutu sınırı aşıldı.'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes)); }
  catch { fail(400, 'invalid_json', 'Geçerli bir JSON gövdesi gerekli.'); }
}

function identity(request) {
  // Sites dispatch supplies this identity. The local preview injects its own
  // explicitly labelled development identity outside this production module.
  const id = request.headers.get('oai-authenticated-user-id');
  if (!id || id.length > 256 || /[\u0000-\u001f\u007f]/.test(id))
    fail(401, 'identity_required', 'Kalıcı çalışmalar için ChatGPT oturumu gerekli.');
  return id;
}

function checkWriteOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin || request.headers.get('sec-fetch-site') === 'cross-site')
    fail(403, 'origin_mismatch', 'Bu işlem uygulamanın kendi sayfasından yapılmalıdır.');
}

function snapshotIdentity(data) {
  const snapshotId = data?.metadata?.snapshotId || data?.metadata?.version;
  const arabicSourceHash = data?.metadata?.arabicSourceHash;
  if (!snapshotId || typeof arabicSourceHash !== 'string' || !/^[0-9a-f]{64}$/i.test(arabicSourceHash))
    fail(503, 'snapshot_unavailable', 'Ontoloji sürümü hazır değil.');
  checkedId(snapshotId, 'Ontoloji sürümü');
  return {snapshotId, arabicSourceHash};
}

async function readLedger(db, owner, info, {historical = false} = {}) {
  const rows = await db.batch([
    db.prepare('SELECT snapshot_id, arabic_source_hash, revision, updated_at FROM ontology_review_streams WHERE owner_id = ? AND snapshot_id = ?').bind(owner, info.snapshotId),
    db.prepare('SELECT payload_json, revision FROM ontology_review_events WHERE owner_id = ? AND snapshot_id = ? ORDER BY revision LIMIT ?').bind(owner, info.snapshotId, MAX_EVENTS + 1),
  ]);
  const stream = rows[0].results?.[0], stored = rows[1].results || [];
  if (!stream) {
    if (historical) fail(404, 'snapshot_history_missing', 'Bu kullanıcı için istenen sürüm geçmişi yok.');
    return {schemaVersion: 1, ...info, revision: 0, events: []};
  }
  if (stored.length > MAX_EVENTS || Number(stream.revision) > MAX_EVENTS)
    fail(503, 'history_limit', 'İnceleme geçmişi bu sürümün okuma sınırını aşıyor. Kayıtlar silinmedi.');
  if (stored.length !== Number(stream.revision) || stored.some((row, i) => Number(row.revision) !== i + 1))
    fail(503, 'history_inconsistent', 'İnceleme geçmişi doğrulanamadı. Kayıtlar değiştirilmedi.');
  if (!historical && stream.arabic_source_hash !== info.arabicSourceHash)
    fail(409, 'source_mismatch', 'Aynı sürüm kimliğinde Arapça kaynak özeti değişmiş. Yeni bir sürüm gerekli.');
  let events;
  try { events = stored.map(row => JSON.parse(row.payload_json)); }
  catch { fail(503, 'history_inconsistent', 'İnceleme geçmişi okunamadı. Kayıtlar değiştirilmedi.'); }
  return {schemaVersion: 1, snapshotId: stream.snapshot_id, arabicSourceHash: stream.arabic_source_hash,
    revision: Number(stream.revision), events};
}

function validatePost(body, info) {
  if (!object(body) || Object.keys(body).some(key => !POST_FIELDS.has(key)))
    fail(422, 'invalid_request', 'İnceleme isteğinin alanları geçersiz.');
  if (body.snapshotId !== info.snapshotId || body.arabicSourceHash !== info.arabicSourceHash)
    fail(409, 'snapshot_mismatch', 'Açık ontoloji sürümü değişmiş. Güncel sürümü yükleyip yeniden inceleyin.', {currentSnapshotId: info.snapshotId});
  if (!Number.isSafeInteger(body.expectedRevision) || body.expectedRevision < 0 || body.expectedRevision > MAX_EVENTS)
    fail(422, 'invalid_revision', 'Beklenen inceleme sürümü geçersiz.');
  const event = body.event;
  if (!object(event) || Object.keys(event).some(key => !EVENT_FIELDS.has(key)))
    fail(422, 'invalid_event', 'İnceleme olayının alanları geçersiz.');
  checkedId(event.id, 'İnceleme');
  checkedId(event.claimId, 'Anlam kaydı');
  if (!ACTIONS.has(event.action)) fail(422, 'invalid_action', 'İnceleme işlemi geçersiz.');
  if (typeof event.reason !== 'string' || !event.reason.trim() || event.reason.length > 4000)
    fail(422, 'reason_required', 'İnceleme için 1–4.000 karakterlik bir gerekçe yazın.');
  if (event.actor !== undefined && event.actor !== 'local-user')
    fail(422, 'invalid_actor', 'İnceleme yalnız kişisel çalışma olarak kaydedilebilir.');
  if (event.baseRevision !== undefined && event.baseRevision !== body.expectedRevision)
    fail(422, 'invalid_revision', 'Olayın dayandığı inceleme sürümü uyuşmuyor.');
  if (event.createdAt !== undefined && (typeof event.createdAt !== 'string' || !Number.isFinite(Date.parse(event.createdAt))))
    fail(422, 'invalid_date', 'İnceleme tarihi geçersiz.');
  return {...event, reason: event.reason.trim(), actor: 'local-user'};
}

function sameIntent(existing, requested) {
  const keys = ['id', 'claimId', 'verseId', 'action', 'reason', 'actor', 'proposal'];
  const left = Object.fromEntries(keys.filter(key => existing[key] !== undefined).map(key => [key, existing[key]]));
  const right = Object.fromEntries(keys.filter(key => requested[key] !== undefined).map(key => [key, requested[key]]));
  if (requested.createdAt !== undefined && new Date(requested.createdAt).toISOString() !== new Date(existing.createdAt).toISOString()) return false;
  return sameJson(left, right);
}

async function appendLedger(db, owner, info, body, snapshot, corpus) {
  const requested = validatePost(body, info);
  const current = await readLedger(db, owner, info);
  const existing = current.events.find(event => event.id === requested.id);
  if (existing) {
    // Recreate the submitted event at its original ledger position so proposal
    // defaults and exact Arabic source metadata normalize just as on first save.
    const index = current.events.indexOf(existing);
    let canonical;
    try {
      canonical = appendReview({...current, revision: index, events: current.events.slice(0, index)},
        {...requested, createdAt: requested.createdAt || existing.createdAt},
        {data: snapshot, corpus, expectedRevision: index}).events.at(-1);
    } catch { fail(409, 'event_id_conflict', 'Bu inceleme kimliği farklı bir kayıt için kullanılmış.'); }
    if (!sameIntent(existing, canonical)) fail(409, 'event_id_conflict', 'Bu inceleme kimliği farklı bir kayıt için kullanılmış.');
    return {...current, storage: 'd1', authenticated: true, idempotent: true};
  }
  if (current.revision !== body.expectedRevision)
    fail(409, 'revision_conflict', 'Başka bir kayıt sürümü ilerletti. Güncel incelemeleri yükleyin.', {currentRevision: current.revision});
  if (current.revision >= MAX_EVENTS) fail(409, 'history_limit', 'Bu sürümdeki inceleme kayıt sınırına ulaşıldı. Geçmiş kayıtlar korunuyor.');
  let next;
  try {
    const clean = validateReviewLog(current, {data: snapshot, corpus});
    next = appendReview(clean, requested, {data: snapshot, corpus, expectedRevision: body.expectedRevision});
  } catch (error) { fail(422, 'invalid_review', error.message || 'Anlam kaydı veya Arapça kanıt doğrulanamadı.'); }
  const event = next.events.at(-1), now = new Date().toISOString(), revision = body.expectedRevision + 1;
  const encoded = JSON.stringify(event);
  // Each statement is a separate prepared query. D1 batch commits these in one
  // transaction. A stale expectedRevision makes both writes no-ops.
  const result = await db.batch([
    db.prepare('INSERT INTO ontology_review_streams (owner_id, snapshot_id, arabic_source_hash, revision, updated_at) VALUES (?, ?, ?, 0, ?) ON CONFLICT(owner_id, snapshot_id) DO NOTHING').bind(owner, info.snapshotId, info.arabicSourceHash, now),
    db.prepare(`INSERT INTO ontology_review_events (owner_id, snapshot_id, event_id, revision, claim_id, action, payload_json, created_at)
      SELECT ?, ?, ?, ?, ?, ?, ?, ? FROM ontology_review_streams
      WHERE owner_id = ? AND snapshot_id = ? AND arabic_source_hash = ? AND revision = ?`).bind(
        owner, info.snapshotId, event.id, revision, event.claimId, event.action, encoded, event.createdAt,
        owner, info.snapshotId, info.arabicSourceHash, body.expectedRevision),
    db.prepare(`UPDATE ontology_review_streams SET revision = ?, updated_at = ?
      WHERE owner_id = ? AND snapshot_id = ? AND arabic_source_hash = ? AND revision = ?
      AND EXISTS (SELECT 1 FROM ontology_review_events WHERE owner_id = ? AND snapshot_id = ? AND event_id = ? AND revision = ?)`).bind(
        revision, now, owner, info.snapshotId, info.arabicSourceHash, body.expectedRevision,
        owner, info.snapshotId, event.id, revision),
    db.prepare('SELECT payload_json FROM ontology_review_events WHERE owner_id = ? AND snapshot_id = ? AND event_id = ?').bind(owner, info.snapshotId, event.id),
  ]);
  if (Number(result[1].meta?.changes) !== 1 || Number(result[2].meta?.changes) !== 1) {
    const saved = result[3].results?.[0];
    if (saved && sameIntent(JSON.parse(saved.payload_json), {...event, createdAt: requested.createdAt}))
      return {...await readLedger(db, owner, info), storage: 'd1', authenticated: true, idempotent: true};
    const latest = await readLedger(db, owner, info);
    fail(409, 'revision_conflict', 'Başka bir kayıt sürümü ilerletti. Güncel incelemeleri yükleyin.', {currentRevision: latest.revision});
  }
  return {...next, storage: 'd1', authenticated: true, idempotent: false};
}

/** Handle only /api/ontology routes; return null for the asset router. */
export async function handleOntologyApi(request, env, snapshot, corpus) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/ontology/')) return null;
  try {
    const owner = identity(request);
    if (!['/api/ontology/reviews', '/api/ontology/status'].includes(url.pathname))
      fail(404, 'not_found', 'Ontoloji işlemi bulunamadı.');
    const methods = url.pathname.endsWith('/status') ? ['GET'] : ['GET', 'POST'];
    if (!methods.includes(request.method)) return json({error: 'method_not_allowed', message: 'Bu yöntem desteklenmiyor.'}, 405, {Allow: methods.join(', ')});
    if (request.method === 'POST') checkWriteOrigin(request);
    const info = snapshotIdentity(snapshot);
    if (!env?.DB?.prepare || !env?.DB?.batch) fail(503, 'storage_unavailable', 'Kalıcı inceleme deposu yapılandırılmadı. Kayıt yapılmadı.');
    // A primary-backed session avoids returning an older ledger from a read
    // replica immediately after another device has appended a review.
    const db = typeof env.DB.withSession === 'function' ? env.DB.withSession('first-primary') : env.DB;
    if (url.pathname.endsWith('/status')) {
      const rows = await db.prepare('SELECT snapshot_id, arabic_source_hash, revision, updated_at FROM ontology_review_streams WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 100').bind(owner).all();
      const current = (rows.results || []).find(row => row.snapshot_id === info.snapshotId);
      if (current && current.arabic_source_hash !== info.arabicSourceHash)
        fail(409, 'source_mismatch', 'Aynı sürüm kimliğinde Arapça kaynak özeti değişmiş. Yeni bir sürüm gerekli.');
      return json({ok: true, storage: 'd1', authenticated: true, ...info,
        revision: Number(current?.revision || 0),
        reviewScope: 'personal', sourceOntologyMutable: false, maxEventsPerSnapshot: MAX_EVENTS,
        availableSnapshots: (rows.results || []).map(row => ({snapshotId: row.snapshot_id, arabicSourceHash: row.arabic_source_hash,
          revision: Number(row.revision), updatedAt: row.updated_at, active: row.snapshot_id === info.snapshotId}))});
    }
    if (request.method === 'GET') {
      const requestedId = url.searchParams.get('snapshotId') || info.snapshotId;
      checkedId(requestedId, 'Ontoloji sürümü');
      const historical = requestedId !== info.snapshotId;
      let ledger = await readLedger(db, owner, {...info, snapshotId: requestedId}, {historical});
      if (!historical) {
        try { ledger = validateReviewLog(ledger, {data: snapshot, corpus}); }
        catch { fail(503, 'history_inconsistent', 'Kayıtlı incelemeler bu ontoloji sürümüyle doğrulanamadı. Kayıtlar korunuyor.'); }
      }
      return json({...ledger, storage: 'd1', authenticated: true, historical, activeSnapshotId: info.snapshotId});
    }
    return json(await appendLedger(db, owner, info, await readJson(request), snapshot, corpus));
  } catch (error) {
    if (error instanceof ApiError) return json({error: error.code, message: error.message, ...error.extra}, error.status);
    // Never expose SQL, identity, stack traces or database details to the UI.
    return json({error: 'storage_error', message: 'Kalıcı kayıt işlemi tamamlanamadı. Başarı olarak işaretlenmedi; yeniden denemeden önce incelemeleri yenileyin.'}, 503);
  }
}
