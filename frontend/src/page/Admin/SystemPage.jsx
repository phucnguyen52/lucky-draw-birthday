import { useDraw } from '../../services/DrawContext.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import { SystemService, SettingService } from '../../services/Services.jsx';
import { useConfirm } from '../../components/Shared/ConfirmDialog.jsx';
import FileButton from '../../components/Shared/FileButton.jsx';
import { SLOT_SOURCES } from '../../utils/Constants.jsx';

export default function SystemPage() {
  const { state, notify } = useDraw();
  const { t } = useLang();
  const ask = useConfirm();
  const slotSource = state.settings.slot_source === 'employee' ? 'employee' : 'ticket';

  const restore = async (file) => {
    if (!(await ask(t('sys.confirmRestore')))) return;
    try { await SystemService.restore(JSON.parse(await file.text())); notify(t('sys.restored')); }
    catch (ex) { notify(ex.message, true); }
  };
  const reset = async () => {
    if (!(await ask(t('sys.confirmReset')))) return;
    try { await SystemService.resetResults(); notify(t('sys.resetDone')); } catch (ex) { notify(ex.message, true); }
  };
  const saveSource = async (e) => {
    try { await SettingService.save({ slot_source: e.target.value }); notify(t('common.saved')); } catch (ex) { notify(ex.message, true); }
  };

  return (
    <>
      <div className="card">
        <h2>{t('sys.displayTitle')}</h2>
        <label style={{ display: 'grid', gap: '.3em', maxWidth: '24em', fontSize: '.9em' }}>{t('sys.slotSource')}
          <select value={slotSource} onChange={saveSource}>
            {SLOT_SOURCES.map(([v, label]) => <option key={v} value={v}>{t(label)}</option>)}
          </select>
        </label>
        <p style={{ fontSize: '.85em', opacity: .7, marginBottom: 0 }}>{t('sys.slotHint')}</p>
      </div>
      <div className="card">
        <h2>{t('sys.backupTitle')}</h2>
        <div className="bar">
          <button className="btn" onClick={() => SystemService.backup().catch((e) => notify(e.message, true))}>{t('sys.download')}</button>
          <FileButton label={t('sys.restoreBtn')} accept=".json" onFile={restore} />
        </div>
        <h2>{t('sys.resetTitle')}</h2>
        <button className="btn danger" onClick={reset}>{t('sys.resetBtn')}</button>
      </div>
    </>
  );
}
