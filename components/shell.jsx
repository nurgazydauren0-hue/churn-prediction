'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { LANGS, useI18n } from './i18n';
import { EASE } from './motion';

const NAV = [
  ['/', 'overview'],
  ['/data', 'data'],
  ['/analysis', 'analysis'],
  ['/models', 'models'],
  ['/threshold', 'threshold'],
  ['/predict', 'predict'],
  ['/conclusions', 'conclusions'],
];

// подписи языков всегда на своём языке
const LANG_LABELS = { ru: 'Рус', kk: 'Қаз', en: 'Eng' };

const sideItem = {
  hidden: { opacity: 0, filter: 'blur(6px)', y: 6 },
  show: { opacity: 1, filter: 'blur(0px)', y: 0, transition: { duration: 0.5, ease: EASE } },
};

export function BrandMark() {
  return (
    <svg className="brand-mark" width="26" height="22" viewBox="0 0 26 22" aria-hidden="true">
      <rect x="0" y="15" width="4.5" height="7" rx="1" />
      <rect x="7" y="10" width="4.5" height="12" rx="1" />
      <rect x="14" y="5" width="4.5" height="17" rx="1" />
      <rect x="21" y="0" width="4.5" height="22" rx="1" className="brand-mark-last" />
    </svg>
  );
}

export function Shell({ children }) {
  const pathname = usePathname();
  const current = pathname.replace(/\/$/, '') || '/';
  const { t, lang, setLang } = useI18n();

  return (
    <div className="shell">
      <a className="skip" href="#main">{t('nav.skip')}</a>
      <motion.aside
        className="side"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } } }}
      >
        <motion.div variants={sideItem}>
          <Link href="/" className="brand">
            <BrandMark />
            <span>
              <strong>{t('brand.name')}</strong>
              <small>{t('brand.sub')}</small>
            </span>
          </Link>
        </motion.div>

        <nav className="menu" aria-label={t('nav.label')}>
          {NAV.map(([href, key]) => {
            const active = current === href;
            return (
              <motion.div key={href} variants={sideItem}>
                <Link href={href} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
                  {active && (
                    <motion.span layoutId="menu-pill" className="menu-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                  )}
                  <span className="menu-label">{t(`nav.${key}`)}</span>
                </Link>
              </motion.div>
            );
          })}
        </nav>

        <motion.div className="lang" role="group" aria-label={t('lang.label')} variants={sideItem}>
          {LANGS.map(l => (
            <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => setLang(l)}>
              {LANG_LABELS[l]}
            </button>
          ))}
        </motion.div>
      </motion.aside>

      <main className="main" id="main">{children}</main>
    </div>
  );
}
