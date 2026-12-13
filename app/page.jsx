'use client';

import Link from 'next/link';
import { CountUp, GrowBar, Reveal } from '@/components/motion';
import { HBarChart, SignalIcon, VBarChart } from '@/components/charts';
import { Kpi, PageHead, Panel } from '@/components/ui';
import { useI18n } from '@/components/i18n';
import { churnRate, eda, finalModel, groupRates, overview } from '@/lib/data';

const CONTRACTS = ['Month-to-month', 'One year', 'Two year'];
const ROUTE = [['/data', 'data'], ['/analysis', 'analysis'], ['/models', 'models'], ['/threshold', 'threshold'], ['/predict', 'predict']];
const FACTS = ['university', 'group', 'course', 'supervisor'];

function About({ t }) {
  const authors = t('overview.about.authors') ?? [];
  return (
    <Panel i={1} className="about" title={t('overview.about.title')}>
      <div className="about-grid">
        <div className="about-main">
          <span className="about-label">{t('overview.about.topicLabel')}</span>
          <p className="about-topic">{t('overview.about.topic')}</p>
          <p className="about-goal">{t('overview.about.goal')}</p>

          <span className="about-label">{t('overview.about.routeTitle')}</span>
          <ol className="about-route">
            {ROUTE.map(([href, key], i) => (
              <li key={key}>
                <Link href={href}>
                  <span className="num">{String(i + 1).padStart(2, '0')}</span>
                  <span>{t(`overview.about.route.${key}`)}</span>
                  <span className="about-page">{t(`nav.${key}`)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="about-side">
          <span className="about-label">{t('overview.about.authorsLabel')}</span>
          <ul className="about-authors">
            {authors.map(name => <li key={name}>{name}</li>)}
          </ul>
          <dl className="stack-list">
            {FACTS.map(k => (
              <div key={k}>
                <dt>{t(`overview.about.facts.${k}`)}</dt>
                <dd>{t(`overview.about.values.${k}`)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Panel>
  );
}

export default function OverviewPage() {
  const { t, rich, nf, pct, money, count, label } = useI18n();
  const contract = groupRates('Contract').sort((a, b) => CONTRACTS.indexOf(a.value) - CONTRACTS.indexOf(b.value));
  const tenure = groupRates('tenure_group');
  const bands = [...overview.bands].reverse();
  const maxBand = Math.max(...bands.map(b => b.clients));
  const lostShare = eda.monthly_revenue_lost / eda.monthly_revenue;

  return (
    <>
      <PageHead title={t('overview.title')} lead={t('overview.lead', { clients: count('plural.clients', eda.clients), n: nf(eda.clients) })} />

      <div style={{ marginTop: 26 }}>
        <About t={t} />
      </div>

      <Reveal i={2} as="section" className="kpis" style={{ marginTop: 16 }} aria-label={t('overview.title')}>
        <Kpi label={t('overview.kpi.clients')} note={t('overview.kpi.clientsNote')}>
          <CountUp value={eda.clients} format={v => nf(v)} />
        </Kpi>
        <Kpi label={t('overview.kpi.churned')} note={count('plural.people', eda.churned)} tone="risk">
          <CountUp value={churnRate * 100} format={v => `${nf(v, 1)}%`} />
        </Kpi>
        <Kpi label={t('overview.kpi.quality')} note={t('overview.kpi.qualityNote')}>
          <CountUp value={finalModel.test['ROC-AUC']} format={v => nf(v, 3)} />
        </Kpi>
        <Kpi label={t('overview.kpi.revenue')} note={t('overview.kpi.revenueNote', { share: pct(lostShare) })}>
          <CountUp value={eda.monthly_revenue_lost} format={v => money(v)} />
        </Kpi>
      </Reveal>

      <div className="overview-panels" style={{ marginTop: 16 }}>
        <Panel i={2} className="ov-contract" title={t('overview.contract.title')} sub={t('overview.contract.sub')}>
          <HBarChart
            rows={contract.map(g => ({ key: g.value, label: label('Contract', g.value), value: g.rate * 100 }))}
            avg={churnRate * 100}
            avgLabel={t('common.average', { value: pct(churnRate) })}
            format={v => `${nf(v, 1)}%`}
          />
        </Panel>

        <Panel i={3} className="ov-tenure" title={t('overview.tenure.title')} sub={t('overview.tenure.sub')}>
          <VBarChart
            columns={tenure.map(g => ({ key: g.value, label: g.value, value: g.rate * 100 }))}
            avg={churnRate * 100}
            format={v => `${nf(v, 1)}%`}
            caption={t('common.monthsAxis')}
          />
        </Panel>

        <Panel
          i={4}
          className="ov-risk"
          title={t('overview.risk.title')}
          sub={t('overview.risk.sub', { n: count('plural.clients', overview.staying) })}
        >
          <ul className="bands">
            {bands.map((b, i) => (
              <li className="band" key={b.from}>
                <SignalIcon level={5 - i} animated />
                <span className="band-range num">{nf(b.from * 100)}–{nf(b.to * 100)}%</span>
                <span className="track">
                  <GrowBar index={i} className="fill" style={{ width: `${(b.clients / maxBand) * 100}%`, opacity: 1 - i * 0.17 }} />
                </span>
                <span className="band-count num">{nf(b.clients)}</span>
              </li>
            ))}
          </ul>

          <p className="risk-foot">
            {rich('overview.risk.foot', {
              threshold: pct(overview.threshold, 0),
              n: <strong className="num">{count('plural.clients', overview.atRisk)}</strong>,
              money: money(overview.atRiskMonthly),
            })}
          </p>

          <div className="profile">
            <h3>{t('overview.risk.profileTitle', { n: nf(overview.atRisk) })}</h3>
            <p className="panel-sub">{t('overview.risk.profileSub')}</p>
            <div className="prows">
              {overview.profile.map((p, i) => (
                <div className="prow" key={p.id}>
                  <span>{t(`overview.risk.traits.${p.id}`)}</span>
                  <span className="track">
                    <GrowBar index={6 + i} className="fill" style={{ width: `${p.atRisk * 100}%` }} />
                    <i className="tick-mark" style={{ left: `${p.staying * 100}%` }} />
                  </span>
                  <span className="num">{pct(p.atRisk, 0)}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
