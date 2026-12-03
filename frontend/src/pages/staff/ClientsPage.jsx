import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { getClients } from '../../api/clients.js';

export default function ClientsPage({ user, onLogout }) {
  const isMaster = user.role === 'мастер-приёмщик';
  const base = isMaster ? '/master' : '/admin';
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  function load(query) {
    return getClients(query)
      .then(setItems)
      .catch((err) => setMessage(err.message));
  }

  useEffect(() => {
    let cancelled = false;
    getClients()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setMessage(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function search(e) {
    e.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      await load(q.trim());
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Клиенты" backTo={base} backLabel="Главная">
        {isMaster && (
          <Button onClick={() => navigate(`${base}/clients/new`)} className="w-full sm:w-auto">
            Новый клиент
          </Button>
        )}
      </PageHeader>

      <form onSubmit={search} className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <TextField
            id="q"
            label="Поиск"
            placeholder="Телефон, ФИО или email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Button type="submit" variant="secondary" className="sm:w-32">
          Найти
        </Button>
      </form>

      <Alert>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Клиенты не найдены.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:hidden">
            {items.map((item) => (
              <Link
                key={item.id}
                to={`${base}/clients/${item.id}`}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-semibold text-slate-900 dark:text-white">{item.fullName}</h2>
                <p className="mt-1 text-sm text-slate-500">{item.phone}</p>
                <p className="mt-1 text-sm text-slate-500">Автомобилей: {item._count?.cars ?? 0}</p>
              </Link>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white sm:block dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">ФИО</th>
                  <th className="px-4 py-3 font-medium">Телефон</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Авто</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                    onClick={() => navigate(`${base}/clients/${item.id}`)}
                  >
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.fullName}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.phone}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.email || '—'}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item._count?.cars ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AppLayout>
  );
}
