'use strict';
/**
 * Integracao com as APIs abertas do IBGE (Localidades, Agregados/SIDRA e Malhas).
 *
 * IMPORTANTE: os numeros de tabela/variavel abaixo sao PONTOS DE PARTIDA (vieram do enunciado e do
 * prototipo). Rode `npm run validate:apis` para confirma-los na API oficial antes de publicar.
 * As categorias (ex.: "rede geral") NAO sao fixas: sao descobertas nos metadados da tabela por texto.
 *
 * Toda requisicao passa por `get(key, url)`:
 *   - modo ao vivo: faz fetch e devolve o JSON;
 *   - modo Plano B: le a resposta real salva em data/fallback/uf-XX/<key>.json.
 * Assim o mesmo codigo de interpretacao serve para os dois caminhos.
 */

const BASE = 'https://servicodados.ibge.gov.br/api';
const PERIOD = '2022';

const INDICATORS = {
  populacao:  { name: 'População residente', unit: 'pessoas', table: '4714', variable: '93', kind: 'simple', description: 'Total municipal (Censo 2022). Indicador de contexto; não entra no índice.' },
  domicilios: { name: 'Domicílios particulares permanentes ocupados', unit: 'domicílios', table: '6803', variable: '381', kind: 'derived', description: 'Categoria "Total" da tabela de abastecimento de água. Indicador de contexto; não entra no índice.' },
  agua:       { name: 'Abastecimento de água por rede geral', unit: '%', table: '6803', variable: '381', kind: 'ratio',
                targetRegex: /rede geral.*forma principal/i, fallbackRegex: /rede geral/i,
                description: 'Domicílios com ligação à rede geral como forma principal ÷ total de domicílios × 100.' },
  esgoto:     { name: 'Esgotamento sanitário adequado', unit: '%', table: '6805', variable: '381', kind: 'ratio',
                targetRegex: /rede geral.*fossa.*ligada/i, fallbackRegex: /rede geral/i,
                description: 'Domicílios com rede geral, pluvial ou fossa ligada à rede ÷ total de domicílios × 100.' },
  alfab:      { name: 'Taxa de alfabetização (15 anos ou mais)', unit: '%', table: '9542', variable: '950', kind: 'alfab',
                targetRegex: /^alfabetizad[ao]s?$/i,
                description: 'Pessoas alfabetizadas com 15 anos ou mais ÷ total de pessoas com 15 anos ou mais × 100.' },
  renda:      { name: 'Rendimento nominal médio mensal domiciliar per capita', unit: 'R$', table: '10295', variable: '13431', kind: 'simple', description: 'Indicador complementar do IBGE/Censo 2022 (não é do Ipeadata).' },
};

const urls = {
  estados: () => `${BASE}/v1/localidades/estados?orderBy=nome`,
  municipios: (uf) => `${BASE}/v1/localidades/estados/${uf}/municipios`,
  meta: (table) => `${BASE}/v3/agregados/${table}/metadados`,
  data: (table, variable, uf, cls) =>
    `${BASE}/v3/agregados/${table}/periodos/${PERIOD}/variaveis/${variable}?localidades=N6[N3[${uf}]]` + (cls ? `&classificacao=${cls}` : ''),
  malha: (uf) => `${BASE}/v3/malhas/estados/${uf}?intrarregiao=municipio&formato=application/vnd.geo+json&qualidade=minima`,
};

function parseIbgeNum(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isNaN(v) ? null : v;
  const s = String(v).trim();
  if (!s || ['-', '..', '...', 'X'].includes(s)) return null;
  const n = Number(s.replace(',', '.'));
  return Number.isNaN(n) ? null : n;
}

const yearValue = (serie) => parseIbgeNum(serie?.[PERIOD] ?? Object.values(serie || {})[0]);

/** Resposta simples (sem classificacao) -> Map(codigo -> valor) */
function seriesMap(json) {
  const map = new Map();
  for (const res of json?.[0]?.resultados ?? []) {
    for (const s of res.series ?? []) {
      const code = String(s.localidade?.id ?? '');
      if (code) map.set(code, yearValue(s.serie));
    }
  }
  return map;
}

