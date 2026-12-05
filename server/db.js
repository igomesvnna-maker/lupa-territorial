'use strict';
/**
 * Camada de banco de dados.
 *  - Sem DATABASE_URL  -> SQLite (arquivo local, modulo embutido node:sqlite, Node >= 22.13).
 *  - Com DATABASE_URL  -> PostgreSQL (pacote opcional "pg"), para a versao publicada.
 * Todas as consultas usam "?" como marcador; no Postgres sao convertidas para $1, $2...
 * Guarda APENAS dados publicos e agregados. Nenhum dado pessoal.
 */
const path = require('node:path');
const fs = require('node:fs');

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS municipalities (
    id          {PK},
    ibge_code   TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    state       TEXT NOT NULL,
    state_code  INTEGER NOT NULL,
    created_at  TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS indicators (
    id             {PK},
    slug           TEXT NOT NULL UNIQUE,
    name           TEXT NOT NULL,
    description    TEXT,
    unit           TEXT NOT NULL,
    source         TEXT NOT NULL,
    table_code     TEXT,
    variable_code  TEXT,
    classification TEXT,
    reference_year INTEGER NOT NULL,
    endpoint       TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS municipality_indicators (
    id              {PK},
    municipality_id INTEGER NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
    indicator_id    INTEGER NOT NULL REFERENCES indicators(id) ON DELETE CASCADE,
    value           {REAL},
    raw_value       {REAL},
    reference_year  INTEGER NOT NULL,
    collected_at    TEXT NOT NULL,
    is_test_data    INTEGER NOT NULL DEFAULT 0,
    UNIQUE (municipality_id, indicator_id, reference_year)
  )`,
  `CREATE TABLE IF NOT EXISTS api_cache (
    id              {PK},
    municipality_id INTEGER REFERENCES municipalities(id) ON DELETE CASCADE,
    state_code      INTEGER,
    source          TEXT NOT NULL,
    cache_key       TEXT NOT NULL,
    endpoint        TEXT NOT NULL,
    response_json   TEXT NOT NULL,
    collected_at    TEXT NOT NULL,
    reference_year  INTEGER,
    UNIQUE (state_code, cache_key)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mi_municipality ON municipality_indicators(municipality_id)`,
  `CREATE INDEX IF NOT EXISTS idx_mi_indicator ON municipality_indicators(indicator_id)`,
  `CREATE INDEX IF NOT EXISTS idx_municipalities_state ON municipalities(state_code)`,
];

function toPg(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function openSqlite(file) {
  const { DatabaseSync } = require('node:sqlite');
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA journal_mode = WAL');
  return {
    dialect: 'sqlite',
    async all(sql, params = []) { return db.prepare(sql).all(...params); },
    async get(sql, params = []) { return db.prepare(sql).get(...params) ?? null; },
    async run(sql, params = []) { return db.prepare(sql).run(...params); },
    async exec(sql) { db.exec(sql); },
    async tx(fn) {
      db.exec('BEGIN');
      try { const r = await fn(this); db.exec('COMMIT'); return r; }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    },
    async close() { db.close(); },
  };
}

async function openPostgres(url) {
  let pg;
  try { pg = require('pg'); }
  catch { throw new Error('DATABASE_URL definido, mas o pacote "pg" nao esta instalado. Rode: npm install pg'); }
  const ssl = process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false };
  const pool = new pg.Pool({ connectionString: url, ssl });
  const make = (client) => ({
    dialect: 'postgres',
    async all(sql, params = []) { return (await client.query(toPg(sql), params)).rows; },
    async get(sql, params = []) { return (await client.query(toPg(sql), params)).rows[0] ?? null; },
    async run(sql, params = []) { return client.query(toPg(sql), params); },
    async exec(sql) { return client.query(sql); },
  });
  const base = make(pool);
  return {
    ...base,
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const r = await fn(make(client));
        await client.query('COMMIT');
        return r;
      } catch (e) { await client.query('ROLLBACK'); throw e; }
      finally { client.release(); }
    },
    async close() { await pool.end(); },
  };
}

async function openDb(opts = {}) {
  const url = opts.databaseUrl ?? process.env.DATABASE_URL;
  const db = url
    ? await openPostgres(url)
    : await openSqlite(opts.sqliteFile ?? process.env.SQLITE_FILE ?? path.join(__dirname, '..', 'data', 'lupa.sqlite'));
  const pk = db.dialect === 'postgres' ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const real = db.dialect === 'postgres' ? 'DOUBLE PRECISION' : 'REAL';
  for (const stmt of SCHEMA) await db.exec(stmt.replace(/\{PK\}/g, pk).replace(/\{REAL\}/g, real));
  return db;
}

module.exports = { openDb, SCHEMA };
