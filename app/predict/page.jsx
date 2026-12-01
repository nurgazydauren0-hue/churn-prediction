'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CountUp, Reveal } from '@/components/motion';
import { SignalIcon, riskLevel } from '@/components/charts';
import { PageHead, Range, Segmented, Switch } from '@/components/ui';
import { useI18n } from '@/components/i18n';
import { model } from '@/lib/data';
import { toModelInput } from '@/lib/customers';
import { loadCustomers } from '@/lib/use-customers';

const INTERNET_SERVICES = ['OnlineSecurity', 'OnlineBackup', 'DeviceProtection', 'TechSupport', 'StreamingTV', 'StreamingMovies'];
const PAYMENTS = ['Electronic check', 'Mailed check', 'Bank transfer (automatic)', 'Credit card (automatic)'];

const PRESETS = {
  newcomer: {
    tenure: 2, Contract: 'Month-to-month', PaperlessBilling: 'Yes', PaymentMethod: 'Electronic check',
    PhoneService: 'Yes', MultipleLines: 'No', InternetService: 'Fiber optic',
    OnlineSecurity: 'No', OnlineBackup: 'No', DeviceProtection: 'No', TechSupport: 'No', StreamingTV: 'Yes', StreamingMovies: 'No',
    gender: 'Female', SeniorCitizen: 'No', Partner: 'No', Dependents: 'No',
  },
  typical: {
    tenure: 24, Contract: 'One year', PaperlessBilling: 'Yes', PaymentMethod: 'Bank transfer (automatic)',
    PhoneService: 'Yes', MultipleLines: 'No', InternetService: 'DSL',
    OnlineSecurity: 'No', OnlineBackup: 'Yes', DeviceProtection: 'No', TechSupport: 'No', StreamingTV: 'Yes', StreamingMovies: 'Yes',
    gender: 'Male', SeniorCitizen: 'No', Partner: 'Yes', Dependents: 'No',
  },
  loyal: {
    tenure: 60, Contract: 'Two year', PaperlessBilling: 'No', PaymentMethod: 'Credit card (automatic)',
    PhoneService: 'Yes', MultipleLines: 'Yes', InternetService: 'DSL',
    OnlineSecurity: 'Yes', OnlineBackup: 'Yes', DeviceProtection: 'Yes', TechSupport: 'Yes', StreamingTV: 'No', StreamingMovies: 'No',
    gender: 'Male', SeniorCitizen: 'No', Partner: 'Yes', Dependents: 'Yes',
  },
};

// в форме «нет интернета» и «нет телефона» показываются как выключенные услуги
function fromCustomer(row) {
  const x = toModelInput(row);
  for (const col of INTERNET_SERVICES) if (x[col] === 'No internet service') x[col] = 'No';
  if (x.MultipleLines === 'No phone service') x.MultipleLines = 'No';
  return x;
}

const yes = v => v === 'Yes';
const yn = b => (b ? 'Yes' : 'No');

export default function PredictPage() {
  return (
    <Suspense fallback={null}>
      <Predictor />
    </Suspense>
  );
}

