import { useEffect } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTv, faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { useDraw } from '../../services/DrawContext.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import LangSwitch from '../../components/Shared/LangSwitch.jsx';
import { getToken, clearAuth } from '../../helpers/auth.js';
import { ADMIN_TABS } from '../../utils/Constants.jsx';

// Khung trang quản trị: bắt buộc đăng nhập
export default function MainLayout() {
  const { online, reload } = useDraw();
  useEffect(() => { reload(); }, [reload]); // vào trang quản trị: tải lại để có cột đơn vị
  const { t } = useLang();
  const navigate = useNavigate();
  if (!getToken()) return <Navigate to="/admin/login" replace />;

  return (
    <div className="admin">
      <div className="top">
        <div className="brand">
          <h1>{t('admin.title')}</h1>
          <Link to="/" target="_blank" className="iconbtn" title={t('admin.openGame')} aria-label={t('admin.openGame')}>
            <FontAwesomeIcon icon={faTv} />
          </Link>
        </div>
        <nav>
          {ADMIN_TABS.map((tab) => (
            <NavLink key={tab.path} to={tab.path} className={({ isActive }) => (isActive ? 'on' : '')}>{t(tab.label)}</NavLink>
          ))}
        </nav>
        <LangSwitch />
        <button className="iconbtn" title={t('admin.logout')} aria-label={t('admin.logout')} onClick={() => { clearAuth(); navigate('/admin/login'); }}>
          <FontAwesomeIcon icon={faRightFromBracket} />
        </button>
      </div>
      <div className="wrap">
        <Outlet />
      </div>
    </div>
  );
}