/** Procura, nos metadados, uma classificacao que tenha "Total" e uma categoria alvo. */
function findClassification(meta, targetRegex, fallbackRegex) {
  for (const cls of meta?.classificacoes ?? []) {
    const cats = cls.categorias ?? [];
    const total = cats.find((c) => /^total$/i.test(String(c.nome).trim()));
    const target = cats.find((c) => targetRegex.test(c.nome)) || (fallbackRegex && cats.find((c) => fallbackRegex.test(c.nome)));
    if (total && target) return { cls, total, target };
  }
  return null;
}

/** Interpreta resposta classificada -> { totalMap, targetMap } */
function classifiedMaps(json, found) {
  const totalMap = new Map();
  const targetMap = new Map();
  for (const res of json?.[0]?.resultados ?? []) {
    const own = (res.classificacoes ?? []).find((c) => String(c.id) === String(found.cls.id)) ?? res.classificacoes?.[0];
    const keys = Object.keys(own?.categoria ?? {});
    const isTotal = keys.includes(String(found.total.id));
    const isTarget = keys.includes(String(found.target.id));
    for (const s of res.series ?? []) {
      const code = String(s.localidade?.id ?? '');
      if (!code) continue;
      const v = yearValue(s.serie);
      if (isTotal) totalMap.set(code, v);
      if (isTarget) targetMap.set(code, v);
    }
  }
  return { totalMap, targetMap };
}

const pct = (num, den) => (num == null || den == null || den <= 0 ? null : (num / den) * 100);

