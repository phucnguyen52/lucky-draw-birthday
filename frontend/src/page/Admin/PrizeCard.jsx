import { useState } from 'react';
import { PrizeService } from '../../services/Services.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import { img } from '../../helpers/url.js';
import { toInputDate } from '../../helpers/time.js';
import { EMPTY_PRIZE } from '../../utils/Constants.jsx';
import { useConfirm } from '../../components/Shared/ConfirmDialog.jsx';
import { winOf } from '../../helpers/draw.js';
import ManualPicker from './ManualPicker.jsx';
import FileButton from '../../components/Shared/FileButton.jsx';

// prize = null: form thêm giải mới
export default function PrizeCard({ prize, state, notify }) {
  const { t } = useLang();
  const ask = useConfirm();
  const isNew = !prize;
  const [f, setF] = useState(prize ? { ...prize, description: prize.description || '', start_time: toInputDate(prize.start_time), sound_id: prize.sound_id || '' } : EMPTY_PRIZE);
  const [sel, setSel] = useState([]);
  const [picking, setPicking] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const run = async (fn, ok) => { try { await fn(); notify(ok); } catch (e) { notify(e.message, true); } };

  const save = () => run(async () => {
    if (isNew) { await PrizeService.create(f); setF(EMPTY_PRIZE); } else await PrizeService.update(prize.id, f);
  }, isNew ? t('prize.added') : t('common.saved'));
  const del = async () => (await ask(t('prize.confirmDelete', { name: prize.name }))) && run(() => PrizeService.remove(prize.id), t('common.deleted'));
  const upImg = (file) => file && run(() => PrizeService.uploadImage(prize.id, file), t('prize.imageUpdated'));
  const publish = () => run(() => PrizeService.draw(prize.id, sel), t('prize.published')).then(() => { setSel([]); setPicking(false); });

  const eligible = state.employees.filter((e) => !winOf(e, 'manual')); // đã trúng giải tự động vẫn được chọn
  const pct = prize ? Math.round((prize.awarded / prize.total_qty) * 100) : 0;

  return (
    <div className="card prizecard">
      <div>
        {prize?.image ? <img className="pimg" src={img(prize.image)} alt="" /> : <div className="pimg" />}
        {!isNew && <div style={{ marginTop: '.5em' }}><FileButton small label={t('prize.changeImage')} accept="image/*" onFile={upImg} /></div>}
      </div>
      <div>
        {isNew ? <h2>{t('prize.addTitle')}</h2> : (
          <>
            <h2>{prize.name}</h2>
            <div>{t('prize.progress', { awarded: prize.awarded, remaining: prize.remaining, total: prize.total_qty })}</div>
            <div className="progress"><i style={{ width: pct + '%' }} /></div>
          </>
        )}
        <div className="grid2">
          <label>{t('prize.name')}<input value={f.name} onChange={set('name')} /></label>
          <label>{t('prize.mode')}
            <select value={f.mode} onChange={set('mode')}><option value="auto">{t('prize.modeAuto')}</option><option value="manual">{t('prize.modeManual')}</option></select>
          </label>
          <label>{t('prize.total')}<input type="number" min="1" value={f.total_qty} onChange={set('total_qty')} /></label>
          <label>{t('prize.perDraw')}<input type="number" min="1" value={f.per_draw} onChange={set('per_draw')} /></label>
          <label>{t('prize.pageSize')}<input type="number" min="1" value={f.page_size} onChange={set('page_size')} /></label>
          <label>{t('prize.duration')}<input type="number" min="1" value={f.spin_duration} onChange={set('spin_duration')} /></label>
          <label>{t('prize.startTime')}<input type="datetime-local" value={f.start_time} onChange={set('start_time')} /></label>
          <label>{t('prize.sound')}
            <select value={f.sound_id} onChange={set('sound_id')}>
              <option value="">{t('prize.soundDefault')}</option>
              {state.sounds.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label>{t('prize.order')}<input type="number" value={f.sort_order} onChange={set('sort_order')} /></label>
          <label style={{ gridColumn: '1 / -1' }}>{t('prize.description')}
            <textarea rows="3" value={f.description} onChange={set('description')} placeholder={t('prize.descriptionHint')} />
          </label>
        </div>
        <div className="bar" style={{ marginTop: '1em' }}>
          <button className="btn" onClick={save}>{isNew ? t('prize.addBtn') : t('common.saveChanges')}</button>
          {!isNew && <button className="btn danger" onClick={del}>{t('prize.delete')}</button>}
        </div>

        {!isNew && prize.remaining > 0 && (
          <div style={{ borderTop: '1px solid #e3dde0', paddingTop: '1em' }}>
            {prize.mode === 'auto' ? (
              <div className="msg" style={{ background: '#eff6ff', color: '#1e40af' }}>{t('prize.autoHint')}</div>
            ) : (
              <>
                <button className="btn ghost" onClick={() => setPicking(!picking)}>{picking ? t('prize.closePicker') : t('prize.openPicker')}</button>
                {picking && (
                  <ManualPicker employees={eligible} max={prize.remaining} selected={sel} onChange={setSel} onPublish={publish} />
                )}
              </>
            )}
          </div>
        )}
        {!isNew && prize.remaining <= 0 && <div className="msg">{t('prize.done')}</div>}
      </div>
    </div>
  );
}
