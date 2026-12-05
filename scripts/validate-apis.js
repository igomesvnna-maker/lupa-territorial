#!/usr/bin/env node
'use strict';
/**
 * Confere, nas APIs oficiais, cada tabela/variavel/categoria usada e gera docs/API_VALIDATION.md
 * com URL, tabela, variavel, classificacao, periodo, nivel territorial e exemplo real de resposta.
 * Uso: npm run validate:apis      (precisa de internet)
 */
const fs = require('node:fs');
const path = require('node:path');
const { INDICATORS, PERIOD, urls, findClassification } = require('../server/ibge');
const { fetchJson } = require('../server/service');

const RIO = '3304557';
const UF = '33';
const out = [];
const log = (s = '') => { out.push(s); console.log(s); };
const block = (obj) => '```json\n' + JSON.stringify(obj, null, 2).slice(0, 1500) + '\n```';

(async () => {
  log('# Validação das APIs oficiais');
  log(`\nGerado em ${new Date().toISOString()} por \`npm run validate:apis\`. Município de exemplo: Rio de Janeiro (${RIO}). Período: ${PERIOD}. Nível territorial: N6 (município).\n`);
  let problems = 0;

  for (const slug of ['populacao', 'agua', 'esgoto', 'alfab', 'renda']) {
    const spec = INDICATORS[slug];
    log(`\n## ${spec.name} (\`${slug}\`)`);
    try {
      const metaUrl = urls.meta(spec.table);
      const meta = await fetchJson(metaUrl, 25000, 1);
      log(`- Metadados: ${metaUrl}`);
      log(`- Tabela ${spec.table}: **${meta.nome}**`);
      log(`- Níveis territoriais: ${(meta.nivelTerritorial?.Administrativo ?? []).join(', ')}`);
      const v = (meta.variaveis ?? []).find((x) => String(x.id) === spec.variable);
      if (!v) { problems++; log(`- ❌ Variável ${spec.variable} NÃO existe. Variáveis: ${(meta.variaveis ?? []).map((x) => `${x.id}=${x.nome}`).join(' | ')}`); continue; }
      log(`- Variável ${v.id}: **${v.nome}** (unidade: ${v.unidade})`);
      let cls = null;
      let dataUrl;
      if (spec.kind === 'ratio' || spec.kind === 'alfab') {
        const found = findClassification(meta, spec.targetRegex, spec.fallbackRegex ?? null);
        if (!found) {
          problems++;
          log(`- ❌ Categoria alvo não encontrada. Classificações: ${(meta.classificacoes ?? []).map((c) => `${c.id}=${c.nome} [${(c.categorias ?? []).slice(0, 12).map((k) => `${k.id}:${k.nome}`).join('; ')}]`).join(' || ')}`);
          continue;
        }
        cls = found;
        log(`- Classificação ${found.cls.id}: **${found.cls.nome}**`);
        log(`- Categoria alvo ${found.target.id}: **${found.target.nome}** | Total ${found.total.id}: **${found.total.nome}**`);
        dataUrl = urls.data(spec.table, spec.variable, UF, `${found.cls.id}[${found.total.id},${found.target.id}]`).replace(`N6[N3[${UF}]]`, `N6[${RIO}]`);
      } else {
        dataUrl = urls.data(spec.table, spec.variable, UF).replace(`N6[N3[${UF}]]`, `N6[${RIO}]`);
      }
      const data = await fetchJson(dataUrl, 25000, 1);
      log(`- URL de dados (Rio): ${dataUrl}`);
      log('- Exemplo de resposta real:\n' + block(data));
      if (!data?.[0]?.resultados?.length) { problems++; log('- ❌ Resposta sem resultados.'); }
    } catch (e) { problems++; log(`- ❌ Falha: ${e.message}`); }
  }

  log('\n## Localidades');
  try {
    const url = urls.municipios(UF);
    const list = await fetchJson(url, 25000, 1);
    log(`- URL: ${url}\n- Municípios retornados: **${list.length}**; Rio de Janeiro presente: **${list.some((m) => String(m.id) === RIO)}**`);
  } catch (e) { problems++; log(`- ❌ Falha: ${e.message}`); }

  log('\n## Malhas');
  try {
    const url = urls.malha(UF);
    const geo = await fetchJson(url, 40000, 1);
    const f = geo.features?.[0];
    log(`- URL: ${url}\n- Features: **${geo.features?.length}**; propriedades da 1ª: \`${JSON.stringify(f?.properties)}\` (o código do município precisa estar em \`codarea\`)`);
    if (!f?.properties?.codarea) { problems++; log('- ❌ Sem propriedade `codarea`: ajuste public/index.html (renderMap).'); }
  } catch (e) { problems++; log(`- ❌ Falha: ${e.message}`); }

  log('\n## Ipeadata (OData)');
  try {
    const { ipeadataStatus } = require('../server/service');
    const s = await ipeadataStatus();
    log(`- URL: ${s.url}\n- Acessível: **${s.reachable}**\n- ${s.message}`);
    if (s.series.length) log('- Séries encontradas (confirme manualmente o nível territorial de cada uma):\n' + s.series.map((x) => `  - \`${x.code}\` — ${x.name}`).join('\n'));
  } catch (e) { log(`- Falha: ${e.message}`); }

  log(`\n---\n**Resultado: ${problems === 0 ? 'todas as verificações passaram' : problems + ' problema(s) — corrija server/ibge.js antes de publicar'}.**`);
  fs.mkdirSync(path.join(__dirname, '..', 'docs'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'API_VALIDATION.md'), out.join('\n') + '\n');
  console.log('\nRelatório salvo em docs/API_VALIDATION.md');
  process.exit(problems ? 1 : 0);
})();