/** Busca todos os dados de uma UF. `get(key, url)` devolve o JSON (ao vivo ou do Plano B). */
async function collectState(uf, get) {
  const notes = [];
  const apiMeta = {};
  const errors = {};
  const safe = async (name, fn) => { try { return await fn(); } catch (e) { errors[name] = e.message; notes.push(`${name}: ${e.message}`); return null; } };

  const municipiosList = await get('localidades-municipios', urls.municipios(uf));
  if (!Array.isArray(municipiosList) || municipiosList.length === 0) throw new Error('Localidades não retornou municípios');
  const estados = await safe('localidades-estados', () => get('localidades-estados', urls.estados()));
  const ufObj = (estados || []).find((e) => Number(e.id) === Number(uf)) ?? null;
  const ufInfo = ufObj ? { id: ufObj.id, sigla: ufObj.sigla, nome: ufObj.nome }
    : { id: Number(uf), sigla: municipiosList[0]?.microrregiao?.mesorregiao?.UF?.sigla ?? String(uf), nome: municipiosList[0]?.microrregiao?.mesorregiao?.UF?.nome ?? String(uf) };

  const pop = await safe('populacao', async () => {
    const spec = INDICATORS.populacao;
    const url = urls.data(spec.table, spec.variable, uf);
    const json = await get('populacao', url);
    return { url, map: seriesMap(json), varLabel: `${spec.variable} - ${json?.[0]?.variavel ?? 'População residente'}` };
  });

  const ratio = async (slug) => {
    const spec = INDICATORS[slug];
    const meta = await get(`${slug}-meta`, urls.meta(spec.table));
    const varObj = (meta.variaveis ?? []).find((v) => String(v.id) === spec.variable);
    if (!varObj) throw new Error(`variável ${spec.variable} não existe na tabela ${spec.table}`);
    const found = findClassification(meta, spec.targetRegex, spec.fallbackRegex);
    if (!found) throw new Error(`classificação "Total"/${spec.targetRegex} não encontrada na tabela ${spec.table}`);
    const url = urls.data(spec.table, spec.variable, uf, `${found.cls.id}[${found.total.id},${found.target.id}]`);
    const json = await get(`${slug}-data`, url);
    return { url, varLabel: `${varObj.id} - ${varObj.nome}`, classLabel: `${found.cls.nome}: "${found.target.nome}" / "${found.total.nome}"`, ...classifiedMaps(json, found) };
  };

  const agua = await safe('agua', () => ratio('agua'));
  const esgoto = await safe('esgoto', () => ratio('esgoto'));

  const alfab = await safe('alfab', async () => {
    const spec = INDICATORS.alfab;
    const meta = await get('alfab-meta', urls.meta(spec.table));
    const varObj = (meta.variaveis ?? []).find((v) => String(v.id) === spec.variable);
    if (!varObj) throw new Error(`variável ${spec.variable} não existe na tabela ${spec.table}`);
    const found = findClassification(meta, spec.targetRegex, null);
    if (!found) throw new Error(`categoria "alfabetizadas" + "Total" não encontrada na tabela ${spec.table}`);
    const url = urls.data(spec.table, spec.variable, uf, `${found.cls.id}[${found.total.id},${found.target.id}]`);
    const json = await get('alfab-data', url);
    const maps = classifiedMaps(json, found);
    const pctMap = new Map();
    for (const [code, tot] of maps.totalMap) pctMap.set(code, pct(maps.targetMap.get(code), tot));
    return { url, varLabel: `${varObj.id} - ${varObj.nome}`, classLabel: `${found.cls.nome}: "${found.target.nome}" / "${found.total.nome}"`, pctMap };
  });

  const renda = await safe('renda', async () => {
    const spec = INDICATORS.renda;
    const url = urls.data(spec.table, spec.variable, uf);
    const json = await get('renda', url);
    return { url, map: seriesMap(json), varLabel: `${spec.variable} - ${json?.[0]?.variavel ?? spec.name}` };
  });

  const malha = await safe('malha', async () => {
    const url = urls.malha(uf);
    return { url, geo: await get('malha', url) };
  });

  if (!pop && !agua && !esgoto && !alfab && !renda) throw new Error('Nenhuma tabela SIDRA respondeu');

  const municipalities = municipiosList.map((m) => {
    const code = String(m.id);
    return {
      code, name: m.nome, uf: ufInfo.sigla,
      populacao: pop?.map.get(code) ?? null,
      domicilios: (agua ?? esgoto)?.totalMap.get(code) ?? null,
      agua: agua ? pct(agua.targetMap.get(code), agua.totalMap.get(code)) : null,
      esgoto: esgoto ? pct(esgoto.targetMap.get(code), esgoto.totalMap.get(code)) : null,
      alfab: alfab?.pctMap.get(code) ?? null,
      renda: renda?.map.get(code) ?? null,
    };
  });

  const base = (slug, extra) => ({ source: 'IBGE Agregados/SIDRA (Censo 2022)', table: INDICATORS[slug].table, year: PERIOD, ...extra });
  apiMeta.localidades = { source: 'IBGE Localidades', table: 'API Localidades v1', variable: 'Municípios da UF', classification: 'n/a', year: PERIOD, url: urls.municipios(uf) };
  if (pop) apiMeta.populacao = base('populacao', { variable: pop.varLabel, classification: 'Total municipal', url: pop.url });
  const ref = agua ?? esgoto;
  if (ref) apiMeta.domicilios = base('domicilios', { variable: `${INDICATORS.domicilios.variable} - Domicílios particulares permanentes ocupados`, classification: 'Categoria "Total"', url: ref.url });
  if (agua) apiMeta.agua = base('agua', { variable: agua.varLabel, classification: agua.classLabel, url: agua.url });
  if (esgoto) apiMeta.esgoto = base('esgoto', { variable: esgoto.varLabel, classification: esgoto.classLabel, url: esgoto.url });
  if (alfab) apiMeta.alfab = base('alfab', { variable: alfab.varLabel, classification: alfab.classLabel, url: alfab.url });
  if (renda) apiMeta.renda = base('renda', { variable: renda.varLabel, classification: 'Total municipal (indicador do IBGE, não do Ipeadata)', url: renda.url });
  if (malha) apiMeta.malhas = { source: 'IBGE Malhas v3', table: 'API Malhas v3', variable: 'Geometria municipal (GeoJSON)', classification: 'intrarregiao=municipio', year: PERIOD, url: malha.url };

  return { uf: ufInfo, municipalities, geoJson: malha?.geo ?? null, apiMeta, notes, errors };
}

module.exports = { BASE, PERIOD, INDICATORS, urls, collectState, findClassification, classifiedMaps, seriesMap, parseIbgeNum };
