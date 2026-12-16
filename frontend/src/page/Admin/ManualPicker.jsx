import { useMemo, useState } from 'react';
import { useLang } from '../../services/LanguageContext.jsx';
import { fold, byTicket } from '../../helpers/text.js';
import { winOf } from '../../helpers/draw.js';

const LIMIT = 200;

// Bảng chọn người trúng thưởng thủ công: tìm kiếm + tick chọn
export default function ManualPicker({ employees, max, selected, onChange, onPublish }) {
  const { t } = useLang();
  const [q, setQ] = useState('');
  const filtered = useMemo(
    () => {
      const k = fold(q.trim());
      return [...employees]
        .filter((e) => !k || fold([e.ticket_code, e.code, e.name, e.department, e.unit && t('unit.' + e.unit)].filter(Boolean).join(' ')).includes(k))
        .sort(byTicket);
    },
    [employees, q, t]);
  const shown = filtered.slice(0, LIMIT);
  const allShownSelected = shown.length > 0 && shown.every((e) => selected.includes(e.id));

  const toggle = (id) => {
    if (selected.includes(id)) onChange(selected.filter((x) => x !== id));
    else if (selected.length < max) onChange([...selected, id]);
  };
  const toggleAll = () => {
    if (allShownSelected) return onChange(selected.filter((id) => !shown.some((e) => e.id === id)));
    const next = [...selected];
    for (const e of shown) if (!next.includes(e.id) && next.length < max) next.push(e.id);
    onChange(next);
  };

  return (
    <div className="picker">
      <div className="bar">
        <input placeholder={t('picker.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <span>{t('picker.selected', { n: selected.length, max })}</span>
        {selected.length > 0 && <button className="btn ghost small" onClick={() => onChange([])}>{t('picker.clear')}</button>}
        <button className="btn" disabled={!selected.length} onClick={onPublish}>{t('picker.publish', { n: selected.length })}</button>
      </div>
      <div className="tablewrap pickerbox">
        <table>
          <thead>
            <tr>
              <th style={{ width: '2.5em' }}><input type="checkbox" checked={allShownSelected} onChange={toggleAll} aria-label={t('picker.selectAll')} /></th>
              <th>{t('emp.ticket')}</th><th>{t('emp.code')}</th><th>{t('emp.name')}</th><th>{t('emp.department')}</th><th>{t('emp.unit')}</th><th>{t('picker.autoPrize')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => {
              const on = selected.includes(e.id);
              return (
                <tr key={e.id} className={on ? 'sel' : ''} onClick={() => toggle(e.id)} style={{ cursor: 'pointer' }}>
                  <td><input type="checkbox" checked={on} disabled={!on && selected.length >= max} onChange={() => toggle(e.id)} onClick={(ev) => ev.stopPropagation()} /></td>
                  <td>{e.ticket_code}</td><td>{e.code}</td><td>{e.name}</td><td>{e.department}</td><td>{e.unit && t('unit.' + e.unit)}</td><td>{winOf(e, 'auto')?.prize_name}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!filtered.length && <p style={{ padding: '.6em' }}>{t('picker.empty')}</p>}
        {filtered.length > LIMIT && <p style={{ padding: '.6em', opacity: .7 }}>{t('picker.more', { n: LIMIT })}</p>}
      </div>
    </div>
  );
}
