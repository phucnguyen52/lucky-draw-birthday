import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthService } from '../../services/Services.jsx';
import { useLang } from '../../services/LanguageContext.jsx';
import LangSwitch from '../../components/Shared/LangSwitch.jsx';
import { getToken, setAuth } from '../../helpers/auth.js';

export default function LoginPage() {
  const { t } = useLang();
  const [f, setF] = useState({ username: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  if (getToken()) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      setAuth(await AuthService.login(f));
      navigate('/admin');
    } catch (ex) { toast.error(ex.message); } finally { setLoading(false); }
  };

  return (
    <>
      <section className="auth-brand" aria-hidden="true">
        <div className="auth-slots">{['7', '?', '8', '?', '9'].map((c, i) => <span key={i}>{c}</span>)}</div>
        <div>
          <h1>{t('app.title')}</h1>
          <p>{t('login.tagline')}</p>
        </div>
        <small>{t('login.footer')}</small>
      </section>

      <section className="auth-side">
        <div className="auth-lang"><LangSwitch /></div>
        <form className="auth-card" onSubmit={submit}>
          <h2>{t('login.welcome')}</h2>
          <p className="auth-sub">{t('login.hint')}</p>

          <label className="field">
            <span>{t('login.username')}</span>
            <input value={f.username} autoComplete="username" autoFocus onChange={(e) => setF({ ...f, username: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('login.password')}</span>
            <div className="pwd">
              <input type={show ? 'text' : 'password'} value={f.password} autoComplete="current-password"
                onChange={(e) => setF({ ...f, password: e.target.value })} />
              <button type="button" onClick={() => setShow(!show)}>{show ? t('login.hide') : t('login.show')}</button>
            </div>
          </label>

          <button className="auth-submit" disabled={loading || !f.username || !f.password}>{loading ? t('login.loading') : t('login.submit')}</button>
          <Link className="auth-back" to="/">{t('login.backToGame')}</Link>
        </form>
      </section>
    </>
  );
}
