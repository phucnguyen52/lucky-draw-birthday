import Avatar from './Avatar.jsx';
import { useLang } from '../../services/LanguageContext.jsx';

// Thẻ người trúng thưởng (kèm ảnh): hiển thị mã dự thưởng, họ tên, mã nhân viên, bộ phận
export default function Person({ p, mode }) {
  const { t } = useLang();
  return (
    <div className={'person ' + (mode || '')}>
      <Avatar p={p} />
      {p.ticket_code && <div className="pticket">{p.ticket_code}</div>}
      <div className="pname">{p.name || (p.ticket_code ? '' : t('common.unknown'))}</div>
      {(p.code || p.department) && <div className="pmeta">{[p.code, p.department].filter(Boolean).join(' – ')}</div>}
    </div>
  );
}
