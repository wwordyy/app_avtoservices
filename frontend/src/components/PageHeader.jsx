import { Link } from 'react-router-dom';

export default function PageHeader({ title, backTo, backLabel = 'Назад', children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {backTo && (
          <Link to={backTo} className="text-sm text-slate-500 hover:text-brand-600 dark:text-slate-400">
            ← {backLabel}
          </Link>
        )}
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">{title}</h1>
      </div>
      {children && <div className="flex flex-col gap-2 sm:flex-row">{children}</div>}
    </div>
  );
}
