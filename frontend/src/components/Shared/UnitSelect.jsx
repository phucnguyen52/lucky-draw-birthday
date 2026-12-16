import { useLang } from '../../services/LanguageContext.jsx';
import { UNITS } from '../../utils/Constants.jsx';

export default function UnitSelect({ value, onChange }) {
  const { t } = useLang();
  return (
    <select value={value || ''} onChange={onChange} aria-label={t('emp.unit')}>
      <option value="">{t('emp.noUnit')}</option>
      {UNITS.map((u) => <option key={u} value={u}>{t('unit.' + u)}</option>)}
    </select>
  );
}
