import { useLang } from '../../services/LanguageContext.jsx';

// Phân trang. page tính từ 0. variant: 'stage' (màn hình quay thưởng) | 'admin' (trang quản trị)
export default function Pager({ page, pages, total, onChange, variant = 'stage' }) {
  const { t } = useLang();
  if (pages <= 1) return null;
  const go = (p) => onChange(Math.max(0, Math.min(pages - 1, p)));
  const label = t('common.page', { page: page + 1, pages });

  if (variant === 'admin') {
    return (
      <div className="pager adm">
        <button className="btn ghost small" disabled={page === 0} onClick={() => go(0)} aria-label="first">«</button>
        <button className="btn ghost small" disabled={page === 0} onClick={() => go(page - 1)} aria-label="prev">‹</button>
        <span>{label}{total != null && ` · ${t('common.total', { n: total })}`}</span>
        <button className="btn ghost small" disabled={page >= pages - 1} onClick={() => go(page + 1)} aria-label="next">›</button>
        <button className="btn ghost small" disabled={page >= pages - 1} onClick={() => go(pages - 1)} aria-label="last">»</button>
      </div>
    );
  }
  return (
    <div className="pager stage">
      <button disabled={page === 0} onClick={() => go(page - 1)} aria-label="prev">‹</button>
      <span>{label}{total != null && ` · ${t('game.people', { n: total })}`}</span>
      <button disabled={page >= pages - 1} onClick={() => go(page + 1)} aria-label="next">›</button>
    </div>
  );
}
