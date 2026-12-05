'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../server/db');
const { collectState } = require('../server/ibge');
const { getState, ufDir } = require('../server/service');
const { createServer } = require('../server/index');
const { A, B, FIXTURE, fakeLive, failingLive } = require('./helpers');

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const mem = () => openDb({ sqliteFile: ':memory:', databaseUrl: '' });
const emptyDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lupa-fb-'));

test('interpretação SIDRA: taxas calculadas a partir de numerador/total', async () => {
  const records = [];
  const r = await collectState('33', fakeLive()(records));
  const a = r.municipalities.find((m) => m.code === A);
  const b = r.municipalities.find((m) => m.code === B);
  close(a.agua, 80); close(b.agua, 50);
  close(a.esgoto, 65); close(b.esgoto, 25);
  close(a.alfab, 95); close(b.alfab, 90);
  assert.equal(a.populacao, 1000); assert.equal(a.domicilios, 100); assert.equal(b.renda, 3000);
  assert.deepEqual(r.errors, {});
  assert.match(r.apiMeta.agua.classification, /rede geral/i);
  assert.equal(r.apiMeta.agua.table, '6803');
});

test('categoria inexistente na tabela gera erro explícito, não dado inventado', async () => {
  const fx = { ...FIXTURE, 'agua-meta': { ...FIXTURE['agua-meta'], classificacoes: [{ id: 61, nome: 'x', categorias: [{ id: 0, nome: 'Total' }, { id: 9, nome: 'Outra coisa' }] }] } };
  const r = await collectState('33', fakeLive(fx)([]));
  assert.ok(r.errors.agua);
  assert.equal(r.municipalities[0].agua, null);
});

test('banco: ao vivo grava e depois lê do cache; FK e UNIQUE funcionam', async () => {
  const db = await mem();
  const s1 = await getState(db, '33', { getter: fakeLive(), fallbackDir: emptyDir() });
  assert.equal(s1.source, 'live');
  const s2 = await getState(db, '33', { getter: failingLive(), fallbackDir: emptyDir() });
  assert.equal(s2.source, 'cache', 'dentro do TTL não chama a API');
  close(s2.municipalities.find((m) => m.code === A).agua, 80);
  assert.ok(s2.geoJson?.features?.length === 1);
  assert.equal(s2.apiMeta.agua.table, '6803');

  const tabelas = (await db.all("SELECT name FROM sqlite_master WHERE type='table'")).map((t) => t.name);
  for (const t of ['municipalities', 'indicators', 'municipality_indicators', 'api_cache']) assert.ok(tabelas.includes(t), t);
  await assert.rejects(() => db.run('INSERT INTO municipality_indicators (municipality_id, indicator_id, value, reference_year, collected_at) VALUES (999,999,1,2022,?)', ['x']), /FOREIGN KEY/i);
  const n = await db.get('SELECT COUNT(*) n FROM municipality_indicators WHERE is_test_data = 1');
  assert.equal(Number(n.n), 0, 'nenhum dado de teste no banco');
  await db.close();
});

test('refresh com API fora do ar usa a última coleta real guardada (cache-stale)', async () => {
  const db = await mem();
  await getState(db, '33', { getter: fakeLive(), fallbackDir: emptyDir() });
  const s = await getState(db, '33', { refresh: true, getter: failingLive(), fallbackDir: emptyDir() });
  assert.equal(s.source, 'cache-stale');
  assert.match(s.message, /indisponível/);
  await db.close();
});

test('Plano B: API fora do ar e banco vazio -> lê JSON real salvo em data/fallback', async () => {
  const dir = emptyDir();
  const records = [];
  await collectState('33', fakeLive()(records));
  fs.mkdirSync(ufDir('33', dir), { recursive: true });
  for (const r of records) fs.writeFileSync(path.join(ufDir('33', dir), `${r.key}.json`), JSON.stringify({ url: r.url, collectedAt: '2026-01-02T03:04:05.000Z', body: r.body }));
  const db = await mem();
  const s = await getState(db, '33', { getter: failingLive(), fallbackDir: dir });
  assert.equal(s.source, 'fallback');
  assert.equal(s.collectedAt, '2026-01-02T03:04:05.000Z');
  assert.match(s.message, /amostra oficial armazenada localmente/);
  close(s.municipalities.find((m) => m.code === B).agua, 50);
  await db.close();
});

test('sem API, sem cache e sem Plano B -> "unavailable", sem nenhum número', async () => {
  const db = await mem();
  const s = await getState(db, '33', { getter: failingLive(), fallbackDir: emptyDir() });
  assert.equal(s.source, 'unavailable');
  assert.deepEqual(s.municipalities, []);
  await db.close();
});

test('HTTP: /api/health, /api/state, estáticos e proteção contra path traversal', async () => {
  const db = await mem();
  const server = createServer(db);
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await (await fetch(`${base}/api/health`)).json()).ok, true);
    const html = await fetch(`${base}/`);
    assert.equal(html.status, 200);
    assert.match(await html.text(), /Lupa Territorial/);
    assert.equal((await fetch(`${base}/calc.js`)).status, 200);
    assert.equal((await fetch(`${base}/..%2Fpackage.json`)).status === 200, false);
    assert.equal((await fetch(`${base}/api/inexistente`)).status, 404);
    assert.equal((await fetch(`${base}/`, { method: 'POST' })).status, 405);
  } finally { server.close(); await db.close(); }
});
