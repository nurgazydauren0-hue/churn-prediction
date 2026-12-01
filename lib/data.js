import modelJson from '@/generated/model.json';
import metrics from '@/generated/metrics.json';
import eda from '@/generated/eda.json';
import predictions from '@/generated/predictions.json';
import overview from '@/generated/overview.json';
import { createModel } from './model';

export { modelJson, metrics, eda, predictions, overview };

export const model = createModel(modelJson);
export const churnRate = eda.churned / eda.clients;
export const finalModel = metrics.models.find(m => m.id === metrics.chosen);

// Доля ушедших для каждого значения признака
export function groupRates(col) {
  return eda.groups[col].map(g => ({ ...g, rate: g.churned / g.clients }));
}

export function rateOf(col, value) {
  const g = eda.groups[col].find(x => x.value === value);
  return g.churned / g.clients;
}

// Количество чисел в формуле модели: свободный член и все коэффициенты
export const modelSize = 1 + modelJson.numeric.length
  + modelJson.categorical.reduce((s, c) => s + c.levels.length, 0);
