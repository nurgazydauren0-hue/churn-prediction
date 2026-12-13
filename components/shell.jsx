'use client';

import { useCallback, useEffect, useState } from 'react';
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

const SIDE_KEY = 'churn.side';

function PanelIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="1.75" y="2.75" width="14.5" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.75 3v12" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

// боковая панель сворачивается кнопкой или Ctrl+B; выбор запоминается в браузере
function useSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(SIDE_KEY) === 'collapsed') setCollapsed(true);
    } catch {
      // хранилище недоступно — панель просто открыта
    }
    // анимацию включаем после первой отрисовки, чтобы сохранённое состояние не «проигрывалось» при загрузке
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const toggle = useCallback(() => {
    setCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem(SIDE_KEY, next ? 'collapsed' : 'open');
      } catch {
        // не страшно: состояние не запомнится
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  return { collapsed, ready, toggle };
}

export function Shell({ children }) {
  const pathname = usePathname();
  const current = pathname.replace(/\/$/, '') || '/';
  const { t, lang, setLang } = useI18n();
  const { collapsed, ready, toggle } = useSidebar();
  const toggleLabel = t(collapsed ? 'nav.show' : 'nav.hide');

  return (
    <div className={`shell${collapsed ? ' is-collapsed' : ''}${ready ? ' is-ready' : ''}`}>
      <a className="skip" href="#main">{t('nav.skip')}</a>
      <motion.aside
        id="side"
        className="side"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } } }}
      >
        <motion.div className="side-top" variants={sideItem}>
          <Link href="/" className="brand" tabIndex={collapsed ? -1 : undefined}>
            <BrandMark />
            <span>
              <strong>{t('brand.name')}</strong>
              <small>{t('brand.sub')}</small>
            </span>
          </Link>
          <button
            type="button"
            className="side-toggle"
            onClick={toggle}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            aria-controls="side-body"
            data-tip={`${toggleLabel} · Ctrl+B`}
          >
            <PanelIcon />
          </button>
        </motion.div>

        <div className="side-body" id="side-body" inert={collapsed || undefined}>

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
        </div>
      </motion.aside>

      <main className="main" id="main">{children}</main>
    </div>
  );
}
