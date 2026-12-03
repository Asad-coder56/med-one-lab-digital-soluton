import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import translations from './translations.js';

const STORAGE_KEY = 'medone_lang';
const DEFAULT_LANG = 'en';

const I18nContext = createContext(null);

function getInitialLang() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && translations[stored]) return stored;
  } catch { /* SSR or private mode */ }
  return DEFAULT_LANG;
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(getInitialLang);

  const setLang = useCallback((newLang) => {
    if (!translations[newLang]) return;
    setLangState(newLang);
    try { localStorage.setItem(STORAGE_KEY, newLang); } catch { /* noop */ }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'ur' : 'en');
  }, [lang, setLang]);

  const t = useMemo(() => translations[lang] || translations.en, [lang]);
  const isRTL = t.dir === 'rtl';

  // Apply dir and lang to <html>
  useEffect(() => {
    document.documentElement.setAttribute('dir', t.dir);
    document.documentElement.setAttribute('lang', t.lang);
  }, [t.dir, t.lang]);

  const value = useMemo(() => ({
    lang, setLang, toggleLang, t, isRTL,
  }), [lang, setLang, toggleLang, t, isRTL]);

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
