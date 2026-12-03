import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AppLayout from '../../components/AppLayout.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import Alert from '../../components/Alert.jsx';
import Loader from '../../components/Loader.jsx';
import { getWorkOrders } from '../../api/workOrders.js';

function formatWhen(value) {
  return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
}

export default function WorkOrdersPage({ user, onLogout }) {
  const isMaster = user.role === 'мастер-приёмщик';
  const base = isMaster ? '/master' : '/admin';
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(location.state?.message ?? '');
  const [noticeTone, setNoticeTone] = useState(location.state?.message ? 'success' : 'error');

  useEffect(() => {
    let cancelled = false;
    getWorkOrders()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setNoticeTone('error');
          setMessage(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AppLayout user={user} onLogout={onLogout}>
      <PageHeader title="Заказ-наряды" backTo={base} backLabel="Главная">
        {isMaster && (
          <Button onClick={() => navigate(`${base}/orders/new`)} className="w-full sm:w-auto">
            Новая запись
          </Button>
        )}
      </PageHeader>

      <Alert tone={noticeTone}>{message}</Alert>

      {loading ? (
        <Loader fullScreen={false} />
      ) : items.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400">Заказ-нарядов пока нет.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:hidden">
            {items.map((item) => (
              <Link
                key={item.id}
                to={`${base}/orders/${item.id}`}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-slate-900 dark:text-white">Наряд №{item.id}</h2>
                  <span className="text-xs text-slate-500">{item.status}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.car.makeModel} · {item.car.plateNumber}</p>
                <p className="mt-1 text-sm text-slate-500">{item.car.client.fullName}</p>
                <p className="mt-1 text-sm text-slate-500">{formatWhen(item.scheduledAt)}</p>
              </Link>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">№</th>
                  <th className="px-4 py-3 font-medium">Визит</th>
                  <th className="px-4 py-3 font-medium">Клиент</th>
                  <th className="px-4 py-3 font-medium">Автомобиль</th>
                  <th className="px-4 py-3 font-medium">Статус</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                    onClick={() => navigate(`${base}/orders/${item.id}`)}
                  >
                    <td className="px-4 py-3 text-slate-900 dark:text-white">{item.id}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{formatWhen(item.scheduledAt)}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.car.client.fullName}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {item.car.makeModel} · {item.car.plateNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.status}</td>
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
