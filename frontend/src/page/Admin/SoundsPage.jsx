import { useState } from 'react';
import { useDraw } from '../../services/DrawContext.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import { SoundService } from '../../services/Services.jsx';
import { useConfirm } from '../../components/Shared/ConfirmDialog.jsx';
import FileButton from '../../components/Shared/FileButton.jsx';
import { snd } from '../../helpers/url.js';
import { SOUND_EVENTS } from '../../utils/Constants.jsx';

export default function SoundsPage() {
  const { state, notify } = useDraw();
  const { t } = useLang();
  const ask = useConfirm();
  const [name, setName] = useState('');
  const run = async (fn, ok) => { try { await fn(); if (ok) notify(ok); } catch (e) { notify(e.message, true); } };

  const upload = (file) => run(async () => { await SoundService.create(file, name); setName(''); }, t('snd.uploaded'));

  return (
    <>
      <div className="card">
        <h2>{t('snd.eventsTitle')}</h2>
        <div className="grid2">
          {SOUND_EVENTS.map(([k, label]) => (
            <label key={k}>{t(label)}
              <select value={state.settings[k] || ''} onChange={(e) => run(() => SoundService.saveSettings({ [k]: e.target.value }), t('common.saved'))}>
                <option value="">{t('snd.none')}</option>
                {state.sounds.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          ))}
        </div>
        <p style={{ fontSize: '.85em', opacity: .7 }}>{t('snd.hint')}</p>
      </div>

      <div className="card">
        <h2>{t('snd.library')}</h2>
        <div className="bar">
          <input placeholder={t('snd.namePh')} value={name} onChange={(e) => setName(e.target.value)} />
          <FileButton label={t('snd.upload')} accept="audio/*" onFile={upload} />
        </div>
        <div className="tablewrap">
          <table>
            <thead><tr><th>{t('snd.name')}</th><th>{t('snd.file')}</th><th>{t('snd.preview')}</th><th></th></tr></thead>
            <tbody>
              {state.sounds.map((s) => (
                <tr key={s.id}>
                  <td><input defaultValue={s.name} onBlur={(e) => e.target.value !== s.name && run(() => SoundService.rename(s.id, e.target.value), t('snd.renamed'))} /></td>
                  <td>
                    <FileButton small label={t('snd.replace')} accept="audio/*" current={s.original_name || s.file}
                      onFile={(f) => run(() => SoundService.replaceFile(s.id, f), t('snd.replaced'))} />
                  </td>
                  <td><audio controls preload="none" src={snd(s.file)} style={{ height: 36 }} /></td>
                  <td><button className="btn danger small" onClick={async () => (await ask(t('snd.confirmDelete'))) && run(() => SoundService.remove(s.id), t('common.deleted'))}>{t('common.delete')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!state.sounds.length && <p>{t('snd.empty')}</p>}
        </div>
      </div>
    </>
  );
}
