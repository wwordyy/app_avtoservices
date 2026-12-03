import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { CarThumb } from '../../components/CarPhoto.jsx';
import { getCars } from '../../api/cars.js';

export default function CarsPage({ user, onLogout }) {
  const isMaster = user.role === 'мастер-приёмщик';
  const base = isMaster ? '/master' : '/admin';
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    getCars()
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
      setItems(await getCars({ q: q.trim() }));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Автомобили" backTo={base} backLabel="Главная">
        {isMaster && (
          <Button onClick={() => navigate(`${base}/cars/new`)} className="w-full sm:w-auto">
            Новый автомобиль
          </Button>
        )}
      </PageHeader>

      <form onSubmit={search} className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <TextField
            id="q"
            label="Поиск"
            placeholder="VIN, госномер или марка"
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
        <p className="text-slate-500 dark:text-slate-400">Автомобили не найдены.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:hidden">
            {items.map((item) => (
              <Link
                key={item.id}
                to={`${base}/cars/${item.id}`}
                className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <CarThumb photoUrl={item.photoUrl} />
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">{item.makeModel}</h2>
                  <p className="mt-1 text-sm text-slate-500">{item.plateNumber}</p>
                  <p className="mt-1 text-sm text-slate-500">{item.client?.fullName}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Фото</th>
                  <th className="px-4 py-3 font-medium">Марка и модель</th>
                  <th className="px-4 py-3 font-medium">Госномер</th>
                  <th className="px-4 py-3 font-medium">VIN</th>
                  <th className="px-4 py-3 font-medium">Клиент</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                    onClick={() => navigate(`${base}/cars/${item.id}`)}
                  >
                    <td className="px-4 py-3">
                      {item.photoUrl ? (
                        <CarThumb photoUrl={item.photoUrl} />
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.makeModel}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.plateNumber}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{item.vin}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.client?.fullName}</td>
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
