import { useMemo, useState } from 'react';
import { useDraw } from '../../services/DrawContext.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import { ResultService, EmployeeService } from '../../services/Services.jsx';
import Avatar from '../../components/Shared/Avatar.jsx';
import Pager from '../../components/Shared/Pager.jsx';
import { useConfirm } from '../../components/Shared/ConfirmDialog.jsx';
import UnitSelect from '../../components/Shared/UnitSelect.jsx';
import { allWins, winOf } from '../../helpers/draw.js';
import { fold } from '../../helpers/text.js';

const PAGE_SIZE = 30; // số kết quả mỗi trang

// Quản lý kết quả trúng thưởng: xem, lọc, bổ sung thông tin người trúng, xóa đồng loạt (không xóa nhân viên), xuất Excel
export default function ResultsPage() {
  const { state, notify } = useDraw();
  const { t } = useLang();
  const ask = useConfirm();
  const { employees, prizes } = state;
  const [q, setQ] = useState('');
  const [prizeId, setPrizeId] = useState('');
  const [sel, setSel] = useState([]);       // win_id đã tick
  const [edit, setEdit] = useState(null);
  const [link, setLink] = useState(null); // { id, target }
  const [page, setPage] = useState(0);

  const results = useMemo(() => {
    const order = Object.fromEntries(prizes.map((p, i) => [p.id, i]));
    return allWins(employees)
      .filter((e) => e.confirmed)
      .sort((a, b) => order[a.prize_id] - order[b.prize_id] || String(a.won_at).localeCompare(String(b.won_at)) || a.id - b.id);
  }, [employees, prizes]);

  // Nhân viên có sẵn trong danh sách, chưa có giải và chưa có mã dự thưởng: dùng để gắn cho người trúng chỉ có mã
  const candidates = employees.filter((e) => !e.ticket_code && e.code);
  // không gắn vào người đã có giải cùng hình thức
  const linkableFor = (row) => candidates.filter((c) => row.wins.every((w) => !winOf(c, w.mode)));

  const list = results.filter((e) =>
    (!prizeId || e.prize_id === +prizeId) &&
    fold([e.ticket_code, e.code, e.name, e.department, e.unit && t('unit.' + e.unit)].filter(Boolean).join(' ')).includes(fold(q.trim())));
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages - 1);
  const rows = list.slice(cur * PAGE_SIZE, (cur + 1) * PAGE_SIZE);
  // ô chọn ở tiêu đề: chọn / bỏ chọn các dòng của trang hiện tại (các dòng đã chọn ở trang khác vẫn được giữ)
  const allSelected = rows.length > 0 && rows.every((e) => sel.includes(e.win_id));

  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const toggleAll = () => setSel(allSelected ? sel.filter((id) => !rows.some((e) => e.win_id === id)) : [...new Set([...sel, ...rows.map((e) => e.win_id)])]);
  const selectAllFiltered = () => setSel(list.map((e) => e.win_id)); // tất cả kết quả đang lọc, mọi trang
  const run = async (fn, ok) => { try { await fn(); notify(ok); } catch (e) { notify(e.message, true); } };

  const del = async () => {
    if (!sel.length || !(await ask(t('res.confirmDelete', { n: sel.length })))) return;
    run(async () => { await ResultService.bulkDelete(sel); setSel([]); }, t('res.deleted'));
  };
  const save = () => run(async () => { await EmployeeService.update(edit.id, edit); setEdit(null); }, t('common.saved'));
  const doLink = () => link?.target && run(async () => { await EmployeeService.link(link.id, link.target); setLink(null); }, t('res.linked'));
  const field = (k) => (x) => setEdit({ ...edit, [k]: x.target.value });

  return (
    <>
      <div className="stats">
        <div className="stat"><b>{results.length}</b>{t('res.total')}</div>
        {prizes.map((p) => (
          <div className="stat" key={p.id}><b>{p.confirmed_count}/{p.total_qty}</b>{p.name}</div>
        ))}
      </div>

      <div className="card">
        <div className="bar">
          <h2 style={{ margin: 0 }}>{t('res.title')}</h2>
          <input placeholder={t('res.search')} value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
          <select value={prizeId} onChange={(e) => { setPrizeId(e.target.value); setPage(0); }}>
            <option value="">{t('res.allPrizes')}</option>
            {prizes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span style={{ flex: 1 }} />
          <button className="btn ghost" onClick={() => ResultService.exportExcel().catch((e) => notify(e.message, true))}>{t('res.export')}</button>
          <button className="btn danger" disabled={!sel.length} onClick={del}>{t('res.deleteSelected', { n: sel.length })}</button>
        </div>
        <p style={{ fontSize: '.85em', opacity: .7, marginTop: 0 }}>{t('res.hint')}</p>
        {sel.length > 0 && (
          <div className="selbar">
            <b>{t('res.selected', { n: sel.length })}</b>
            {allSelected && sel.length < list.length && (
              <button className="btn ghost small" onClick={selectAllFiltered}>{t('res.selectAllPages', { n: list.length })}</button>
            )}
            <button className="btn ghost small" onClick={() => setSel([])}>{t('res.clearSel')}</button>
          </div>
        )}
        <div className="tablewrap">
          <table className="fixed res">
            <colgroup>
              <col className="w-cb" /><col className="w-no" /><col className="w-photo" /><col className="w-ticket" /><col className="w-code" />
              <col /><col className="w-dept" /><col className="w-unit" /><col className="w-prize2" /><col className="w-time" /><col className="w-act2" />
            </colgroup>
            <thead>
              <tr>
                <th><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label={t('picker.selectAll')} /></th>
                <th>{t('res.no')}</th><th>{t('emp.photo')}</th><th>{t('emp.ticket')}</th><th>{t('emp.code')}</th><th>{t('emp.name')}</th>
                <th>{t('emp.department')}</th><th>{t('emp.unit')}</th><th>{t('res.prize')}</th><th>{t('res.time')}</th><th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => {
                const ed = edit && edit.win_id === e.win_id;
                const lk = link && link.win_id === e.win_id;
                const ticketOnly = !e.code && !e.name;
                return (
                  <tr key={e.win_id} className={sel.includes(e.win_id) ? 'sel' : ''}>
                    <td><input type="checkbox" checked={sel.includes(e.win_id)} onChange={() => toggle(e.win_id)} /></td>
                    <td>{cur * PAGE_SIZE + i + 1}</td>
                    <td><Avatar p={e} /></td>
                    <td><b>{e.ticket_code}</b></td>
                    <td>{ed ? <input value={edit.code || ''} onChange={field('code')} /> : e.code}</td>
                    <td>{ed ? <input value={edit.name || ''} onChange={field('name')} /> : (e.name || <em className="muted">{t('common.unknown')}</em>)}</td>
                    <td>{ed ? <input value={edit.department || ''} onChange={field('department')} /> : e.department}</td>
                    <td>{ed ? <UnitSelect value={edit.unit} onChange={field('unit')} /> : e.unit && t('unit.' + e.unit)}</td>
                    <td>{e.prize_name} <small className="muted">({t('emp.' + e.mode)})</small></td><td>{e.won_at}</td>
                    <td className="act">
                      {ed ? (<><button className="btn small" onClick={save}>{t('common.save')}</button> <button className="btn ghost small" onClick={() => setEdit(null)}>{t('common.cancel')}</button></>)
                        : lk ? (
                          <>
                            <select value={link.target || ''} onChange={(x) => setLink({ ...link, target: x.target.value })}>
                              <option value="">{t('res.linkPick')}</option>
                              {linkableFor(e).map((c) => <option key={c.id} value={c.id}>{c.code} – {c.name}</option>)}
                            </select>{' '}
                            <button className="btn small" disabled={!link.target} onClick={doLink}>{t('res.linkBtn')}</button>{' '}
                            <button className="btn ghost small" onClick={() => setLink(null)}>{t('common.cancel')}</button>
                          </>
                        ) : (
                          <>
                            <button className="btn ghost small" onClick={() => setEdit({ ...e })}>{ticketOnly ? t('res.fillInfo') : t('common.edit')}</button>{' '}
                            {ticketOnly && linkableFor(e).length > 0 && <button className="btn ghost small" onClick={() => setLink({ id: e.id, win_id: e.win_id, target: '' })}>{t('res.link')}</button>}
                          </>
                        )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length && <p>{t('res.empty')}</p>}
        </div>
        <Pager variant="admin" page={cur} pages={pages} total={list.length} onChange={setPage} />
      </div>
    </>
  );
}
