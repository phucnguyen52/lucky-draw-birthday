import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLang } from '../../services/LanguageContext.jsx';

const ConfirmContext = createContext(null);

// Thay cho window.confirm: const ask = useConfirm(); if (await ask('Nội dung?')) { ... }
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }) {
  const { t } = useLang();
  const [dlg, setDlg] = useState(null); // { text, resolve }
  const okRef = useRef(null);

  const ask = useCallback((text) => new Promise((resolve) => setDlg({ text, resolve })), []);
  const close = useCallback((result) => {
    setDlg((d) => { if (d) d.resolve(result); return null; });
  }, []);

  useEffect(() => {
    if (!dlg) return undefined;
    okRef.current?.focus();
    // capture + stopPropagation: Esc chỉ đóng hộp thoại, không đóng màn hình kết quả phía sau
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [dlg, close]);

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {dlg && (
        <div className="dlg-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
          <div className="dlg" role="alertdialog" aria-modal="true" aria-describedby="dlg-text">
            <p id="dlg-text" className="dlg-text">{dlg.text}</p>
            <div className="dlg-actions">
              <button type="button" className="dlg-btn ghost" onClick={() => close(false)}>{t('common.cancel')}</button>
              <button type="button" className="dlg-btn primary" ref={okRef} onClick={() => close(true)}>{t('common.ok')}</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
