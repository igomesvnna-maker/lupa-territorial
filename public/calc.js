/* Lupa Territorial - modulo de calculo puro (sem UI, sem rede).
 * Funciona no navegador (window.LupaMath) e no Node (require). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LupaMath = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const LupaMath = {
    calcRate(numerator, denominator) {
      if (numerator == null || denominator == null || denominator <= 0) return null;
      return (numerator / denominator) * 100;
    },

    normalizeMinMax(value, min, max) {
      if (value == null || min == null || max == null) return null;
      if (max === min) return 0.5; // Guard against division by zero
      return (value - min) / (max - min);
    },

    invertForVulnerability(normValue) {
      if (normValue == null) return null;
      return 1 - normValue;
    },

    validateWeights(weights) {
      const keys = ['renda', 'agua', 'esgoto', 'alfab'];
      const sum = keys.reduce((acc, k) => acc + (Number(weights[k]) || 0), 0);
      const valid = Math.abs(sum - 100) < 0.001 && keys.every(k => Number(weights[k]) >= 0);
      return { valid, sum: Math.round(sum * 100) / 100 };
    },

    computeBounds(municipalities) {
      const keys = ['renda', 'agua', 'esgoto', 'alfab'];
      const bounds = {};
      for (const k of keys) {
        const vals = municipalities.map(m => m[k]).filter(v => typeof v === 'number' && !Number.isNaN(v));
        bounds[k] = vals.length > 0
          ? { min: Math.min(...vals), max: Math.max(...vals), count: vals.length }
          : { min: null, max: null, count: 0 };
      }
      return bounds;
    },

    computeMunicipalityScore(muni, bounds, weights) {
      const keys = ['renda', 'agua', 'esgoto', 'alfab'];
      const norm = {};
      const vuln = {};
      let usedWeightSum = 0;
      const missing = [];

      for (const k of keys) {
        const val = muni[k];
        if (typeof val === 'number' && !Number.isNaN(val) && bounds[k] && bounds[k].min !== null) {
          norm[k] = this.normalizeMinMax(val, bounds[k].min, bounds[k].max);
          vuln[k] = this.invertForVulnerability(norm[k]);
          usedWeightSum += Number(weights[k]) || 0;
        } else {
          norm[k] = null;
          vuln[k] = null;
          missing.push(k);
        }
      }

      if (usedWeightSum <= 0) {
        return { norm, vuln, index: null, redistributed: false, missing };
      }

      let score = 0;
      for (const k of keys) {
        if (vuln[k] !== null) {
          const effectiveWeight = (Number(weights[k]) || 0) / usedWeightSum;
          score += vuln[k] * effectiveWeight;
        }
      }

      return {
        norm,
        vuln,
        index: score,
        redistributed: missing.length > 0 && usedWeightSum < 100,
        missing
      };
    },

    rankMunicipalities(municipalities, weights) {
      const bounds = this.computeBounds(municipalities);
      const enriched = municipalities.map(m => {
        const calc = this.computeMunicipalityScore(m, bounds, weights);
        return { ...m, calc };
      });

      const validList = enriched
        .filter(m => m.calc.index !== null)
        .sort((a, b) => b.calc.index - a.calc.index); // Higher index = higher vulnerability = rank 1

      const rankMap = new Map();
      validList.forEach((m, idx) => rankMap.set(m.code, idx + 1));

      return {
        bounds,
        totalRanked: validList.length,
        items: enriched.map(m => ({
          ...m,
          rank: rankMap.get(m.code) || null
        }))
      };
    },

    classifyIndex(val) {
      if (val == null) return { label: 'Sem dados', cls: 'badge-nd', color: '#D1D1CE', band: 0 };
      if (val <= 0.20) return { label: 'Muito baixa', cls: 'badge-v1', color: '#D8E8F8', band: 1 };
      if (val <= 0.35) return { label: 'Baixa', cls: 'badge-v2', color: '#8FBCE6', band: 2 };
      if (val <= 0.50) return { label: 'Média', cls: 'badge-v3', color: '#F2CC7E', band: 3 };
      if (val <= 0.65) return { label: 'Alta', cls: 'badge-v4', color: '#E08A50', band: 4 };
      return { label: 'Muito alta', cls: 'badge-v5', color: '#B83B2A', band: 5 };
    }
  };
  LupaMath.DEFAULT_WEIGHTS_A = { renda: 30, agua: 25, esgoto: 25, alfab: 20 };
  LupaMath.DEFAULT_WEIGHTS_B = { renda: 40, agua: 15, esgoto: 15, alfab: 30 };
  return LupaMath;
});
