// Логистическая регрессия из ноутбука, пересчитанная вручную.
// Коэффициенты, средние и масштабы берутся из model.json, который сохранил scikit-learn.

export const SERVICES = [
  'PhoneService', 'MultipleLines', 'InternetService', 'OnlineSecurity', 'OnlineBackup',
  'DeviceProtection', 'TechSupport', 'StreamingTV', 'StreamingMovies',
];

export const sigmoid = z => 1 / (1 + Math.exp(-z));

export function createModel(m) {
  const levelCoef = {};
  const average = {};
  for (const c of m.categorical) {
    levelCoef[c.name] = Object.fromEntries(c.levels.map(l => [l.value, l.coef]));
    // средний вклад признака по обучающей выборке: от него считаем «плюс» или «минус»
    average[c.name] = c.levels.reduce((s, l) => s + l.coef * l.share, 0);
  }

  // «Нет интернета» и «нет телефона» в колонках услуг модель видит как обычное «Нет»
  function normalize(client) {
    const x = { ...client };
    for (const [col, map] of Object.entries(m.recode)) {
      if (x[col] in map) x[col] = map[x[col]];
    }
    return x;
  }

  // Вероятность ухода и вклад каждого признака в логит относительно «среднего клиента».
  // logit = base_logit + сумма вкладов, вероятность = 1 / (1 + e^(-logit))
  function explain(client) {
    const x = normalize(client);
    const parts = [];

    const numeric = {};
    for (const f of m.numeric) {
      const raw = Number(x[f.source]);
      const v = f.transform === 'log1p' ? Math.log1p(raw) : raw;
      numeric[f.source] = (numeric[f.source] ?? 0) + f.coef * (v - f.mean) / f.scale;
    }
    for (const [feature, delta] of Object.entries(numeric)) {
      parts.push({ feature, value: x[feature], delta });
    }

    for (const c of m.categorical) {
      const coef = levelCoef[c.name][x[c.name]] ?? 0;
      parts.push({ feature: c.name, value: x[c.name], delta: coef - average[c.name] });
    }

    const logit = m.base_logit + parts.reduce((s, p) => s + p.delta, 0);
    return { probability: sigmoid(logit), logit, parts };
  }

  // Примерный месячный платёж по набору услуг (линейная регрессия, R² ≈ 0,999)
  function price(client) {
    const x = normalize(client);
    let total = m.price.intercept;
    for (const col of SERVICES) total += m.price.coef[`${col}_${x[col]}`] ?? 0;
    return total;
  }

  // Во сколько раз отличаются шансы ухода между двумя значениями одного признака
  function oddsRatio(feature, a, b) {
    return Math.exp((levelCoef[feature][a] ?? 0) - (levelCoef[feature][b] ?? 0));
  }

  // Шансы ухода при сроке `months` относительно срока `base` (остальное одинаково)
  function tenureOdds(months, base = 1) {
    const at = t => m.numeric.reduce((s, f) => {
      const v = f.transform === 'log1p' ? Math.log1p(t) : t;
      return s + f.coef * (v - f.mean) / f.scale;
    }, 0);
    return Math.exp(at(months) - at(base));
  }

  return {
    explain,
    predict: client => explain(client).probability,
    price,
    oddsRatio,
    tenureOdds,
    threshold: m.threshold,
    baseProbability: sigmoid(m.base_logit),
  };
}