function Predictor() {
  const i18n = useI18n();
  const { t, nf, pct, money, count, label, feature } = i18n;
  const params = useSearchParams();
  const [form, setForm] = useState(PRESETS.typical);
  const [source, setSource] = useState({ preset: 'typical' });
  const [loading, setLoading] = useState(false);

  const applyCustomer = row => {
    setForm(fromCustomer(row));
    setSource({ preset: 'random', customer: { id: row.id, churned: row.churned } });
  };

  // ?id=… — клиента открыли из таблицы на странице «Данные»
  const idParam = params.get('id');
  useEffect(() => {
    if (!idParam) return;
    let alive = true;
    setLoading(true);
    loadCustomers()
      .then(rows => {
        const row = rows.find(r => r.id === idParam);
        if (alive && row) {
          setForm(fromCustomer(row));
          setSource({ customer: { id: row.id, churned: row.churned } });
        }
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [idParam]);

  const pickRandom = () => {
    setLoading(true);
    loadCustomers()
      .then(rows => applyCustomer(rows[Math.floor(Math.random() * rows.length)]))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const set = (col, v) => {
    setSource({});
    setForm(f => {
      const next = { ...f, [col]: v };
      if (col === 'InternetService' && v === 'No') for (const s of INTERNET_SERVICES) next[s] = 'No';
      if (col === 'PhoneService' && v === 'No') next.MultipleLines = 'No';
      return next;
    });
  };

  const { probability: p, parts } = useMemo(() => model.explain(form), [form]);
  const price = useMemo(() => model.price(form), [form]);
  const risky = p >= model.threshold;

  const significant = parts.filter(x => Math.abs(x.delta) >= 0.04);
  const up = significant.filter(x => x.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 6);
  const down = significant.filter(x => x.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 6);
  const maxAbs = Math.max(0.5, ...significant.map(x => Math.abs(x.delta)));

  const factorText = part => (part.feature === 'tenure'
    ? `${feature('tenure')}: ${count('plural.months', part.value)}`
    : `${feature(part.feature)}: ${i18n.value(part.feature, part.value)}`);
  const odds = d => {
    const x = Math.exp(d);
    return nf(x, x >= 10 ? 0 : x >= 2 ? 1 : 2);
  };

  const noInternet = form.InternetService === 'No';
  const noPhone = form.PhoneService === 'No';
  const thrPct = model.threshold * 100;

  return (
    <>
      <PageHead title={t('predict.title')} lead={t('predict.lead')} />

      <div className="predict-layout" style={{ marginTop: 26 }}>
        <Reveal i={1} as="section" className="panel" aria-label={t('predict.title')}>
          <div className="presets" role="group" aria-label={t('predict.presets.label')}>
            {['newcomer', 'typical', 'loyal'].map(id => (
              <button
                key={id}
                type="button"
                className="btn"
                aria-pressed={source.preset === id}
                onClick={() => { setForm(PRESETS[id]); setSource({ preset: id }); }}
              >
                {t(`predict.presets.${id}`)}
              </button>
            ))}
            <button type="button" className="btn" aria-pressed={source.preset === 'random'} onClick={pickRandom} disabled={loading}>
              {loading ? t('predict.loading') : t('predict.presets.random')}
            </button>
          </div>

          <div className="form-group">
            <Range
              id="tenure"
              label={feature('tenure')}
              value={form.tenure}
              min={0}
              max={72}
              onChange={v => set('tenure', v)}
              display={count('plural.months', form.tenure)}
            />
          </div>

          <div className="form-group">
            <h3>{t('predict.groups.contract')}</h3>
            <div className="form-row">
              <span>{feature('Contract')}</span>
              <Segmented
                name="contract"
                label={feature('Contract')}
                value={form.Contract}
                onChange={v => set('Contract', v)}
                options={['Month-to-month', 'One year', 'Two year'].map(v => ({ value: v, label: label('Contract', v) }))}
              />
            </div>
            <div className="form-row">
              <label htmlFor="payment">{feature('PaymentMethod')}</label>
              <select id="payment" className="select" value={form.PaymentMethod} onChange={e => set('PaymentMethod', e.target.value)}>
                {PAYMENTS.map(v => <option key={v} value={v}>{label('PaymentMethod', v)}</option>)}
              </select>
            </div>
            <Switch label={feature('PaperlessBilling')} checked={yes(form.PaperlessBilling)} onChange={b => set('PaperlessBilling', yn(b))} />
          </div>

          <div className="form-group">
            <h3>{t('predict.groups.services')}</h3>
            <div className="form-row">
              <span>{feature('InternetService')}</span>
              <Segmented
                name="internet"
                label={feature('InternetService')}
                value={form.InternetService}
                onChange={v => set('InternetService', v)}
                options={['DSL', 'Fiber optic', 'No'].map(v => ({ value: v, label: label('InternetService', v) }))}
              />
            </div>
            <div className="switch-cols">
              <Switch label={feature('PhoneService')} checked={yes(form.PhoneService)} onChange={b => set('PhoneService', yn(b))} />
              <Switch
                label={feature('MultipleLines')}
                hint={noPhone ? t('predict.needPhone') : undefined}
                checked={yes(form.MultipleLines)}
                disabled={noPhone}
                onChange={b => set('MultipleLines', yn(b))}
              />
              {INTERNET_SERVICES.map(col => (
                <Switch
                  key={col}
                  label={feature(col)}
                  hint={noInternet ? t('predict.needInternet') : undefined}
                  checked={yes(form[col])}
                  disabled={noInternet}
                  onChange={b => set(col, yn(b))}
                />
              ))}
            </div>
          </div>

          <div className="form-group">
            <h3>{t('predict.groups.person')}</h3>
            <div className="form-row">
              <span>{feature('gender')}</span>
              <Segmented
                name="gender"
                label={feature('gender')}
                value={form.gender}
                onChange={v => set('gender', v)}
                options={['Female', 'Male'].map(v => ({ value: v, label: label('gender', v) }))}
              />
            </div>
            <div className="switch-cols">
              {['SeniorCitizen', 'Partner', 'Dependents'].map(col => (
                <Switch key={col} label={feature(col)} checked={yes(form[col])} onChange={b => set(col, yn(b))} />
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal i={2} as="section" className="panel result" aria-live="polite">
          <h2>{t('predict.result.title')}</h2>
          <div className="result-top">
            <span className={`result-p num${risky ? ' is-risk' : ''}`}>
              <CountUp value={p * 100} format={v => `${nf(v, 0)}%`} />
            </span>
            <SignalIcon level={riskLevel(p)} size={44} title={pct(p, 0)} />
          </div>
          <p className="result-verdict">
            <i className={`dot ${risky ? 'dot-churned' : 'dot-keep'}`} />
            {t(risky ? 'predict.result.above' : 'predict.result.below', { t: pct(model.threshold, 0) })}
          </p>

          <div className="scale" aria-hidden="true">
            <div className="scale-track">
              <span className={`scale-fill${risky ? ' is-risk' : ''}`} style={{ width: `${p * 100}%` }} />
            </div>
            <span className="scale-thr" style={{ left: `${thrPct}%` }} />
            <span className="scale-thr-label" style={{ left: `${thrPct}%` }}>{t('predict.result.threshold', { t: pct(model.threshold, 0) })}</span>
            <div className="scale-labels"><span>{t('predict.result.low')}</span><span>{t('predict.result.high')}</span></div>
          </div>

          <div className="result-meta">
            <span>{t('predict.result.price', { money: money(price) })}</span>
            {source.customer && (
              <span>
                {t('predict.result.real', {
                  id: source.customer.id,
                  outcome: source.customer.churned ? t('common.churnedOne') : t('common.stayedOne'),
                })}
              </span>
            )}
          </div>

          <div className="factors">
            {[['up', up], ['down', down]].map(([kind, list]) => (
              <div key={kind} className={`factor-${kind}`}>
                <h3>{t(`predict.result.${kind}`)}</h3>
                {list.length === 0 && <p className="factor-empty">{t('predict.result.none')}</p>}
                <ul className="factor-list">
                  {list.map(part => (
                    <li className="factor" key={part.feature}>
                      <span className="factor-top">
                        <span>{factorText(part)}</span>
                        <b className="num">{t('predict.result.odds', { x: odds(part.delta) })}</b>
                      </span>
                      <span className="factor-bar"><span style={{ width: `${(Math.abs(part.delta) / maxAbs) * 100}%` }} /></span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="factor-empty">{t('predict.result.factorsNote')}</p>

          <details className="how">
            <summary>{t('predict.result.howTitle')}</summary>
            <p>{t('predict.result.how', { base: pct(model.baseProbability, 0) })}</p>
          </details>
        </Reveal>
      </div>
    </>
  );
}
