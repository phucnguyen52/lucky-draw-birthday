import { useState } from 'react';
import { useDraw } from '../../services/DrawContext.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import { EventService } from '../../services/Services.jsx';
import FileButton from '../../components/Shared/FileButton.jsx';
import EventHeader from '../../components/Shared/EventHeader.jsx';
import { img } from '../../helpers/url.js';

function LogoBox({ slot, file, notify }) {
  const { t } = useLang();
  const run = async (fn, ok) => { try { await fn(); notify(ok); } catch (e) { notify(e.message, true); } };
  return (
    <div className="logobox">
      <b>{t('event.logo', { n: slot })}</b>
      <div className="logoprev">{file ? <img src={img(file)} alt="" /> : <span>{t('event.noLogo')}</span>}</div>
      <div className="bar" style={{ marginBottom: 0 }}>
        <FileButton small label={file ? t('event.change') : t('event.upload')} accept="image/*"
          onFile={(f) => run(() => EventService.setLogo(slot, f), t('event.logoUploaded'))} />
        {file && <button className="btn danger small" onClick={() => run(() => EventService.removeLogo(slot), t('event.logoRemoved'))}>{t('common.delete')}</button>}
      </div>
    </div>
  );
}

function EventForm({ s, notify }) {
  const { t } = useLang();
  const [t1, setT1] = useState(s.event_title1 || '');
  const [t2, setT2] = useState(s.event_title2 || '');
  const save = async () => {
    try { await EventService.save(t1, t2); notify(t('event.saved')); } catch (e) { notify(e.message, true); }
  };
  return (
    <>
      <div className="card">
        <h2>{t('event.title')}</h2>
        <p style={{ margin: '0 0 1em', fontSize: '.9em', opacity: .75 }}>{t('event.hint')}</p>
        <div className="logorow">
          <LogoBox slot={1} file={s.event_logo1} notify={notify} />
          <LogoBox slot={2} file={s.event_logo2} notify={notify} />
        </div>
        <div className="grid2" style={{ gridTemplateColumns: '1fr' }}>
          <label>{t('event.line1')}<textarea rows="2" value={t1} maxLength={255} placeholder={t('event.line1Ph')} onChange={(e) => setT1(e.target.value)} /></label>
          <label>{t('event.line2')}<textarea rows="2" value={t2} maxLength={255} placeholder={t('event.line2Ph')} onChange={(e) => setT2(e.target.value)} /></label>
        </div>
        <div className="bar" style={{ marginTop: '1em' }}><button className="btn" onClick={save}>{t('common.saveChanges')}</button></div>
      </div>

      <div className="card">
        <h2>{t('event.preview')}</h2>
        <div className="evpreview">
          <EventHeader logo1={s.event_logo1} logo2={s.event_logo2} title1={t1} title2={t2} />
          {!s.event_logo1 && !s.event_logo2 && !t1 && !t2 && <span className="muted">{t('event.empty')}</span>}
        </div>
      </div>
    </>
  );
}

// Thông tin sự kiện: 2 logo + 2 dòng chữ hiển thị trên màn hình quay thưởng
export default function EventPage() {
  const { state, notify } = useDraw();
  const s = state.settings;
  // key đổi khi dữ liệu đã lưu thay đổi để form nạp lại giá trị mới
  return <EventForm key={(s.event_title1 || '') + '|' + (s.event_title2 || '')} s={s} notify={notify} />;
}
