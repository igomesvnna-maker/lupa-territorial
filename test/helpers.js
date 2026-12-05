'use strict';
/**
 * Fixtures SINTETICAS, usadas apenas nos testes automatizados para verificar o formato SIDRA
 * (estrutura de resposta) e as contas. NAO sao dados reais e nunca sao usadas pela aplicacao.
 */
const A = '3300001';
const B = '3300002';

const meta = (id, varId, classId, catName) => ({
  id, nome: `Tabela ${id} (teste)`,
  variaveis: [{ id: varId, nome: 'Variavel de teste', unidade: 'Unidades' }],
  classificacoes: [{ id: classId, nome: 'Classificacao de teste', categorias: [{ id: 0, nome: 'Total' }, { id: 1, nome: catName }] }],
});
const serie = (code, v) => ({ localidade: { id: code, nome: code }, serie: { 2022: String(v) } });
const data = (varId, classId, totals, targets) => [{
  id: varId, variavel: 'Variavel de teste',
  resultados: [
    { classificacoes: [{ id: classId, nome: 'x', categoria: { 0: 'Total' } }], series: [serie(A, totals[0]), serie(B, totals[1])] },
    { classificacoes: [{ id: classId, nome: 'x', categoria: { 1: 'alvo' } }], series: [serie(A, targets[0]), serie(B, targets[1])] },
  ],
}];
const simple = (varId, a, b) => [{ id: varId, variavel: 'Simples de teste', resultados: [{ classificacoes: [], series: [serie(A, a), serie(B, b)] }] }];

const FIXTURE = {
  'localidades-municipios': [{ id: Number(A), nome: 'Alfa' }, { id: Number(B), nome: 'Beta' }],
  'localidades-estados': [{ id: 33, sigla: 'RJ', nome: 'Rio de Janeiro' }],
  populacao: simple(93, 1000, 2000),
  'agua-meta': meta(6803, 381, 61, 'Possui ligação à rede geral e a utiliza como forma principal'),
  'agua-data': data(381, 61, [100, 200], [80, 100]),
  'esgoto-meta': meta(6805, 381, 62, 'Rede geral, rede pluvial ou fossa ligada à rede'),
  'esgoto-data': data(381, 62, [100, 200], [65, 50]),
  'alfab-meta': meta(9542, 950, 63, 'Alfabetizadas'),
  'alfab-data': data(950, 63, [1000, 2000], [950, 1800]),
  renda: simple(13431, 1500, 3000),
  malha: { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { codarea: A }, geometry: null }] },
};

/** Getter ao vivo falso: devolve as fixtures e registra, como o getter real. */
const fakeLive = (fixture = FIXTURE) => (records) => async (key, url) => {
  if (!(key in fixture)) throw new Error(`fixture ausente: ${key}`);
  records.push({ key, url: url || `fake://${key}`, body: fixture[key], collectedAt: new Date().toISOString() });
  return fixture[key];
};
const failingLive = () => () => async () => { throw new Error('rede indisponível (simulada)'); };

module.exports = { A, B, FIXTURE, fakeLive, failingLive };
