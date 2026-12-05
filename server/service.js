'use strict';
/**
 * Orquestra: banco/cache -> API ao vivo -> (falha) -> ultimo dado salvo no banco -> JSON real do Plano B.
 * Nenhum numero e inventado: se nada estiver disponivel, devolve source = "unavailable".
 */
const fs = require('node:fs');
const path = require('node:path');
const { collectState, INDICATORS, PERIOD } = require('./ibge');

const FALLBACK_DIR = process.env.FALLBACK_DIR || path.join(__dirname, '..', 'data', 'fallback');
const TTL_HOURS = Number(process.env.CACHE_TTL_HOURS ?? 24);
const HTTP_TIMEOUT_MS = Number(process.env.HTTP_TIMEOUT_MS ?? 25000);
const IPEADATA_BASE = process.env.IPEADATA_BASE || 'http://www.ipeadata.gov.br/api/odata4';

async function fetchJson(url, timeoutMs = HTTP_TIMEOUT_MS, retries = 1) {
  let last;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} em ${new URL(url).host}`);
      return await res.json();
    } catch (e) { last = e; }
    finally { clearTimeout(timer); }
  }
  throw last;
}

/** get() ao vivo: registra cada resposta real para gravar no banco / no Plano B. */
function liveGetter(records) {
  return async (key, url) => {
    const body = await fetchJson(url);
    records.push({ key, url, body, collectedAt: new Date().toISOString() });
    return body;
  };
}

function ufDir(uf, dir = FALLBACK_DIR) { return path.join(dir, `uf-${uf}`); }

/** get() do Plano B: le a resposta real salva por `npm run collect:fallback`. */
function fallbackGetter(uf, dir, seen) {
  return async (key) => {
    const file = path.join(ufDir(uf, dir), `${key}.json`);
    let saved;
    try { saved = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch { throw new Error(`arquivo de Plano B ausente: ${path.relative(process.cwd(), file)}`); }
    seen.push(saved.collectedAt);
    return saved.body;
  };
}

function hasFallback(uf, dir = FALLBACK_DIR) {
  return fs.existsSync(path.join(ufDir(uf, dir), 'localidades-municipios.json'));
}

/* ---------------------------- persistencia ---------------------------- */

async function persist(db, result, records, collectedAt) {
  const ufId = Number(result.uf.id);
  await db.tx(async (t) => {
    for (const m of result.municipalities) {
      await t.run(
        `INSERT INTO municipalities (ibge_code, name, state, state_code, created_at) VALUES (?,?,?,?,?)
         ON CONFLICT(ibge_code) DO UPDATE SET name = excluded.name, state = excluded.state, state_code = excluded.state_code`,
        [m.code, m.name, result.uf.sigla, ufId, collectedAt]);
    }
    for (const [slug, spec] of Object.entries(INDICATORS)) {
      const meta = result.apiMeta[slug];
      await t.run(
        `INSERT INTO indicators (slug, name, description, unit, source, table_code, variable_code, classification, reference_year, endpoint)
         VALUES (?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(slug) DO UPDATE SET name = excluded.name, description = excluded.description, unit = excluded.unit, source = excluded.source,
           table_code = excluded.table_code, variable_code = excluded.variable_code, classification = excluded.classification,
           reference_year = excluded.reference_year, endpoint = excluded.endpoint`,
        [slug, spec.name, spec.description, spec.unit, meta?.source ?? 'IBGE Agregados/SIDRA (Censo 2022)', spec.table,
         meta?.variable ?? spec.variable, meta?.classification ?? null, Number(PERIOD), meta?.url ?? null]);
    }
    const muniRows = await t.all('SELECT id, ibge_code FROM municipalities WHERE state_code = ?', [ufId]);
    const muniId = new Map(muniRows.map((r) => [String(r.ibge_code), r.id]));
    const indRows = await t.all('SELECT id, slug FROM indicators');
    const indId = new Map(indRows.map((r) => [r.slug, r.id]));

    await t.run('DELETE FROM municipality_indicators WHERE municipality_id IN (SELECT id FROM municipalities WHERE state_code = ?)', [ufId]);
    for (const m of result.municipalities) {
      for (const slug of Object.keys(INDICATORS)) {
        const v = m[slug];
        if (v == null) continue;
        await t.run(
          `INSERT INTO municipality_indicators (municipality_id, indicator_id, value, raw_value, reference_year, collected_at, is_test_data)
           VALUES (?,?,?,?,?,?,0)`,
          [muniId.get(m.code), indId.get(slug), v, v, Number(PERIOD), collectedAt]);
      }
    }
    const cacheRows = [...records, { key: 'uf-info', url: 'derivado', body: result.uf, collectedAt }, { key: 'api-meta', url: 'derivado', body: result.apiMeta, collectedAt }];
    for (const r of cacheRows) {
      await t.run(
        `INSERT INTO api_cache (municipality_id, state_code, source, cache_key, endpoint, response_json, collected_at, reference_year)
         VALUES (NULL,?,?,?,?,?,?,?)
         ON CONFLICT(state_code, cache_key) DO UPDATE SET source = excluded.source, endpoint = excluded.endpoint,
           response_json = excluded.response_json, collected_at = excluded.collected_at, reference_year = excluded.reference_year`,
        [ufId, 'IBGE', r.key, r.url, JSON.stringify(r.body), r.collectedAt ?? collectedAt, Number(PERIOD)]);
    }
  });
}

async function readFromDb(db, uf) {
  const rows = await db.all(
    `SELECT m.ibge_code, m.name, m.state, i.slug, mi.value, mi.collected_at
       FROM municipalities m
       LEFT JOIN municipality_indicators mi ON mi.municipality_id = m.id
       LEFT JOIN indicators i ON i.id = mi.indicator_id
      WHERE m.state_code = ?
      ORDER BY m.name`, [Number(uf)]);
  if (!rows.length) return null;
  const byCode = new Map();
  let collectedAt = null;
  for (const r of rows) {
    const code = String(r.ibge_code);
    if (!byCode.has(code)) byCode.set(code, { code, name: r.name, uf: r.state, populacao: null, domicilios: null, agua: null, esgoto: null, alfab: null, renda: null });
    if (r.slug) byCode.get(code)[r.slug] = r.value;
    if (r.collected_at && (!collectedAt || r.collected_at > collectedAt)) collectedAt = r.collected_at;
  }
  if (!collectedAt) return null;
  const cached = async (key) => {
    const row = await db.get('SELECT response_json FROM api_cache WHERE state_code = ? AND cache_key = ?', [Number(uf), key]);
    return row ? JSON.parse(row.response_json) : null;
  };
  const first = [...byCode.values()][0];
  return {
    uf: (await cached('uf-info')) ?? { id: Number(uf), sigla: first.uf, nome: first.uf },
    municipalities: [...byCode.values()],
    geoJson: await cached('malha'),
    apiMeta: (await cached('api-meta')) ?? {},
    collectedAt, notes: [],
  };
}

const ageHours = (iso) => (Date.now() - new Date(iso).getTime()) / 3.6e6;

/* ------------------------------- API publica ------------------------------- */

async function getState(db, uf, opts = {}) {
  const { refresh = false, forceFallback = false, fallbackDir = FALLBACK_DIR, getter } = opts;
  const messages = [];

  if (!forceFallback) {
    const cached = await readFromDb(db, uf);
    if (cached && !refresh && ageHours(cached.collectedAt) < TTL_HOURS) return { source: 'cache', ...cached };

    try {
      const records = [];
      const result = await collectState(uf, getter ? getter(records) : liveGetter(records));
      const collectedAt = new Date().toISOString();
      await persist(db, result, records, collectedAt);
      return { source: 'live', ...result, collectedAt };
    } catch (e) {
      messages.push(`API ao vivo indisponível: ${e.message}`);
      if (cached) {
        return { source: 'cache-stale', ...cached, notes: [...messages], message: 'Fonte principal temporariamente indisponível. Exibindo a última coleta real guardada no banco.' };
      }
    }
  }

  if (hasFallback(uf, fallbackDir)) {
    try {
      const seen = [];
      const result = await collectState(uf, fallbackGetter(uf, fallbackDir, seen));
      const collectedAt = seen.filter(Boolean).sort()[0] ?? null;
      return { source: 'fallback', ...result, collectedAt, notes: [...messages, ...result.notes],
        message: 'Fonte principal temporariamente indisponível. Exibindo amostra oficial armazenada localmente.' };
    } catch (e) { messages.push(`Plano B inválido: ${e.message}`); }
  } else {
    messages.push('Plano B não encontrado (rode "npm run collect:fallback" com internet para gerá-lo).');
  }

  return { source: 'unavailable', uf: { id: Number(uf) }, municipalities: [], geoJson: null, apiMeta: {}, collectedAt: null, notes: messages,
    message: 'Não foi possível obter os dados da API e não há amostra de Plano B salva. Nenhum valor é exibido para não inventar números.' };
}

async function getStates(opts = {}) {
  const { urls } = require('./ibge');
  try {
    const list = await fetchJson(urls.estados(), 12000, 0);
    if (Array.isArray(list) && list.length >= 27) return { source: 'live', states: list.map((u) => ({ id: u.id, sigla: u.sigla, nome: u.nome })) };
  } catch { /* cai no Plano B */ }
  const dir = opts.fallbackDir ?? FALLBACK_DIR;
  try {
    for (const d of fs.readdirSync(dir)) {
      const f = path.join(dir, d, 'localidades-estados.json');
      if (fs.existsSync(f)) {
        const list = JSON.parse(fs.readFileSync(f, 'utf8')).body;
        return { source: 'fallback', states: list.map((u) => ({ id: u.id, sigla: u.sigla, nome: u.nome })) };
      }
    }
  } catch { /* ignora */ }
  return { source: 'unavailable', states: [] };
}

let ipeaCache = null;
async function ipeadataStatus() {
  if (ipeaCache && Date.now() - ipeaCache.at < 3.6e6) return ipeaCache.value;
  // Varias formas de consulta, da mais simples a mais completa: a API OData do Ipeadata
  // ja rejeitou consultas com $select/$top (HTTP 400) no teste feito pela dupla.
  const filter = encodeURIComponent("contains(SERNOME,'ulnerabilidade')");
  const base = IPEADATA_BASE.replace(/^https?:/, '');
  const candidates = [
    `http:${base}/Metadados?$filter=${filter}`,
    `https:${base}/Metadados?$filter=${filter}`,
    `http:${base}/Metadados?$filter=${filter}&$select=SERCODIGO,SERNOME`,
  ];
  const attempts = [];
  let value = null;
  for (const url of candidates) {
    try {
      const json = await fetchJson(url, 15000, 0);
      const series = (json.value ?? []).map((x) => ({ code: x.SERCODIGO, name: x.SERNOME })).slice(0, 20);
      value = { reachable: true, url, series,
        message: series.length
          ? `API do Ipeadata acessível. Séries com "vulnerabilidade" no nome: ${series.length}. Nenhuma foi usada no índice: é preciso confirmar manualmente se existe série municipal para este período (ver README).`
          : 'API do Ipeadata acessível, mas nenhuma série com "vulnerabilidade" no nome foi encontrada. O índice usa apenas dados do IBGE.' };
      break;
    } catch (e) { attempts.push(`${url} -> ${e.message}`); }
  }
  if (!value) {
    value = { reachable: false, url: candidates[0], series: [], attempts,
      message: `Não foi possível consultar séries do Ipeadata agora (${attempts.length} tentativas, última: ${attempts[attempts.length - 1].split(' -> ')[1]}). Nenhuma série de renda/IVS do Ipeadata foi usada; a renda exibida é do IBGE (Censo 2022, tabela 10295).` };
  }
  ipeaCache = { at: Date.now(), value };
  return value;
}

module.exports = { getState, getStates, ipeadataStatus, readFromDb, persist, fetchJson, liveGetter, fallbackGetter, hasFallback, FALLBACK_DIR, ufDir };
