'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CountUp, Reveal } from '@/components/motion';
import { SignalIcon, riskLevel } from '@/components/charts';
import { Kpi, PageHead, Panel, Segmented } from '@/components/ui';
import { useI18n } from '@/components/i18n';
import { churnRate, eda } from '@/lib/data';
import { useCustomers } from '@/lib/use-customers';

const GROUPS = {
  who: ['gender', 'SeniorCitizen', 'Partner', 'Dependents'],
  services: ['PhoneService', 'MultipleLines', 'InternetService', 'OnlineSecurity', 'OnlineBackup', 'DeviceProtection', 'TechSupport', 'StreamingTV', 'StreamingMovies'],
  contract: ['tenure', 'Contract', 'PaperlessBilling', 'PaymentMethod', 'MonthlyCharges', 'TotalCharges'],
  target: ['Churn'],
};

const PAGE = 15;
const SORTS = {
  risk: (a, b) => b.risk - a.risk,
  tenure: (a, b) => a.tenure - b.tenure || b.risk - a.risk,
  charges: (a, b) => b.MonthlyCharges - a.MonthlyCharges,
};

export default function DataPage() {
  const { t, nf, pct, money, label, cap } = useI18n();
  const router = useRouter();
  const { rows, error } = useCustomers();

  const [query, setQuery] = useState('');
  const [outcome, setOutcome] = useState('all');
  const [contract, setContract] = useState('all');
  const [sort, setSort] = useState('risk');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toUpperCase();
    return rows
      .filter(r => (!q || r.id.includes(q))
        && (outcome === 'all' || (outcome === 'churned') === r.churned)
        && (contract === 'all' || r.Contract === contract))
      .sort(SORTS[sort]);
  }, [rows, query, outcome, contract, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const safePage = Math.min(page, pages - 1);
  const visible = filtered.slice(safePage * PAGE, safePage * PAGE + PAGE);
  const update = setter => v => { setter(v); setPage(0); };
  const reset = () => { setQuery(''); setOutcome('all'); setContract('all'); setPage(0); };
  const open = id => router.push(`/predict/?id=${encodeURIComponent(id)}`);

  return (
    <>
      <PageHead title={t('data.title')} lead={t('data.lead')} />

      <Reveal i={1} as="section" className="kpis" style={{ marginTop: 26 }}>
        <Kpi label={t('data.facts.rows')} note={t('data.facts.rowsNote')}><CountUp value={eda.clients} format={v => nf(v)} /></Kpi>
        <Kpi label={t('data.facts.cols')} note={t('data.facts.colsNote')}><CountUp value={21} format={v => nf(v)} /></Kpi>
        <Kpi label={t('data.facts.missing')} note={t('data.facts.missingNote')}><CountUp value={eda.blank_total_charges} format={v => nf(v)} /></Kpi>
        <Kpi label={t('data.facts.churn')} note={t('data.facts.churnNote')} tone="risk"><CountUp value={churnRate * 100} format={v => `${nf(v, 1)}%`} /></Kpi>
      </Reveal>

      <div className="stack" style={{ marginTop: 16 }}>
        <Panel i={2} title={t('data.dict.title')} sub={t('data.dict.sub')}>
          <div className="dict">
            {Object.entries(GROUPS).map(([group, cols]) => (
              <div className="dict-group" key={group}>
                <h3>{t(`data.dict.groups.${group}`)}</h3>
                <ul className="dict-list">
                  {cols.map(col => (
                    <li key={col}>
                      <span className="code">{col}</span>
                      <span>
                        <strong>{t(`features.${col}`)}</strong>
                        {t(`data.dict.desc.${col}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Panel>

        <Panel i={3} title={t('data.table.title')} sub={t('data.table.sub')}>
          <div className="toolbar">
            <input
              className="input"
              type="search"
              placeholder={t('data.table.search')}
              aria-label={t('data.table.search')}
              value={query}
              onChange={e => update(setQuery)(e.target.value)}
            />
            <Segmented
              name="outcome"
              label={t('data.table.cols.outcome')}
              value={outcome}
              onChange={update(setOutcome)}
              options={[
                { value: 'all', label: t('data.table.all') },
                { value: 'churned', label: t('data.table.churned') },
                { value: 'stayed', label: t('data.table.stayed') },
              ]}
            />
            <select className="select" aria-label={t('features.Contract')} value={contract} onChange={e => update(setContract)(e.target.value)}>
              <option value="all">{t('data.table.contractAll')}</option>
              {['Month-to-month', 'One year', 'Two year'].map(c => <option key={c} value={c}>{label('Contract', c)}</option>)}
            </select>
            <select className="select" aria-label={t('data.table.sortLabel')} value={sort} onChange={e => update(setSort)(e.target.value)}>
              {Object.keys(SORTS).map(s => <option key={s} value={s}>{t(`data.table.sort.${s}`)}</option>)}
            </select>
          </div>

          <div className="table-wrap">
            {error && <p className="empty">{t('data.table.error')}</p>}
            {!rows && !error && (
              <div className="loading-rows" aria-label={t('data.table.loading')} role="status">
                {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
              </div>
            )}
            {rows && filtered.length === 0 && (
              <div className="empty">
                <p>{t('data.table.empty')}</p>
                <button type="button" className="btn" onClick={reset}>{t('data.table.reset')}</button>
              </div>
            )}
            {rows && filtered.length > 0 && (
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('data.table.cols.id')}</th>
                    <th className="r">{t('data.table.cols.tenure')}</th>
                    <th>{t('data.table.cols.contract')}</th>
                    <th>{t('data.table.cols.internet')}</th>
                    <th>{t('data.table.cols.payment')}</th>
                    <th className="r">{t('data.table.cols.charges')}</th>
                    <th>{t('data.table.cols.outcome')}</th>
                    <th>{t('data.table.cols.risk')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(r => (
                    <tr
                      key={r.id}
                      tabIndex={0}
                      aria-label={t('data.table.open', { id: r.id })}
                      onClick={() => open(r.id)}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(r.id); } }}
                    >
                      <td className="code">{r.id}</td>
                      <td className="r num">{nf(r.tenure)}</td>
                      <td>{label('Contract', r.Contract)}</td>
                      <td>{label('InternetService', r.InternetService)}</td>
                      <td>{label('PaymentMethod', r.PaymentMethod)}</td>
                      <td className="r num">{money(r.MonthlyCharges, 2)}</td>
                      <td>
                        <span className={`chip ${r.churned ? 'chip-risk' : 'chip-keep'}`}>
                          {cap(t(r.churned ? 'common.churnedOne' : 'common.stayedOne'))}
                        </span>
                      </td>
                      <td>
                        <span className="risk-cell num">
                          <SignalIcon level={riskLevel(r.risk)} />
                          {pct(r.risk, 0)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {rows && filtered.length > 0 && (
            <div className="pager">
              <span className="num">
                {t('data.table.range', {
                  from: nf(safePage * PAGE + 1),
                  to: nf(Math.min(filtered.length, (safePage + 1) * PAGE)),
                  total: nf(filtered.length),
                })}
              </span>
              <div>
                <button type="button" className="btn" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>{t('data.table.prev')}</button>
                <button type="button" className="btn" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>{t('data.table.next')}</button>
              </div>
            </div>
          )}
          <p className="panel-note">{t('data.table.riskNote')}</p>
        </Panel>
      </div>
    </>
  );
}
