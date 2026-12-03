import AppLayout from '../../components/AppLayout.jsx';
import AutomationAlerts from './AutomationAlerts.jsx';

export const DBADMIN_TABS = [
  { to: '/dbadmin/users', label: 'Пользователи' },
  { to: '/dbadmin/backups', label: 'Резервные копии' },
  { to: '/dbadmin/restore', label: 'Восстановление' },
  { to: '/dbadmin/archive', label: 'Архивация' },
  { to: '/dbadmin/logs', label: 'Журналы СУБД' },
  { to: '/dbadmin/monitoring', label: 'Мониторинг' },
  { to: '/dbadmin/integrity', label: 'Целостность' },
];

export default function DbAdminLayout({ user, onLogout, children }) {
  return (
    <AppLayout user={user} onLogout={onLogout} nav={DBADMIN_TABS}>
      <AutomationAlerts />
      {children}
    </AppLayout>
  );
}
