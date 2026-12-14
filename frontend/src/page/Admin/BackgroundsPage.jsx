import { useState } from 'react';
import { useDraw } from '../../services/DrawContext.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import { BackgroundService } from '../../services/Services.jsx';
import { useConfirm } from '../../components/Shared/ConfirmDialog.jsx';
import FileButton from '../../components/Shared/FileButton.jsx';
import { img } from '../../helpers/url.js';

// Quản lý hình nền màn hình quay thưởng
export default function BackgroundsPage() {
  const { state, notify } = useDraw();
  const { t } = useLang();
  const ask = useConfirm();
  const [name, setName] = useState('');
  const bgs = state.backgrounds || [];
  const run = async (fn, ok) => { try { await fn(); if (ok) notify(ok); } catch (e) { notify(e.message, true); } };

  const upload = (file) => run(async () => { await BackgroundService.create(file, name); setName(''); }, t('bg.uploaded'));

  return (
    <>
      <div className="card">
        <h2>{t('bg.addTitle')}</h2>
        <div className="bar">
          <input placeholder={t('bg.namePh')} value={name} onChange={(e) => setName(e.target.value)} />
          <FileButton label={t('bg.upload')} accept="image/*" onFile={upload} />
          <button className="btn ghost" onClick={() => run(() => BackgroundService.deactivate(), t('bg.usingDefault'))}>{t('bg.useDefault')}</button>
        </div>
        <p style={{ fontSize: '.85em', opacity: .7, margin: 0 }}>{t('bg.hint')}</p>
      </div>

      <div className="bggrid">
        {bgs.map((b) => (
          <div key={b.id} className={'card bgcard' + (b.is_active ? ' active' : '')}>
            <img src={img(b.image)} alt={b.name} />
            <input defaultValue={b.name} onBlur={(e) => e.target.value !== b.name && run(() => BackgroundService.rename(b.id, e.target.value), t('common.saved'))} />
            <div className="bar" style={{ marginBottom: 0 }}>
              {b.is_active
                ? <span className="tag ok">{t('bg.active')}</span>
                : <button className="btn small" onClick={() => run(() => BackgroundService.activate(b.id), t('bg.applied'))}>{t('bg.apply')}</button>}
              <button className="btn danger small" onClick={async () => (await ask(t('bg.confirmDelete'))) && run(() => BackgroundService.remove(b.id), t('common.deleted'))}>{t('common.delete')}</button>
            </div>
          </div>
        ))}
      </div>
      {!bgs.length && <div className="card">{t('bg.empty')}</div>}
    </>
  );
}
