import { useMemo, useState } from 'react';
import { useDraw } from '../../services/DrawContext.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import { EmployeeService } from '../../services/Services.jsx';
import { useConfirm } from '../../components/Shared/ConfirmDialog.jsx';
import Avatar from '../../components/Shared/Avatar.jsx';
import FileButton from '../../components/Shared/FileButton.jsx';
import Pager from '../../components/Shared/Pager.jsx';
import UnitSelect from '../../components/Shared/UnitSelect.jsx';
import TicketGenerator from './TicketGenerator.jsx';
import { eligibleList, hasTickets, winOf } from '../../helpers/draw.js';
import { fold, byTicket } from '../../helpers/text.js';

const EMPTY = { code: '', name: '', department: '', unit: '', ticket_code: '' };
const PAGE_SIZE = 50;

export default function EmployeesPage() {
  const { state, notify, warn } = useDraw();
  const ask = useConfirm();
  const { t } = useLang();
  const { employees, prizes } = state;
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [edit, setEdit] = useState(null);
  const [sel, setSel] = useState([]);            // id nhân viên được tick (giữ nguyên khi chuyển trang)
  const [importMode, setImportMode] = useState('skip');

  const run = async (fn, ok) => {
    try { await fn(); if (ok) notify(ok); } catch (e) { notify(e.message, true); }
  };
  const add = (e) => { e.preventDefault(); run(async () => { await EmployeeService.create(form); setForm(EMPTY); }, t('emp.added')); };
  const save = () => run(async () => { await EmployeeService.update(edit.id, edit); setEdit(null); }, t('common.saved'));
  const del = async (e) => (await ask(t('emp.confirmDelete', { name: e.name || e.ticket_code || e.code }))) && run(() => EmployeeService.remove(e.id), t('common.deleted'));
  const upload = (e, file) => file && run(() => EmployeeService.uploadAvatar(e.id, file), t('emp.avatarUpdated'));
  const setPrize = (e, mode, prizeId) =>
    run(() => EmployeeService.setPrize(e.id, mode, prizeId), prizeId ? t('emp.awarded') : t('emp.revoked'));
  const importXlsx = (file) => run(async () => {
    const r = await EmployeeService.importExcel(file, importMode);
    const msg = t('emp.importResult', { added: r.added, updated: r.updated, skipped: r.skipped });
    if (r.skipped > 0) warn(msg); else notify(msg);
  });
  const bulkDelete = async () => {
    if (!sel.length || !(await ask(t('emp.confirmBulkDelete', { n: sel.length })))) return;
    run(async () => { const r = await EmployeeService.bulkDelete(sel); setSel([]); notify(t('emp.bulkDeleted', { n: r.deleted })); });
  };

  const list = useMemo(() => {
    const k = fold(q.trim());
    return employees
      .filter((e) => !k || fold([e.ticket_code, e.code, e.name, e.department, e.unit && t('unit.' + e.unit)].filter(Boolean).join(' ')).includes(k))
      .sort(byTicket); // mã dự thưởng từ bé đến lớn
  }, [employees, q, t]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, pages - 1);
  const rows = list.slice(cur * PAGE_SIZE, (cur + 1) * PAGE_SIZE);

  const selSet = new Set(sel);
  const allOnPage = rows.length > 0 && rows.every((e) => selSet.has(e.id));
  const toggle = (id) => setSel(selSet.has(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const togglePage = () => setSel(allOnPage ? sel.filter((id) => !rows.some((e) => e.id === id)) : [...new Set([...sel, ...rows.map((e) => e.id)])]);
  const selectAllFiltered = () => setSel(list.map((e) => e.id));

  const eligible = eligibleList(employees).length;
  const field = (k) => (x) => setEdit({ ...edit, [k]: x.target.value });

  return (
    <>
      <div className="stats">
        <div className="stat"><b>{employees.length}</b>{t('emp.total')}</div>
        <div className="stat"><b>{employees.filter((e) => e.ticket_code).length}</b>{t('emp.ticketCount')}</div>
        <div className="stat"><b>{eligible}</b>{t('emp.eligible')}</div>
        <div className="stat"><b>{employees.filter((e) => e.wins?.length).length}</b>{t('emp.won')}</div>
      </div>
      {hasTickets(employees) && <div className="msg" style={{ background: '#eff6ff', color: '#1e40af' }}>{t('emp.ticketRule')}</div>}

      <div className="card">
        <h2>{t('emp.addTitle')}</h2>
        <form className="bar" onSubmit={add}>
          <input placeholder={t('emp.code')} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input placeholder={t('emp.name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder={t('emp.department')} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          <UnitSelect value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          <input placeholder={t('emp.ticket')} value={form.ticket_code} onChange={(e) => setForm({ ...form, ticket_code: e.target.value })} />
          <button className="btn">{t('common.add')}</button>
        </form>
        <div className="bar">
          <label>{t('emp.importMode')}
            <select value={importMode} onChange={(e) => setImportMode(e.target.value)} style={{ marginLeft: '.5em' }}>
              <option value="skip">{t('emp.modeSkip')}</option>
              <option value="update">{t('emp.modeUpdate')}</option>
            </select>
          </label>
          <FileButton label={t('emp.importBtn')} accept=".xlsx" onFile={importXlsx} />
          <button className="btn ghost" onClick={() => EmployeeService.exportExcel().catch((e) => notify(e.message, true))}>{t('emp.export')}</button>
        </div>
        <div style={{ fontSize: '.85em', opacity: .75 }}>{t('emp.importHint')}</div>
      </div>

      <TicketGenerator notify={notify} warn={warn} />

      <div className="card">
        <div className="bar">
          <h2 style={{ margin: 0 }}>{t('emp.listTitle')}</h2>
          <input placeholder={t('emp.search')} value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
          <span style={{ flex: 1 }} />
          <span style={{ fontSize: '.85em', opacity: .75 }}>
            {t('emp.showing', { from: list.length ? cur * PAGE_SIZE + 1 : 0, to: Math.min((cur + 1) * PAGE_SIZE, list.length), total: list.length })}
          </span>
        </div>

        {sel.length > 0 && (
          <div className="selbar">
            <b>{t('emp.selected', { n: sel.length })}</b>
            {allOnPage && sel.length < list.length && (
              <button className="btn ghost small" onClick={selectAllFiltered}>{t('emp.selectAllPages', { n: list.length })}</button>
            )}
            <button className="btn danger small" onClick={bulkDelete}>{t('emp.deleteSelected', { n: sel.length })}</button>
            <button className="btn ghost small" onClick={() => setSel([])}>{t('emp.clearSel')}</button>
          </div>
        )}

        <div className="tablewrap">
          <table className="fixed">
            <colgroup>
              <col className="w-cb" /><col className="w-photo" /><col className="w-ticket" /><col className="w-code" />
              <col /><col className="w-dept" /><col className="w-unit" /><col className="w-prize" /><col className="w-act" />
            </colgroup>
            <thead>
              <tr>
                <th><input type="checkbox" checked={allOnPage} onChange={togglePage} aria-label={t('picker.selectAll')} /></th>
                <th>{t('emp.photo')}</th><th>{t('emp.ticket')}</th><th>{t('emp.code')}</th><th>{t('emp.name')}</th>
                <th>{t('emp.department')}</th><th>{t('emp.unit')}</th><th>{t('emp.prize')}</th><th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const ed = edit && edit.id === e.id;
                return (
                  <tr key={e.id} className={selSet.has(e.id) ? 'sel' : ''}>
                    <td><input type="checkbox" checked={selSet.has(e.id)} onChange={() => toggle(e.id)} /></td>
                    <td>
                      <label style={{ cursor: 'pointer' }} title={t('emp.changePhoto')}>
                        <Avatar p={e} />
                        <input type="file" accept="image/*" hidden onChange={(ev) => upload(e, ev.target.files[0])} />
                      </label>
                    </td>
                    <td>{ed ? <input value={edit.ticket_code || ''} onChange={field('ticket_code')} /> : e.ticket_code}</td>
                    <td>{ed ? <input value={edit.code || ''} onChange={field('code')} /> : e.code}</td>
                    <td>{ed ? <input value={edit.name || ''} onChange={field('name')} /> : (e.name || <em className="muted">{t('common.unknown')}</em>)}</td>
                    <td>{ed ? <input value={edit.department || ''} onChange={field('department')} /> : e.department}</td>
                    <td>{ed ? <UnitSelect value={edit.unit} onChange={field('unit')} /> : e.unit && t('unit.' + e.unit)}</td>
                    <td>
                      {['auto', 'manual'].map((mode) => {
                        const win = winOf(e, mode);
                        return (
                          <div key={mode} className="winrow">
                            <small>{t('emp.' + mode)}</small>
                            <select value={win?.prize_id || ''} onChange={(x) => setPrize(e, mode, x.target.value)}>
                              <option value="">{t('emp.noPrize')}</option>
                              {prizes.filter((p) => p.mode === mode && (p.remaining > 0 || p.id === win?.prize_id)).map((p) => (
                                <option key={p.id} value={p.id}>{p.name} ({t('emp.left', { n: p.remaining })})</option>
                              ))}
                            </select>
                            {win && !win.confirmed && <span className="tag">{t('emp.pending')}</span>}
                          </div>
                        );
                      })}
                    </td>
                    <td className="act">
                      {ed ? (<><button className="btn small" onClick={save}>{t('common.save')}</button> <button className="btn ghost small" onClick={() => setEdit(null)}>{t('common.cancel')}</button></>)
                        : (<><button className="btn ghost small" onClick={() => setEdit({ ...e })}>{t('common.edit')}</button> <button className="btn danger small" onClick={() => del(e)}>{t('common.delete')}</button></>)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length && <p>{t('emp.empty')}</p>}
        </div>
        <Pager variant="admin" page={cur} pages={pages} total={list.length} onChange={setPage} />
      </div>
    </>
  );
}
