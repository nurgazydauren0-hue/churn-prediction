// Переносит результаты ноутбука (ml/site_data) в сайт и считает сводку для главной страницы.
// Запускается сам перед `npm run dev` и `npm run build`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeCustomers } from '../lib/customers.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'ml', 'site_data');
const generated = join(root, 'generated');
const publicData = join(root, 'public', 'data');
const publicFiles = join(root, 'public', 'files');

if (!existsSync(join(src, 'model.json'))) {
  console.error('Нет ml/site_data/model.json. Сначала выполните ноутбук ml/churn_model.ipynb.');
  process.exit(1);
}

for (const dir of [generated, publicData, publicFiles]) mkdirSync(dir, { recursive: true });

const read = name => JSON.parse(readFileSync(join(src, name), 'utf8'));
for (const name of ['model.json', 'metrics.json', 'eda.json', 'predictions.json']) {
  copyFileSync(join(src, name), join(generated, name));
}
copyFileSync(join(src, 'customers.json'), join(publicData, 'customers.json'));
copyFileSync(join(root, 'ml', 'churn_model.ipynb'), join(publicFiles, 'churn_model.ipynb'));

// Сводка по клиентам, которые пока остаются
const model = read('model.json');
const customers = decodeCustomers(read('customers.json'));
const staying = customers.filter(c => !c.churned);
const edges = [0, 0.2, 0.4, 0.6, 0.8, 1.0001];
const bands = edges.slice(0, -1).map((from, i) => ({
  from,
  to: Math.min(1, edges[i + 1]),
  clients: staying.filter(c => c.risk >= from && c.risk < edges[i + 1]).length,
}));

const atRisk = staying.filter(c => c.risk >= model.threshold);
const share = (rows, test) => rows.filter(test).length / rows.length;
const traits = {
  monthToMonth: c => c.Contract === 'Month-to-month',
  noSecurity: c => c.OnlineSecurity === 'No',
  fiber: c => c.InternetService === 'Fiber optic',
  electronicCheck: c => c.PaymentMethod === 'Electronic check',
  firstYear: c => c.tenure <= 12,
};

const overview = {
  threshold: model.threshold,
  staying: staying.length,
  bands,
  atRisk: atRisk.length,
  atRiskMonthly: Math.round(atRisk.reduce((s, c) => s + c.MonthlyCharges, 0)),
  profile: Object.entries(traits).map(([id, test]) => ({
    id,
    atRisk: share(atRisk, test),
    staying: share(staying, test),
  })),
};
writeFileSync(join(generated, 'overview.json'), JSON.stringify(overview));

console.log(`данные обновлены: ${customers.length} клиентов, в зоне риска ${atRisk.length}`);
