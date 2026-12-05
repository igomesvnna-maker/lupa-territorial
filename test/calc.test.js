'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../public/calc.js');

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const W = M.DEFAULT_WEIGHTS_A;
const BOUNDS = { renda: { min: 1000, max: 3000 }, agua: { min: 50, max: 100 }, esgoto: { min: 40, max: 90 }, alfab: { min: 80, max: 100 } };

test('1. normalização min-max: mín 10, máx 30, valor 20 -> 0,5', () => {
  close(M.normalizeMinMax(20, 10, 30), 0.5);
  close(M.normalizeMinMax(10, 10, 30), 0);
  close(M.normalizeMinMax(30, 10, 30), 1);
});
test('1b. min-max com máx = mín não divide por zero; ausente -> null', () => {
  close(M.normalizeMinMax(15, 15, 15), 0.5);
  assert.equal(M.normalizeMinMax(null, 10, 30), null);
});
test('2. índice composto com pesos conhecidos (todos norm 0,5 -> índice 0,5)', () => {
  const r = M.computeMunicipalityScore({ renda: 2000, agua: 75, esgoto: 65, alfab: 90 }, BOUNDS, W);
  close(r.index, 0.5);
});
test('2b. melhor município da UF tem índice 0 e o pior tem 1', () => {
  close(M.computeMunicipalityScore({ renda: 3000, agua: 100, esgoto: 90, alfab: 100 }, BOUNDS, W).index, 0);
  close(M.computeMunicipalityScore({ renda: 1000, agua: 50, esgoto: 40, alfab: 80 }, BOUNDS, W).index, 1);
});
test('3. pesos: aceita soma 100 e rejeita outras somas e negativos', () => {
  assert.equal(M.validateWeights({ renda: 30, agua: 25, esgoto: 25, alfab: 20 }).valid, true);
  assert.equal(M.validateWeights({ renda: 40, agua: 25, esgoto: 25, alfab: 20 }).valid, false);
  assert.equal(M.validateWeights({ renda: 110, agua: -10, esgoto: 0, alfab: 0 }).valid, false);
});
test('4. taxa de água: 800/1000 -> 80%', () => close(M.calcRate(800, 1000), 80));
test('5. taxa de esgoto: 650/1000 -> 65%', () => close(M.calcRate(650, 1000), 65));
test('6. taxa de alfabetização: 9500/10000 -> 95%', () => close(M.calcRate(9500, 10000), 95));
test('6b. taxa com denominador zero/ausente -> null (nunca inventa valor)', () => {
  assert.equal(M.calcRate(5, 0), null);
  assert.equal(M.calcRate(null, 10), null);
});
test('7. inversão 1 - norm e ranking: maior vulnerabilidade = 1º', () => {
  close(M.invertForVulnerability(0.8), 0.2);
  const r = M.rankMunicipalities([
    { code: 'A', renda: 3000, agua: 95, esgoto: 90, alfab: 98 },
    { code: 'B', renda: 1000, agua: 60, esgoto: 40, alfab: 85 },
  ], W);
  assert.equal(r.items.find((x) => x.code === 'B').rank, 1);
  assert.equal(r.items.find((x) => x.code === 'A').rank, 2);
});
test('8. dado ausente redistribui pesos e nunca assume zero', () => {
  const r = M.computeMunicipalityScore({ renda: null, agua: 100, esgoto: 90, alfab: 100 }, BOUNDS, W);
  assert.equal(r.redistributed, true);
  assert.deepEqual(r.missing, ['renda']);
  close(r.index, 0);
});
test('9. um único município selecionado ainda tem índice (referência = estado todo)', () => {
  const uf = [
    { code: '1', renda: 1000, agua: 50, esgoto: 40, alfab: 80 },
    { code: '2', renda: 2000, agua: 75, esgoto: 65, alfab: 90 },
    { code: '3', renda: 3000, agua: 100, esgoto: 90, alfab: 100 },
  ];
  const r = M.rankMunicipalities(uf, W);
  close(r.items.find((x) => x.code === '2').calc.index, 0.5);
});
test('10. análise de sensibilidade: trocar pesos pode mudar o ranking', () => {
  const uf = [
    { code: 'X', renda: 1000, agua: 100, esgoto: 90, alfab: 100 }, // só a renda é ruim
    { code: 'Y', renda: 3000, agua: 50, esgoto: 40, alfab: 80 },   // só renda é boa
    { code: 'Z', renda: 2000, agua: 75, esgoto: 65, alfab: 90 },
  ];
  const a = M.rankMunicipalities(uf, { renda: 5, agua: 45, esgoto: 45, alfab: 5 });
  const b = M.rankMunicipalities(uf, { renda: 90, agua: 4, esgoto: 3, alfab: 3 });
  assert.equal(a.items.find((x) => x.code === 'Y').rank, 1);
  assert.equal(b.items.find((x) => x.code === 'X').rank, 1);
});
test('11. faixas do mapa', () => {
  assert.equal(M.classifyIndex(null).label, 'Sem dados');
  assert.equal(M.classifyIndex(0.1).band, 1);
  assert.equal(M.classifyIndex(0.7).band, 5);
});
