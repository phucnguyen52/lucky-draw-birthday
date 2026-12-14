import { useLang } from '../../services/LanguageContext.jsx';
import { LANGS } from '../../utils/Constants.jsx';

export default function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <select className="langsel" value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t('common.language')}>
      {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
    </select>
  );
}
