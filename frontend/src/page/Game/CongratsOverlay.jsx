import { useLang } from '../../services/LanguageContext.jsx';
import Confetti from '../../components/Shared/Confetti.jsx';

// Màn hình chúc mừng toàn màn hình (giải 1 người/lượt): mã, họ tên, bộ phận, giải; nút Xác nhận / Bỏ qua
export default function CongratsOverlay({ person, prize, code, extra, canControl, showActions, onConfirm, onSkip, bgStyle }) {
  const { t } = useLang();
  return (
    <div className="cfull" style={bgStyle}>
      <Confetti />
      <div className="cfull-body">
        <div className="cf cf1">{t('game.congratsTitle')}</div>
        <div className="cf cf2 cfcode">{code}</div>
        {extra && <div className="cf cf3 cfextra">{extra}</div>}
        {person.name && <div className="cf cf3 cfname">{person.name}</div>}
        {person.department && <div className="cf cf4 cfdept">{person.department}</div>}
        <div className="cf cf5 cfwon">{t('game.won')}</div>
        <div className="cf cf6 cfprize">{prize.name}</div>
        {prize.description && <div className="cf cf6 cfdesc">{prize.description}</div>}
      </div>
      {showActions && (
        <div className="cfull-actions cf cf7">
          {canControl ? (
            <>
              <button className="gold" onClick={onConfirm}>{t('game.confirm')}</button>
              <button className="ghostg" onClick={onSkip}>{t('game.skip')}</button>
            </>
          ) : <p className="wait">{t('game.waitConfirm')}</p>}
        </div>
      )}
    </div>
  );
}
