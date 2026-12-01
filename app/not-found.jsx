'use client';

import Link from 'next/link';
import { useI18n } from '@/components/i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <section className="notfound">
      <div className="page-head">
        <h1>{t('notFound.title')}</h1>
        <p>{t('notFound.text')}</p>
      </div>
      <Link className="btn btn-dark" href="/">{t('notFound.back')}</Link>
    </section>
  );
}
