'use client';

import { PageHead, Panel } from '@/components/ui';
import { useI18n } from '@/components/i18n';

const DATASET_URL = 'https://github.com/IBM/telco-customer-churn-on-icp4d';
const REPO_URL = 'https://github.com/nurgazydauren0-hue/churn-prediction';
const COLAB_URL = 'https://colab.research.google.com/github/nurgazydauren0-hue/churn-prediction/blob/main/ml/churn_model.ipynb';

export default function ConclusionsPage() {
  const { t } = useI18n();
  const list = key => t(key) ?? [];

  return (
    <>
      <PageHead title={t('conclusions.title')} lead={t('conclusions.lead')} />

      <div className="stack">
        <Panel i={1} title={t('conclusions.findings.title')}>
          <ul className="findings">
            {list('conclusions.findings.items').map(item => (
              <li key={item.title}>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel i={2} title={t('conclusions.actions.title')} sub={t('conclusions.actions.sub')}>
          <ul className="actions">
            {list('conclusions.actions.items').map(item => (
              <li key={item.title}>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.text}</p>
                </div>
                <span className="why chip chip-risk">{item.why}</span>
              </li>
            ))}
          </ul>
          <p className="caveat">{t('conclusions.actions.caveat')}</p>
        </Panel>

        <div className="grid cols-2">
          <Panel i={2} title={t('conclusions.limits.title')}>
            <ul className="plain-list">
              {list('conclusions.limits.items').map(item => <li key={item}>{item}</li>)}
            </ul>
          </Panel>
          <Panel i={3} title={t('conclusions.next.title')}>
            <ul className="plain-list">
              {list('conclusions.next.items').map(item => <li key={item}>{item}</li>)}
            </ul>
          </Panel>
        </div>

        <Panel i={2} title={t('conclusions.stack.title')}>
          <dl className="stack-list">
            {['model', 'site', 'check'].map(k => (
              <div key={k}>
                <dt>{t(`conclusions.stack.items.${k}`)}</dt>
                <dd>{t(`conclusions.stack.values.${k}`)}</dd>
              </div>
            ))}
          </dl>
          <div className="links">
            <a className="btn btn-dark" href={COLAB_URL} target="_blank" rel="noreferrer">{t('conclusions.stack.colab')}</a>
            <a className="btn" href="/files/churn_model.ipynb" download>{t('conclusions.stack.notebook')}</a>
            <a className="btn" href={REPO_URL} target="_blank" rel="noreferrer">{t('conclusions.stack.repo')}</a>
            <a className="btn" href={DATASET_URL} target="_blank" rel="noreferrer">{t('conclusions.stack.dataset')}</a>
          </div>
        </Panel>
      </div>
    </>
  );
}
