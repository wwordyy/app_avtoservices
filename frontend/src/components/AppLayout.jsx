import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import Button from './Button.jsx';
import MasterAlerts from './MasterAlerts.jsx';
import ClientAlerts from './ClientAlerts.jsx';
import MechanicAlerts from './MechanicAlerts.jsx';
import StorekeeperAlerts from './StorekeeperAlerts.jsx';
import AdminAlerts from './AdminAlerts.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { updateTheme } from '../api/auth.js';
import Footer from './Footer.jsx';

const headerBtn =
  'inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:px-4 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';

const ROLE_HOME = {
  администратор: '/admin',
  'администратор БД': '/dbadmin/users',
  'мастер-приёмщик': '/master',
  механик: '/mechanic',
  кладовщик: '/storekeeper',
};

function homePath(user) {
  if (user.type === 'client') return '/client';
  return ROLE_HOME[user.role] ?? '/';
}

function typingInField(target) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

export default function AppLayout({ user, onLogout, children, nav }) {
  const navigate = useNavigate();
  const subtitle = user.type === 'client' ? 'Личный кабинет' : user.roleTitle || user.role;
  const { setUser } = useAuth() ?? {};
  const [savingTheme, setSavingTheme] = useState(false);
  const dark = user.theme === 'dark';

  async function toggleTheme() {
    if (!setUser || savingTheme) return;
    setSavingTheme(true);
    try {
      setUser(await updateTheme(dark ? 'light' : 'dark'));
    } finally {
      setSavingTheme(false);
    }
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (typingInField(event.target)) return;

      if (event.code === 'KeyG') {
        event.preventDefault();
        navigate(homePath(user));
        return;
      }
      if (event.code === 'KeyT') {
        event.preventDefault();
        toggleTheme();
        return;
      }
      if (event.code === 'KeyQ') {
        event.preventDefault();
        onLogout();
        return;
      }
      if (event.code === 'KeyB') {
        event.preventDefault();
        navigate(-1);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, onLogout, user, dark, savingTheme, setUser]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900 dark:text-white">{user.fullName}</p>
              <p className="text-xs text-slate-500 capitalize dark:text-slate-400">{subtitle}</p>
            </div>
            <button
              type="button"
              className={headerBtn}
              onClick={toggleTheme}
              disabled={savingTheme}
              aria-label="Сменить тему"
            >
              {dark ? 'Светлая' : 'Тёмная'}
            </button>
            {!user.mustChangePassword && user.role !== 'администратор БД' && (
              <Link to="/password" className={headerBtn}>
                Пароль
              </Link>
            )}
            <Button variant="danger" onClick={onLogout} className="h-9">
              Выйти
            </Button>
          </div>
        </div>

        {nav?.length > 0 && !user.mustChangePassword && (
          <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'border-brand-500 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {user.role === 'мастер-приёмщик' && <MasterAlerts />}
        {user.role === 'механик' && <MechanicAlerts />}
        {user.role === 'кладовщик' && <StorekeeperAlerts />}
        {user.role === 'администратор' && <AdminAlerts />}
        {user.type === 'client' && <ClientAlerts />}
        {children}
      </main>
      <Footer shortcuts />
    </div>
  );
}
