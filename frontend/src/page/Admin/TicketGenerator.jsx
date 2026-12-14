import { useMemo, useState } from 'react';
import { useLang } from '../../services/LanguageContext.jsx';
import { EmployeeService } from '../../services/Services.jsx';

const MAX = 20000;

// Thêm hàng loạt mã dự thưởng phát tại sân khấu (không kèm nhân viên): theo dải số hoặc dán danh sách
export default function TicketGenerator({ notify, warn }) {
  const { t } = useLang();
  const [mode, setMode] = useState('range');
  const [f, setF] = useState({ prefix: '', from: 1, to: 100, digits: 3 });
  const [text, setText] = useState('');

  const codes = useMemo(() => {
    if (mode === 'paste') return [...new Set(text.split(/[\n,;\t ]+/).map((c) => c.trim()).filter(Boolean))];
    const from = parseInt(f.from, 10), to = parseInt(f.to, 10), d = Math.max(0, parseInt(f.digits, 10) || 0);
    if (!(from >= 0) || !(to >= from) || to - from + 1 > MAX) return [];
    return Array.from({ length: to - from + 1 }, (_, i) => f.prefix + String(from + i).padStart(d, '0'));
  }, [mode, f, text]);

  const submit = async () => {
    try {
      const r = await EmployeeService.addTickets(codes);
      const msg = t('emp.tkAdded', { added: r.added, skipped: r.skipped });
      if (r.skipped > 0) warn(msg); else notify(msg);
      if (mode === 'paste') setText('');
    } catch (e) { notify(e.message, true); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="card">
      <h2>{t('emp.tkTitle')}</h2>
      <p style={{ margin: '0 0 .8em', fontSize: '.9em', opacity: .8 }}>{t('emp.tkIntro')}</p>
      <div className="bar">
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="range">{t('emp.tkRange')}</option>
          <option value="paste">{t('emp.tkPaste')}</option>
        </select>
        {mode === 'range' ? (
          <>
            <input style={{ width: '8em' }} placeholder={t('emp.tkPrefix')} value={f.prefix} onChange={set('prefix')} />
            <label>{t('emp.tkFrom')} <input type="number" min="0" style={{ width: '7em' }} value={f.from} onChange={set('from')} /></label>
            <label>{t('emp.tkTo')} <input type="number" min="0" style={{ width: '7em' }} value={f.to} onChange={set('to')} /></label>
            <label>{t('emp.tkDigits')} <input type="number" min="0" max="12" style={{ width: '5em' }} value={f.digits} onChange={set('digits')} /></label>
          </>
        ) : (
          <textarea rows="3" style={{ flex: 1, minWidth: '16em' }} placeholder={t('emp.tkPastePh')} value={text} onChange={(e) => setText(e.target.value)} />
        )}
        <button className="btn" disabled={!codes.length} onClick={submit}>{t('emp.tkAdd', { n: codes.length })}</button>
      </div>
      {codes.length > 0 && <div style={{ fontSize: '.85em', opacity: .75 }}>{t('emp.tkPreview', { first: codes[0], last: codes[codes.length - 1] })}</div>}
    </div>
  );
}
