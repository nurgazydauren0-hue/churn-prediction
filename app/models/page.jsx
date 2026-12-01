'use client';

import { useState } from 'react';
import { GrowBar } from '@/components/motion';
import { HBarChart, LineChart } from '@/components/charts';
import { PageHead, Panel } from '@/components/ui';
import { useI18n } from '@/components/i18n';
import { metrics, model, modelJson, modelSize } from '@/lib/data';

const ORDER = ['logreg', 'tree', 'forest', 'boosting', 'final'];
const COLORS = { logreg: '#9fb3c8', tree: '#cdd5dd', forest: '#5f7d95', boosting: '#d39b5e', final: '#16202a' };
const COLUMNS = [
  ['ROC-AUC', 'test', 'max'], ['PR-AUC', 'pr', 'max'], ['precision', 'precision', 'max'],
  ['recall', 'recall', 'max'], ['F1', 'f1', 'max'], ['Brier', 'brier', 'min'],
];
const PAIRS = [
  ['contract2', 'Contract', 'Month-to-month', 'Two year'],
  ['contract1', 'Contract', 'Month-to-month', 'One year'],
  ['fiber', 'InternetService', 'Fiber optic', 'DSL'],
  ['paperless', 'PaperlessBilling', 'Yes', 'No'],
  ['echeck', 'PaymentMethod', 'Electronic check', 'Credit card (automatic)'],
  ['security', 'OnlineSecurity', 'No', 'Yes'],
  ['support', 'TechSupport', 'No', 'Yes'],
];
const EXP_DOMAIN = [0.84, 0.852];

