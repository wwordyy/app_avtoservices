import AppLayout from './AppLayout.jsx';
import SectionGrid from './SectionGrid.jsx';

export default function DashboardLayout({ user, onLogout, title, sections }) {
  return (
    <AppLayout user={user} onLogout={onLogout}>
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">{title}</h1>
      <p className="mt-1 text-slate-500 dark:text-slate-400">Здравствуйте, {user.fullName}</p>
      {sections.length > 0 && (
        <div className="mt-6 sm:mt-8">
          <SectionGrid sections={sections} />
        </div>
      )}
    </AppLayout>
  );
}
