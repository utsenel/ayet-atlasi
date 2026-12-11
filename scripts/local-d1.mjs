/** Local development/test implementation of the small D1 API used by reviews. */
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, readdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';

export function createLocalD1({path = ':memory:', migrationDir = resolve(import.meta.dirname, '../drizzle')} = {}) {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), {recursive: true});
  const sqlite = new DatabaseSync(path);
  sqlite.exec('PRAGMA foreign_keys=ON');
  sqlite.exec('PRAGMA journal_mode=WAL');
  sqlite.exec('CREATE TABLE IF NOT EXISTS __local_ontology_migrations (name TEXT PRIMARY KEY, sha256 TEXT NOT NULL)');
  try {
    const files = readdirSync(migrationDir).filter(name => name.endsWith('.sql')).sort();
    for (const name of files) {
      const sql = readFileSync(resolve(migrationDir, name), 'utf8');
      const hash = createHash('sha256').update(sql).digest('hex');
      const prior = sqlite.prepare('SELECT sha256 FROM __local_ontology_migrations WHERE name = ?').get(name);
      if (prior) {
        if (prior.sha256 !== hash) throw new Error(`Uygulanmış yerel migration değişmiş: ${name}`);
        continue;
      }
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        for (const statement of sql.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean)) sqlite.exec(statement);
        sqlite.prepare('INSERT INTO __local_ontology_migrations VALUES (?, ?)').run(name, hash);
        sqlite.exec('COMMIT');
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    }
  } catch (error) { sqlite.close(); throw error; }

  class Statement {
    constructor(sql, values = []) { this.sql = sql; this.values = values; this.owner = sqlite; }
    bind(...values) { return new Statement(this.sql, values); }
    execute() {
      const prepared = sqlite.prepare(this.sql);
      if (prepared.columns().length) {
        const results = prepared.all(...this.values).map(row => ({...row}));
        return {success: true, results, meta: {changes: 0, rows_read: results.length, rows_written: 0}};
      }
      const result = prepared.run(...this.values);
      return {success: true, results: [], meta: {changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid), rows_read: 0, rows_written: Number(result.changes)}};
    }
    async all() { return this.execute(); }
    async run() { return this.execute(); }
    async first(column) {
      const row = this.execute().results[0];
      return row ? column ? row[column] ?? null : row : null;
    }
  }

  return {
    prepare(sql) { if (typeof sql !== 'string') throw new TypeError('SQL bir metin olmalıdır.'); return new Statement(sql); },
    async batch(statements) {
      if (!Array.isArray(statements) || statements.some(s => !(s instanceof Statement) || s.owner !== sqlite)) throw new TypeError('Aynı D1 deposuna ait hazırlanmış sorgular gerekli.');
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map(statement => statement.execute());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
    close() { sqlite.close(); },
  };
}
