import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import vi from '../utils/locales/vi.js';
import en from '../utils/locales/en.js';
import zh from '../utils/locales/zh.js';
import { getLang, saveLang } from '../helpers/lang.js';

const dicts = { vi, en, zh };
const LanguageContext = createContext(null);
export const useLang = () => useContext(LanguageContext);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(getLang());
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = (l) => { saveLang(l); setLangState(l); };
  // t('key', { n: 3 }) -> thay {n} trong chuỗi dịch
  const t = useCallback((key, params) => {
    let s = dicts[lang]?.[key] ?? dicts.vi[key] ?? key;
    if (params) for (const k of Object.keys(params)) s = s.split(`{${k}}`).join(params[k]);
    return s;
  }, [lang]);

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}