export default function ModelsPage() {
  const { t, nf, pct, count } = useI18n();
  const models = ORDER.map(id => metrics.models.find(m => m.id === id));
  const [visible, setVisible] = useState(() => Object.fromEntries(ORDER.map(id => [id, true])));

  const best = Object.fromEntries(COLUMNS.map(([key, , dir]) => {
    const vals = models.map(m => m.test[key]);
    return [key, dir === 'max' ? Math.max(...vals) : Math.min(...vals)];
  }));
  const bestCv = Math.max(...models.map(m => m.cv_auc));

  const importance = metrics.importance
    .filter(f => f.mean > 0.0005)
    .sort((a, b) => b.mean - a.mean)
    .slice(0, 8);

  const tick = v => nf(v, 2);
  const experiments = metrics.experiments;

  return (
    <>
      <PageHead
        title={t('models.title')}
        lead={t('models.lead', { train: nf(metrics.split.train), test: nf(metrics.split.test) })}
      />

      <div className="stack">
        <Panel i={1} title={t('models.steps.title')}>
          <ol className="steps">
            {['s1', 's2', 's3'].map(s => (
              <li key={s}>
                <strong>{t(`models.steps.${s}.title`)}</strong>
                {t(`models.steps.${s}.text`, { p: pct(metrics.split.test_churn) })}
              </li>
            ))}
          </ol>
          <p className="panel-note">
            <strong>{t('models.accuracy.title')}. </strong>
            {t('models.accuracy.text', { acc: pct(metrics.baseline.accuracy) })}
          </p>
        </Panel>

        <Panel i={2} title={t('models.table.title')} sub={t('models.table.sub')}>
          <div className="cmp-wrap">
            <table className="cmp">
              <thead>
                <tr>
                  <th>{t('models.table.model')}</th>
                  <th>{t('models.table.cv')}</th>
                  {COLUMNS.map(([key, label]) => <th key={key}>{t(`models.table.${label}`)}</th>)}
                </tr>
              </thead>
              <tbody>
                {models.map(m => (
                  <tr key={m.id} className={m.id === metrics.chosen ? 'is-chosen' : undefined}>
                    <td>
                      {t(`models.names.${m.id}`)}
                      {m.id === metrics.chosen && <small>{t('models.finalNote')}</small>}
                    </td>
                    <td className="num">
                      <span className={m.cv_auc === bestCv ? 'best' : undefined}>{nf(m.cv_auc, 3)}</span>
                      <span className="pm">±{nf(m.cv_std, 3)}</span>
                    </td>
                    {COLUMNS.map(([key]) => (
                      <td key={key} className="num">
                        <span className={m.test[key] === best[key] ? 'best' : undefined}>{nf(m.test[key], 3)}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid cols-2">
          <Panel i={2} title={t('models.roc.title')} sub={t('models.roc.sub')}>
            <div className="roc-legend">
              {ORDER.map(id => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={visible[id]}
                  onClick={() => setVisible(v => ({ ...v, [id]: !v[id] }))}
                >
                  <i style={{ background: COLORS[id] }} />
                  {t(`models.names.${id}`)}
                </button>
              ))}
            </div>
            <LineChart
              height={300}
              ariaLabel={t('models.roc.title')}
              series={models.map(m => ({
                id: m.id, points: m.roc, color: COLORS[m.id],
                width: m.id === 'final' ? 2.6 : 1.5, hidden: !visible[m.id],
              }))}
              diagonal
              diagonalLabel={t('models.roc.random')}
              xLabel={t('models.roc.x')}
              yLabel={t('models.roc.y')}
              formatX={tick}
              formatY={tick}
            />
          </Panel>

          <Panel i={3} title={t('models.why.title')}>
            <ul className="reasons">
              {t('models.why.items').map((item, i) => <li key={i}>{item.replace('{n}', nf(modelSize))}</li>)}
            </ul>
            <div className="profile">
              <h3>{t('models.calibration.title')}</h3>
              <p className="panel-sub">{t('models.calibration.sub')}</p>
              <LineChart
                height={240}
                ariaLabel={t('models.calibration.title')}
                series={[{ id: 'cal', points: metrics.calibration, color: '#16202a', width: 1.6, dots: true }]}
                diagonal
                xLabel={t('models.calibration.x')}
                yLabel={t('models.calibration.y')}
                formatX={v => pct(v, 0)}
                formatY={v => pct(v, 0)}
              />
              <p className="panel-note">{t('models.calibration.note')}</p>
            </div>
          </Panel>
        </div>

        <Panel i={2} title={t('models.experiments.title')} sub={t('models.experiments.sub')}>
          <div className="exp-list">
            {experiments.map((e, i) => {
              const w = ((e.cv_auc - EXP_DOMAIN[0]) / (EXP_DOMAIN[1] - EXP_DOMAIN[0])) * 100;
              return (
                <div key={e.id} className={`exp-row${e.id === 'log_services' ? ' is-chosen' : ''}`}>
                  <span>{t(`models.experiments.items.${e.id}`)}</span>
                  <span className="track" style={{ height: 10 }}>
                    <GrowBar index={i} className="fill" style={{ width: `${Math.max(2, w)}%` }} />
                  </span>
                  <span className="num">{nf(e.cv_auc, 4)}</span>
                </div>
              );
            })}
          </div>
          <p className="panel-note">{t('models.experiments.note1')}</p>
          <p className="panel-note" style={{ marginTop: 8 }}>
            {t('models.experiments.note2', { r2: pct(modelJson.price.r2, 1) })}
          </p>
        </Panel>

        <div className="grid cols-2">
          <Panel i={2} title={t('models.importance.title')} sub={t('models.importance.sub')}>
            <HBarChart
              compact
              rows={importance.map(f => ({ key: f.feature, label: t(`features.${f.feature}`), value: f.mean }))}
              max={importance[0].mean * 1.08}
              format={v => nf(v, 3)}
            />
            <p className="panel-note">{t('models.importance.note')}</p>
          </Panel>

          <Panel i={3} title={t('models.odds.title')} sub={t('models.odds.sub')}>
            <ul className="odds-list">
              {PAIRS.map(([key, feature, a, b]) => (
                <li key={key}>
                  <span>{t(`models.odds.pairs.${key}`)}</span>
                  <strong className="num">×{nf(model.oddsRatio(feature, a, b), 2)}</strong>
                </li>
              ))}
            </ul>
            <div className="profile">
              <h3>{t('models.odds.tenureTitle')}</h3>
              <p className="panel-sub">{t('models.odds.tenureSub')}</p>
              <div className="tenure-odds">
                {[1, 6, 12, 24, 48, 72].map(m => (
                  <div key={m}>
                    <span>{count('plural.months', m)}</span>
                    <strong className="num">×{nf(model.tenureOdds(m), 2)}</strong>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
