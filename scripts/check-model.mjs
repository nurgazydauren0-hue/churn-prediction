// Проверка: модель на сайте даёт те же вероятности, что и scikit-learn в ноутбуке.
// Сравниваем на всех 1 409 клиентах тестовой выборки.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeCustomers, toModelInput } from '../lib/customers.js';
import { createModel } from '../lib/model.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = name => JSON.parse(readFileSync(join(root, 'ml', 'site_data', name), 'utf8'));

const json = read('model.json');
const model = createModel(json);
const expected = read('predictions.json');
const byId = new Map(decodeCustomers(read('customers.json')).map(c => [c.id, c]));

// Логит «в лоб»: свободный член + числовые признаки + коэффициенты выбранных категорий.
// Должен совпасть с суммой вкладов, которую показывает сайт.
function directLogit(client) {
  const x = { ...client };
  for (const [col, map] of Object.entries(json.recode)) if (x[col] in map) x[col] = map[x[col]];
  let z = json.intercept;
  for (const f of json.numeric) {
    const v = f.transform === 'log1p' ? Math.log1p(x[f.source]) : x[f.source];
    z += f.coef * (v - f.mean) / f.scale;
  }
  for (const c of json.categorical) z += c.levels.find(l => l.value === x[c.name]).coef;
  return z;
}

let maxProb = 0;
let maxLogit = 0;
expected.id.forEach((id, i) => {
  const input = toModelInput(byId.get(id));
  const { probability, logit } = model.explain(input);
  maxProb = Math.max(maxProb, Math.abs(probability - expected.prob[i]));
  maxLogit = Math.max(maxLogit, Math.abs(logit - directLogit(input)));
});

// в predictions.json вероятности округлены до 4 знаков, поэтому допуск чуть больше 5e-5
const ok = maxProb < 6e-5 && maxLogit < 1e-9;
console.log(`клиентов: ${expected.id.length}`);
console.log(`разница с scikit-learn: ${maxProb.toExponential(2)} (округление до 4 знаков)`);
console.log(`сумма вкладов против прямого расчёта: ${maxLogit.toExponential(2)}`);
console.log(ok ? 'модель на сайте совпадает с ноутбуком' : 'ОШИБКА: прогнозы расходятся');
process.exit(ok ? 0 : 1);
