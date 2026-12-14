import { useRef } from 'react';
import { useLang } from '../../services/LanguageContext.jsx';

// Nút chọn tệp (thay cho ô "Không có tệp nào được chọn" của trình duyệt); current = tên tệp hiện tại
export default function FileButton({ label, accept, onFile, current, small }) {
  const { t } = useLang();
  const ref = useRef();
  return (
    <span className="filebtn">
      <button type="button" className={'btn ghost' + (small ? ' small' : '')} onClick={() => ref.current.click()}>{label || t('common.chooseFile')}</button>
      {current && <span className="fname" title={current}>{current}</span>}
      <input ref={ref} type="file" accept={accept} hidden
        onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f); }} />
    </span>
  );
}
