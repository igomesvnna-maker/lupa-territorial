#!/usr/bin/env node
'use strict';
/**
 * Baixa respostas REAIS das APIs oficiais e as salva em data/fallback/uf-XX/ (Plano B).
 * Uso:  npm run collect:fallback            (UF 33 = Rio de Janeiro)
 *       node scripts/collect-fallback.js 35 (outra UF)
 * Precisa de internet. So grava se TODOS os indicadores forem interpretados com sucesso,
 * para nunca salvar um Plano B incompleto ou invalido.
 */
const fs = require('node:fs');
const path = require('node:path');
const { collectState } = require('../server/ibge');
const { liveGetter, ufDir, FALLBACK_DIR } = require('../server/service');

(async () => {
  const uf = process.argv[2] || '33';
  const records = [];
  console.log(`Coletando UF ${uf} nas APIs oficiais do IBGE...`);
  const result = await collectState(uf, liveGetter(records));

  const failed = Object.entries(result.errors);
  if (failed.length || !result.geoJson) {
    console.error('\nColeta INCOMPLETA - nada foi gravado.');
    for (const [k, v] of failed) console.error(`  - ${k}: ${v}`);
    if (!result.geoJson) console.error('  - malha: sem GeoJSON');
    console.error('\nRode "npm run validate:apis", corrija config em server/ibge.js (tabela/variavel/categoria) e tente de novo.');
    process.exit(1);
  }

  const dir = ufDir(uf, FALLBACK_DIR);
  fs.mkdirSync(dir, { recursive: true });
  const manifest = { uf: result.uf, collectedAt: new Date().toISOString(), municipalities: result.municipalities.length, files: [] };
  for (const r of records) {
    fs.writeFileSync(path.join(dir, `${r.key}.json`), JSON.stringify({ url: r.url, collectedAt: r.collectedAt, body: r.body }));
    manifest.files.push({ file: `${r.key}.json`, url: r.url, collectedAt: r.collectedAt });
  }
  fs.writeFileSync(path.join(dir, 'MANIFEST.json'), JSON.stringify(manifest, null, 2));
  const semDado = (k) => result.municipalities.filter((m) => m[k] == null).length;
  console.log(`\nOK: ${records.length} arquivos salvos em ${path.relative(process.cwd(), dir)}`);
  console.log(`Municipios: ${result.municipalities.length} | sem valor -> agua:${semDado('agua')} esgoto:${semDado('esgoto')} alfab:${semDado('alfab')} renda:${semDado('renda')}`);
  console.log('Faca commit desses arquivos: eles sao o Plano B exigido pela atividade.');
})().catch((e) => { console.error('Falha na coleta:', e.message); process.exit(1); });
