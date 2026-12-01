'use client';

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import ru from '@/i18n/ru';
import kk from '@/i18n/kk';
import en from '@/i18n/en';

export const LANGS = ['ru', 'kk', 'en'];
const DICTS = { ru, kk, en };
const LOCALES = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-US' };
// Не во всех браузерах есть казахские правила для чисел, а приняты в Казахстане те же,
// что и в русском: «7 043», «26,5%». Поэтому числа для kk форматируем по-русски.
const NUMBER_LOCALES = { ru: 'ru-RU', kk: 'ru-RU', en: 'en-US' };
const STORAGE_KEY = 'churn.lang';

const I18nContext = createContext(null);

const lookup = (dict, key) => key.split('.').reduce((node, part) => node?.[part], dict);

function makeI18n(lang, setLang) {
  const dict = DICTS[lang];
  const locale = LOCALES[lang];
  const numberLocale = NUMBER_LOCALES[lang];
  const get = key => lookup(dict, key) ?? lookup(ru, key) ?? key;

  const fill = (text, vars) => (vars && typeof text === 'string'
    ? text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`))
    : text);

  const t = (key, vars) => fill(get(key), vars);

  // Как t, но подставляет React-элементы (например, выделенное число)
  const rich = (key, vars) => {
    const text = get(key);
    if (typeof text !== 'string') return text;
    return text.split(/(\{\w+\})/g).map((chunk, i) => {
      const m = chunk.match(/^\{(\w+)\}$/);
      return <Fragment key={i}>{m ? vars?.[m[1]] ?? chunk : chunk}</Fragment>;
    });
  };

  const formatters = new Map();
  const nf = (value, digits = 0) => {
    const k = digits;
    if (!formatters.has(k)) {
      formatters.set(k, new Intl.NumberFormat(numberLocale, { minimumFractionDigits: digits, maximumFractionDigits: digits }));
    }
    // узкий неразрывный пробел есть не во всех шрифтах — меняем на обычный неразрывный
    return formatters.get(k).format(value).replace(/ /g, ' ');
  };
  const pct = (share, digits = 1) => `${nf(share * 100, digits)}%`;
  // подписи оси: «20 тыс.», «20 мың», «20K»
  const compact = v => (Math.abs(v) >= 1000 ? fill(get('common.thousands'), { n: nf(v / 1000) }) : nf(v));
  const money = (value, digits = 0) => (lang === 'en' ? `$${nf(value, digits)}` : `${nf(value, digits)} $`);

  const pluralRules = new Intl.PluralRules(locale);
  const plural = (key, n) => {
    const forms = get(key);
    return forms[pluralRules.select(n)] ?? forms.other;
  };
  const count = (key, n) => `${nf(n)} ${plural(key, n)}`;

  const feature = col => dict.features[col] ?? ru.features[col] ?? col;
  const value = (col, v) => dict.values[col]?.[v] ?? dict.values._?.[v] ?? v;
  // то же значение, но с заглавной буквы — для подписей на графиках
  const cap = s => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1);
  const label = (col, v) => cap(value(col, v));

  return { lang, setLang, locale, t, rich, nf, pct, money, compact, plural, count, feature, value, label, cap };
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('ru');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && DICTS[saved]) setLang(saved);
    } catch {
      // хранилище недоступно (приватный режим) — остаёмся на русском
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = DICTS[lang].meta.title;
  }, [lang]);

  // запоминаем только явный выбор человека, иначе первая отрисовка затрёт сохранённый язык
  const choose = useCallback(next => {
    setLang(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // не страшно: язык просто не запомнится
    }
  }, []);

  const value = useMemo(() => makeI18n(lang, choose), [lang, choose]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n нужно вызывать внутри LanguageProvider');
  return ctx;
}
