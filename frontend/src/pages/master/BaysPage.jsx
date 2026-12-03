import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { getBays } from '../../api/bays.js';

function StatusBadge({ status }) {
  const busy = status === 'занят';
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs ${
        busy
          ? 'bg-brand-100 text-brand-700 dark:bg-brand-600/20 dark:text-brand-500'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
      }`}
    >
      {status}
    </span>
  );
}

export default function MasterBaysPage({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getBays()
      .then(setItems)
      .catch((err) => setMessage(err.message))
      .finally(() => setLoading(false));
  }, []);

  const free = items.filter((item) => item.status === 'свободен').length;

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Посты" backTo="/master" backLabel="Главная" />

      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Посты ещё не заведены администратором.</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            Свободно {free} из {items.length}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-semibold text-slate-900 dark:text-white">{item.name}</h2>
                <StatusBadge status={item.status} />
              </article>
            ))}
          </div>
        </>
      )}
    </AppLayout>
  );
}
