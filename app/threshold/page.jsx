'use client';

import { useMemo, useState } from 'react';
import { CountUp, Reveal } from '@/components/motion';
import { LineChart } from '@/components/charts';
import { PageHead, Panel, Range } from '@/components/ui';
import { useI18n } from '@/components/i18n';
import { model, predictions } from '@/lib/data';

const MIN_T = 0.05;
const MAX_T = 0.95;
const round2 = v => Math.round(v * 100) / 100;
const clampT = v => Math.min(MAX_T, Math.max(MIN_T, round2(v)));

function confusion(t) {
  const { prob, churn, monthly } = predictions;
  let tp = 0; let fp = 0; let fn = 0; let tn = 0; let tpMonthly = 0;
  for (let i = 0; i < prob.length; i++) {
    if (prob[i] >= t) {
      if (churn[i]) { tp++; tpMonthly += monthly[i]; } else fp++;
    } else if (churn[i]) fn++;
    else tn++;
  }
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp / (tp + fn);
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { t, tp, fp, fn, tn, tpMonthly, precision, recall, f1, accuracy: (tp + tn) / prob.length };
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

// все пороги от 0,05 до 0,95 с шагом 0,01 — считаем один раз
const GRID = Array.from({ length: Math.round((MAX_T - MIN_T) * 100) + 1 }, (_, i) => confusion(round2(MIN_T + i / 100)));

export default function ThresholdPage() {
  const { t, nf, pct, money, compact, count } = useI18n();
  const [thr, setThr] = useState(model.threshold);
  const [offer, setOffer] = useState(30);
  const [success, setSuccess] = useState(30);
  const [horizon, setHorizon] = useState(6);

  const c = useMemo(() => confusion(thr), [thr]);
  const netOf = s => s.tpMonthly * (success / 100) * horizon - (s.tp + s.fp) * offer;
  const netSeries = useMemo(() => GRID.map(s => [s.t, netOf(s)]), [offer, success, horizon]); // eslint-disable-line react-hooks/exhaustive-deps
  const bestNet = netSeries.reduce((a, b) => (b[1] > a[1] ? b : a));
  const netNow = netOf(c);

  // «круглые» деления оси: 0, 10 000, 20 000…
  const rawMin = Math.min(0, ...netSeries.map(p => p[1]));
  const rawMax = Math.max(1, ...netSeries.map(p => p[1]));
  const step = niceStep((rawMax - rawMin) / 3);
  const netMin = Math.floor(rawMin / step) * step;
  const netMax = Math.ceil(rawMax / step) * step;
  const netTicks = Array.from({ length: Math.round((netMax - netMin) / step) + 1 }, (_, k) => netMin + k * step);
  const toUnit = v => (v - MIN_T) / (MAX_T - MIN_T); // порог → доля ширины графика
  const fromUnit = x => clampT(MIN_T + x * (MAX_T - MIN_T));

  const fmtT = v => nf(v, 2);
  const metricCards = [
    ['precision', c.precision], ['recall', c.recall], ['f1', c.f1], ['accuracy', c.accuracy],
  ];
  const cells = [
    ['tp', c.tp], ['fn', c.fn], ['fp', c.fp], ['tn', c.tn],
  ];

  return (
    <>
      <PageHead title={t('threshold.title')} lead={t('threshold.lead', { n: count('plural.clients', predictions.prob.length) })} />

      <div className="stack">
        <Reveal i={1} as="section" className="panel">
          <div className="thr-control">
            <div className="thr-value num" aria-live="polite">
              {fmtT(thr)}
              <small>{t('threshold.control.label')}</small>
            </div>
            <div>
              <Range
                id="thr"
                label={t('threshold.control.label')}
                value={thr}
                min={MIN_T}
                max={MAX_T}
                step={0.01}
                onChange={v => setThr(clampT(v))}
                display={pct(thr, 0)}
              />
              <p className="thr-hint">{t('threshold.control.hint')}</p>
            </div>
            <div className="thr-buttons">
              <button type="button" className="btn" aria-pressed={thr === 0.5} onClick={() => setThr(0.5)}>{t('threshold.control.standard')}</button>
              <button type="button" className="btn btn-dark" onClick={() => setThr(model.threshold)}>
                {t('threshold.control.best', { t: fmtT(model.threshold) })}
              </button>
            </div>
          </div>
        </Reveal>

        <div className="grid cols-2">
          <Panel i={2} title={t('threshold.matrix.title')} sub={t('threshold.matrix.sub')}>
            <div className="cm">
              <span />
              <span className="cm-head">{t('threshold.matrix.predictedChurn')}</span>
              <span className="cm-head">{t('threshold.matrix.predictedStay')}</span>
              {cells.map(([key, val], i) => (
                <FragmentRow key={key} side={i % 2 === 0 ? t(i === 0 ? 'threshold.matrix.actualChurn' : 'threshold.matrix.actualStay') : null}>
                  <div className={`cm-cell cm-${key}`}>
                    <strong className="num"><CountUp value={val} format={v => nf(v)} /></strong>
                    <span>{t(`threshold.matrix.${key}`)}</span>
                  </div>
                </FragmentRow>
              ))}
            </div>
            <div className="metric-grid">
              {metricCards.map(([key, val]) => (
                <div className="metric" key={key}>
                  <b>{key === 'f1' ? 'F1' : key.charAt(0).toUpperCase() + key.slice(1)}</b>
                  <strong className="num"><CountUp value={val * 100} format={v => `${nf(v, 1)}%`} /></strong>
                  <span>{t(`threshold.metrics.${key}`)}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel i={3} title={t('threshold.curve.title')} sub={t('threshold.curve.sub')}>
            <div className="legend" style={{ marginTop: 14 }}>
              <span><i className="dot dot-ink" />Precision</span>
              <span><i className="dot dot-churned" />Recall</span>
            </div>
            <LineChart
              height={320}
              ariaLabel={t('threshold.curve.title')}
              series={[
                // при пороге, выше которого нет ни одного клиента, precision не определена — линию обрываем
                { id: 'precision', points: GRID.filter(s => s.tp + s.fp > 0).map(s => [toUnit(s.t), s.precision]), color: '#16202a', width: 2 },
                { id: 'recall', points: GRID.map(s => [toUnit(s.t), s.recall]), color: '#e4572e', width: 2 },
              ]}
              ticks={[0.05, 0.25, 0.5, 0.75, 0.95].map(toUnit)}
              yTicks={[0, 0.25, 0.5, 0.75, 1]}
              formatX={x => fmtT(MIN_T + x * (MAX_T - MIN_T))}
              formatY={v => pct(v, 0)}
              xLabel={t('threshold.curve.x')}
              marker={{
                x: toUnit(thr),
                label: fmtT(thr),
                points: [
                  { id: 'p', y: c.precision, color: '#16202a' },
                  { id: 'r', y: c.recall, color: '#e4572e' },
                ],
              }}
              onPick={x => setThr(fromUnit(x))}
            />
          </Panel>
        </div>

        <Panel i={2} title={t('threshold.money.title')} sub={t('threshold.money.sub')}>
          <div className="money-inputs">
            <Range id="offer" label={t('threshold.money.offer')} value={offer} min={5} max={100} step={5} onChange={setOffer} display={money(offer)} />
            <Range id="success" label={t('threshold.money.success')} value={success} min={5} max={80} step={5} onChange={setSuccess} display={`${nf(success)}%`} />
            <Range id="horizon" label={t('threshold.money.horizon')} value={horizon} min={1} max={24} step={1} onChange={setHorizon} display={count('plural.months', horizon)} />
          </div>
          <div className="money-out">
            <div className="metric"><span>{t('threshold.money.offers')}</span><strong className="num"><CountUp value={c.tp + c.fp} format={v => nf(v)} /></strong></div>
            <div className="metric"><span>{t('threshold.money.cost')}</span><strong className="num"><CountUp value={(c.tp + c.fp) * offer} format={v => money(v)} /></strong></div>
            <div className="metric"><span>{t('threshold.money.saved')}</span><strong className="num"><CountUp value={c.tpMonthly * (success / 100) * horizon} format={v => money(v)} /></strong></div>
            <div className={`metric ${netNow >= 0 ? 'is-net' : 'is-loss'}`}><span>{t('threshold.money.net')}</span><strong className="num"><CountUp value={netNow} format={v => money(v)} /></strong></div>
          </div>
          <LineChart
            height={200}
            ariaLabel={t('threshold.money.title')}
            series={[{ id: 'net', points: netSeries.map(([x, y]) => [toUnit(x), y]), color: '#2e7d7a', width: 2 }]}
            ticks={[0.05, 0.25, 0.5, 0.75, 0.95].map(toUnit)}
            yTicks={netTicks}
            yDomain={[netMin, netMax]}
            formatX={x => fmtT(MIN_T + x * (MAX_T - MIN_T))}
            formatY={v => compact(v)}
            xLabel={t('threshold.curve.x')}
            marker={{ x: toUnit(thr), label: fmtT(thr), points: [{ id: 'n', y: netNow, color: '#2e7d7a' }] }}
            onPick={x => setThr(fromUnit(x))}
          />
          <div className="money-best">
            <span>{t('threshold.money.best', { t: fmtT(bestNet[0]) })}</span>
            {bestNet[0] !== thr && (
              <button type="button" className="btn" onClick={() => setThr(bestNet[0])}>
                {t('threshold.money.bestBtn', { t: fmtT(bestNet[0]) })}
              </button>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}

// строка матрицы: подпись слева появляется только у первой ячейки строки
function FragmentRow({ side, children }) {
  return (
    <>
      {side !== null && <span className="cm-side">{side}</span>}
      {children}
    </>
  );
}
