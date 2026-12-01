'use client';

import { useState } from 'react';
import { HBarChart, StackedHistogram, VBarChart } from '@/components/charts';
import { PageHead, Panel } from '@/components/ui';
import { useI18n } from '@/components/i18n';
import { churnRate, eda, groupRates, rateOf } from '@/lib/data';
import { CATEGORICAL } from '@/lib/customers';

const ORDER = {
  Contract: ['Month-to-month', 'One year', 'Two year'],
  InternetService: ['Fiber optic', 'DSL', 'No'],
  PaymentMethod: ['Electronic check', 'Mailed check', 'Bank transfer (automatic)', 'Credit card (automatic)'],
};
const SERVICES = ['OnlineSecurity', 'TechSupport', 'OnlineBackup', 'DeviceProtection'];
const PEOPLE = [['SeniorCitizen', ['Yes', 'No']], ['Partner', ['Yes', 'No']], ['Dependents', ['Yes', 'No']], ['gender', ['Female', 'Male']]];

const ordered = col => {
  const rates = groupRates(col);
  const order = ORDER[col];
  return order ? rates.sort((a, b) => order.indexOf(a.value) - order.indexOf(b.value)) : rates;
};

export default function AnalysisPage() {
  const { t, nf, pct, money, count, label } = useI18n();
  const [explore, setExplore] = useState('PaperlessBilling');

  const percent = v => `${nf(v, 1)}%`;
  const avg = churnRate * 100;
  const avgLabel = t('common.average', { value: pct(churnRate) });
  const rows = col => ordered(col).map(g => ({ key: g.value, label: label(col, g.value), value: g.rate * 100 }));
  const legend = { stayed: t('common.stayed'), churned: t('common.churned') };
  const s = eda.summary;

  const explored = ordered(explore);
  const exploreMax = Math.max(30, Math.ceil((Math.max(...explored.map(g => g.rate)) * 100 + 4) / 10) * 10);

  return (
    <>
      <PageHead title={t('analysis.title')} lead={t('analysis.lead', { avg: pct(churnRate) })} />

      <div className="grid cols-2" style={{ marginTop: 26 }}>
        <Panel i={1} title={t('analysis.contract.title')}>
          <HBarChart rows={rows('Contract')} avg={avg} avgLabel={avgLabel} format={percent} />
          <p className="panel-note">
            {t('analysis.contract.note', { x: nf(rateOf('Contract', 'Month-to-month') / rateOf('Contract', 'Two year'), 0) })}
          </p>
        </Panel>

        <Panel i={2} title={t('analysis.tenure.title')}>
          <VBarChart
            columns={groupRates('tenure_group').map(g => ({ key: g.value, label: g.value, value: g.rate * 100 }))}
            avg={avg}
            format={percent}
            caption={t('common.monthsAxis')}
            height={140}
          />
          <p className="panel-note">
            {t('analysis.tenure.note', { p: pct(rateOf('tenure_group', '0–6')), q: pct(rateOf('tenure_group', '49–72')) })}
          </p>
        </Panel>

        <Panel i={3} className="span-2" title={t('analysis.tenureHist.title')}>
          <StackedHistogram
            bins={eda.hist.tenure.map(b => ({ key: b.from, label: nf(b.from), stayed: b.stayed, churned: b.churned }))}
            caption={t('common.monthsAxis')}
            legend={legend}
          />
          <p className="panel-note">
            {t('analysis.tenureHist.note', {
              a: count('plural.months', s.churned.tenure_median),
              b: count('plural.months', s.stayed.tenure_median),
            })}
          </p>
        </Panel>

        <Panel i={2} title={t('analysis.internet.title')}>
          <HBarChart rows={rows('InternetService')} avg={avg} avgLabel={avgLabel} format={percent} />
          <p className="panel-note">
            {t('analysis.internet.note', { x: nf(rateOf('InternetService', 'Fiber optic') / rateOf('InternetService', 'DSL'), 1) })}
          </p>
        </Panel>

        <Panel i={3} title={t('analysis.payment.title')}>
          <HBarChart rows={rows('PaymentMethod')} avg={avg} avgLabel={avgLabel} format={percent} compact />
          <p className="panel-note">
            {t('analysis.payment.note', {
              p: pct(rateOf('PaymentMethod', 'Electronic check')),
              q: `${nf(rateOf('PaymentMethod', 'Credit card (automatic)') * 100, 0)}–${pct(rateOf('PaymentMethod', 'Bank transfer (automatic)'), 0)}`,
            })}
          </p>
        </Panel>

        <Panel i={2} className="span-2" title={t('analysis.charges.title')}>
          <StackedHistogram
            bins={eda.hist.MonthlyCharges.map(b => ({ key: b.from, label: nf(b.from), stayed: b.stayed, churned: b.churned }))}
            labelEvery={2}
            caption={t('analysis.charges.caption')}
            legend={legend}
          />
          <p className="panel-note">
            {t('analysis.charges.note', { a: money(s.churned.MonthlyCharges_median, 2), b: money(s.stayed.MonthlyCharges_median, 2) })}
          </p>
        </Panel>

        <Panel i={2} title={t('analysis.services.title')} sub={t('analysis.services.sub')}>
          <div className="pairs">
            {SERVICES.map(col => (
              <div key={col}>
                <p className="pair-title">{t(`features.${col}`)}</p>
                <HBarChart
                  compact
                  rows={['Yes', 'No'].map(v => ({ key: v, label: label(col, v), value: rateOf(col, v) * 100, muted: v === 'Yes' }))}
                  format={percent}
                />
              </div>
            ))}
          </div>
          <p className="panel-note">{t('analysis.services.note')}</p>
        </Panel>

        <Panel i={3} title={t('analysis.people.title')}>
          <div className="pairs">
            {PEOPLE.map(([col, values]) => (
              <div key={col}>
                <p className="pair-title">{t(`features.${col}`)}</p>
                <HBarChart
                  compact
                  rows={values.map(v => ({ key: v, label: label(col, v), value: rateOf(col, v) * 100 }))}
                  format={percent}
                />
              </div>
            ))}
          </div>
          <p className="panel-note">{t('analysis.people.note')}</p>
        </Panel>

        <Panel
          i={2}
          className="span-2"
          title={t('analysis.explorer.title')}
          sub={t('analysis.explorer.sub')}
          aside={(
            <select className="select" style={{ width: 'auto', minWidth: 220 }} aria-label={t('analysis.explorer.select')} value={explore} onChange={e => setExplore(e.target.value)}>
              {['tenure_group', ...CATEGORICAL].map(col => <option key={col} value={col}>{t(`features.${col}`)}</option>)}
            </select>
          )}
        >
          <HBarChart
            key={explore}
            rows={explored.map(g => ({
              key: g.value,
              label: explore === 'tenure_group' ? `${g.value} ${t('common.mo')}` : label(explore, g.value),
              note: count('plural.clients', g.clients),
              value: g.rate * 100,
            }))}
            max={exploreMax}
            avg={avg}
            avgLabel={avgLabel}
            format={percent}
          />
        </Panel>
      </div>
    </>
  );
}
